# Model Provenance and Attribution

## Integrated Model

- **Production Artifact:** `models/mobilenet_v2.onnx` (~8.96 MB / 9,397,419 bytes, ONNX opset 17)
- **Source Checkpoint:** `models/mobilenet_v2.keras` (~10.13 MB / 10,618,610 bytes, Keras `3.15.1`, 2,340,228 parameters)
- **Model Identifier:** `mobilenet_v2_ewaste_v1` (`MobileNetV2_Transfer_Student2`)
- **Inference Runtime:** ONNX Runtime (`onnxruntime` CPUExecutionProvider, optional CUDA/DirectML if available)
- **Conversion:** Converted losslessly from the upstream `.keras` archive (`config.json` + `model.weights.h5`) via `scripts/convert_keras_to_onnx.py` (verified 96/96 = 100.00% match against the reference test split).
- **Input Shape:** `(batch, 96, 96, 3)` RGB `float32` in `[0, 255]` (the model graph embeds `preprocess_input` scaling to `[-1, 1]`)
- **Supported Classes (4):**
  1. `mobile_phone`
  2. `charger_cable`
  3. `earphones`
  4. `circuit_board`

## Upstream Source

- **Repository:** https://github.com/ansh-bajaj1/Smart-E-Waste-Classification-and-Recycling-Assistant
- **Author:** `ansh-bajaj1` (ReBoot AI)
- **Commit:** `8b775cfa3a02898279d6d21f5104d49fee86aa79`
- **Upstream License:** None declared (`LICENSE` file absent in upstream repository; GitHub metadata reports `license: null`). Verify licensing terms with the upstream author before commercial or public redistribution.

## Documented Limitations

- Trained on 640 synthetic 96×96 Pillow-generated geometric images (`generate_dataset.py`: 112 train, 24 val, 24 test per class).
- Upstream `README.md` reports `100.0%` accuracy on the 96 synthetic test images (`results/metrics.json`), while explicitly noting that synthetic test accuracy demonstrates pipeline correctness rather than real-world field reliability on physical photographs.
- Only the 4 listed e-waste categories are supported; other items are handled via heuristic confidence thresholding (`CNN_CONFIDENCE_THRESHOLD`).
