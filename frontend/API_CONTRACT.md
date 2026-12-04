# EcoSort AI — Frontend-Backend API Contract

This contract documents the **actual FastAPI backend** in `D:\E-Waste\backend` (`app/routes/`, `app/schemas/`, `app/utils/`) as the single source of truth.

---

## 1. Development Proxy & Base URL Resolution

- **Vite Proxy (`vite.config.js`):** Relative `/api/*` requests from `http://127.0.0.1:5173` are proxied to `VITE_API_BASE_URL` (default `http://localhost:8000`).
- **Why:** Using relative `/api/*` paths in development keeps requests same-origin via the Vite proxy, while backend `CORS_ORIGINS` also explicitly permits `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:3000`, and `http://127.0.0.1:3000`.
- **Production (`!import.meta.env.DEV`):** `resolveApiBaseUrl()` uses `VITE_API_BASE_URL`, stripping trailing slashes and any accidental trailing `/api` suffix to prevent `/api/api/*` duplication.

---

## 2. Image Validation Rules (`POST /api/classify`)

Client-side validation (`src/utils/imageValidation.js`) mirrors backend Pillow checks (`app/utils/image_validator.py`). Backend validation remains authoritative.

- **Field:** `file` (`multipart/form-data`, browser-generated boundary)
- **Extensions:** `.jpg`, `.jpeg`, `.png`, `.webp`
- **MIME types:** `image/jpeg`, `image/jpg`, `image/png`, `image/webp`
- **Max size:** `5,242,880` bytes (5 MB)
- **Dimensions:** `16 × 16` to `10,000 × 10,000` pixels

---

## 3. Endpoints

### `GET /api/health`
Returns backend status and `integrations.cnn` / `integrations.llm` (`configured`, `status`, `message`). A healthy FastAPI response (`status: "ok"`) does not mean CNN or Gemini are configured.

### `POST /api/classify`
Accepts `multipart/form-data` with `file`.

- **Current Unconfigured Response (`HTTP 503`):**
  ```json
  {
    "error": "classifier_not_configured",
    "message": "Image classifier is not configured. Please train and connect the CNN model before requesting predictions.",
    "details": null
  }
  ```
- **Configured Response (`ClassificationResponse`):**
  - `predicted_category` (`string`)
  - `confidence` (`number`, `0..1` float; formatted to `%` only for display)
  - `is_confident` (`boolean`, authoritative backend decision)
  - `confidence_threshold` (`number`, `0..1` float)
  - `uncertainty_notice` (`string | null`)
  - `uncertainty_method` (`string | null`)
  - `model_id` (`string | null`)
  - `inference_time_ms` (`number | null`)
  - `top_predictions` (`Array<{ category: string, confidence: number }>`)
  - `image` (`{ filename, content_type, format, width, height, size_bytes }`)
  - `recycling_guidance` (`RecyclingGuidanceResponse | null`)
  - `llm_explanation` (`string | null`)

### `GET /api/recycling/{category}`
Returns `RecyclingGuidanceResponse` (`category`, `description`, `recyclability`, `recycling_recommendation`, `disposal_guidance`, `safety_precautions`, `hazardous_materials`, `environmental_impact`, `is_illustrative`, `disclaimer`). Supported categories: `mobile_phone`, `charger_cable`, `earphones`, `circuit_board`, `battery` (plus legacy aliases such as `smartphone`, `cable_and_charger`). Unknown categories return `HTTP 404` (`category_not_found`, `details.available_categories`).

### `POST /api/assistant`
- **Request (`AssistantRequest`):**
  ```json
  {
    "question": "How should I dispose of a damaged battery?",
    "predicted_category": "battery",
    "recycling_context": { "category": "battery", "..." : "..." }
  }
  ```
  - `question`: required string (`1..1000` characters)
  - `predicted_category`: optional string (`<= 120` characters) or `null`
  - `recycling_context`: optional `object | string | null`
  - Conversation history is **never** sent in the request payload; it stays solely in React state.
- **Current Unconfigured Response (`HTTP 503`):**
  ```json
  {
    "error": "llm_not_configured",
    "message": "LLM assistant is not configured. Configure an LLM provider to enable assistant responses.",
    "details": null
  }
  ```
- **Configured Response (`AssistantResponse`):** `answer`, `predicted_category`, `provider`, `model`, `note`.

---

## 4. Centralized Error Format & Handling

```json
{
  "error": "error_code",
  "message": "Human-readable message",
  "details": null
}
```

Frontend `normalizeApiError()` (`src/services/apiErrors.js`) handles network failures, timeouts, `AbortController` cancellations, malformed payloads, `400`/`413`/`415`/`422` validation errors, `404 category_not_found`, and `503 classifier_not_configured` / `llm_not_configured` without exposing stack traces.

---

## 5. Mock vs. Real Service Guarantees & Unsupported Features

- **Mock Mode (`VITE_USE_MOCK_API=true`):** Uses deterministic simulated responses in `src/services/mock/*`, clearly labelled as demonstrations.
- **Real Mode (`VITE_USE_MOCK_API=false`):** Sends live requests via `/api/*` and **never** silently falls back to mock responses on failure or `503`.
- **Unsupported AI Features (Not Fabricated):** Grad-CAM heatmaps, bounding boxes, and multi-object detection are not supported by the current backend and are never fabricated by the frontend. Top-3 predictions (`top_predictions`), `model_id`, and `inference_time_ms` are rendered only when returned by the backend.
