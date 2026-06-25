from fastapi import Request
from .models import AuditLog
from .database import get_session


def log_audit(
    user_id: int,
    user_email: str,
    user_role: str,
    action: str,
    entity_type: str,
    entity_id: int = None,
    before_json: dict = None,
    after_json: dict = None,
    request: Request = None,
    details: str = "",
):
    session = next(get_session())
    try:
        ip_address = ""
        if request:
            ip_address = request.client.host if request.client else ""
            forwarded = request.headers.get("X-Forwarded-For")
            if forwarded:
                ip_address = forwarded.split(",")[0].strip()
        log = AuditLog(
            user_id=user_id,
            user_email=user_email,
            user_role=user_role,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            before_json=before_json,
            after_json=after_json,
            ip_address=ip_address,
            details=details,
        )
        session.add(log)
        session.commit()
    except Exception:
        session.rollback()
    finally:
        session.close()
