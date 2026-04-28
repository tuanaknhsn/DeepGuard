from fastapi import FastAPI, File, UploadFile, Depends, HTTPException 
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

import cv2
import numpy as np
from PIL import Image
import tempfile
import os
import time 

from database import engine, SessionLocal
import models

from model_utils import detector, predict_face, save_analysis
from auth import router as auth_router, get_current_user_id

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
origins = ["*"] 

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

# =====================================================
# ANALYSIS ENDPOINTS
# =====================================================

# 1. GEÇMİŞ LİSTESİ (Silinmemişler)
@app.get("/analysis/history")
async def get_history(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    return db.query(models.Analysis).filter(
        models.Analysis.user_id == user_id, 
        models.Analysis.is_deleted == False
    ).order_by(models.Analysis.created_at.desc()).all()

# 2. ÇÖPE AT (Soft Delete)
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

# 3. ÇÖP KUTUSUNU GETİR
@app.get("/analysis/recently-deleted")
async def get_recently_deleted(user_id: int = Depends(get_current_user_id), db: Session = Depends(get_db)):
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    expired_items = db.query(models.Analysis).filter(
        models.Analysis.is_deleted == True,
        models.Analysis.deleted_at <= thirty_days_ago
    ).all()

    for item in expired_items:
        if item.file_path and os.path.exists(item.file_path):
            os.remove(item.file_path)
        db.delete(item)
    db.commit()

    return db.query(models.Analysis).filter(
        models.Analysis.user_id == user_id,
        models.Analysis.is_deleted == True
    ).order_by(models.Analysis.deleted_at.desc()).all()

# 4. GERİ YÜKLE (Restore)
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

# 5. KALICI SİL (Manuel)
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
    return {"message": "Kalıcı olarak silindi."}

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
