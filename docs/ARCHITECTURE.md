# System Architecture — Cooperative Connect AI

**SIH Problem Statement:** 26088 — *Multilingual Cooperative Governance & Legal Assistance Chatbot*

## 1. High-Level Architecture

```mermaid
flowchart TD
    User["Farmer / Cooperative Member / Admin Browser"] -->|"HTTPS / React 18 SPA"| ViteApp["Frontend (React + Vite + Tailwind + Recharts)"]
    ViteApp -->|"Axios (withCredentials + In-Memory JWT)"| FastAPI["FastAPI Backend (Uvicorn ASGI)"]
    ViteApp -->|"WebSocket /api/notifications/ws"| FastAPI

    subgraph Security & Middleware
        FastAPI --> CORS["Explicit Origin CORS Middleware"]
        FastAPI --> AuthDeps["RBAC Permissions (Argon2id + HS256 JWT + Rotating Refresh Cookie + JTI Blacklist)"]
    end

    subgraph Domain Services
        FastAPI --> LangSvc["Multilingual Service (EN, TE, HI, TA, KN, ML + Auto)"]
        FastAPI --> RAGSvc["RAG Pipeline (PyMuPDF + MiniLM Embeddings + FAISS)"]
        FastAPI --> GrvSvc["Grievance Lifecycle & Attachment Streamer"]
        FastAPI --> NotifSvc["Notifications & Announcements Engine"]
        FastAPI --> AnalyticsSvc["Privacy-Safe Analytics & PyMuPDF Report Exporter"]
        FastAPI --> CoopSvc["Cooperative Directory, Search & Membership Guide"]
        FastAPI --> AgriSvc["Agricultural Advisory, IPM, Soil & Optional Weather"]
    end

    RAGSvc -->|"Embeddings + Grounded Context"| Gemini["Google Gemini API (google-genai SDK)"]
    DomainServices["SQLAlchemy ORM Layer"] --> DB[("SQLite (Dev) / PostgreSQL (Prod)")]
    RAGSvc --> FAISS[("Persistent FAISS Index + Chunk Metadata")]
```

## 2. Frontend Architecture
- **State Management**:
  - `AuthContext.jsx`: In-memory short-lived JWT access token (`api.js`), silent session bootstrap via `HttpOnly` refresh cookie (`POST /api/auth/refresh`), role flags (`isAuthenticated`, `isAdmin`, `isSuperAdmin`), and zero `localStorage` auth token storage.
  - `AppContext.jsx`: Multilingual selection (`auto`, `en`, `te`, `hi`, `ta`, `kn`, `ml`), sidebar collapse state, search state.
- **Route Guards**:
  - `<ProtectedRoute>`: Redirects unauthenticated visitors to `/login`.
  - `<RoleBasedRoute allowedRoles={["admin", "super_admin"]}>`: Restricts administrative analytics, grievance triage, announcements, cooperatives, and user management pages.
- **UI Theme**: Consistent Navy (`#123B65`), Teal (`#0F9D91`), White cards, Light Gray (`#F5F7FA`), Lucide icons, and Recharts data visualizations.

## 3. Backend Architecture
- **Layered Separation**: `routes/` (HTTP validation & RBAC dependencies) -> `services/` (business logic, RAG, AI safety prompts, exports) -> `database/` (`*_repository.py` SQLAlchemy queries) -> `models/` (ORM tables + Pydantic schemas) -> `utils/` (`config.py`, `security.py`, `permissions.py`, `languages.py`).
- **AI & RAG Workflow**:
  1. Language resolved automatically (`lang` Unicode script / Hinglish / native keywords) or via manual selection (`LanguageService`).
  2. Uploaded PDFs extracted page-by-page (`PyMuPDF`), chunked cleanly (`TextChunker`), embedded (`paraphrase-multilingual-MiniLM-L12-v2`), and stored in persistent `FAISS IndexFlatIP`.
  3. Retrieved document chunks are tagged strictly as untrusted reference text inside `<document_context>` tags with citations (`document_name`, `page`, `similarity`).
  4. Missing Gemini configuration or insufficient document evidence produces honest user messages rather than fabricated facts.
