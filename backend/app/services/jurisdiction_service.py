"""Jurisdiction awareness and Central vs. State cooperative legislation service."""

from sqlalchemy.orm import Session

from app.database.legal_repository import legal_repository
from app.models.legal_models import JurisdictionOut


class JurisdictionServiceError(Exception):
    """Raised when a requested legal jurisdiction is invalid or missing."""

    def __init__(self, message: str, status_code: int = 404) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class JurisdictionService:
    """Distinguishes Multi-State Cooperative Act from State Cooperative Acts and bye-laws."""

    @staticmethod
    def to_out(record) -> JurisdictionOut:
        return JurisdictionOut(
            jurisdiction_id=record.jurisdiction_id,
            name=record.name,
            level=record.level,
            primary_legislation=record.primary_legislation,
            competent_authority=record.competent_authority,
            model_bye_laws_note=record.model_bye_laws_note,
            official_portal=record.official_portal,
            last_verified_date=record.last_verified_date,
            verification_status=record.verification_status,
        )

    def list_jurisdictions(self, db: Session) -> list[JurisdictionOut]:
        records = legal_repository.list_jurisdictions(db)
        return [self.to_out(r) for r in records]

    def get_jurisdiction(self, db: Session, jurisdiction_id: str):
        record = legal_repository.get_jurisdiction(db, jurisdiction_id)
        if not record:
            raise JurisdictionServiceError(
                f"Jurisdiction '{jurisdiction_id}' was not found.", status_code=404
            )
        return record


jurisdiction_service = JurisdictionService()
