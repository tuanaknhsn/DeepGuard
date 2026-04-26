import cv2 
import torch
import torch.nn as nn
from torchvision import transforms, models
from mtcnn import MTCNN
import numpy as np
from tkinter import Tk
from tkinter.filedialog import askopenfilename
import os

# =====================
# 📂 DOSYA SEÇİM PENCERESİ
# =====================

Tk().withdraw()
video_path = askopenfilename(
    title="Test etmek istediğin videoyu seç",
    filetypes=[("Video Files", "*.mp4 *.avi *.mov")]
)

if not video_path:
    print("Video seçilmedi.")
    exit()

print("\nSeçilen video:", video_path)

# ✅ GÜNCELLENMİŞ ETİKET BELİRLEME
if "fake" in video_path.lower() or "deepfake" in video_path.lower():
    gercek_etiket = "SAHTE"
elif "real" in video_path.lower() or "original" in video_path.lower():
    gercek_etiket = "GERÇEK"
else:
    gercek_etiket = "Bilinmiyor"

# =====================
# 🤖 MODEL YÜKLE
# =====================

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

model = models.efficientnet_b0(pretrained=False)
num_features = model.classifier[1].in_features
model.classifier[1] = nn.Linear(num_features, 1)

model.load_state_dict(torch.load("deepfake_model.pth", map_location=device))
model = model.to(device)
model.eval()

# =====================
# 🔄 TRANSFORM
# =====================

transform = transforms.Compose([
    transforms.ToPILImage(),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
])

# =====================
# 🙂 YÜZ TESPİT
# =====================

detector = MTCNN()
cap = cv2.VideoCapture(video_path)

predictions = []
frame_count = 0

while cap.isOpened():
    ret, frame = cap.read()
    if not ret:
        break

    frame_count += 1

    if frame_count % 10 != 0:
        continue

    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    faces = detector.detect_faces(rgb_frame)

    for face in faces:
        x, y, w, h = face['box']
        x = max(0, x)
        y = max(0, y)

        face_img = rgb_frame[y:y+h, x:x+w]

        try:
            face_tensor = transform(face_img).unsqueeze(0).to(device)

            with torch.no_grad():
                output = model(face_tensor)
                prob = torch.sigmoid(output).item()

            predictions.append(prob)

        except:
            continue

cap.release()

# =====================
# 📊 SONUÇ
# =====================

if len(predictions) == 0:
    print("\nYüz bulunamadı.")
else:
    avg_score = np.mean(predictions)

    print("\nOrtalama Gerçek Olasılığı:", round(avg_score, 4))

    if avg_score > 0.6:
        tahmin = "GERÇEK"
    elif avg_score < 0.4:
        tahmin = "SAHTE"
    else:
        tahmin = "ŞÜPHELİ"

    print("Model Tahmini:", tahmin)
    print("Gerçek Etiket:", gercek_etiket)

    if tahmin == gercek_etiket:
        print("SONUÇ: DOĞRU TAHMİN ✅")
    else:
        print("SONUÇ: YANLIŞ TAHMİN ❌")