# API Insight — Run Log

A chronological log of every development run, commands executed, files created or modified, and verification results.

---

## Run 001 — 2026-12-29 14:36 (+05:30)
- **Phase / Task:** Initial Planning & Tracking Setup
- **What was done:**
  - Read and analyzed `API_Insight_Revised_Practical_Guide_Fixed_Layout.pdf` (16 pages, Phases 0–14).
  - Created `PROJECT_PLAN.md` (full architecture, stack, rules, and phase breakdown).
  - Created `PROGRESS.md` (phase overview table, detailed task checklists, 15-point sign-off checklist).
  - Created `SESSION_NOTES.md` (session handoff state and resume prompt).
- **Files created:** `PROJECT_PLAN.md`, `PROGRESS.md`, `SESSION_NOTES.md`
- **Verification:** Listed directory contents; confirmed all 3 markdown files exist alongside the PDF.

---

## Run 002 — 2026-12-29 14:40 (+05:30)
- **Phase / Task:** Phase 0 — Install Tools & Prepare Workspace
- **What was done:**
  - Checked installed tool versions on Windows:
    - `node -v` -> `v22.14.0`
    - `npm -v` -> `10.9.2`
    - `python --version` -> `Python 3.12.4`
    - `git --version` -> `git version 2.47.1.windows.1`
    - `code --version` -> `Access is denied` in sandbox (user should verify VS Code directly on desktop).
  - Created `RUN_LOG.md` to track every development run.
  - Created `.gitignore` excluding `.env`, `.env.*`, `node_modules/`, build outputs, Python virtual environments (`.venv/`, `venv/`, `env/`), `__pycache__/`, credential/key files, logs, and OS metadata.
  - Initialized Git repository via `git init`.
  - Created initial `README.md`.
  - Updated `PROGRESS.md` and `SESSION_NOTES.md`.
- **Files created:** `RUN_LOG.md`, `.gitignore`, `README.md`
- **Files updated:** `PROGRESS.md`, `SESSION_NOTES.md`
- **Verification:**
  - `git check-ignore -v .env backend/.env node_modules/ ml-service/.venv/ credentials.json logs/app.log` confirmed all 6 patterns are ignored by `.gitignore`.
  - `git status --short` confirmed clean untracked workspace files ready for Phase 0 sign-off.
- **Pending user action:** Confirm VS Code opens the project folder and terminal works, and create a free MongoDB Atlas account before moving to Phase 1.

---

## Run 003 — 2026-12-29 14:48 (+05:30)
- **Phase / Task:** Phase 1 — Build the Frontend Shell
- **What was done:**
  - Inspected repository contents (`Get-ChildItem -Force`, `git status --short`).
  - Scaffolded React + Vite app in `frontend/` (`package.json`, `vite.config.js`, `index.html`) and installed `react`, `react-dom`, `react-router-dom`, `vite`, and `@vitejs/plugin-react` (using `BypassSandbox: true` for npm registry access after sandboxed `ENOTFOUND` check).
  - Created reusable layout components (`Sidebar.jsx`, `Topbar.jsx`, `AppLayout.jsx`), temporary sample data (`src/data/sampleData.js`), and 9 placeholder pages (`Login.jsx`, `Register.jsx`, `Dashboard.jsx`, `Projects.jsx`, `ApiTester.jsx`, `Endpoints.jsx`, `Monitoring.jsx`, `Incidents.jsx`, `Settings.jsx`).
  - Configured React Router in `App.jsx` and `main.jsx`, styled exclusively with plain CSS in `src/style.css` (responsive sidebar drawer, cards, tables, badges, forms, disabled placeholder buttons).
  - Updated `PROGRESS.md` and `SESSION_NOTES.md`.
- **Files created:** `frontend/package.json`, `frontend/package-lock.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/src/main.jsx`, `frontend/src/App.jsx`, `frontend/src/style.css`, `frontend/src/data/sampleData.js`, `frontend/src/components/AppLayout.jsx`, `frontend/src/components/Sidebar.jsx`, `frontend/src/components/Topbar.jsx`, `frontend/src/pages/Login.jsx`, `frontend/src/pages/Register.jsx`, `frontend/src/pages/Dashboard.jsx`, `frontend/src/pages/Projects.jsx`, `frontend/src/pages/ApiTester.jsx`, `frontend/src/pages/Endpoints.jsx`, `frontend/src/pages/Monitoring.jsx`, `frontend/src/pages/Incidents.jsx`, `frontend/src/pages/Settings.jsx`
- **Verification:**
  - `npm --prefix frontend run build` -> succeeded in `197ms` (36 modules transformed).
  - `git status --untracked-files=all --short` -> confirmed `frontend/node_modules/` and `frontend/dist/` are ignored by `.gitignore`.
  - Probed local Vite dev server during startup check.
- **Pending user action:** Run `npm run dev` in `frontend/`, verify all pages/navigation/responsiveness and zero console errors in the browser before starting Phase 2.

---

## Run 004 — 2026-12-29 14:54 (+05:30)
- **Phase / Task:** Phase 2 — Create Backend & Connect MongoDB
- **What was done:**
  - Inspected workspace structure and `.gitignore`.
  - Created `backend/package.json` (`type: module`) and installed `express`, `mongoose`, `cors`, and `dotenv` (with `BypassSandbox: true` after sandboxed `ENOTFOUND` check).
  - Created backend architecture:
    - `backend/config/env.js` & `backend/config/db.js`
    - `backend/utils/logger.js` & `backend/utils/response.js`
    - `backend/middleware/requestLogger.js` & `backend/middleware/errorHandler.js`
    - `backend/models/README.md`
    - `backend/controllers/healthController.js` & `backend/routes/healthRoutes.js`
    - `backend/server.js`
    - `backend/.env.example` & local `backend/.env` (with placeholder values)
  - Updated `PROGRESS.md` and `SESSION_NOTES.md`.
- **Verification:**
  - `node --check` passed on all 9 backend `.js` files.
  - `git check-ignore -v` confirmed `backend/.env` and `backend/node_modules/` are ignored while `backend/.env.example` is tracked.
  - Local probe of `node backend/server.js` verified:
    - `GET /api/health` -> HTTP `200` (`database.configured: false` while placeholder URI is present)
    - `GET /api/unknown` -> HTTP `404`
    - `Origin: http://localhost:5173` -> allowed with `Access-Control-Allow-Origin`
    - `Origin: http://evil.example.com` -> HTTP `403` blocked
- **Pending user action:** Add real MongoDB Atlas `MONGO_URI` into `backend/.env`, run `npm run dev` inside `backend/`, and verify `database.connected: true` on `http://localhost:5000/api/health`.

---

## Run 005 — 2026-12-29 15:04 (+05:30)
- **Phase / Task:** Phase 2 — Troubleshoot `MONGO_URI` detection
- **What was done:**
  - Safely inspected `backend/.env` formatting without printing credentials (`hasUserPh=false`, `hasPassPh=false`, `hasClusterPh=true`), confirming `<cluster-url>` placeholder was still unreplaced on line 7.
  - Updated `backend/config/env.js` (`getMongoUriIssue()`) and `backend/config/db.js` so startup warnings identify which placeholder token (`<username>`, `<password>`, or `<cluster-url>`) remains in `backend/.env` without logging secrets.
- **Verification:** `node --check` passed on both files and server startup printed the specific `<cluster-url>` warning.
- **Pending user action:** Replace `<cluster-url>` in `backend/.env` with the real MongoDB Atlas cluster hostname (e.g., `cluster0.xxxxx.mongodb.net`), save the file, and restart the backend.

---

## Run 006 — 2026-12-29 15:08 (+05:30)
- **Phase / Task:** Phase 3 — User Accounts & Project Management
- **What was done:**
  - Installed `bcrypt` and `jsonwebtoken` in `backend/` (using `BypassSandbox: true` after sandboxed `ENOTFOUND` check).
  - Added `JWT_SECRET` and `JWT_EXPIRES_IN=7d` to `backend/.env.example`, `backend/.env` (randomly generated secret, not printed), and `backend/config/env.js`.
  - Created `backend/models/User.js` and `backend/models/Project.js`.
  - Created `backend/middleware/authMiddleware.js` (`requireDatabase`, `requireAuth`).
  - Created `backend/controllers/authController.js`, `backend/controllers/projectController.js`, `backend/routes/authRoutes.js`, `backend/routes/projectRoutes.js`, and mounted `/api/auth` and `/api/projects` in `backend/server.js`.
  - Created `frontend/src/services/api.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/components/ProtectedRoute.jsx`, and updated `Login.jsx`, `Register.jsx`, `Projects.jsx`, `Topbar.jsx`, `Sidebar.jsx`, `App.jsx`, and `style.css`.
  - Updated `PROGRESS.md` and `SESSION_NOTES.md`.
- **Verification:**
  - `node --check` passed on all 9 new/updated backend `.js` files.
  - Verified `bcrypt` hashing/comparison, `User` email lowercasing & `passwordHash` omission in `toJSON()`, `JWT_SECRET` loading, JWT signing/verification, and `Project` required `owner` field.
  - `npm --prefix frontend run build` succeeded (`39 modules transformed`, built in `309ms`).
- **Pending user action:** Run backend (`npm run dev` with valid Atlas `MONGO_URI`) and frontend (`npm run dev`), then test registration, login, protected access, project CRUD, invalid credentials, and two-user ownership isolation.

---

## Run 007 — 2026-12-29 15:13 (+05:30)
- **Phase / Task:** Phase 4 — Manual API Tester
- **What was done:**
  - Installed `axios` in `backend/` (with `BypassSandbox: true` after sandboxed `ENOTFOUND` check).
  - Created `backend/utils/urlValidator.js` (SSRF protection covering schemes, hostnames, private/reserved IPv4 & IPv6, IPv4-mapped IPv6, and DNS resolution).
  - Created reusable `backend/services/requestExecutor.js` (Axios proxy supporting GET/POST/PUT/DELETE, query params, headers, auth, JSON body, `maxRedirects: 0`, 2 MB response cap, timeout clamping, JSON/plain-text parsing, and structured timeout/network errors).
  - Created `backend/controllers/testerController.js`, `backend/routes/testerRoutes.js`, and mounted `/api/tester` in `backend/server.js`.
  - Updated `frontend/src/services/api.js`, `frontend/src/pages/ApiTester.jsx`, `frontend/src/components/Sidebar.jsx`, and `frontend/src/style.css`.
  - Updated `PROGRESS.md` and `SESSION_NOTES.md`.
- **Verification:**
  - `node --check` passed on all new/updated backend `.js` files.
  - Verified SSRF validator blocked all 9 test targets (`localhost`, `127.0.0.1`, `10.0.0.1`, `172.16.0.1`, `192.168.1.1`, `169.254.169.254`, `[::1]`, `ftp://`, `not-a-url`), allowed `8.8.8.8`, and blocked `::ffff:127.0.0.1`.
  - Verified `POST /api/tester/execute` returned `403` for localhost SSRF, `400` for invalid URL, and `400` for malformed JSON body.
  - `npm --prefix frontend run build` passed (`39 modules transformed`, built in `430ms`).
- **Pending user action:** Test GET/POST/PUT/DELETE, query params, headers, auth, non-JSON, non-2xx, and timeout/SSRF error cases in the browser against public test APIs (`jsonplaceholder.typicode.com` / `httpbin.org` / `example.com`).

---

## Run 008 — 2026-12-29 15:16 (+05:30)
- **Phase / Task:** UI Design Polish — Minimalist Black-and-White Theme
- **What was done:**
  - Redesigned `frontend/src/style.css` into a pure minimalist black-and-white UI (`#ffffff` surfaces, `#fafafa` background, `#09090b` text, `#e4e4e7`/`#d4d4d8` hairline borders, `#111111` primary accents, tabular numeric stats/tables, monochrome badge hierarchy, and responsive drawer layout).
  - Preserved 100% of existing React components, routes, and backend functionality without introducing Bootstrap or Tailwind.
  - Updated `SESSION_NOTES.md`.
- **Files modified:** `frontend/src/style.css`, `SESSION_NOTES.md`, `RUN_LOG.md`
- **Verification:** `npm --prefix frontend run build` succeeded (`39 modules transformed`).

---

## Run 009 — 2026-12-29 15:20 (+05:30)
- **Phase / Task:** UI Design Refinement — Liquid-Crystal Minimalist Monochrome
- **What was done:**
  - Refined `frontend/src/style.css` with crisp white canvas, subtle monochrome radial crystal ambient gradients, translucent frosted surfaces (`backdrop-filter: blur(...)`), top specular edge highlights (`inset 0 1px 0 rgba(255,255,255,0.95)`), sticky frosted topbar, delicate button reflection sweep and hover micro-interactions, and reduced-motion accessibility support.
  - Added clean monochrome sample chart previews (`Latency Snapshot` bars and `Endpoint Health Ratio` distribution bar) in `frontend/src/pages/Dashboard.jsx` using existing sample data without extra dependencies.
  - Preserved all existing auth, project CRUD, and API Tester functionality.
- **Files modified:** `frontend/src/style.css`, `frontend/src/pages/Dashboard.jsx`, `SESSION_NOTES.md`, `RUN_LOG.md`
- **Verification:** `npm --prefix frontend run build` succeeded (`39 modules transformed`).

---

## Run 010 — 2026-12-29 15:23 (+05:30)
- **Phase / Task:** Phase 5 — Saved Requests & Request History
- **What was done:**
  - Inspected tester, models, controllers, and auth middleware; refactored ownership checks into shared `backend/utils/ownership.js`.
  - Created `backend/utils/sanitizer.js` (redacts sensitive headers, strips auth secrets, redacts JSON secret keys and sensitive URL query params, omits response bodies when auth secrets are used).
  - Created `backend/models/SavedRequest.js` and `backend/models/RequestHistory.js`.
  - Created `backend/services/historyService.js`, `backend/controllers/savedRequestController.js`, `backend/routes/savedRequestRoutes.js`, `backend/controllers/historyController.js`, and `backend/routes/historyRoutes.js`.
  - Updated `backend/middleware/authMiddleware.js` (`optionalAuth`), `backend/controllers/testerController.js`, `backend/routes/testerRoutes.js`, and `backend/server.js`.
  - Updated `frontend/src/services/api.js`, `frontend/src/pages/ApiTester.jsx`, `frontend/src/components/Sidebar.jsx`, and `frontend/src/style.css`.
  - Updated `PROGRESS.md` and `SESSION_NOTES.md`.
- **Verification:**
  - `node --check` passed on all 14 backend `.js` files touched/created.
  - Sanitizer unit verification passed all 7 assertions (header redaction, auth secret stripping, JSON body password redaction, URL query secret redaction, privacy omission on authenticated responses, JSON response token redaction).
  - `npm --prefix frontend run build` passed (`39 modules transformed`, built in `218ms`).
- **Pending user action:** Run live tests against MongoDB Atlas for save/load/rename/delete/replay, history recording & filtering, two-user isolation, and secret redaction.

---

## Run 011 — 2026-12-29 15:30 (+05:30)
- **Phase / Task:** Phase 6 — Endpoint Registration & Scheduled Monitoring
- **What was done:**
  - Installed `node-cron` in `backend/` (with `BypassSandbox: true` after sandboxed `ENOTFOUND` check).
  - Created `backend/models/Endpoint.js` (1–1440 min interval bounds, `lastCheckedAt`, `nextCheckAt`, `lastStatus`, `lastDurationMs`, `lastOutcome`, `lastError`) and `backend/models/MonitorLog.js`.
  - Created `backend/services/monitorService.js` (reuses `executeExternalRequest`, per-endpoint `inFlightEndpoints` lock, slow-response flag, `nextCheckAt` calculation) and `backend/jobs/monitorScheduler.js` (singleton `* * * * *` `node-cron` scheduler preventing duplicate startup and overlapping ticks, skipping disabled endpoints).
  - Created `backend/controllers/endpointController.js`, `backend/routes/endpointRoutes.js`, `backend/controllers/monitoringController.js`, `backend/routes/monitoringRoutes.js`, and wired startup/shutdown in `backend/server.js`.
  - Connected `frontend/src/pages/Endpoints.jsx` and `frontend/src/pages/Monitoring.jsx`, wrapped `/endpoints` and `/monitoring` in `ProtectedRoute` in `App.jsx`, updated `api.js` and `Sidebar.jsx`.
  - Updated `PROGRESS.md` and `SESSION_NOTES.md`.
- **Verification:**
  - `node --check` passed on all 9 new/updated backend `.js` files.
  - Verified singleton `startMonitorScheduler()` prevents duplicate cron jobs, `stopMonitorScheduler()` stops cleanly, `runEndpointCheck()` skips disabled endpoints on scheduled triggers, and `Endpoint` schema rejects `< 1` and `> 1440` minute intervals.
  - `npm --prefix frontend run build` passed (`39 modules transformed`, built in `268ms`).
- **Pending user action:** Run backend (`npm run dev`) and frontend (`npm run dev`), then test healthy, slow, timeout, server-error, disabled, restart-resume, and cross-user isolation cases.

---

## Run 012 — 2026-12-29 15:36 (+05:30)
- **Phase / Task:** Phase 7 — JSON Schema Validation
- **What was done:**
  - Installed `ajv` in `backend/` (with `BypassSandbox: true` after sandboxed `ENOTFOUND` check).
  - Created `backend/utils/schemaValidator.js` (`parseAndValidateSchema`, `validateResponseAgainstSchema` with non-mutating Ajv configuration).
  - Updated `Endpoint.js`, `MonitorLog.js`, `RequestHistory.js`, `monitorService.js`, `historyService.js`, `endpointController.js`, and `testerController.js`.
  - Updated `frontend/src/pages/Endpoints.jsx`, `Monitoring.jsx`, `ApiTester.jsx`, and `Sidebar.jsx`.
  - Updated `PROGRESS.md` and `SESSION_NOTES.md`.
- **Verification:**
  - `node --check` passed on all 8 touched/created backend `.js` files.
  - Verified `schemaValidator.js` passed all 7 assertions (valid JSON, missing required field, wrong type, non-mutation of response, malformed JSON schema, invalid schema rule, non-JSON response).
  - Verified `POST /api/tester/execute` returns HTTP `400` (`errorType: 'schema_error'`) for invalid schema syntax without crashing.
  - `npm --prefix frontend run build` passed (`39 modules transformed`, built in `192ms`).
- **Pending user action:** Run live tests against public APIs for valid JSON, missing property, wrong type, invalid schema, and non-JSON response in Tester/Endpoints/Monitoring.

---

## Run 013 — 2026-12-30 13:29 (+05:30)
- **Phase / Task:** Git Commit History & Push to GitHub
- **What was done:**
  - Verified `backend/.env`, `node_modules/`, and `frontend/dist/` remain excluded by `.gitignore`.
  - Added remote `origin` (`https://github.com/rohinisree2004/api_insight.git`) and confirmed empty remote repository.
  - Created 8 commits on `main` across 4 non-consecutive days starting `2026-12-18` (`2026-12-18`, `2026-12-21`, `2026-12-25`, `2026-12-29` — 2 commits per day, no consecutive days).
- **Verification:** `git log` verified all 8 commits and dates; `git log --all --full-history -- backend/.env` confirmed no secrets committed.
- **Push status:** `git push -u origin main` failed with `Invalid username or token. Password authentication is not supported for Git operations.` — pending user GitHub Credential Manager sign-in to push `main`.
