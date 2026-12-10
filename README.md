# Cooperative Connect AI – Multilingual Cooperative Governance & Legal Assistance Platform

**Smart India Hackathon (SIH) Problem Statement:** 26088

---

## 1. Project Introduction & Problem Statement
Farmers, cooperative society members, and rural stakeholders frequently face barriers understanding cooperative society acts, registering societies, evaluating government welfare schemes, accessing agronomy support, and filing/tracking grievances—especially when documentation is complex and only published in English.

**Cooperative Connect AI** solves this through an integrated, multilingual, RAG-grounded web platform unifying legal assistance, government scheme intelligence, digital cooperative directory services, AI agricultural advisory, grievance tracking, real-time notifications, role-based access control, and administrative analytics.

## 2. Project Objectives & Complete Feature List
- **Overview Dashboard**: Live SQLite-backed metrics (grievances, knowledge base docs, schemes, directory records), published announcements, quick access modules, and per-user recent alerts/inquiries.
- **Multilingual AI Assistant & Voice Assistant**: Supports **English, Telugu (తెలుగు), Hindi (हिन्दी), Tamil (தமிழ்), Kannada (ಕನ್ನಡ), and Malayalam (മലയാളം)** plus automatic script/language detection, Web Speech API microphone input (`en-IN`, `te-IN`, `hi-IN`, `ta-IN`, `kn-IN`, `ml-IN`), editable transcripts, and speech playback controls.
- **PDF Knowledge Base & RAG Pipeline**: Upload multi-page PDFs, extract text via PyMuPDF, generate multilingual vector embeddings (`paraphrase-multilingual-MiniLM-L12-v2`), index in persistent FAISS, and ground AI answers with exact document names and page citations.
- **Government Schemes & Cooperative Laws**: Searchable official schemes with a Preliminary Eligibility Checker, Central (MSCS Act, 2002) vs State jurisdiction comparisons, and 8-step Cooperative Society Registration guidance.
- **Cooperative Society Digital Directory (`/cooperatives`)**: Searchable & filterable directory across 9 cooperative categories, state/district/service filters, interactive coordinate map view, membership guidance, and admin verification & audit logging.
- **AI Agricultural Assistance (`/agriculture`)**: Stage-wise Crop Advisory, Crop Disease directory, IPM Pest Management guide, Soil Health Card educational analyzer, honest unavailable-weather seasonal precautions fallback, and safe agricultural AI chatbot.
- **Financial Literacy (`/finance`)**: Interactive educational guides on budgeting, cooperative banking, loan safety, digital fraud awareness, and Simple Interest / Compound Interest / Monthly EMI calculators.
- **Grievance Registration & Tracking (`/grievances`)**: `GRV-YYYY-NNNNNN` ticket generation, optional AI triage, magic-byte-validated PDF/image attachments, full 7-status lifecycle, and public tracking lookup.
- **Real-Time Notifications & Announcements (`/notifications`)**: Per-user notification center, live WebSocket alerts, preferences, and admin announcement broadcasting.
- **Analytics & Reporting (`/admin/analytics`, `/admin/reports`)**: Recharts dashboards computed strictly from SQLite records plus anonymized CSV and PyMuPDF PDF report exports.
- **Authentication & RBAC (`/login`, `/register`, `/profile`)**: Argon2id password hashing, short-lived JWT access tokens + rotating `HttpOnly` refresh cookies, JTI logout blacklisting, password reset tokens, and strict `citizen`, `admin`, and `super_admin` permissions.

## 3. Technology Stack
- **Frontend**: React 18, Vite 6, Tailwind CSS 4, React Router 7, Lucide React, Recharts, Axios
- **Backend**: Python 3.12, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2, PyJWT, argon2-cffi
- **AI / RAG**: `google-genai` (Google Gemini SDK), `sentence-transformers`, `faiss-cpu`, `PyMuPDF`
- **Database**: SQLite (`cooperative_ai.db` locally; SQLAlchemy ORM structured for PostgreSQL)

## 4. Architecture & Documentation Suite
See detailed technical documentation in `docs/`:
- [System Architecture & Mermaid Diagram](docs/ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Design & Backup/Migration Guide](docs/DATABASE_DESIGN.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [User Guide](docs/USER_GUIDE.md)

### AI & RAG Workflow
1. User selects a language or `Auto-Detect`; `LanguageService` detects script/keywords and builds explicit Gemini response instructions.
2. `PDFProcessor` + `TextChunker` + `EmbeddingService` index uploaded PDFs into persistent `FAISS IndexFlatIP`.
3. `RetrievalService` fetches top matching chunks above similarity threshold and injects them inside `<document_context>` (treated strictly as untrusted reference data).
4. Responses cite exact document titles and page numbers; when evidence is missing or `GEMINI_API_KEY` is unset, honest fallback/status messages are returned without inventing facts.

---

## 5. Installation & Windows 11 Setup Commands

### Backend Setup
```powershell
cd C:\Users\sasub\.gemini\antigravity\scratch\cooperative-ai\backend
.\.venv\Scripts\python.exe -m uvicorn --version
# If creating a fresh environment:
# python -m venv .venv
# .\.venv\Scripts\pip install -r requirements.txt
```
Create `backend/.env` from `backend/.env.example`:
```env
ENVIRONMENT="development"
CORS_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"
DATABASE_URL="sqlite:///./cooperative_ai.db"
SECRET_KEY="replace-with-random-32-byte-secret"
ALGORITHM="HS256"
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
GEMINI_API_KEY="your_gemini_api_key"
GEMINI_MODEL="gemini-2.5-flash"
WEATHER_API_KEY=""
```

### Provision Initial Administrator Account (No Hardcoded Credentials)
```powershell
cd C:\Users\sasub\.gemini\antigravity\scratch\cooperative-ai\backend
.\.venv\Scripts\python.exe -m scripts.create_admin --role super_admin
```

### Frontend Setup
```powershell
cd C:\Users\sasub\.gemini\antigravity\scratch\cooperative-ai\frontend
npm.cmd install
```
Optional `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_BASE_URL=http://localhost:8000
```

---

## 6. Running the Complete Project
1. **Start Backend** (Terminal 1):
   ```powershell
   cd C:\Users\sasub\.gemini\antigravity\scratch\cooperative-ai\backend
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```
2. **Start Frontend** (Terminal 2):
   ```powershell
   cd C:\Users\sasub\.gemini\antigravity\scratch\cooperative-ai\frontend
   npm.cmd run dev
   ```
3. **Access URLs**:
   - Frontend Dashboard: `http://localhost:5173`
   - Backend Health: `http://127.0.0.1:8000/health`
   - OpenAPI / Swagger Docs: `http://127.0.0.1:8000/docs`
   - ReDoc Docs: `http://127.0.0.1:8000/redoc`

---

## 7. Running Automated Tests & Production Build
```powershell
# Automated Backend Integration & Security Suite (isolated temp DB; mocks external AI cleanly)
cd C:\Users\sasub\.gemini\antigravity\scratch\cooperative-ai\backend
.\.venv\Scripts\python.exe -u -m unittest discover -s tests -v

# Frontend Production Build
cd C:\Users\sasub\.gemini\antigravity\scratch\cooperative-ai\frontend
npm.cmd run build
```

---

## 8. Deployment Preparation (Vercel / Netlify & Render / PostgreSQL)
- **Frontend (Vercel / Netlify)**: Set root directory to `frontend`, build command `npm run build`, output directory `dist`, environment variable `VITE_API_BASE_URL=https://<your-backend-domain>`. SPA fallback routing is configured in `frontend/vercel.json` and `frontend/public/_redirects`.
- **Backend (Render / Railway / Cloud VM)**: Set root directory to `backend`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, set `ENVIRONMENT=production`, strong `SECRET_KEY`, `CORS_ORIGINS=https://<your-frontend-domain>`, `GEMINI_API_KEY`, and `DATABASE_URL` pointing to a managed PostgreSQL instance (`postgresql+psycopg2://...`).
- **Database Migration & Backup**: SQLAlchemy automatically initializes tables on startup against SQLite or PostgreSQL; back up `cooperative_ai.db` and `backend/data/` regularly in local deployments.

---

## 9. Security, Demo Guide, Limitations & Future Scope
- **Security**: Argon2id password hashing, `HttpOnly` `SameSite=Lax` cookies, short-lived JWTs + JTI revocation list on logout, rotating refresh tokens with reuse revocation, role checks on every admin route (`401`/`403`), magic-byte attachment checks, CSV formula-injection escaping, and non-PII analytics aggregation.
- **Demo Walkthrough**: Register a citizen account &rarr; upload a cooperative law PDF in Knowledge Base &rarr; ask RAG questions in multiple languages &rarr; inspect Cooperative Directory & Agricultural modules &rarr; register & track a grievance &rarr; sign in as provisioned Super Admin to update grievance status, verify a cooperative society, and download CSV/PDF reports.
- **Known Limitations**: Live Gemini answers require a valid `GEMINI_API_KEY`; live weather requires connecting a weather provider with `WEATHER_API_KEY`; password reset email delivery requires valid SMTP credentials (falling back to development-only token output when `ENVIRONMENT=development`); speech recognition depends on browser Web Speech API support.
- **Future Enhancements**: Live IMD/agrometeorological weather feed, multimodal crop-disease vision model, SMS OTP gateway notifications, and official State Registrar API sync.
