# evaluate_model.py (FULL - Confusion Matrix + Metrics)
from torchvision import transforms, datasets, models
from torch.utils.data import DataLoader
import torch
import torch.nn as nn
import os

# 🔥 YENİ EKLENENLER
from sklearn.metrics import confusion_matrix, classification_report

# ======================
# 1️⃣ TRANSFORM
# ======================
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
])

# ======================
# 2️⃣ TEST DATASET
# ======================
base_dir = "processed_faces"
test_dataset = datasets.ImageFolder(os.path.join(base_dir, "test"), transform=transform)
test_loader = DataLoader(test_dataset, batch_size=8)

print(f"Test dataset size: {len(test_dataset)} images")

# ======================
# 3️⃣ DEVICE
# ======================
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("Device:", device)

# ======================
# 4️⃣ MODEL
# ======================
model = models.efficientnet_b0(pretrained=False)
num_features = model.classifier[1].in_features
model.classifier[1] = nn.Linear(num_features, 1)

model.load_state_dict(torch.load("deepfake_model.pth", map_location=device))
model = model.to(device)
model.eval()

# ======================
# 5️⃣ TEST + METRICS
# ======================
correct = 0
total = 0

# 🔥 yeni listeler
all_preds = []
all_labels = []

with torch.no_grad():
    for images, labels in test_loader:
        images = images.to(device)
        labels = labels.to(device)

        outputs = model(images)
        predictions = torch.sigmoid(outputs)
        predicted = (predictions > 0.5).int()

        # accuracy için
        correct += (predicted.squeeze() == labels).sum().item()
        total += labels.size(0)

        # 🔥 metrics için kaydet
        all_preds.extend(predicted.squeeze().cpu().numpy())
        all_labels.extend(labels.cpu().numpy())

# ======================
# 📊 ACCURACY
# ======================
accuracy = 100 * correct / total
print(f"\nTest Accuracy: %{accuracy:.2f}")

# ======================
# 📊 CONFUSION MATRIX
# ======================
cm = confusion_matrix(all_labels, all_preds)
print("\nConfusion Matrix:")
print(cm)

# ======================
# 📊 CLASSIFICATION REPORT
# ======================
print("\nClassification Report:")
print(classification_report(all_labels, all_preds, target_names=["FAKE", "REAL"]))