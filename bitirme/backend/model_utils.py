import torch
from torchvision import models, transforms
from mtcnn import MTCNN
from PIL import Image
import numpy as np
import os
from database import SessionLocal
from models import Analysis

# ----------------------------
# 1️⃣ Cihaz Ayarı
# ----------------------------
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ----------------------------
# 2️⃣ Model Yükleme
# ----------------------------
BASE_DIR = os.path.dirname(__file__)
MODEL_PATH = os.path.join(BASE_DIR, "deepfake_model.pth")

model = models.efficientnet_b0(pretrained=False)
num_features = model.classifier[1].in_features
model.classifier[1] = torch.nn.Linear(num_features, 1)

# Modeli yükle
model.load_state_dict(torch.load(MODEL_PATH, map_location=device))
model = model.to(device)
model.eval()

# ----------------------------
# 3️⃣ Görsel Dönüştürme
# ----------------------------
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
])

# ----------------------------
# 4️⃣ Yüz Tespiti (MTCNN)
# ----------------------------
detector = MTCNN()

# ----------------------------
# 5️⃣ Tahmin Fonksiyonu
# ----------------------------
def predict_face(face_img):
    face_tensor = transform(face_img).unsqueeze(0).to(device)
    with torch.no_grad():
        output = model(face_tensor)
        prob = torch.sigmoid(output).item()
    return prob

# ----------------------------
# 6️⃣ Kayıt Fonksiyonu (ID Geri Döndürecek Şekilde Güncellendi)
# ----------------------------
def save_analysis(user_id, file_path, result, confidence, heatmap_path, processing_time, faces_detected, model_version):
    db = SessionLocal()

    analysis = Analysis(
        user_id=user_id,
        file_path=file_path,
        result=result,
        confidence_score=confidence,
        heatmap_path=heatmap_path,
        processing_time=processing_time,
        faces_detected=faces_detected,
        model_version=model_version
    )

    db.add(analysis)
    db.commit()
    
    # Veritabanından yeni oluşturulan ID'yi ve diğer otomatik alanları çekmek için refresh yapılır
    db.refresh(analysis) 
    
    db.close()

    # Kaydedilen objeyi geri döndürüyoruz (main.py içinden analysis.id ye erişebilmek için)
    return analysis