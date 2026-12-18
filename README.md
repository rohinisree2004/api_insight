# API Insight

**A Unified Platform for API Quality Monitoring and AI-Based Diagnostics**

API Insight is an MCA project for testing APIs manually, saving reusable requests, monitoring registered endpoints on a schedule, validating JSON responses against schemas, flagging unusual measurements with Machine Learning (Isolation Forest), and generating troubleshooting suggestions with Gemini AI.

> **Core Reliability Design:** Basic monitoring (HTTP status, timeouts, network errors, and JSON Schema checks) works independently even when the ML service or Gemini API is offline.

---

## Planned Tech Stack

- **Frontend:** React + Vite, React Router, Plain CSS (no Bootstrap/Tailwind), Recharts
- **Backend:** Node.js + Express, MongoDB + Mongoose, bcrypt, JWT, Axios, `node-cron`, Ajv
- **ML Training & Serving:** Python 3, scikit-learn (Isolation Forest), Pandas, joblib, FastAPI, Uvicorn
- **AI Diagnostics:** Gemini API (called strictly from the Express backend with sanitized payloads)

---

## Project Tracking Files

- [`PROJECT_PLAN.md`](./PROJECT_PLAN.md) — Architecture, rules, target folder layout, and Phase 0–14 roadmap
- [`PROGRESS.md`](./PROGRESS.md) — Phase and task checkboxes for tracking completion
- [`SESSION_NOTES.md`](./SESSION_NOTES.md) — Current state and resume prompt across sessions
- [`RUN_LOG.md`](./RUN_LOG.md) — Chronological log of work done in each run

---

## Current Status

- **Phase 0:** Workspace setup, tool checks, Git initialization, `.gitignore`, and `README.md`
- Folders such as `frontend/`, `backend/`, `ml-training/`, and `ml-service/` will be added phase by phase as needed.
