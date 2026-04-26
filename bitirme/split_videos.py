import os
import shutil
import random

random.seed(42)

source_fake = "dataset/Deepfakes"
source_real = "dataset/original"

output_base = "dataset_split"

splits = ["train", "val", "test"]
ratios = [0.7, 0.15, 0.15]

def split_and_copy(files, label):
    random.shuffle(files)

    total = len(files)
    train_end = int(ratios[0] * total)
    val_end = train_end + int(ratios[1] * total)

    split_data = {
        "train": files[:train_end],
        "val": files[train_end:val_end],
        "test": files[val_end:]
    }

    for split in splits:
        for file in split_data[split]:
            src = os.path.join(source_fake if label=="fake" else source_real, file)
            dst = os.path.join(output_base, split, label, file)

            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy(src, dst)

# fake
fake_videos = os.listdir(source_fake)
split_and_copy(fake_videos, "fake")

# real
real_videos = os.listdir(source_real)
split_and_copy(real_videos, "real")

print("Video split tamamlandı ✅")