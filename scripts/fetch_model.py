"""Fetch the reference MobileNetV2 Keras model and export it to ONNX."""

from pathlib import Path
import urllib.request

from convert_keras_to_onnx import convert_mobilenet_keras_to_onnx

MODEL_URL = (
    "https://raw.githubusercontent.com/ansh-bajaj1/"
    "Smart-E-Waste-Classification-and-Recycling-Assistant/"
    "8b775cfa3a02898279d6d21f5104d49fee86aa79/models/mobilenet_v2.keras"
)
MODELS_DIR = Path(__file__).resolve().parent.parent / "models"
KERAS_PATH = MODELS_DIR / "mobilenet_v2.keras"
ONNX_PATH = MODELS_DIR / "mobilenet_v2.onnx"


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    if not KERAS_PATH.exists() or KERAS_PATH.stat().st_size == 0:
        print(f"Downloading model from {MODEL_URL}...")
        urllib.request.urlretrieve(MODEL_URL, KERAS_PATH)
        print(f"Saved Keras checkpoint to {KERAS_PATH} ({KERAS_PATH.stat().st_size} bytes).")
    else:
        print(f"Keras checkpoint already present at {KERAS_PATH} ({KERAS_PATH.stat().st_size} bytes).")

    out = convert_mobilenet_keras_to_onnx(keras_path=KERAS_PATH, onnx_path=ONNX_PATH)
    print(f"Exported ONNX runtime artifact to {out} ({out.stat().st_size} bytes).")


if __name__ == "__main__":
    main()
