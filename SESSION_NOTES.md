# API Insight — Session Notes & Handoff Log

Use this file to keep track of what is currently working, key decisions made, bugs encountered, and what to do next when starting a new session.

---

## Current Project State

- **Completed phases:** Phase 0 local setup done; Phases 1–6 implemented; Phase 7 JSON Schema validation implemented (awaiting live Atlas verification)
- **Working features:** Planning/tracking docs, Git + `.gitignore`, `README.md`, React + Vite liquid-crystal minimalist UI (`frontend/`), Express backend (`backend/`) with `/api/health`, `/api/auth`, `/api/projects`, `/api/tester/execute`, `/api/saved-requests`, `/api/history`, `/api/endpoints`, `/api/monitoring`, singleton `node-cron` scheduler, and Ajv JSON Schema contract validation
- **Current blockers / errors:** None
- **Next phase / task:** User verifies valid schema, missing field, wrong type, invalid schema, and non-JSON response in Tester/Endpoints/Monitoring, then moves to **Phase 8 — Prepare dataset and train ML model in Kaggle**

---

## Key Architectural Decisions & Reminders

- **CSS rule:** Use plain CSS only (`frontend/src/style.css`); do **not** install Bootstrap or Tailwind.
- **Reliability rule:** ML (FastAPI) and Gemini diagnostics are supporting features only. Core monitoring (HTTP status, timeouts, network errors, JSON Schema validation) must work even when ML or Gemini is unavailable.
- **Security rules:**
  - Never hardcode secrets or commit `.env`.
  - Apply SSRF protection before executing user-supplied URLs in Express.
  - Redact auth headers/secrets in `SavedRequest`, `RequestHistory`, and Gemini diagnostic prompts.
  - Enforce strict user ownership checks on all endpoints.

---

## Session Log

### 2026-12-29 — Phase 7 JSON Schema Validation
- Installed `ajv` in `backend/`.
- Created non-mutating `backend/utils/schemaValidator.js` (`parseAndValidateSchema`, `validateResponseAgainstSchema`) returning human-readable errors for missing fields, wrong types, enum/rule violations, invalid schemas, and non-JSON responses.
- Integrated `schemaValidation` into `Endpoint.js` (`lastSchemaValid`, `lastSchemaError`), `MonitorLog.js` (`schema_mismatch` + `schemaValidation`), `RequestHistory.js`, `monitorService.js`, `historyService.js`, `endpointController.js`, and `testerController.js`.
- Added schema editor & validation displays in `Endpoints.jsx`, `Monitoring.jsx`, `ApiTester.jsx`, and updated `Sidebar.jsx`.
- Verified syntax checks, all 7 `schemaValidator.js` unit assertions, HTTP `400` on invalid schema in `/api/tester/execute`, and `npm --prefix frontend run build` (`39 modules`).
- **Next step:** User runs live checks for valid response, missing property, wrong type, invalid schema, and non-JSON response before Phase 8 (Kaggle ML training).

---

## Copy-Ready Resume Prompt (for Future Sessions)

```text
I am developing API Insight, an MCA project for API testing, monitoring,
JSON Schema validation, Isolation Forest anomaly detection, Gemini diagnostics,
alerts/incidents, dashboard, and reports.
Stack: React + Vite + plain CSS; Node/Express; MongoDB/Mongoose;
Python/scikit-learn; FastAPI; Gemini API.
Read PROJECT_PLAN.md, PROGRESS.md, and SESSION_NOTES.md first.

Completed phases: [UPDATE HERE]
Working features: [UPDATE HERE]
Current problem/error (remove secrets): [PASTE IF ANY]
Next phase/task: [UPDATE HERE]

Inspect relevant files and summarize the current state. Explain the next
smallest task in beginner language. Do not rewrite working features. Plan,
implement only that task, explain changed files, give commands, expected result,
manual tests, and troubleshooting. Wait for my test results before continuing.
```
