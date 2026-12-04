# AI E-Waste Classification & Recycling Assistant — Backend

Lightweight, modular FastAPI backend for e-waste image validation, recycling guidance retrieval, and future CNN + optional LLM integration.

> **Current Scope:** Backend API foundation only. No ML models are trained or loaded, no Kaggle dataset is downloaded, and no external LLM API calls are made at this stage.

## Project Structure

```text
backend/
├── app/
│   ├── main.py                  # FastAPI app, CORS, centralized error handlers
│   ├── config.py                # Environment-based configuration
│   ├── routes/
│   │   ├── health.py            # GET /api/health
│   │   ├── classification.py    # POST /api/classify
│   │   ├── recycling.py         # GET /api/recycling/{category}
│   │   └── assistant.py         # POST /api/assistant
│   ├── services/
│   │   ├── classifier_service.py # Independent CNN service interface
│   │   ├── llm_service.py       # Independent optional LLM service interface
│   │   └── recycling_service.py # JSON recycling guidance reader
│   ├── schemas/
│   │   ├── classification.py    # Health, image metadata, classification schemas
│   │   └── recycling.py         # Recycling guidance & assistant schemas
│   ├── data/
│   │   └── recycling_guidance.json # Illustrative sample entries (verify before deployment)
│   └── utils/
│       ├── errors.py            # Custom domain exception classes
│       └── image_validator.py   # Image type, size, format, dimension, readability checks
├── tests/
│   ├── conftest.py
│   └── test_api.py
├── requirements.txt
├── .env.example
└── README.md
```

## Setup & Installation

From the `backend/` directory:

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file from the example template if you want custom settings:

```bash
copy .env.example .env   # Windows
# cp .env.example .env   # Linux/macOS
```

## Running the Server

From the `backend/` directory:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Interactive OpenAPI docs will be available at `http://127.0.0.1:8000/docs`.

## API Endpoints

- **`GET /api/health`**  
  Returns backend health status and reports whether the CNN classifier and optional LLM assistant are configured.

- **`POST /api/classify`**  
  Accepts a multipart image upload (`file` field; JPEG, JPG, PNG, WEBP). Validates non-empty payload, file size, extension/MIME type, actual decoded image format, dimensions, and pixel stream readability. Returns **HTTP 503** while the CNN model is not configured.

- **`GET /api/recycling/{category}`**  
  Retrieves illustrative recycling, disposal, and safety guidance from `app/data/recycling_guidance.json`. Returns **HTTP 404** for unknown categories.

- **`POST /api/assistant`**  
  Accepts `question`, optional `predicted_category`, and optional `recycling_context`. Returns **HTTP 503** while the optional LLM provider is not configured.

## Running Tests

From the `backend/` directory:

```bash
pytest -v
```

Tests run completely offline without a trained CNN model or LLM API key.

## Future Integration Points

1. **CNN Classifier (`app/services/classifier_service.py`):**  
   Once the MobileNetV2 model is trained separately (e.g., in Google Colab) and exported, load the model lazily inside `ClassifierService`, apply preprocessing matching the training pipeline, evaluate confidence against `CNN_CONFIDENCE_THRESHOLD`, and align `app/data/recycling_guidance.json` categories with the trained class labels.
2. **Optional LLM Assistant (`app/services/llm_service.py`):**  
   Configure `LLM_ENABLED`, `LLM_PROVIDER`, `LLM_MODEL_NAME`, and `LLM_API_KEY`, and implement the provider client inside `LLMService.ask()`. Keep the LLM strictly decoupled so it never overwrites a valid CNN prediction.

