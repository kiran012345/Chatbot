# Database Design — Cooperative Connect AI

**Engine:** SQLite (`sqlite:///./cooperative_ai.db`) in development; designed via SQLAlchemy 2.0 ORM (`DeclarativeBase`) for zero-rewrite migration to PostgreSQL (`DATABASE_URL=postgresql+psycopg2://...`).

## Tables & Relationships

### 1. Authentication & Security
- `users`: `id` (PK), `full_name`, `email` (unique indexed), `mobile_number`, `password_hash` (Argon2id), `role` (`citizen`/`admin`/`super_admin`), `user_type`, `state`, `district`, `preferred_language`, `is_active`, `is_verified`, `created_at`, `updated_at`.
- `refresh_tokens`: `id` (PK), `user_id` (FK -> `users.id` CASCADE), `token_hash` (SHA-256 unique), `expires_at`, `revoked_at`, `replaced_by_hash`, `created_at`.
- `password_reset_tokens`: `id` (PK), `user_id` (FK -> `users.id` CASCADE), `token_hash` (SHA-256 unique), `expires_at`, `used_at`, `created_at`.
- `revoked_access_tokens`: `id` (PK), `jti` (unique indexed), `expires_at`, `revoked_at`.

### 2. Knowledge Base, Schemes & Legal
- `documents`: Document metadata (`document_id`, `original_filename`, `category`, `page_count`, `chunk_count`, `processing_status`, timestamps) synced with persistent FAISS vectors (`backend/data/faiss_index/`).
- `government_schemes` & `official_sources`: Verified government scheme catalogs and linked official URLs.
- `legal_jurisdictions` & `legal_topics`: Central (MSCS Act, 2002) and State cooperative legislation profiles.

### 3. Grievances & Notifications
- `grievances`: `id` (PK), `tracking_id` (`GRV-YYYY-NNNNNN` unique), `owner_id` (maps to `USER-{id}`), `subject`, `category`, `state`, `district`, `current_status`, `assigned_department`, `resolution_remarks`, timestamps.
- `grievance_history`: `id` (PK), `grievance_id` (FK CASCADE), `previous_status`, `new_status`, `remarks`, `visibility`, `updated_by`, `created_at`.
- `grievance_attachments`: `id` (PK), `grievance_id` (FK CASCADE), `original_filename`, `stored_filename`, `file_type`, `file_size`.
- `notifications`, `notification_preferences`, `announcements`: Per-user real-time notification records, delivery toggles, and broadcast announcements.

### 4. Analytics
- `analytics_events`: Non-PII operational telemetry (`id`, `event_type`, `user_id`, `entity_type`, `entity_id`, `language`, `event_metadata` JSON, `created_at`). Never stores raw chat text, audio, or private grievance descriptions.

### 5. Cooperative Directory
- `cooperative_societies`: `id` (PK), `society_name`, `society_type`, `registration_number`, `registration_status`, `state`, `district`, `address`, `latitude`, `longitude`, `verification_status`, `verified_by`, `verified_at`, `is_archived`, `is_demo_record`.
- `cooperative_services`: `id` (PK), `society_id` (FK CASCADE), `service_name`, `service_description`.
- `cooperative_documents`: `id` (PK), `society_id` (FK CASCADE), `document_name`, `stored_filename`, `file_type`, `is_public`.
- `cooperative_audit_logs`: `id` (PK), `society_id` (FK CASCADE), `action`, `changed_by`, `change_summary`, `created_at`.

### 6. Agricultural Assistance
- `agricultural_queries`: `id` (PK), `user_id` (indexed per-user), `crop_name`, `location_state`, `location_district`, `query`, `response_summary`, `language`, `rag_used`, `created_at`.
- `crop_advisories`: Seeded stage-wise cultivation guidance records with verification metadata.
- `agricultural_knowledge`: Seeded verified crop disease, IPM pest, and soil health reference records.

## Backup & Production Migration Notes
- **Local Backup**: Stop uvicorn and copy `backend/cooperative_ai.db`, `backend/data/uploads/`, `backend/data/faiss_index/`, `backend/data/grievance_attachments/`, and `backend/data/cooperative_documents/`.
- **PostgreSQL Migration**: Update `DATABASE_URL` in `.env` to PostgreSQL; SQLAlchemy `Base.metadata.create_all(bind=engine)` initializes all tables automatically on startup.
