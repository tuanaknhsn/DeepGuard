from fastapi import FastAPI, File, UploadFile, Depends, HTTPException 
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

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