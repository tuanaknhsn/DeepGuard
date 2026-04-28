from fastapi import FastAPI, File, UploadFile, Depends, HTTPException 
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import func

import cv2
import numpy as np
from PIL import Image
import tempfile
import os
import time 

from database import engine, SessionLocal
import models

from model_utils import detector, predict_face, save_analysis
from auth import router as auth_router, get_current_user_id, admin_required, UserCreate, pwd_context

# --------------------
# DB INIT
# --------------------
models.Base.metadata.create_all(bind=engine)

# --------------------
# APP INIT
# --------------------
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
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins, # Liste buraya eklendi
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

# =====================================================
# ANALYSIS HISTORY
# =====================================================

@app.get("/analysis/history")
async def get_history(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    return db.query(models.Analysis).filter(models.Analysis.user_id == user_id).order_by(models.Analysis.created_at.desc()).all()

# =====================================================
# DELETE ANALYSIS
# =====================================================
@app.delete("/analysis/{analysis_id}")
async def delete_analysis(analysis_id: int, user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    analysis = db.query(models.Analysis).filter(models.Analysis.id == analysis_id, models.Analysis.user_id == user_id).first()
    
    if not analysis:
        raise HTTPException(status_code=404, detail="Analiz bulunamadı veya yetkiniz yok.")

    db.delete(analysis)
    db.commit()
    
    return {"message": "Analiz başarıyla silindi."}

# =====================================================
# ADMIN ENDPOINTS
# =====================================================

@app.get("/admin/users")
async def get_all_users(admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Tüm kayıtlı kullanıcıları ve son analiz tarihlerini listeler (Sadece Admin)"""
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
    """Sistem genelindeki istatistikleri döndürür"""
    total_analyses = db.query(func.count(models.Analysis.id)).scalar()
    
    # En çok analiz yapan kişi
    top_user_query = db.query(
        models.User.first_name, 
        models.User.last_name, 
        func.count(models.Analysis.id).label("count")
    ).join(models.Analysis).group_by(models.User.id).order_by(func.count(models.Analysis.id).desc()).first()
    
    top_user = f"{top_user_query[0]} {top_user_query[1]} ({top_user_query[2]})" if top_user_query else "Henüz yok"

    # Grafik verisi: Aylık analiz sayıları
    monthly_stats = db.query(
        func.to_char(models.Analysis.created_at, 'Mon').label('month'),
        func.count(models.Analysis.id).label('count')
    ).group_by('month').all()
    
    # Veriyi frontend için uygun formata getiriyoruz
    chart_data = [{"name": m, "analiz": c} for m, c in monthly_stats]

    return {
        "total_analyses": total_analyses,
        "top_user": top_user,
        "total_users": db.query(func.count(models.User.id)).scalar(),
        "chart_data": chart_data
    }

@app.patch("/admin/users/{user_id}/make-admin")
async def make_admin(user_id: int, admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Belirtilen kullanıcıyı admin yapar"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    
    user.role = "admin"
    db.commit()
    return {"message": f"{user.first_name} {user.last_name} artık bir admin."}

@app.delete("/admin/users/{user_id}")
async def delete_user(user_id: int, admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Belirtilen kullanıcıyı ve ona ait analizleri sistemden tamamen siler"""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    
    # Kullanıcıya bağlı analizleri de silmek iyi bir pratiktir (cascade silme yoksa)
    db.query(models.Analysis).filter(models.Analysis.user_id == user_id).delete()
    
    db.delete(user)
    db.commit()
    return {"message": f"{user.first_name} {user.last_name} sistemden silindi."}

@app.post("/admin/users")
async def admin_create_user(user: UserCreate, admin_data: dict = Depends(admin_required), db: Session = Depends(get_db)):
    """Admin tarafından yeni kullanıcı oluşturma"""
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
    """Sistemdeki tüm analizleri listeler (Sadece Admin)"""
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

    # --- DEĞİŞİKLİK: Dönen objeyi (db_record) alıyoruz ---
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

    # --- DEĞİŞİKLİK: Return içerisine db_record.id eklendi ---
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

    # --- DEĞİŞİKLİK: Dönen objeyi (db_record) alıyoruz ---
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

    # --- DEĞİŞİKLİK: Return içerisine db_record.id eklendi ---
    return {
        "id": db_record.id, 
        "average_score": avg_score, 
        "prediction": label, 
        "processing_time": proc_time, 
        "faces_detected": max_faces, 
        "file_path": final_file_path
    }

    #tuanaa