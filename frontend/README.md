# EcoSort AI — Frontend

**Smarter Sorting. Greener Tomorrow.**  
Frontend web application for **AI E-Waste Classification & Recycling Assistant**, built with React, Vite, and Tailwind CSS v4 inside `D:\E-Waste\frontend-workspace\frontend`.

---

## Features

- **Home / Landing Page (`/`):** EcoSort AI visual identity, value proposition, 3-step workflow, illustrative waste categories (`battery`, `smartphone`, `circuit_board`, `cable_and_charger`), and sustainability overview.
- **E-Waste Scanner (`/scan`):** Keyboard-accessible drag-and-drop, file browser, and camera capture (`MediaDevices`), matching backend validation (`JPG`, `JPEG`, `PNG`, `WEBP`, `<= 5 MB`, `16×16` to `10,000×10,000` px), duplicate-request locking, `AbortController` cancellation, and manual `/api/health` diagnostics.
- **Classification Results (`/results`):** Category label, `0..1` confidence formatted as percentage, threshold comparison, uncertain-prediction warnings, illustrative recycling/disposal/safety cards, graceful missing-guidance handling, and context handoff to `/assistant`.
- **AI Recycling Assistant (`/assistant`):** Chatbot UI with multiline composer (`Enter` to send, `Shift+Enter` for newline), suggested prompts, optional classification context banner with uncertainty awareness and remove-context action, copy response, retry on error, request cancellation, and confirmation-guarded conversation clearing.
- **Classification History (`/history`):** Versioned `localStorage` persistence (`ecosort_classification_history_v1`, max 50 records, compressed `<=160px` thumbnails, quota fallback, corrupted-storage recovery), search, category/source/confidence filtering, sorting, View Details reopening without duplication, individual deletion, and confirmation-guarded Clear All.
- **Analytics Dashboard (`/dashboard`):** Recharts visualizations (category distribution, activity over time, confidence distribution, confident vs. uncertain breakdown) and KPIs computed dynamically from stored records with Demo vs. Real source filtering and zero fabricated metrics.
- **About (`/about`) & 404 (`*`):** Problem statement, objectives, responsive system architecture diagram, CNN/MobileNetV2/ETID & Gemini methodology, tech stacks, limitations, and custom 404 page.

---

## Technology Stack

- React 19 + JavaScript ES6+
- Vite 8 + Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router DOM 7
- Axios (centralized client, timeouts, `AbortController`, error normalization)
- Recharts 3
- Lucide React + Framer Motion
- Vitest + jsdom + React Testing Library + `oxlint`

---

## Installation & Setup

From `D:\E-Waste\frontend-workspace\frontend`:

```powershell
npm ci
```

Optional local `.env` override (never commit `.env`):

```powershell
copy .env.example .env
```

---

## Mock Mode vs. Real Backend Configuration

Environment variables (see `.env.example`):

- `VITE_USE_MOCK_API=true` *(default)*: Runs deterministic simulated Demo Mode responses for classification, recycling guidance, health, and assistant without inspecting image pixels or calling external APIs.
- `VITE_API_BASE_URL=http://localhost:8000`: Target used by Vite's `/api` development proxy (`vite.config.js`) and production API base URL.

In local development, Axios sends relative `/api/*` requests through Vite's proxy (`http://127.0.0.1:5173/api/*` -> `http://localhost:8000/api/*`) to avoid cross-origin CORS issues without modifying backend CORS settings. In real mode (`VITE_USE_MOCK_API=false`), failed requests or HTTP `503` responses never silently fall back to mock data.

To run the FastAPI backend alongside the frontend (from `D:\E-Waste\backend`):

```powershell
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
```

---

## Commands

```powershell
npm run dev      # Start Vite dev server on http://127.0.0.1:5173/
npm run lint     # Run oxlint across src/
npm test         # Run Vitest unit & component suite
npm run build    # Build production bundle into dist/
```

---

## Folder Structure

```text
frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── about/SystemArchitectureDiagram.jsx
│   │   ├── common/      # Button, CategoryCard, ConfirmDialog, DemoModeIndicator, EmptyState, ErrorMessage, FeatureCard, LoadingSpinner, Logo, PageContainer, SectionHeading
│   │   ├── home/HeroIllustration.jsx
│   │   ├── layout/      # Footer, MobileMenu, Navbar
│   │   └── scanner/CameraPanel.jsx
│   ├── context/ClassificationContext.jsx
│   ├── data/landingContent.js
│   ├── hooks/           # useCamera.js, useClassification.js
│   ├── pages/           # Home, Scanner, Results, Assistant, History, Dashboard, About, NotFound
│   ├── services/        # api.js, apiErrors.js, responseValidators.js, classificationService.js, recyclingService.js, assistantService.js, healthService.js, mock/*
│   ├── tests/           # imageValidation, services, scannerResults, camera, assistant, historyDashboard
│   └── utils/           # env.js, imageValidation.js, classificationRecord.js, historyStorage.js, dashboardStats.js
├── .env.example
├── .gitignore
├── API_CONTRACT.md
├── package.json
├── package-lock.json
├── README.md
└── vite.config.js
```

---

## Local History Storage Policy

- Storage key: `ecosort_classification_history_v1`
- Retention cap: 50 newest records (`MAX_HISTORY_RECORDS = 50`).
- Only compressed JPEG thumbnails (`<= 160 px`) and metadata are stored; full-resolution uploads and `blob:` URLs are never persisted.
- Corrupted JSON and `QuotaExceededError` conditions are handled gracefully by skipping invalid entries or trimming older thumbnails.

---

## Known Limitations & Pending Integrations

- **CNN Model (`POST /api/classify`):** Not yet connected on the backend; returns HTTP `503` (`classifier_not_configured`) in real API mode until the MobileNetV2 model is integrated.
- **Gemini Assistant (`POST /api/assistant`):** Not yet connected on the backend; returns HTTP `503` (`llm_not_configured`) in real API mode until provider credentials are configured on the backend.
- **Illustrative Guidance:** Categories (`battery`, `smartphone`, `circuit_board`, `cable_and_charger`) are illustrative samples subject to alignment with final trained model labels.
