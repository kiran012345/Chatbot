# API Documentation — Cooperative Connect AI

Base URL (Local Development): `http://127.0.0.1:8000`
Interactive OpenAPI Docs: `http://127.0.0.1:8000/docs` | ReDoc: `http://127.0.0.1:8000/redoc`

---

## Authentication & User Profile
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register citizen/member/farmer account (`citizen` role only, Argon2id) |
| `POST` | `/api/auth/login` | Public | Verify email/password, issue JWT + `HttpOnly` cookies |
| `POST` | `/api/auth/token` | Public | OAuth2 Password Flow token endpoint |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token cookie and renew access JWT |
| `POST` | `/api/auth/logout` | Auth | Revoke refresh token + blacklist access `jti` + clear cookies |
| `GET` | `/api/auth/me` | User | Return active user profile |
| `POST` | `/api/auth/forgot-password` | Public | Issue single-use hashed password reset token |
| `POST` | `/api/auth/reset-password` | Public | Verify reset token and update password |
| `GET` / `PATCH` | `/api/users/me` | User | View or update permitted profile fields (roles blocked `403`) |
| `POST` | `/api/users/change-password` | User | Change password after verifying current password |
| `GET` / `PATCH` | `/api/admin/users/*` | Admin / Super Admin | User directory, account status (`admin`), role updates (`super_admin`) |

## Multilingual RAG Chatbot & Voice Telemetry
- `POST /api/chat` — Send multilingual query (`en`, `te`, `hi`, `ta`, `kn`, `ml`, `auto`) with FAISS RAG retrieval & citations.
- `GET /api/chat/health`, `GET /api/chat/languages` — Readiness check and supported language metadata.
- `POST /api/analytics/track-voice` — Authenticated privacy-safe voice recognition/playback counter.

## Document Knowledge Base (RAG)
- `POST /api/documents/upload` *(Authenticated)* — Multi-PDF upload, PyMuPDF extraction, MiniLM embedding & FAISS indexing.
- `GET /api/documents`, `GET /api/documents/health`, `GET /api/documents/{id}`, `GET /api/documents/{id}/view` — Document browsing & PDF viewer.
- `POST /api/documents/search-preview` — Semantic similarity chunk search preview.
- `POST /api/documents/reindex`, `DELETE /api/documents/{id}` *(Admin only)* — Rebuild vector index or remove documents.

## Government Schemes & Cooperative Legal Assistance
- `GET /api/schemes`, `/categories`, `/{scheme_id}`, `/{scheme_id}/sources`, `POST /api/schemes/eligibility`, `POST /api/schemes/{scheme_id}/explain`
- `GET /api/legal/categories`, `/topics/{topic_id}`, `/jurisdictions`, `POST /api/legal/ask`, `POST /api/legal/registration-guide`

## Grievances & Notifications
- `POST /api/grievances/`, `GET /api/grievances/`, `GET /api/grievances/{id}`, `GET /api/grievances/{id}/history`, `POST /api/grievances/{id}/attachments`, `GET /api/grievances/{id}/attachments/{att_id}` *(User/Admin)*
- `GET /api/grievances/track/{tracking_id}` *(Public summary)*
- `GET/PATCH/POST /api/admin/grievances/*` *(Admin only)*
- `GET/PATCH/DELETE /api/notifications/*`, `GET/PUT /api/notifications/preferences`, `WS /api/notifications/ws` *(Authenticated owner)*
- `GET /api/announcements/*` *(Public published)* & `POST/PATCH/POST /api/admin/announcements/*` *(Admin only)*

## Analytics & Reports *(Admin only)*
- `GET /api/analytics/{overview,grievances,schemes,chatbot,languages,voice,notifications,trends}`
- `GET /api/reports/grievances`, `GET /api/reports/schemes`, `GET /api/reports/export/csv`, `GET /api/reports/export/pdf`

## Cooperative Directory
- `GET /api/cooperatives/`, `/search`, `/categories`, `/locations`, `/{id}`, `/{id}/services`, `/{id}/documents`, `/{id}/documents/{doc_id}/download`
- `GET /api/cooperatives/membership-guide`, `POST /api/cooperatives/membership-ask`
- `GET/POST/PATCH /api/admin/cooperatives/*` *(Admin only)*

## Agricultural Assistance
- `POST /api/agriculture/chat`, `GET /api/agriculture/history` *(Authenticated owner)*, `GET /api/agriculture/categories`, `/schemes`, `/weather`
- `GET /api/agriculture/crops`, `GET/POST /api/agriculture/crop-advisory`
- `GET /api/agriculture/diseases`, `/diseases/{id}`, `/pests`, `/pests/{id}`
- `GET /api/agriculture/soil-health/guidance`, `POST /api/agriculture/soil-health/analyze`
