# EcoSort AI — Frontend-Backend API Contract

This contract documents the **actual FastAPI backend** (`app/routes/`, `app/schemas/`, `app/utils/`) as the single source of truth.

---

## 1. Development Proxy & Base URL Resolution

- **Vite Proxy (`vite.config.js`):** Relative `/api/*` requests from `http://127.0.0.1:5173` are proxied to `VITE_API_BASE_URL` (default `http://127.0.0.1:8000`).
- **CORS (`app/config.py`):** Backend `CORS_ORIGINS` explicitly permits `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:3000`, and `http://127.0.0.1:3000`.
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
Returns backend status, active `classification_mode` (`"vision"` or `"cnn"`), and `integrations.vision` / `integrations.cnn` / `integrations.llm` (`configured`, `status`, `message`).

### `POST /api/classify`
Accepts `multipart/form-data` with `file`.

- **Production Vision Mode (`CLASSIFICATION_MODE=vision`) Response (`ClassificationResponse`):**
  - `classification_mode`: `"vision"`
  - `predicted_category` (`string`, canonical KB category key)
  - `confidence` (`null` — vision mode never fabricates uncalibrated probability scores)
  - `is_confident` (`boolean`)
  - `confidence_threshold` (`null`)
  - `uncertainty_notice` (`string | null`)
  - `uncertainty_method` (`string | null`)
  - `model_id` (`string | null`, e.g. `"gemini-3.6-flash"`)
  - `inference_time_ms` (`number | null`)
  - `top_predictions` (`[]`)
  - `identified_object` (`string | null`)
  - `is_electronic` (`boolean | null`)
  - `appears_discarded_or_damaged` (`"yes" | "no" | "unclear" | null`)
  - `visible_condition` (`string | null`)
  - `alternative_identification` (`string | null`)
  - `hazardous_components` (`string[]`)
  - `identification_explanation` (`string | null`)
  - `image` (`{ filename, content_type, format, width, height, size_bytes }`)
  - `recycling_guidance` (`RecyclingGuidanceResponse | null` — omitted for `non_electronic` or uncertain items)
  - `llm_explanation` (`string | null`)

- **Experimental CNN Mode (`CLASSIFICATION_MODE=cnn`):**
  - Returns numeric `confidence` (`0..1`), `confidence_threshold`, and `top_predictions` (`Array<{ category, confidence }>`).

### `GET /api/recycling/{category}`
Returns `RecyclingGuidanceResponse` (`category`, `description`, `recyclability`, `recoverable_materials`, `recycling_recommendation`, `disposal_guidance`, `safety_precautions`, `hazardous_materials`, `environmental_impact`, `repair_and_refurbishment`, `is_illustrative`, `disclaimer`).
Supports 21 CPCB-aligned categories (`mobile_phone`, `battery`, `charger`, `cable`, `charger_cable`, `earphones`, `circuit_board`, `laptop`, `desktop_computer`, `keyboard`, `computer_mouse`, `printer`, `television`, `monitor`, `camera`, `audio_video_player`, `microwave_oven`, `washing_machine`, `other_electronic_appliance`, `unknown_electronic`, `non_electronic`) and canonical aliases. Unknown categories return `HTTP 404`.

### `POST /api/assistant`
- **Request (`AssistantRequest`):**
  ```json
  {
    "question": "Give me battery precautions for the same photo I uploaded.",
    "predicted_category": "mobile_phone",
    "recycling_context": {
      "identified_object": "Smartphone",
      "visible_condition": "Cracked screen",
      "is_confident": true
    },
    "conversation_history": [
      { "role": "user", "content": "..." },
      { "role": "assistant", "content": "..." }
    ]
  }
  ```
  - `question`: required string (`1..1000` characters)
  - `predicted_category`: optional string (`<= 120` characters) or `null`
  - `recycling_context`: optional `object | string | null`
  - `conversation_history`: optional array of `{ role: "user" | "assistant", content }` (up to 20 turns)
- **Response (`AssistantResponse`):** `answer`, `predicted_category`, `provider`, `model`, `note`.

---

## 4. Centralized Error Format & Handling

```json
{
  "error": "error_code",
  "message": "Human-readable message",
  "details": null
}
```

Frontend `normalizeApiError()` (`src/services/apiErrors.js`) handles network failures, timeouts (`504`), rate limits (`429`), provider/auth/model errors (`502`/`503`), `AbortController` cancellations, malformed payloads, and `400`/`413`/`415`/`422` validation errors without exposing stack traces or falling back to mock responses.

---

## 5. Mock vs. Real Service Guarantees

- **Mock Mode (`VITE_USE_MOCK_API=true`):** Uses deterministic simulated responses in `src/services/mock/*`, clearly labelled as demonstrations.
- **Real Mode (`VITE_USE_MOCK_API=false`):** Sends live requests via `/api/*` and **never** silently falls back to mock responses or the experimental ONNX CNN when Gemini fails.
- **Unsupported AI Features (Not Fabricated):** Grad-CAM heatmaps, bounding boxes, and multi-object detection are not supported and are never fabricated. Gemini vision mode never fabricates numerical confidence percentages.
