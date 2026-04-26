import cv2
import os

splits = ["train", "val", "test"]
labels = ["real", "fake"]

def extract(video_path, output_folder):
    cap = cv2.VideoCapture(video_path)
    count = 0
    saved = 0

    name = os.path.splitext(os.path.basename(video_path))[0]

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        if count % 10 == 0:
            filename = f"{name}_{saved}.jpg"
            cv2.imwrite(os.path.join(output_folder, filename), frame)
            saved += 1

        count += 1

    cap.release()

for split in splits:
    for label in labels:
        input_dir = f"dataset_split/{split}/{label}"
        output_dir = f"processed_frames/{split}/{label}"

        os.makedirs(output_dir, exist_ok=True)

        for video in os.listdir(input_dir):
            path = os.path.join(input_dir, video)
            extract(path, output_dir)

print("Frame extraction tamamlandı ✅")