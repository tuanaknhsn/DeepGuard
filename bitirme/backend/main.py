from fastapi import FastAPI, File, UploadFile, Depends, HTTPException 
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from sqlalchemy import func

import cv2
import numpy as np
from PIL import Image
import tempfile
import os
import time 
import psutil
import random
from pydantic import BaseModel

# Sunucu başlangıç zamanı (Uptime için)
start_time = time.time()
from database import engine, SessionLocal
import models

from model_utils import detector, predict_face, save_analysis
from auth import router as auth_router, get_current_user_id, admin_required, UserCreate, pwd_context

# --------------------
# DB INIT
# --------------------
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Deepfake Detection API")

# --------------------
# STATIC FILES (UPLOADS)
# --------------------
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# --------------------
# CORS
# --------------------
origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001"
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

app.include_router(auth_router, prefix="/auth")

# -----------------------------------------------------
# INTERNAL EMAIL & AUTH EXTENSIONS
# -----------------------------------------------------

class ForgotPasswordRequest(BaseModel):
    email: str

class EmailSendRequest(BaseModel):
    receiver_email: str
    subject: str
    body: str

@app.post("/auth/forgot-password")
async def forgot_password(request: ForgotPasswordRequest, db: Session = Depends(get_db)):
    # 1. Kullanıcıyı kontrol et
    user = db.query(models.User).filter(models.User.email == request.email).first()
    if not user:
        # Güvenlik nedeniyle "bulunamadı" demek yerine "kod gönderildi" (email varsa) simülasyonu yapılabilir 
        # ama burada ister net: "veritabanında kullanıcıyı kontrol etsin"
        raise HTTPException(status_code=404, detail="Bu e-posta adresine kayıtlı kullanıcı bulunamadı")

    # 2. 6 haneli rastgele kod üret
    reset_code = ''.join([str(random.randint(0, 9)) for _ in range(6)])

    # 3. InternalEmail tablosuna kaydet
    new_email = models.InternalEmail(
        receiver_email=user.email,
        subject="DeepGuard Doğrulama Kodu",
        body=f"Merhaba {user.first_name},\n\nŞifre sıfırlama işleminiz için doğrulama kodunuz: {reset_code}\n\nBu kod 10 dakika geçerlidir.",
        is_read=False
    )
    db.add(new_email)
    db.commit()

    return {"message": "Doğrulama kodu dahili mail adresinize gönderildi."}

@app.get("/emails")
async def get_emails(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    # Artık DeepmailUser tablosundan kullanıcıyı buluyoruz
    user = db.query(models.DeepmailUser).filter(models.DeepmailUser.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="DeepMail kullanıcısı bulunamadı")

    emails = db.query(models.InternalEmail).filter(
        models.InternalEmail.receiver_email == user.email
    ).order_by(models.InternalEmail.created_at.desc()).all()
    
    return emails

@app.post("/emails/send")
async def send_internal_email(request: EmailSendRequest, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    # Gönderen kullanıcıyı bul (DeepmailUser tablosundan)
    sender = db.query(models.DeepmailUser).filter(models.DeepmailUser.id == user_id).first()
    if not sender:
         raise HTTPException(status_code=404, detail="Gönderen DeepMail kullanıcısı bulunamadı")
    
    new_email = models.InternalEmail(
        receiver_email=request.receiver_email,
        subject=request.subject,
        body=f"Kimden: {sender.email}\n\n{request.body}",
        is_read=False
    )
    db.add(new_email)
    db.commit()
    
    return {"message": "Mesaj başarıyla gönderildi"}

@app.get("/admin/users-list")
async def get_users_list(db: Session = Depends(get_db)):
    # Tüm kayıtlı kullanıcıların isim ve e-postalarını dön
    users = db.query(models.User).all()
    return [{"full_name": f"{u.first_name} {u.last_name}", "email": u.email} for u in users]

# -----------------------------------------------------
# INTEGRATED MESSAGING (DASHBOARD)
# -----------------------------------------------------

class MessageSendRequest(BaseModel):
    receiver_email: str
    subject: str
    body: str

@app.post("/messages/send")
async def send_internal_message(request: MessageSendRequest, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    # 1. Alıcıyı kontrol et
    receiver = db.query(models.User).filter(models.User.email == request.receiver_email).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="Alıcı bulunamadı")

    # 2. Mesajı oluştur
    new_msg = models.InternalMessage(
        sender_id=user_id,
        receiver_email=request.receiver_email,
        subject=request.subject,
        body=request.body,
        is_read=False,
        is_important=False,
        is_spam=False,
        is_deleted=False
    )
    db.add(new_msg)
    db.commit()
    db.refresh(new_msg)
    return {"status": "success", "message": "Mesaj başarıyla gönderildi", "message_id": new_msg.id}

@app.get("/messages/folder/{folder}")
async def get_messages_by_folder(folder: str, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")

    query = db.query(
        models.InternalMessage,
        models.User.first_name,
        models.User.last_name,
        models.User.email
    ).join(
        models.User, models.InternalMessage.sender_id == models.User.id
    )

    if folder == "inbox":
        query = query.filter(
            models.InternalMessage.receiver_email == user.email,
            models.InternalMessage.is_deleted == False,
            models.InternalMessage.is_spam == False
        )
    elif folder == "sent":
        query = query.filter(models.InternalMessage.sender_id == user_id)
    elif folder == "important":
        query = query.filter(
            ((models.InternalMessage.receiver_email == user.email) | (models.InternalMessage.sender_id == user_id)),
            models.InternalMessage.is_important == True,
            models.InternalMessage.is_deleted == False
        )
    elif folder == "spam":
        query = query.filter(
            models.InternalMessage.receiver_email == user.email,
            models.InternalMessage.is_spam == True,
            models.InternalMessage.is_deleted == False
        )
    elif folder == "trash":
        query = query.filter(
            models.InternalMessage.receiver_email == user.email,
            models.InternalMessage.is_deleted == True
        )
    else:
        raise HTTPException(status_code=400, detail="Geçersiz klasör")

    results = query.order_by(models.InternalMessage.created_at.desc()).all()

    messages = []
    for msg, first, last, email in results:
        messages.append({
            "id": msg.id,
            "sender_id": msg.sender_id,
            "sender_name": f"{first} {last}",
            "sender_email": email,
            "receiver_email": msg.receiver_email,
            "subject": msg.subject,
            "body": msg.body,
            "created_at": msg.created_at,
            "is_read": msg.is_read,
            "is_important": msg.is_important,
            "is_spam": msg.is_spam,
            "is_deleted": msg.is_deleted
        })

    return messages

@app.patch("/messages/favorite/{message_id}")
async def toggle_message_favorite(message_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    # Hem alıcı hem de gönderen önemli olarak işaretleyebilsin
    msg = db.query(models.InternalMessage).filter(
        models.InternalMessage.id == message_id
    ).filter(
        (models.InternalMessage.receiver_email == user.email) | (models.InternalMessage.sender_id == user_id)
    ).first()
    
    if not msg: raise HTTPException(status_code=404, detail="Mesaj bulunamadı")
    msg.is_important = not msg.is_important
    db.commit()
    return {"is_important": msg.is_important}

@app.patch("/messages/trash/{message_id}")
async def toggle_message_trash(message_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    msg = db.query(models.InternalMessage).filter(
        models.InternalMessage.id == message_id
    ).filter(
        (models.InternalMessage.receiver_email == user.email) | (models.InternalMessage.sender_id == user_id)
    ).first()
    
    if not msg: raise HTTPException(status_code=404, detail="Mesaj bulunamadı")
    msg.is_deleted = not msg.is_deleted
    db.commit()
    return {"is_deleted": msg.is_deleted}

@app.patch("/messages/spam/{message_id}")
async def toggle_message_spam(message_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    msg = db.query(models.InternalMessage).filter(
        models.InternalMessage.id == message_id
    ).filter(
        (models.InternalMessage.receiver_email == user.email) | (models.InternalMessage.sender_id == user_id)
    ).first()
    
    if not msg: raise HTTPException(status_code=404, detail="Mesaj bulunamadı")
    msg.is_spam = not msg.is_spam
    db.commit()
    return {"is_spam": msg.is_spam}

@app.patch("/messages/{message_id}/read")
async def mark_message_as_read(message_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    message = db.query(models.InternalMessage).filter(
        models.InternalMessage.id == message_id,
        models.InternalMessage.receiver_email == user.email
    ).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Mesaj bulunamadı")
    
    message.is_read = True
    db.commit()
    return {"status": "success", "message": "Mesaj okundu olarak işaretlendi"}

@app.get("/users/list")
async def get_users_list_simple(db: Session = Depends(get_db)):
    users = db.query(models.User).all()
    return [{"full_name": f"{u.first_name} {u.last_name}", "email": u.email} for u in users]


# =====================================================
# ANALYSIS ENDPOINTS
# =====================================================

# History List (Non-deleted)
@app.get("/analysis/history")
async def get_history(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    return db.query(models.Analysis).filter(
        models.Analysis.user_id == user_id, 
        models.Analysis.is_deleted == False
    ).order_by(models.Analysis.created_at.desc()).all()

# Trash (Soft Delete)
@app.delete("/analysis/{analysis_id}")
async def delete_analysis(analysis_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    analysis = db.query(models.Analysis).filter(
        models.Analysis.id == analysis_id, 
        models.Analysis.user_id == user_id
    ).first()
    
    if not analysis:
        raise HTTPException(status_code=404, detail="Analiz bulunamadı")

    analysis.is_deleted = True
    analysis.deleted_at = datetime.utcnow()
    db.commit()
    return {"message": "Çöp kutusuna taşındı"}

# Get Trash Bin
@app.get("/analysis/trash")
async def get_trash(days: int = 30, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    threshold_date = datetime.utcnow() - timedelta(days=days)
    
    # Clear expired items
    expired_items = db.query(models.Analysis).filter(
        models.Analysis.user_id == user_id,
        models.Analysis.is_deleted == True,
        models.Analysis.deleted_at <= threshold_date
    ).all()

    for item in expired_items:
        if item.file_path and os.path.exists(item.file_path):
            try:
                os.remove(item.file_path)
            except:
                pass
        db.delete(item)
    db.commit()

    return db.query(models.Analysis).filter(
        models.Analysis.user_id == user_id,
        models.Analysis.is_deleted == True
    ).order_by(models.Analysis.deleted_at.desc()).all()

# Restore Analysis
@app.post("/analysis/restore/{analysis_id}")
async def restore_analysis(analysis_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    analysis = db.query(models.Analysis).filter(
        models.Analysis.id == analysis_id, 
        models.Analysis.user_id == user_id,
        models.Analysis.is_deleted == True
    ).first()

    if not analysis:
        raise HTTPException(status_code=404, detail="Analiz bulunamadı")

    analysis.is_deleted = False
    analysis.deleted_at = None
    db.commit()
    return {"message": "Analiz geri yüklendi"}

# Permanent Delete (Manual)
@app.delete("/analysis/permanent/{analysis_id}")
async def permanent_delete(analysis_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    analysis = db.query(models.Analysis).filter(
        models.Analysis.id == analysis_id, 
        models.Analysis.user_id == user_id,
        models.Analysis.is_deleted == True
    ).first()

    if analysis:
        if analysis.file_path and os.path.exists(analysis.file_path):
            os.remove(analysis.file_path)
        db.delete(analysis)
        db.commit()
    return {"message": "Kalıcı olarak silindi"}

# Toggle Favorite
@app.patch("/analysis/favorite/{analysis_id}")
async def toggle_favorite(analysis_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    """Toggles the favorite status of an analysis record"""
    analysis = db.query(models.Analysis).filter(
        models.Analysis.id == analysis_id, 
        models.Analysis.user_id == user_id
    ).first()

    if not analysis:
        raise HTTPException(status_code=404, detail="Analiz bulunamadı")

    analysis.is_favorite = not analysis.is_favorite
    db.commit()
    db.refresh(analysis)
    return {"message": "Favori durumu güncellendi", "is_favorite": analysis.is_favorite}

# Get Favorites
@app.get("/analysis/favorites")
async def get_favorites(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    """Lists only favorited analysis records"""
    return db.query(models.Analysis).filter(
        models.Analysis.user_id == user_id, 
        models.Analysis.is_favorite == True,
        models.Analysis.is_deleted == False
    ).order_by(models.Analysis.created_at.desc()).all()

# =====================================================
# ADMIN ENDPOINTS
# =====================================================

@app.get("/admin/users")
async def get_all_users(admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Lists all registered users and their last analysis dates (Admin only)"""
    results = db.query(
        models.User,
        func.max(models.Analysis.created_at).label("last_analysis")
    ).outerjoin(models.Analysis).group_by(models.User.id).all()

    return [
        {
            "id": u.id,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "email": u.email,
            "role": u.role,
            "created_at": u.created_at,
            "last_analysis": last_analysis
        } for u, last_analysis in results
    ]

@app.get("/admin/stats")
async def get_admin_stats(admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Returns system-wide statistics"""
    total_analyses = db.query(func.count(models.Analysis.id)).scalar()
    
    # Top contributor
    top_user_query = db.query(
        models.User.first_name, 
        models.User.last_name, 
        func.count(models.Analysis.id).label("count")
    ).join(models.Analysis).group_by(models.User.id).order_by(func.count(models.Analysis.id).desc()).first()
    
    top_user = f"{top_user_query[0]} {top_user_query[1]} ({top_user_query[2]})" if top_user_query else "Henüz yok"

    # Monthly analysis stats for chart
    monthly_stats = db.query(
        func.to_char(models.Analysis.created_at, 'Mon').label('month'),
        func.count(models.Analysis.id).label('count')
    ).group_by('month').all()
    
    # Format data for frontend
    chart_data = [{"name": m, "analiz": c} for m, c in monthly_stats]

    return {
        "total_analyses": total_analyses,
        "top_user": top_user,
        "total_users": db.query(func.count(models.User.id)).scalar(),
        "chart_data": chart_data
    }

@app.patch("/admin/users/{user_id}/make-admin")
async def make_admin(user_id: int, admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Promotes a user to admin role"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    
    user.role = "admin"
    db.commit()
    return {"message": f"{user.first_name} {user.last_name} artık bir admin."}

@app.patch("/admin/users/{user_id}/demote")
async def demote_admin(user_id: int, admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Demotes an admin to user role"""
    current_admin_id = int(admin_data.get("sub"))
    
    # Kendi yetkisini kaldırmasını engelle
    if current_admin_id == user_id:
        raise HTTPException(status_code=400, detail="Kendi yöneticilik yetkinizi kaldıramazsınız!")

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    
    user.role = "user"
    db.commit()
    return {"message": "Kullanıcı yetkisi başarıyla kaldırıldı"}

@app.delete("/admin/users/{user_id}")
async def delete_user(user_id: int, admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Permanently deletes a user and their analyses from the system"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    
    # Delete associated analyses (good practice if no cascade delete)
    db.query(models.Analysis).filter(models.Analysis.user_id == user_id).delete()
    
    db.delete(user)
    db.commit()
    return {"message": f"{user.first_name} {user.last_name} sistemden silindi."}

@app.post("/admin/users")
async def admin_create_user(user: UserCreate, admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Admin functionality for creating a new user"""
    existing_user = db.query(models.User).filter(models.User.email == user.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Bu e-posta zaten kayıtlı")

    hashed_password = pwd_context.hash(user.password)
    new_user = models.User(
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email,
        password_hash=hashed_password,
        role="user"
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "Kullanıcı başarıyla oluşturuldu", "user_id": new_user.id}

@app.get("/admin/analyses")
async def get_all_analyses(admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Lists all analyses in the system (Admin only)"""
    results = db.query(models.Analysis, models.User).join(models.User).order_by(models.Analysis.created_at.desc()).all()
    
    return [
        {
            "id": a.id,
            "result": a.result,
            "confidence_score": a.confidence_score,
            "created_at": a.created_at,
            "file_path": a.file_path,
            "user_name": f"{u.first_name} {u.last_name}",
            "user_email": u.email,
            "faces_detected": a.faces_detected,
            "processing_time": a.processing_time
        } for a, u in results
    ]

# --- Sunucu Sağlık Yardımcı Fonksiyonu ---
def get_dir_size(path='uploads'):
    total_size = 0
    try:
        if not os.path.exists(path):
            return 0
        for dirpath, dirnames, filenames in os.walk(path):
            for f in filenames:
                fp = os.path.join(dirpath, f)
                total_size += os.path.getsize(fp)
    except:
        pass
    return total_size

@app.get("/admin/server-health")
async def get_server_health(admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Returns detailed server health metrics (Admin only)"""
    cpu_usage = psutil.cpu_percent(interval=None) # Anlık veri
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage('/')
    
    uptime_seconds = int(time.time() - start_time)
    
    # Model kontrolü
    ai_status = "ONLINE" if detector else "OFFLINE"
    
    # DB kontrolü
    db_status = "ONLINE"
    try:
        db.execute("SELECT 1")
    except:
        db_status = "OFFLINE"
        
    uploads_size = get_dir_size()
    
    return {
        "cpu": cpu_usage,
        "ram": memory.percent,
        "disk": disk.percent,
        "disk_free_gb": round(disk.free / (1024**3), 2),
        "uptime_seconds": uptime_seconds,
        "ai_status": ai_status,
        "db_status": db_status,
        "api_status": "ONLINE",
        "uploads_size_bytes": uploads_size
    }

# =====================================================
# IMAGE ANALYSIS
# =====================================================
@app.post("/analyze/image")
async def analyze_image(file: UploadFile = File(...), user_id: int = Depends(get_current_user_id)):
    start_time = time.time() 
    contents = await file.read()
    np_arr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    faces = detector.detect_faces(rgb_img)
    face_count = len(faces) 
    results = []
    for face in faces:
        x, y, w, h = face['box']
        face_img = rgb_img[max(0,y):y+h, max(0,x):x+w]
        face_pil = Image.fromarray(face_img)
        prob = predict_face(face_pil)
        results.append(prob)
    if not results:
        return JSONResponse({"status": "No face detected"})
    avg_score = float(np.mean(results))
    label = "REAL" if avg_score > 0.6 else "FAKE" if avg_score < 0.4 else "SUSPICIOUS"
    proc_time = round(time.time() - start_time, 2) 
    file_path = f"uploads/{file.filename}"
    with open(file_path, "wb") as f:
        f.write(contents)
    db_record = save_analysis(
        user_id=user_id,
        file_path=file_path,
        result=label,
        confidence=avg_score,
        heatmap_path="",
        processing_time=proc_time,
        faces_detected=face_count,
        model_version="DeepGuard AI v1.0.0"
    )
    return {
        "id": db_record.id, 
        "average_score": avg_score, 
        "prediction": label, 
        "processing_time": proc_time, 
        "faces_detected": face_count, 
        "file_path": file_path
    }

# =====================================================
# VIDEO ANALYSIS
# =====================================================
@app.post("/analyze/video")
async def analyze_video(file: UploadFile = File(...), user_id: int = Depends(get_current_user_id)):
    start_time = time.time() 
    suffix = os.path.splitext(file.filename)[1]
    final_file_path = f"uploads/{file.filename}"
    file_content = await file.read()
    with open(final_file_path, "wb") as f:
        f.write(file_content)
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp.write(file_content)
        tmp_path = tmp.name
    cap = cv2.VideoCapture(tmp_path)
    predictions = []
    max_faces = 0 
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret: break
        if cap.get(cv2.CAP_PROP_POS_FRAMES) % 10 != 0: continue
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        faces = detector.detect_faces(rgb_frame)
        if len(faces) > max_faces: max_faces = len(faces)
        for face in faces:
            x, y, w, h = face['box']
            face_img = rgb_frame[max(0,y):y+h, max(0,x):x+w]
            predictions.append(predict_face(Image.fromarray(face_img)))
    cap.release()
    os.remove(tmp_path)
    if not predictions:
        return JSONResponse({"status": "No face detected"})
    avg_score = float(np.mean(predictions))
    label = "REAL" if avg_score > 0.6 else "FAKE" if avg_score < 0.4 else "SUSPICIOUS"
    proc_time = round(time.time() - start_time, 2) 
    db_record = save_analysis(
        user_id=user_id,
        file_path=final_file_path,
        result=label,
        confidence=avg_score,
        heatmap_path="",
        processing_time=proc_time,
        faces_detected=max_faces,
        model_version="DeepGuard AI v1.0.0"
    )
    return {
        "id": db_record.id, 
        "average_score": avg_score, 
        "prediction": label, 
        "processing_time": proc_time, 
        "faces_detected": max_faces, 
        "file_path": final_file_path
    }
