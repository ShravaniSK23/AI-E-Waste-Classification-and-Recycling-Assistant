# AI E-Waste Classification & Recycling Assistant — Backend

Modular FastAPI backend for electronic waste image validation, pretrained MobileNetV2 classification via ONNX Runtime, structured recycling/safety guidance, and optional LLM assistant integration.

## Model Overview & Provenance

- **Selected Model:** `mobilenet_v2_ewaste_v1` (`MobileNetV2_Transfer_Student2`)
- **Upstream Source:** [`ansh-bajaj1/Smart-E-Waste-Classification-and-Recycling-Assistant`](https://github.com/ansh-bajaj1/Smart-E-Waste-Classification-and-Recycling-Assistant) (commit `8b775cfa3a02898279d6d21f5104d49fee86aa79`)
- **Production Runtime Artifact:** `models/mobilenet_v2.onnx` (~8.96 MB, exported losslessly from `models/mobilenet_v2.keras` via `scripts/convert_keras_to_onnx.py` so CPU inference runs cleanly on Windows via `onnxruntime` without TensorFlow DLL dependencies)
- **Supported Model Classes (4):**
  - `mobile_phone`
  - `charger_cable`
  - `earphones`
  - `circuit_board`
- **Preprocessing:** EXIF orientation normalization → RGB conversion → resize to `96×96` → `float32` tensor `(1, 96, 96, 3)` in `[0, 255]` (`preprocess_input` scaling to `[-1, 1]` is embedded inside the exported model graph).
- **Documented Limitations:** The upstream model was trained on 640 synthetic 96×96 Pillow-generated images (`100.0%` on the 96-image synthetic test split) and does not represent real-world robustness on physical photographs. Low-confidence inputs below `CNN_CONFIDENCE_THRESHOLD` (`0.60` default) are rejected heuristically as `"unknown"` rather than via a dedicated out-of-distribution detector. The upstream repository declares no `LICENSE` file (`license: null`). See [models/ATTRIBUTION.md](models/ATTRIBUTION.md).

## Project Structure

```text
AI-E-Waste-Classification-and-Recycling-Assistant/
├── app/
│   ├── main.py                      # FastAPI app, startup model warmup, CORS, error handlers
│   ├── config.py                    # Environment-based configuration
│   ├── routes/
│   │   ├── health.py                # GET /api/health
│   │   ├── classification.py        # POST /api/classify
│   │   ├── recycling.py             # GET /api/recycling/{category}
│   │   └── assistant.py             # POST /api/assistant
│   ├── services/
│   │   ├── classifier_service.py    # Thread-safe ONNX MobileNetV2 inference & thresholding
│   │   ├── llm_service.py           # Optional LLM assistant interface
│   │   └── recycling_service.py     # JSON recycling guidance reader & alias mapping
│   ├── schemas/
│   │   ├── classification.py        # Health, metadata, prediction schemas
│   │   └── recycling.py             # Recycling guidance & assistant schemas
│   ├── data/
│   │   └── recycling_guidance.json  # Category recycling, disposal, and safety guidance
│   └── utils/
│       ├── errors.py                # Custom domain exceptions
│       └── image_validator.py       # Size, extension/MIME, format, dimension, pixel checks
├── models/
│   ├── ATTRIBUTION.md               # Upstream provenance, licensing, and limitations
│   └── mobilenet_v2.onnx            # Exported ONNX artifact (gitignored; generated via script)
├── scripts/
│   ├── convert_keras_to_onnx.py     # Lossless .keras -> .onnx converter (no TensorFlow needed)
│   └── fetch_model.py               # Downloads upstream .keras checkpoint and exports .onnx
├── tests/
│   ├── conftest.py
│   ├── test_api.py
│   └── test_classifier.py
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Setup & Installation (Windows PowerShell)

1. **Create and activate a Python 3.11 virtual environment:**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

2. **Install dependencies:**

```powershell
python -m pip install -r requirements.txt
```

3. **Fetch and export the pretrained model artifact** (if `models/mobilenet_v2.onnx` is not already present):

```powershell
python scripts\fetch_model.py
```

4. **Configure environment variables (optional):**

```powershell
Copy-Item .env.example .env
```

Default values already enable `models/mobilenet_v2.onnx` with `CNN_CONFIDENCE_THRESHOLD=0.60`.

## Running the Backend Server (Windows PowerShell)

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Interactive OpenAPI documentation is available at `http://127.0.0.1:8000/docs`.

> **Note:** This repository contains the FastAPI backend only; no frontend directory is present in the workspace.

## API Endpoints

- **`GET /api/health`** — Returns backend status and readiness for `cnn` and `llm` integrations.
- **`POST /api/classify`** — Accepts multipart image upload (`file`: JPEG, JPG, PNG, WEBP). Validates the image, runs MobileNetV2 ONNX inference, applies heuristic confidence thresholding (`CNN_CONFIDENCE_THRESHOLD`), and attaches matching `recycling_guidance` when confident (omitted when `"unknown"`). Returns top-3 predictions, `model_id`, and `inference_time_ms`.
- **`GET /api/recycling/{category}`** — Retrieves recycling, disposal, safety, hazardous-material, and environmental impact guidance for `mobile_phone`, `charger_cable`, `earphones`, `circuit_board`, `battery`, and legacy aliases (`smartphone`, `cable_and_charger`).
- **`POST /api/assistant`** — Optional LLM assistant endpoint (returns HTTP 503 unless `LLM_ENABLED=true` and provider credentials are configured).

## Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `CNN_MODEL_ENABLED` | `true` | Enables or disables image classification |
| `CNN_MODEL_PATH` | `models/mobilenet_v2.onnx` | Path to `.onnx` model file |
| `CNN_MODEL_ID` | `mobilenet_v2_ewaste_v1` | Identifier returned in API responses |
| `CNN_CONFIDENCE_THRESHOLD` | `0.60` | Minimum probability for confident classification |
| `MAX_UPLOAD_SIZE_BYTES` | `5242880` | Max upload size (5 MB) |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Allowed CORS origins |
| `LLM_ENABLED` | `false` | Optional LLM integration toggle |

## Running Tests

```powershell
.\.venv\Scripts\python.exe -m pytest -v
```
