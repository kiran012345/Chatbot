"""Optional SMTP email delivery service (disabled safely when unconfigured)."""

from email.message import EmailMessage
import logging
import smtplib

from app.utils.config import get_settings

logger = logging.getLogger(__name__)


class EmailService:
    """Sends notification emails only when SMTP settings and user opt-in are verified."""

    def send_notification_email(
        self,
        to_email: str | None,
        email_verified: bool,
        email_enabled: bool,
        subject: str,
        body: str,
    ) -> bool:
        """Attempt SMTP delivery only when fully configured and user opted in."""
        if not email_enabled or not email_verified or not (to_email or "").strip():
            return False

        settings = get_settings()
        if not settings.is_smtp_configured:
            logger.warning(
                "Email notifications skipped: SMTP configuration is incomplete in backend/.env."
            )
            return False

        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from_email.strip()
        msg["To"] = to_email.strip()
        msg.set_content(body)

        try:
            with smtplib.SMTP(settings.smtp_host.strip(), settings.smtp_port, timeout=10) as smtp:
                smtp.starttls()
                smtp.login(settings.smtp_username.strip(), settings.smtp_password)
                smtp.send_message(msg)
            return True
        except Exception:
            logger.warning("SMTP email delivery failed for a notification.")
            return False


email_service = EmailService()
