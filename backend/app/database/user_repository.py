"""SQLite repository for users, rotating refresh tokens, reset tokens, and revoked JTIs."""

from datetime import datetime, timezone
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database.connection import Base, engine
from app.models.user_models import (
    PasswordResetTokenRecord,
    RefreshTokenRecord,
    RevokedAccessTokenRecord,
    UserRecord,
)


def init_user_tables() -> None:
    """Create user authentication tables safely without altering existing tables."""
    Base.metadata.create_all(bind=engine)


class UserRepository:
    """Database persistence helpers for accounts and security tokens."""

    def get_by_id(self, db: Session, user_id: int) -> UserRecord | None:
        return db.query(UserRecord).filter(UserRecord.id == user_id).first()

    def get_by_email(self, db: Session, email: str) -> UserRecord | None:
        return db.query(UserRecord).filter(UserRecord.email == email.strip().lower()).first()

    def count_by_roles(self, db: Session, roles: tuple[str, ...]) -> int:
        return db.query(UserRecord).filter(UserRecord.role.in_(roles)).count()

    def create_user(self, db: Session, user: UserRecord) -> UserRecord:
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def update_user(self, db: Session, user: UserRecord) -> UserRecord:
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def list_users(
        self,
        db: Session,
        role: str | None = None,
        search: str | None = None,
        is_active: bool | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[UserRecord], int]:
        q = db.query(UserRecord)
        if role:
            q = q.filter(UserRecord.role == role)
        if is_active is not None:
            q = q.filter(UserRecord.is_active == is_active)
        if search:
            like = f"%{search.strip()}%"
            q = q.filter(
                or_(
                    UserRecord.full_name.ilike(like),
                    UserRecord.email.ilike(like),
                    UserRecord.state.ilike(like),
                    UserRecord.district.ilike(like),
                )
            )
        total = q.count()
        items = (
            q.order_by(UserRecord.created_at.desc(), UserRecord.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )
        return items, total

    # --- Refresh Tokens ---

    def create_refresh_token(self, db: Session, rec: RefreshTokenRecord) -> RefreshTokenRecord:
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec

    def get_refresh_token_by_hash(self, db: Session, token_hash: str) -> RefreshTokenRecord | None:
        return (
            db.query(RefreshTokenRecord)
            .filter(RefreshTokenRecord.token_hash == token_hash)
            .first()
        )

    def revoke_refresh_token(
        self,
        db: Session,
        rec: RefreshTokenRecord,
        replaced_by_hash: str | None = None,
    ) -> None:
        rec.revoked_at = datetime.now(timezone.utc)
        if replaced_by_hash:
            rec.replaced_by_hash = replaced_by_hash
        db.add(rec)
        db.commit()

    def revoke_all_user_refresh_tokens(self, db: Session, user_id: int) -> None:
        now = datetime.now(timezone.utc)
        (
            db.query(RefreshTokenRecord)
            .filter(
                RefreshTokenRecord.user_id == user_id,
                RefreshTokenRecord.revoked_at.is_(None),
            )
            .update({"revoked_at": now}, synchronize_session=False)
        )
        db.commit()

    # --- Password Reset Tokens ---

    def invalidate_unused_reset_tokens(self, db: Session, user_id: int) -> None:
        now = datetime.now(timezone.utc)
        (
            db.query(PasswordResetTokenRecord)
            .filter(
                PasswordResetTokenRecord.user_id == user_id,
                PasswordResetTokenRecord.used_at.is_(None),
            )
            .update({"used_at": now}, synchronize_session=False)
        )
        db.commit()

    def create_reset_token(
        self, db: Session, rec: PasswordResetTokenRecord
    ) -> PasswordResetTokenRecord:
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec

    def get_reset_token_by_hash(
        self, db: Session, token_hash: str
    ) -> PasswordResetTokenRecord | None:
        return (
            db.query(PasswordResetTokenRecord)
            .filter(PasswordResetTokenRecord.token_hash == token_hash)
            .first()
        )

    def mark_reset_token_used(self, db: Session, rec: PasswordResetTokenRecord) -> None:
        rec.used_at = datetime.now(timezone.utc)
        db.add(rec)
        db.commit()

    # --- Revoked Access JTIs ---

    def revoke_access_jti(self, db: Session, jti: str, expires_at: datetime) -> None:
        existing = (
            db.query(RevokedAccessTokenRecord)
            .filter(RevokedAccessTokenRecord.jti == jti)
            .first()
        )
        if not existing:
            db.add(RevokedAccessTokenRecord(jti=jti, expires_at=expires_at))
            db.commit()

    def is_jti_revoked(self, db: Session, jti: str | None) -> bool:
        if not jti:
            return False
        return (
            db.query(RevokedAccessTokenRecord)
            .filter(RevokedAccessTokenRecord.jti == jti)
            .first()
            is not None
        )


user_repository = UserRepository()
