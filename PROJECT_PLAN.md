# API Insight — Project Plan & Architecture Reference

> **Source of truth:** Extracted from [`API_Insight_Revised_Practical_Guide_Fixed_Layout.pdf`](./API_Insight_Revised_Practical_Guide_Fixed_Layout.pdf)  
> **Project Type:** MCA Main Project  
> **Full Title:** *API Insight — A Unified Platform for API Quality Monitoring and AI-Based Diagnostics*

---

## 1. Application Overview

**API Insight** is a web platform for testing APIs and monitoring them over time. Users can manually send HTTP requests, inspect responses, save reusable request templates, and register endpoints for automated scheduled checks. It tracks slow responses, HTTP/network errors, and JSON response-format changes. Machine learning (Isolation Forest) flags unusual measurements, and Gemini AI suggests probable causes and debugging steps. Alerts, grouped incidents, charts, and reports organize the monitoring results.

### System Architecture

| System Part | Plain-Language Description | Role |
| :--- | :--- | :--- |
| **React Frontend** | Website pages and buttons | User enters API URLs, manages projects/endpoints, and views results & dashboards |
| **Express Backend** | Server handling app logic | Auth, CRUD, executes external API calls safely, validates schemas, saves logs |
| **MongoDB** | Cloud/NoSQL database | Stores users, projects, saved requests, request history, endpoints, logs, incidents |
| **Scheduler** | Automatic timer (`node-cron`) | Runs registered endpoint checks on configured intervals |
| **Python ML Service** | FastAPI prediction server | Loads trained `scikit-learn` Isolation Forest model and flags unusual measurements |
| **Gemini API** | AI text analysis (backend-only) | Generates structured probable causes and debugging steps for detected failures |

> [!IMPORTANT]
> **Core Reliability Rule:** ML and Gemini are **supporting features**. Basic monitoring (timeouts, network errors, unexpected status codes, JSON Schema validation) **must continue working** even if the ML service or Gemini API is offline or failing.

---

## 2. Tech Stack & Constraints

- **Frontend:** React + Vite, React Router, **Plain CSS only** (no Bootstrap, no Tailwind), Recharts (Phase 12)
- **Backend:** Node.js + Express, MongoDB + Mongoose, `bcrypt`, `jsonwebtoken` (JWT), `axios`, `node-cron`, `ajv`
- **ML Training (Phase 8):** Python, Kaggle Notebook, `scikit-learn` (Isolation Forest), `pandas`, `joblib`
- **ML Serving (Phase 9):** Python, FastAPI, Uvicorn, `scikit-learn`, `pandas`, `joblib` (versions compatible with training)
- **AI Diagnostics (Phase 10):** Gemini API (called **only** from Express backend; API key stored **only** in `backend/.env`)

### Coding & Agent Workflow Rules

1. **Work phase by phase, one small task at a time.** Do not build the entire app at once.
2. **Inspect first:** Read existing files, summarize what already works, list files to create/edit, and clarify ambiguities before coding.
3. **Preserve working features:** Only modify what the current task requires.
4. **Security & Secrets:** Never hardcode API keys, passwords, or database URIs. Never commit `.env` or credentials.
5. **Input Validation & Error Handling:** Write readable code with proper validation, ownership checks, and safe error handling.
6. **Verify Before Advancing:** After each task, run exact terminal commands and manual browser/API tests. Do not claim tests passed unless actually run.

---

## 3. Target Folder Structure

> Add folders gradually as each phase requires them — do not create everything on day one.

```text
api_insight/
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── services/api.js
│       ├── App.jsx
│       └── style.css
├── backend/
│   ├── config/
│   ├── models/
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   ├── services/
│   ├── jobs/
│   ├── server.js
│   └── .env              (never committed)
├── ml-training/
│   ├── kaggle_notebook.ipynb
│   ├── dataset_notes.md
│   └── feature_spec.md
├── ml-service/
│   ├── app.py
│   ├── model/
│   └── requirements.txt
├── docs/
│   ├── architecture.png
│   ├── test-cases.md
│   └── screenshots/
├── README.md
└── .gitignore
```

---

## 4. Phase-by-Phase Roadmap (Phases 0–14)

### Phase 0 — Install Tools & Prepare Workspace
- Install VS Code, Node.js LTS, Python 3, and Git.
- Create MongoDB Atlas account for cloud database.
- Verify `node -v`, `npm -v`, `python --version`, `git --version`.
- Initialize Git repository, create `README.md` and `.gitignore` (ignore `.env`, `node_modules`, Python venvs, credentials, logs).
- **Completion Check:** Tools installed, version commands work, Git repo initialized, secret files ignored.

### Phase 1 — Build the Frontend Shell
- Initialize React + Vite app in `frontend/` and install `react-router-dom`.
- Create pages: `Login`, `Register`, `Dashboard`, `Projects`, `API Tester`, `Endpoints`, `Monitoring`, `Incidents`, `Settings`.
- Build reusable `Sidebar` and `Topbar`.
- Style with **plain CSS only** (clean, readable layout). Use sample placeholder data only.
- **Completion Check:** Frontend starts, all routes/navigation work, layout is readable, zero browser console errors.

### Phase 2 — Create Backend & Connect MongoDB
- Create Express server in `backend/`.
- Create Mongoose database connection module (`config/`).
- Create `backend/.env` with `PORT` and `MONGO_URI`.
- Configure CORS for local React frontend.
- Add `GET /api/health` returning simple JSON.
- **Completion Check:** Backend starts, `/api/health` returns JSON, MongoDB connects, credentials not committed.

### Phase 3 — User Accounts & Project Management
- Create `User` model (name, email, passwordHash, createdAt) and `Project` model (name, description, ownerId, createdAt).
- Hash passwords with `bcrypt` and issue JWT tokens on login.
- Add auth middleware to protect project routes and enforce owner isolation.
- Connect React Login, Register, and Project CRUD pages.
- **Completion Check:** Register/login works, projects persist, User A cannot view/edit/delete User B's projects.

### Phase 4 — Manual API Tester
- Build Postman-like tester UI: method (`GET`, `POST`, `PUT`, `DELETE`), URL, query params, headers, auth (`none`, `bearer`, `basic`, `API key`), JSON body.
- Express executes external API calls via `axios`.
- Return status code, response headers, body (formatted JSON or plain text), and response time (ms).
- Handle invalid URL/JSON body, timeouts, network errors, and non-2xx responses clearly.
- Add **SSRF protection**: block `localhost`, private/internal IPs, and cloud metadata targets.
- **Completion Check:** All 4 methods work against permitted external test APIs; errors and SSRF blocks display properly.

### Phase 5 — Saved Requests & Request History
- Create `SavedRequest` model linked to user/project (method, URL, params, headers, body, auth type).
- **Secret protection:** Do not save auth secrets or sensitive response bodies by default; redact secret headers.
- Create `RequestHistory` model (request summary, status, response time, timestamp, safe response excerpt).
- Build Save, Load, Rename, Delete, and History UI; enforce owner isolation.
- **Completion Check:** Saved requests survive restart, history logs real runs, users only see their own records.

### Phase 6 — Endpoint Registration & Scheduled Monitoring
- Create `Endpoint` model (project, name, URL, method, expectedStatus, interval, enabled, optional schema).
- Build Endpoint CRUD + enable/disable UI.
- Implement **Check Now** reusing the safe request executor.
- Create `MonitorLog` model (timestamp, status, duration, success/failure, timeout/error, endpointId).
- Add `node-cron` scheduler: prevent duplicate startup, prevent overlapping checks, skip disabled endpoints.
- Display latest status and check history on Monitoring page.
- **Completion Check:** Manual and scheduled checks persist logs; disabled endpoints skipped; no duplicate jobs.

### Phase 7 — JSON Schema Validation
- Allow attaching a JSON Schema to an endpoint.
- Validate JSON response body in backend using `Ajv`.
- Store pass/fail and concise mismatch details in `MonitorLog`.
- Display validation results/mismatches in Endpoint & Monitoring pages.
- **Completion Check:** Valid response, missing required field, wrong type, invalid JSON, and non-JSON responses handled and stored clearly.

### Phase 8 — Prepare Dataset & Train ML Model in Kaggle
- Inspect actual dataset columns (or app-collected logs) in Kaggle Notebook before designing features.
- Use consistently measurable features (e.g., response time, status code, error/timeout indicator, response size, recent failure/latency summaries).
- Clean missing/invalid data and document feature calculation formulas.
- Train **Isolation Forest** with `scikit-learn`; inspect sample predictions and false positives.
- Export model with `joblib`; document dataset source, exact feature order, preprocessing, and limitations in `ml-training/`.
- **Completion Check:** Notebook runs end-to-end, model exported, documentation complete, sample predictions reviewed.

### Phase 9 — Connect ML Model Through FastAPI
- Create Python virtual environment in `ml-service/` and install compatible `fastapi`, `uvicorn`, `scikit-learn`, `pandas`, `joblib`.
- Load exported model once on startup; expose `POST /predict` and `GET /health`.
- Validate input and apply exact feature order/preprocessing from training.
- Return prediction and readable label (verify Isolation Forest convention: `1` normal, `-1` anomaly).
- Test via FastAPI `/docs`, then integrate Node client with timeout and graceful fallback.
- **Completion Check:** FastAPI predicts locally; Node receives predictions; monitoring still works when ML service is down.

### Phase 10 — Gemini AI Diagnostics
- Store Gemini API key only in `backend/.env`.
- Trigger Gemini only on selected failures/alerts (not healthy checks).
- Send sanitized payload (method, status, response time, error, schema mismatch, ML result, limited recent measurements) — strip all tokens, passwords, API keys, sensitive headers, and private response content.
- Request structured output: summary, probable causes, evidence, suggested checks.
- Validate response, handle quota/network errors gracefully, and label UI output as **AI suggestions**.
- **Completion Check:** Controlled failure yields readable stored diagnosis; no secrets leaked; Gemini outages do not break monitoring.

### Phase 11 — Alerts & Incident Grouping
- Support alert categories: `endpoint down`, `timeout`, `unexpected status`, `slow response`, `schema mismatch`, `ML anomaly`.
- Define understandable thresholds to avoid noisy false alarms.
- Create `Incident` model (endpoint, category, firstOccurrence, lastOccurrence, count, relatedLogs, diagnosis, status, notes).
- Group repeated alerts for the same endpoint + category within a defined time window into one incident.
- Add Incident list/detail UI with Acknowledge, Resolve, and Notes actions.
- **Completion Check:** Alerts trigger; repeated failures update one incident; separate categories create separate incidents; recovery and acknowledge/resolve work.

### Phase 12 — Dashboard & Reports
- Create backend summary routes (total/healthy/failed endpoints, open incidents, average response time, anomaly counts).
- Build **Recharts** visualizations: latency trend, success/failure ratio, status distribution, anomaly history.
- Implement loading, empty, and error states.
- Build Incident Detail Report (timeline, logs, schema errors, ML result, Gemini diagnosis, resolution).
- **Completion Check:** Dashboard displays real DB-verified figures; charts load properly; incident report shows complete stored evidence.

### Phase 13 — Full Testing & Security Review
- Test auth/JWT expiry, two-user isolation, all tester methods/errors, saved/history, scheduler, disabled endpoints, schema mismatch, ML offline, Gemini quota/error, incident grouping, dashboard accuracy.
- Security audit: SSRF protection, secret redaction, bcrypt hashing, JWT checks, rate limiting, request/response size limits, timeouts, CORS, ownership verification.
- Write comprehensive `README.md` (purpose, features, architecture, setup, env vars, tests, limitations, screenshots).
- **Completion Check:** Critical security/functional issues resolved; test cases documented; README complete.

### Phase 14 — Deploy & Prepare Demo
- Push clean code to GitHub (excluding `.env` and secrets).
- Configure production MongoDB Atlas, Express backend, FastAPI ML service (check artifact size, deps, cold starts), and React frontend (API URL & CORS).
- Verify scheduler persistence on hosting platform (sleeping instances will miss scheduled checks).
- Rehearse live demo flow: healthy endpoint -> controlled failure/schema change -> monitor log -> alert -> incident -> ML/Gemini suggestion -> resolve.
- **Completion Check:** Public app works end-to-end; all services connected; scheduler dependable; demo ready.
