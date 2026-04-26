# train_model.py (Yeni Versiyon)
from torchvision import transforms, datasets, models
from torch.utils.data import DataLoader
import torch
import torch.nn as nn
import os

# ======================
# 1️⃣ TRANSFORM (Data Augmentation)
# ======================
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(),  # hafif augmentation
    transforms.ToTensor(),
])

# ======================
# 2️⃣ DATASET (processed_faces klasörüne göre)
# ======================
base_dir = "processed_faces"

train_dataset = datasets.ImageFolder(os.path.join(base_dir, "train"), transform=transform)
val_dataset   = datasets.ImageFolder(os.path.join(base_dir, "val"), transform=transform)
test_dataset  = datasets.ImageFolder(os.path.join(base_dir, "test"), transform=transform)

train_loader = DataLoader(train_dataset, batch_size=8, shuffle=True)
val_loader   = DataLoader(val_dataset, batch_size=8)
test_loader  = DataLoader(test_dataset, batch_size=8)

print(f"Train: {len(train_dataset)} images")
print(f"Validation: {len(val_dataset)} images")
print(f"Test: {len(test_dataset)} images")

# ======================
# 3️⃣ MODEL
# ======================
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("Device:", device)

model = models.efficientnet_b0(pretrained=True)
num_features = model.classifier[1].in_features
model.classifier[1] = nn.Linear(num_features, 1)
model = model.to(device)

criterion = nn.BCEWithLogitsLoss()

# ======================
# 🔵 AŞAMA 1 - FREEZE (2 epoch)
# ======================
for param in model.features.parameters():
    param.requires_grad = False

optimizer = torch.optim.Adam(model.parameters(), lr=0.001)

print("Aşama 1 Başladı")

for epoch in range(2):
    model.train()
    total_loss = 0

    for images, labels in train_loader:
        images = images.to(device)
        labels = labels.float().unsqueeze(1).to(device)

        optimizer.zero_grad()
        outputs = model(images)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()

        total_loss += loss.item()

    print(f"Epoch {epoch+1}/2 Loss: {total_loss/len(train_loader):.4f}")

# ======================
# 🔴 AŞAMA 2 - FINE-TUNE (4 epoch)
# ======================
for param in model.parameters():
    param.requires_grad = True

optimizer = torch.optim.Adam(model.parameters(), lr=0.00001)

print("Aşama 2 Başladı")

for epoch in range(4):
    model.train()
    total_loss = 0

    for images, labels in train_loader:
        images = images.to(device)
        labels = labels.float().unsqueeze(1).to(device)

        optimizer.zero_grad()
        outputs = model(images)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()

        total_loss += loss.item()

    print(f"Epoch {epoch+1}/4 Loss: {total_loss/len(train_loader):.4f}")

# ======================
# 💾 MODEL KAYDET
# ======================
torch.save(model.state_dict(), "deepfake_model.pth")
print("Model kaydedildi ✅")