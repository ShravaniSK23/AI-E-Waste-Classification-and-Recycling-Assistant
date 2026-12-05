# EcoSort AI — AI E-Waste Classification & Recycling Assistant

Full-stack web application for electronic waste identification, safety-first recycling guidance aligned with India's **CPCB E-Waste (Management) Rules, 2022**, and context-aware conversational assistance.

## 1. Architecture Overview

- **Frontend (`frontend/`):** React 19, Vite, Tailwind CSS v4, React Router, Axios, Recharts, Vitest + Testing Library.
  - Scanner (`Browse Files`, drag-and-drop, webcam capture) → Results → Local History (`localStorage`) → Analytics Dashboard → Context-Aware AI Assistant.
  - In local development (`http://127.0.0.1:5173`), `/api/*` requests proxy through Vite (`frontend/vite.config.js`) to the FastAPI backend (`http://127.0.0.1:8000`).
- **Backend (`app/`):** FastAPI, Pydantic v2, Uvicorn, Pillow (`image_validator.py`), Google GenAI SDK (`google-genai`), ONNX Runtime (`onnxruntime`).
  - **Production Classification (`CLASSIFICATION_MODE=vision`):** Uses Gemini multimodal vision (`gemini-3.6-flash`) via `app/services/vision_classifier_service.py` to return structured JSON (`identified_object`, `canonical_category`, `is_electronic`, `appears_discarded_or_damaged`, `visible_condition`, `alternative_identification`, `hazardous_components`, `identification_explanation`, and uncertainty flags) without fabricating numerical confidence percentages.
  - **Experimental Classification (`CLASSIFICATION_MODE=cnn`):** Isolated 4-class ONNX MobileNetV2 (`models/mobilenet_v2.onnx`, converted from `ansh-bajaj1/Smart-E-Waste-Classification-and-Recycling-Assistant`) supporting `mobile_phone`, `charger_cable`, `earphones`, and `circuit_board`. Never used as an automatic fallback when Gemini fails.
  - **Recycling Knowledge Base (`app/data/recycling_guidance.json`):** Curated 21-category JSON store aligned with Indian CPCB E-Waste (Management) Rules and EPR take-back practices (`mobile_phone`, `battery`, `charger`, `cable`, `charger_cable`, `earphones`, `circuit_board`, `laptop`, `desktop_computer`, `keyboard`, `computer_mouse`, `printer`, `television`, `monitor`, `camera`, `audio_video_player`, `microwave_oven`, `washing_machine`, `other_electronic_appliance`, `unknown_electronic`, `non_electronic`).
  - **Recycling Assistant (`POST /api/assistant`):** Context-aware Gemini chatbot (`app/services/llm_service.py`) supporting multi-turn `conversation_history`, active scan metadata, and authoritative backend knowledge-base grounding.

## 2. Model Selection, Provenance & Academic Experiments

- **Earlier Team MobileNetV2 Experiment (Retired):** Achieved `95%` accuracy on its original test split, `64.62%` on external images, and `65.28%` external macro F1. Excluded from production due to insufficient real-world generalization; retained solely as historical academic context.
- **Third-Party Pretrained MobileNetV2 (`models/mobilenet_v2.onnx`):** Sourced from [`ansh-bajaj1/Smart-E-Waste-Classification-and-Recycling-Assistant`](https://github.com/ansh-bajaj1/Smart-E-Waste-Classification-and-Recycling-Assistant) (commit `8b775cfa3a02898279d6d21f5104d49fee86aa79`), trained on 640 synthetic 96×96 Pillow-drawn images across 4 classes, and converted losslessly to ONNX via `scripts/convert_keras_to_onnx.py`. Upstream declares no `LICENSE` (`license: null`). Retained only as an isolated experimental option (`CLASSIFICATION_MODE=cnn`); do not redistribute weights without upstream permission.
- **Production Vision & Assistant (`gemini-3.6-flash`):** Verified available to the configured API key via `client.models.list()`. We integrate Google's pretrained Gemini model via `google-genai` rather than training it ourselves.

## 3. Environment Configuration

Copy `.env.example` to `.env` in the repository root and configure your Gemini key (kept strictly backend-side; never expose in `frontend/.env`):

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `CLASSIFICATION_MODE` | `vision` | Active classifier (`vision` for Gemini multimodal, `cnn` for experimental ONNX) |
| `LLM_ENABLED` | `false` (`true` when configured) | Enables `/api/assistant` |
| `LLM_PROVIDER` | `gemini` | Provider identifier |
| `LLM_MODEL_NAME` | `gemini-3.6-flash` | Gemini model used for assistant (and vision fallback) |
| `LLM_API_KEY` | *(secret in `.env`)* | Backend-only Gemini API key (redacted; never commit) |
| `VISION_MODEL_NAME` | *(blank → uses `LLM_MODEL_NAME`)* | Optional separate Gemini model for `/api/classify` |
| `LLM_TIMEOUT_SECONDS` | `25` | Timeout for assistant API requests |
| `VISION_TIMEOUT_SECONDS` | `30` | Timeout for vision classification API requests |
| `CNN_MODEL_ENABLED` | `false` | Enables experimental ONNX classifier when `CLASSIFICATION_MODE=cnn` |
| `CNN_MODEL_PATH` | `models/mobilenet_v2.onnx` | Path to ONNX model |
| `CNN_CONFIDENCE_THRESHOLD` | `0.60` | Heuristic threshold used only in `cnn` mode |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `MAX_UPLOAD_SIZE_BYTES` | `5242880` | Maximum upload size (5 MB) |

Frontend `frontend/.env`:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_USE_MOCK_API=false
```

## 4. Setup & Startup Commands (Windows PowerShell)

### Backend Setup & Run

```powershell
cd D:\e-waste\AI-E-Waste-Classification-and-Recycling-Assistant
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env to set LLM_ENABLED=true and LLM_API_KEY=<your-key>
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Frontend Setup & Run

```powershell
cd D:\e-waste\AI-E-Waste-Classification-and-Recycling-Assistant\frontend
npm install
npm run dev
```

- Frontend URL: `http://127.0.0.1:5173`
- Backend OpenAPI Docs: `http://127.0.0.1:8000/docs`

## 5. Testing & Build Commands

```powershell
# Backend test suite (Pytest)
cd D:\e-waste\AI-E-Waste-Classification-and-Recycling-Assistant
.\.venv\Scripts\python.exe -m pytest -v

# Frontend test suite (Vitest) and production build (Vite)
cd D:\e-waste\AI-E-Waste-Classification-and-Recycling-Assistant\frontend
npm test
npm run build
```

*(Note: On Windows hosts with Application Control policies blocking `oxlint.win32-x64-msvc.node`, `npm run lint` cannot load its native binary; `npm test` and `npm run build` run without issue.)*

## 6. API Endpoints

- **`GET /api/health`** — Returns app metadata, active `classification_mode`, and readiness for `vision`, `cnn`, and `llm`.
- **`POST /api/classify`** — Accepts `multipart/form-data` (`file`: JPG, JPEG, PNG, WEBP up to 5 MB). Runs Pillow validation, classifies via `vision` or `cnn` mode, and attaches CPCB-aligned `recycling_guidance` for confident electronic items.
- **`GET /api/recycling/{category}`** — Returns structured guidance for any of the 21 supported categories or aliases (`smartphone`, `tv`, `mouse`, `microwave`, `power_bank`, etc.).
- **`POST /api/assistant`** — Accepts `{ question, predicted_category, recycling_context, conversation_history }`, grounds responses in backend KB guidance, and returns `{ answer, predicted_category, provider, model, note }`.

## 7. Privacy & Security Notes

- In `CLASSIFICATION_MODE=vision`, validated uploaded image bytes are sent directly from the FastAPI backend to the configured Google Gemini API for classification; raw images are processed in memory and not stored on backend disk.
- `LLM_API_KEY` stays exclusively in backend `.env` and is never exposed in `frontend/.env`, browser requests, logs, or Git commits.
- `.env`, `frontend/.env`, `models/*.keras`, `models/*.onnx`, `.venv/`, and `node_modules/` are gitignored.

## 8. Verified Test Results & Known Limitations

- **Backend Pytest (`pytest -v`):** `25 passed` (mocked Gemini error/success/fallback paths, 21 KB categories + aliases, image validation, CORS `:5173`, ONNX `cnn` mode).
- **Frontend Vitest (`npm test`):** `6 test files, 33 tests passed` (live `FileList` reset regression, drag-and-drop, nullable confidence in Vision mode, non-electronic rendering, assistant `conversation_history`, history/dashboard stats).
- **Frontend Production Build (`npm run build`):** Succeeded in `646ms`.
- **Live Gemini API Verification (`gemini-3.6-flash`):** Verified `200 OK` on `mobile_phone`, `battery`, `charger`, `circuit_board`, `laptop`, and `non_electronic` (`is_electronic=false`, `recycling_guidance=null`), plus context-aware and multi-turn assistant Q&A.
- **Known Limitations:** Free-tier Gemini API keys enforce strict RPM/RPD quotas (HTTP `429 llm_rate_limited` / `vision_rate_limited` surfaced cleanly without silent mock/CNN fallback); automated Chrome browser clicks remain unverified when Chrome remote debugging (`DevToolsActivePort`) is disabled; webcam capture requires browser permission and hardware camera.
