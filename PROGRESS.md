# API Insight — Progress Tracker

**Current Phase:** Phase 7 (In Progress — waiting on user live Atlas & public-API verification)  
**Last Updated:** 2026-12-29

---

## Phase Overview

| Phase | Title | Status | Notes |
| :---: | :--- | :--- | :--- |
| 0 | Install tools and prepare workspace | `[~] In Progress` | Node, npm, Python, Git verified; Git repo, `.gitignore`, `README.md` created; pending MongoDB Atlas account & VS Code check |
| 1 | Build the frontend shell | `[~] In Progress` | React + Vite + React Router + plain CSS shell built; `vite build` & dev server verified; awaiting browser test confirmation |
| 2 | Create backend and connect MongoDB | `[~] In Progress` | Express server, config/db/env, middleware, utils, `.env.example`, `/api/health` verified; awaiting user `MONGO_URI` connection test |
| 3 | User accounts and project management | `[~] In Progress` | User/Project models, bcrypt+JWT auth, owner-enforced CRUD, and React Login/Register/Projects UI built & verified locally; awaiting live Atlas test |
| 4 | Manual API Tester | `[~] In Progress` | Axios proxy executor, SSRF validator, `/api/tester/execute`, and React `ApiTester` UI built & tested locally; awaiting live public API test |
| 5 | Saved requests and request history | `[~] In Progress` | `SavedRequest` & `RequestHistory` models, sanitizer, owner-protected routes, replay, and UI built & verified locally; awaiting live Atlas test |
| 6 | Endpoint registration and scheduled monitoring | `[~] In Progress` | `Endpoint` & `MonitorLog` models, `monitorService`, singleton `node-cron` scheduler, routes, and React `Endpoints`/`Monitoring` pages built & verified locally |
| 7 | JSON Schema validation | `[~] In Progress` | Ajv `schemaValidator`, Endpoint/MonitorLog/RequestHistory integration, and UI controls built & verified locally; awaiting live user test |
| 8 | Prepare dataset and train ML model in Kaggle | `[ ] Not Started` | |
| 9 | Connect ML model through FastAPI | `[ ] Not Started` | |
| 10 | Gemini AI diagnostics | `[ ] Not Started` | |
| 11 | Alerts and incident grouping | `[ ] Not Started` | |
| 12 | Dashboard and reports | `[ ] Not Started` | |
| 13 | Full testing and security review | `[ ] Not Started` | |
| 14 | Deploy and prepare the demo | `[ ] Not Started` | |

> **Status Legend:** `[ ] Not Started` | `[~] In Progress` | `[x] Completed`

---

## Detailed Phase Checklists

### Phase 0 — Install Tools & Prepare Workspace
- [ ] Install VS Code, Node.js LTS, Python 3, and Git *(Node v22.14.0, npm 10.9.2, Python 3.12.4, Git 2.47.1 verified; please confirm VS Code is installed and working on your machine)*
- [ ] Create MongoDB Atlas account for cloud database
- [x] Verify `node -v`, `npm -v`, `python --version`, and `git --version`
- [x] Initialize Git repository (`git init`)
- [x] Create `README.md` and `.gitignore` (excluding `.env`, `node_modules`, Python venvs, credentials, logs)
- [ ] **Phase Check:** All tools work, Git repo exists, secret files ignored *(pending MongoDB Atlas account & user VS Code terminal check)*

### Phase 1 — Build the Frontend Shell
- [x] Create React + Vite app in `frontend/`
- [x] Install `react-router-dom`
- [x] Create pages: Login, Register, Dashboard, Projects, API Tester, Endpoints, Monitoring, Incidents, Settings
- [x] Build reusable Sidebar and Topbar components
- [x] Style everything with plain CSS only (no Bootstrap or Tailwind)
- [ ] **Phase Check:** Frontend runs, all routes navigate cleanly, layout is readable, no console errors *(awaiting user browser verification)*

### Phase 2 — Create Backend & Connect MongoDB
- [x] Create Express app in `backend/`
- [x] Create Mongoose connection module
- [x] Create `backend/.env` with `PORT` and `MONGO_URI` (keep out of Git)
- [x] Configure CORS for local React frontend
- [x] Implement `GET /api/health`
- [ ] **Phase Check:** Backend starts, `/api/health` returns JSON, MongoDB connection succeeds, secrets not committed *(Express & `/api/health` verified locally; awaiting user's MongoDB Atlas URI connection test)*

### Phase 3 — User Accounts & Project Management
- [x] Create `User` model (name, email, password hash, created date)
- [x] Create `Project` model (name, description, owner ID, created date)
- [x] Implement registration & login with `bcrypt` and JWT
- [x] Add auth middleware & owner-only checks on project routes
- [x] Connect React Login, Register, and Project CRUD UI
- [ ] **Phase Check:** Register/login works, projects persist, two users cannot access each other's projects *(awaiting live MongoDB Atlas end-to-end test)*

### Phase 4 — Manual API Tester
- [x] Build tester UI: method (`GET`/`POST`/`PUT`/`DELETE`), URL, query params, headers, auth (`none`/`bearer`/`basic`/`API key`), JSON body
- [x] Implement Express + Axios external request executor
- [x] Return status code, response headers, response body, and response time
- [x] Render JSON neatly or plain text for non-JSON responses
- [x] Handle invalid URL/body, timeout, network error, and non-2xx responses
- [x] Add SSRF protection (block localhost, private/internal IPs, cloud metadata targets)
- [ ] **Phase Check:** All 4 HTTP methods work on permitted test APIs; errors and SSRF blocks behave properly *(awaiting live public API test by user)*

### Phase 5 — Saved Requests & Request History
- [x] Create `SavedRequest` model linked to user/project
- [x] Redact secret headers and avoid saving auth secrets / sensitive response bodies by default
- [x] Create `RequestHistory` model (summary, status, response time, timestamp, safe excerpt)
- [x] Build Save, Load, Rename, Delete, and History UI
- [x] Enforce owner protection on all saved request & history endpoints
- [ ] **Phase Check:** Saved requests survive restart, history logs real runs, user isolation holds *(awaiting live MongoDB Atlas test by user)*

### Phase 6 — Endpoint Registration & Scheduled Monitoring
- [x] Create `Endpoint` model (project, name, URL, method, expected status, interval, enabled, optional schema)
- [x] Build endpoint create/edit/delete and enable/disable UI
- [x] Implement manual **Check Now** reusing the safe request executor
- [x] Create `MonitorLog` model (timestamp, status, duration, success/failure, timeout/error, endpoint ID)
- [x] Implement `node-cron` scheduler (prevent duplicate startup/overlaps, skip disabled endpoints)
- [x] Display latest status and check history on Monitoring page
- [ ] **Phase Check:** Manual and scheduled checks persist logs; disabled endpoints skipped; jobs don't pile up *(awaiting live MongoDB Atlas test by user)*

### Phase 7 — JSON Schema Validation
- [x] Allow attaching JSON Schema to an endpoint
- [x] Validate JSON responses in backend using `Ajv`
- [x] Store validation pass/fail and concise mismatch details in `MonitorLog`
- [x] Show mismatch details in Endpoint and Monitoring pages
- [x] Test valid response, missing field, wrong type, invalid JSON, and non-JSON response *(verified locally in `schemaValidator.js` & `/api/tester/execute`; live public-API check pending user confirmation)*
- [ ] **Phase Check:** App distinguishes valid responses from schema mismatches and stores results *(awaiting user live verification)*

### Phase 8 — Prepare Dataset & Train ML Model in Kaggle
- [ ] Open Kaggle Notebook and inspect actual dataset columns (or collected app logs)
- [ ] Select only consistently measurable features (e.g., response time, status code, error/timeout flag, response size, recent summaries)
- [ ] Clean missing/invalid data and document feature calculation formulas
- [ ] Train Isolation Forest with `scikit-learn` and inspect sample predictions / false positives
- [ ] Export model using `joblib`
- [ ] Document dataset source, feature order, preprocessing, and limitations in `ml-training/`
- [ ] **Phase Check:** Notebook runs end-to-end, model exported, specs documented, predictions reviewed

### Phase 9 — Connect ML Model Through FastAPI
- [ ] Create Python venv in `ml-service/` and install compatible FastAPI, Uvicorn, scikit-learn, Pandas, joblib
- [ ] Load model once on service startup; add `POST /predict` and `GET /health`
- [ ] Validate input and enforce exact feature order/preprocessing from training
- [ ] Return prediction and readable label (verify Isolation Forest `1` normal / `-1` anomaly)
- [ ] Test endpoints in FastAPI `/docs`
- [ ] Add Node ML client with timeout and graceful fallback
- [ ] **Phase Check:** FastAPI predicts locally, Node receives prediction, monitoring works if ML service is offline

### Phase 10 — Gemini AI Diagnostics
- [ ] Store Gemini API key only in `backend/.env`
- [ ] Trigger Gemini only on selected failures/alerts (never healthy checks)
- [ ] Strip tokens, passwords, API keys, sensitive headers, and private response content before sending
- [ ] Request structured diagnosis (summary, probable causes, evidence, suggested checks)
- [ ] Validate response, handle quota/network errors, label output as AI suggestions in UI
- [ ] **Phase Check:** Controlled failure stores readable diagnosis, no secrets sent, Gemini errors don't break monitoring

### Phase 11 — Alerts & Incident Grouping
- [ ] Implement alert categories: endpoint down, timeout, unexpected status, slow response, schema mismatch, ML anomaly
- [ ] Tune understandable thresholds to avoid alert noise
- [ ] Create `Incident` model (endpoint, category, first/last occurrence, count, related logs, diagnosis, status, notes)
- [ ] Group repeated alerts for same endpoint/category within defined time window
- [ ] Build Incident list/detail UI with Acknowledge, Resolve, and Notes actions
- [ ] **Phase Check:** Alerts appear, repeated failures update one incident, acknowledge/resolve and recovery work

### Phase 12 — Dashboard & Reports
- [ ] Create backend summary routes (total/healthy/failed endpoints, open incidents, avg response time, anomaly counts)
- [ ] Build Recharts visualizations (latency trend, success/failure ratio, status distribution, anomaly history)
- [ ] Add loading, empty, and error states
- [ ] Build Incident Detail Report (timeline, logs, schema errors, ML result, Gemini diagnosis, resolution)
- [ ] Verify displayed dashboard totals match database records
- [ ] **Phase Check:** Dashboard uses real DB data, charts render, incident report shows complete evidence

### Phase 13 — Full Testing & Security Review
- [ ] Test auth, token expiry, and two-user isolation
- [ ] Test API Tester methods, params, headers, auth, invalid JSON, timeout, network errors
- [ ] Test saved requests, history, scheduler, disabled endpoints, persistence
- [ ] Test schema mismatch, ML unavailable, Gemini quota/error, incident grouping, dashboard totals
- [ ] Security audit: SSRF, secrets, bcrypt, JWT, rate limits, size limits, timeouts, CORS, ownership
- [ ] Write complete `README.md` (purpose, features, architecture, install/run, env vars, tests, limitations, screenshots)
- [ ] **Phase Check:** Critical issues fixed, flows & failure cases tested, README complete

### Phase 14 — Deploy & Prepare Demo
- [ ] Push safe code to GitHub (exclude `.env` and credentials)
- [ ] Configure production MongoDB Atlas database
- [ ] Deploy Express backend with secure environment variables
- [ ] Deploy FastAPI ML service (verify artifact size, dependencies, cold starts)
- [ ] Deploy React frontend with production backend API URL and CORS
- [ ] Verify scheduler reliability on hosting platform (watch out for sleeping hosts)
- [ ] Rehearse end-to-end demo: healthy -> failure/schema change -> log -> alert -> incident -> ML/Gemini -> resolve
- [ ] **Phase Check:** Public app works end-to-end, all services connected, scheduler reliable, demo passes

---

## Final 15-Point Project Sign-Off

1. [ ] Registration/login works; users see only their own projects.
2. [ ] Project and endpoint create/edit/delete works.
3. [ ] API Tester supports GET/POST/PUT/DELETE, query params, headers, auth, and JSON body.
4. [ ] Response status, duration, headers, body, and errors display.
5. [ ] Saved requests and request history persist.
6. [ ] Endpoints can be checked manually and on a schedule.
7. [ ] Monitoring logs are stored and visible.
8. [ ] JSON Schema detects missing fields and wrong types.
9. [ ] Kaggle notebook, dataset source, features, model, and limitations are documented.
10. [ ] FastAPI prediction is integrated with Node.
11. [ ] Gemini diagnostics work without sending secrets.
12. [ ] Alerts and incident grouping work; incidents can be acknowledged/resolved.
13. [ ] Dashboard/report use real data.
14. [ ] Security and failure tests are documented.
15. [ ] Deployment, README, architecture diagram, screenshots, and demo script are ready.
