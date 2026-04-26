import cv2
import os

splits = ["train", "val", "test"]
labels = ["real", "fake"]

face_cascade = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

def process(input_folder, output_folder):
    for img in os.listdir(input_folder):
        path = os.path.join(input_folder, img)
        image = cv2.imread(path)

        if image is None:
            continue

        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)

        for i, (x, y, w, h) in enumerate(faces):
            face = image[y:y+h, x:x+w]
            name = f"{os.path.splitext(img)[0]}_{i}.jpg"
            cv2.imwrite(os.path.join(output_folder, name), face)

for split in splits:
    for label in labels:
        input_dir = f"processed_frames/{split}/{label}"
        output_dir = f"processed_faces/{split}/{label}"

        os.makedirs(output_dir, exist_ok=True)
        process(input_dir, output_dir)

print("Face extraction tamamlandı ✅")