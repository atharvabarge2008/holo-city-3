"""
Download MobileNetV2 ONNX model for HOLO-CITY AI engine.

Model: MobileNetV2 (ONNX Model Zoo, Apache-2.0)
Size: ~14 MB
Requires: Python ≤ 3.13 (onnxruntime not yet on 3.15)

Usage:
    python ml_models/download_model.py
"""

import urllib.request
import json
import os
import sys
from pathlib import Path

MODEL_DIR = Path(__file__).parent
MODEL_PATH = MODEL_DIR / "mobilenetv2.onnx"
LABELS_PATH = MODEL_DIR / "imagenet_labels.json"

# ONNX Model Zoo — MobileNetV2
MODEL_URL = "https://github.com/onnx/models/raw/main/validated/vision/classification/mobilenet/model/mobilenetv2-7.onnx"

# ImageNet 1000 class labels (abbreviated — replace with full list for production)
SAMPLE_LABELS_URL = "https://raw.githubusercontent.com/anishathalye/imagenet-simple-labels/master/imagenet-simple-labels.json"


def download(url: str, path: Path, label: str):
    print(f"Downloading {label}...")
    try:
        urllib.request.urlretrieve(url, str(path), reporthook=lambda b, bs, t: print(f"\r  {min(100, int(b*bs/t*100))}%", end=""))
        print(f"\n  Saved to {path}")
        return True
    except Exception as e:
        print(f"\n  Failed: {e}")
        return False


if __name__ == "__main__":
    print("HOLO-CITY 3.0 — Model Downloader")
    print(f"Python version: {sys.version}")
    print()

    if sys.version_info >= (3, 14):
        print("WARNING: ONNX Runtime does not yet support Python 3.14+.")
        print("The mathematical fallback will be used automatically.")
        print("To use full AI inference, run with Python 3.11 or 3.12.")
        print()

    os.makedirs(MODEL_DIR, exist_ok=True)

    if not MODEL_PATH.exists():
        ok = download(MODEL_URL, MODEL_PATH, "MobileNetV2 ONNX model (~14MB)")
        if ok:
            print("Model ready.")
    else:
        print(f"Model already exists: {MODEL_PATH}")

    if not LABELS_PATH.exists():
        ok = download(SAMPLE_LABELS_URL, LABELS_PATH, "ImageNet labels")
        if not ok:
            # Create minimal labels as fallback
            labels = [f"class_{i}" for i in range(1000)]
            with open(LABELS_PATH, "w") as f:
                json.dump(labels, f)
            print("Created placeholder labels.")
    else:
        print(f"Labels already exist: {LABELS_PATH}")

    print("\nDone. Restart the backend to load the model.")
