import os
import json
import hashlib
import logging
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status, Request, Query
from sqlmodel import select, func

from .auth import (
    verify_password, create_access_token, create_refresh_token,
    get_password_hash, decode_token, get_current_user, require_role, require_any_role
)
from .database import get_session
from .models import (
    User, Role, Batch, Document, OCRResult, ExtractionRun, ExtractedField,
    ValidationResult, ApprovedRecord, Correction, AuditLog, Setting, RefreshToken
)
from .schemas import (
    LoginRequest, TokenResponse, RefreshRequest, DemoBatchRequest,
    FieldUpdate, UserResponse, UserCreate, SettingUpdate, AuditLogResponse, HealthResponse
)
from .services.form_generator import build_demo_form
from .services.ocr_service import ocr_image
from .services.langchain_pipeline import extract_fields_from_text
from .services.validation_service import validate_field
from .services.confidence_service import score_field, document_confidence
from .audit import log_audit

logger = logging.getLogger(__name__)

router = APIRouter()
BASE_STORAGE = Path(__file__).resolve().parents[1] / "storage"
FORMS = BASE_STORAGE / "forms"
THUMBS = BASE_STORAGE / "thumbnails"


# ─── HELPERS ──────────────────────────────────────────────────────────────────

def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else ""


def get_audit_params(request: Request, user: User, action: str, entity_type: str, entity_id: int = None, before=None, after=None, details: str = ""):
    return {
        "user_id": user.id,
        "user_email": user.email,
        "user_role": user.role_name,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "before_json": before,
        "after_json": after,
        "request": request,
        "details": details,
    }


# ─── SEED DATA ────────────────────────────────────────────────────────────────

def seed_default_data(session):
    roles_data = {"admin": "All permissions", "supervisor": "Manage batches, review, approve", "checker": "Review and correct fields", "viewer": "Read-only access"}
    roles = {}
    for name, desc in roles_data.items():
        existing = session.exec(select(Role).where(Role.name == name)).first()
        if not existing:
            role = Role(name=name, permissions=json.dumps({"description": desc}))
            session.add(role)
            session.commit()
            session.refresh(role)
            roles[name] = role
        else:
            roles[name] = existing

    if not session.exec(select(User).where(User.email == "admin@example.com")).first():
        admin_role = roles.get("admin")
        user = User(
            name="Admin User",
            email="admin@example.com",
            password_hash=get_password_hash("password123"),
            role_id=admin_role.id,
            role_name="admin",
        )
        session.add(user)

    if not session.exec(select(User).where(User.email == "supervisor@example.com")).first():
        sup_role = roles.get("supervisor")
        session.add(User(
            name="Supervisor User",
            email="supervisor@example.com",
            password_hash=get_password_hash("password123"),
            role_id=sup_role.id,
            role_name="supervisor",
        ))

    if not session.exec(select(User).where(User.email == "checker@example.com")).first():
        chk_role = roles.get("checker")
        session.add(User(
            name="Checker User",
            email="checker@example.com",
            password_hash=get_password_hash("password123"),
            role_id=chk_role.id,
            role_name="checker",
        ))

    if not session.exec(select(User).where(User.email == "viewer@example.com")).first():
        vw_role = roles.get("viewer")
        session.add(User(
            name="Viewer User",
            email="viewer@example.com",
            password_hash=get_password_hash("password123"),
            role_id=vw_role.id,
            role_name="viewer",
        ))

    if not session.exec(select(Setting).where(Setting.key == "ocr_engine")).first():
        session.add(Setting(key="ocr_engine", value_json={"value": "easyocr"}))

    session.commit()


# ─── HEALTH ───────────────────────────────────────────────────────────────────

@router.get("/health")
def health(request: Request):
    db_status = "ok"
    redis_status = "disconnected"
    worker_status = "unknown"
    try:
        from .database import engine
        with engine.connect() as conn:
            conn.execute(func.now())
    except Exception:
        db_status = "error"
    try:
        import redis as redis_lib
        r = redis_lib.Redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379/0"))
        r.ping()
        redis_status = "ok"
    except Exception:
        redis_status = "disconnected"
    from .worker import celery_app
    try:
        with celery_app.connection() as conn:
            conn.ensure_connection(max_retries=1, interval_start=0.1, interval_step=0.1, interval_max=0.5)
            worker_status = "connected"
    except Exception:
        worker_status = "disconnected"
    return HealthResponse(status="ok", database=db_status, redis=redis_status, worker=worker_status)


# ─── METRICS ──────────────────────────────────────────────────────────────────

@router.get("/metrics")
def get_metrics(session=Depends(get_session), user: User = Depends(get_current_user)):
    total = session.exec(select(func.count(Document.id))).one()
    approved = session.exec(select(func.count(Document.id)).where(Document.status == "approved")).one()
    failed = session.exec(select(func.count(Document.id)).where(Document.status == "failed")).one()
    pending = session.exec(select(func.count(Document.id)).where(Document.status == "needs_review")).one()
    queued = session.exec(select(func.count(Document.id)).where(Document.status == "queued")).one()
    confs = session.exec(select(Document.confidence_score).where(Document.status == "approved")).all()
    avg_conf = round(sum(confs) / len(confs), 4) if confs else 0.0
    return {
        "total_documents": total or 0,
        "approved": approved or 0,
        "failed": failed or 0,
        "pending_review": pending or 0,
        "queued": queued or 0,
        "average_confidence": avg_conf,
        "timestamp": datetime.utcnow().isoformat(),
    }


# ─── AUTH ─────────────────────────────────────────────────────────────────────

@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, session=Depends(get_session)):
    statement = select(User).where(User.email == payload.email)
    user = session.exec(statement).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    if user.status != "active":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive")
    access_token = create_access_token({"sub": user.email, "role": user.role_name})
    refresh_token_str = create_refresh_token({"sub": user.email})
    token_hash = hashlib.sha256(refresh_token_str.encode()).hexdigest()
    session.add(RefreshToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=datetime.utcnow() + timedelta(days=7),
    ))
    user.last_login = datetime.utcnow()
    session.add(user)
    session.commit()
    log_audit(**get_audit_params(request, user, "login", "user", user.id, details="User logged in"))
    return TokenResponse(access_token=access_token, refresh_token=refresh_token_str)


@router.post("/auth/refresh", response_model=TokenResponse)
def refresh_token(payload: RefreshRequest, request: Request, session=Depends(get_session)):
    try:
        token_data = decode_token(payload.refresh_token)
    except HTTPException:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    if token_data.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid token type")
    email = token_data.get("sub")
    if not email:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    token_hash = hashlib.sha256(payload.refresh_token.encode()).hexdigest()
    stored = session.exec(select(RefreshToken).where(
        RefreshToken.token_hash == token_hash,
        RefreshToken.revoked == False,
    )).first()
    if not stored:
        raise HTTPException(status_code=401, detail="Refresh token revoked or not found")
    user = session.exec(select(User).where(User.email == email)).first()
    if not user or user.status != "active":
        raise HTTPException(status_code=403, detail="Account inactive or not found")
    stored.revoked = True
    session.add(stored)
    new_access = create_access_token({"sub": user.email, "role": user.role_name})
    new_refresh = create_refresh_token({"sub": user.email})
    new_hash = hashlib.sha256(new_refresh.encode()).hexdigest()
    session.add(RefreshToken(
        user_id=user.id,
        token_hash=new_hash,
        expires_at=datetime.utcnow() + timedelta(days=7),
    ))
    session.commit()
    return TokenResponse(access_token=new_access, refresh_token=new_refresh)


@router.get("/auth/me")
def get_me(user: User = Depends(get_current_user)):
    return UserResponse(id=user.id, name=user.name, email=user.email, role_id=user.role_id, role_name=user.role_name, status=user.status)


# ─── BATCHES ──────────────────────────────────────────────────────────────────

@router.get("/batches")
def list_batches(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    session=Depends(get_session),
    user: User = Depends(get_current_user),
):
    total = session.exec(select(func.count(Batch.id))).one()
    batches = session.exec(
        select(Batch).order_by(Batch.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()
    return {"items": [b.dict() for b in batches], "total": total or 0, "page": page, "page_size": page_size}


@router.post("/batches/generate-demo")
def generate_demo_batch(
    payload: DemoBatchRequest,
    request: Request,
    session=Depends(get_session),
    user: User = Depends(require_role("supervisor")),
):
    if payload.count < 1 or payload.count > 100:
        raise HTTPException(status_code=400, detail="Count must be between 1 and 100")
    batch = Batch(
        name=f"Demo Batch {datetime.utcnow().strftime('%Y%m%d%H%M%S')}",
        source="demo",
        status="queued",
        total_docs=payload.count,
        processed_count=0,
        is_demo=True,
        created_by=user.id,
    )
    session.add(batch)
    session.commit()
    session.refresh(batch)
    documents = []
    for index in range(1, payload.count + 1):
        image_name, thumb_name, data = build_demo_form(index)
        document = Document(
            batch_id=batch.id,
            file_name=f"demo_form_{index}.png",
            image_path=str(image_name),
            status="queued",
            is_demo=True,
            created_by=user.id,
        )
        session.add(document)
        session.commit()
        session.refresh(document)
        documents.append(document.dict())
    log_audit(**get_audit_params(request, user, "generate_demo_batch", "batch", batch.id,
                                  after={"count": payload.count, "batch_id": batch.id},
                                  details=f"Generated demo batch with {payload.count} documents"))
    return {"batch": batch.dict(), "documents": documents}


@router.get("/batches/{batch_id}")
def get_batch(
    batch_id: int,
    session=Depends(get_session),
    user: User = Depends(get_current_user),
):
    batch = session.get(Batch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    documents = session.exec(
        select(Document).where(Document.batch_id == batch_id, Document.is_deleted == False)
    ).all()
    return {"batch": batch.dict(), "documents": [doc.dict() for doc in documents]}


# ─── DOCUMENTS ────────────────────────────────────────────────────────────────

@router.get("/documents")
def list_documents(
    status_filter: Optional[str] = Query(None, alias="status"),
    batch_id: Optional[int] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    session=Depends(get_session),
    user: User = Depends(get_current_user),
):
    query = select(Document).where(Document.is_deleted == False)
    if status_filter:
        query = query.where(Document.status == status_filter)
    if batch_id:
        query = query.where(Document.batch_id == batch_id)
    total_q = select(func.count(Document.id)).where(Document.is_deleted == False)
    if status_filter:
        total_q = total_q.where(Document.status == status_filter)
    if batch_id:
        total_q = total_q.where(Document.batch_id == batch_id)
    total = session.exec(total_q).one()
    documents = session.exec(query.order_by(Document.created_at.desc()).offset((page - 1) * page_size).limit(page_size)).all()
    return {"items": [d.dict() for d in documents], "total": total or 0, "page": page, "page_size": page_size}


@router.get("/documents/{document_id}")
def get_document(
    document_id: int,
    session=Depends(get_session),
    user: User = Depends(get_current_user),
):
    document = session.get(Document, document_id)
    if not document or document.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found")
    fields = session.exec(select(ExtractedField).where(ExtractedField.document_id == document_id)).all()
    ocr = session.exec(select(OCRResult).where(OCRResult.document_id == document_id).order_by(OCRResult.created_at.desc())).all()
    field_ids = [f.id for f in fields]
    validations = []
    if field_ids:
        validations = session.exec(select(ValidationResult).where(ValidationResult.field_id.in_(field_ids))).all()
    runs = session.exec(select(ExtractionRun).where(ExtractionRun.document_id == document_id).order_by(ExtractionRun.created_at.desc())).all()
    return {
        "document": document.dict(),
        "fields": [f.dict() for f in fields],
        "ocr": [o.dict() for o in ocr],
        "validations": [v.dict() for v in validations],
        "extraction_runs": [r.dict() for r in runs],
        "storage_url": "/storage/forms/",
        "thumbnail_url": "/storage/thumbnails/",
    }


@router.post("/documents/{document_id}/process")
def process_document(
    document_id: int,
    request: Request,
    session=Depends(get_session),
    user: User = Depends(require_any_role(["admin", "supervisor", "checker"])),
):
    document = session.get(Document, document_id)
    if not document or document.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found")
    if document.status == "approved":
        raise HTTPException(status_code=400, detail="Cannot reprocess an approved document")

    document.status = "processing"
    session.add(document)
    session.commit()
    log_audit(**get_audit_params(request, user, "process", "document", document.id,
                                  before={"status": "queued"}, after={"status": "processing"}))

    try:
        image_file = FORMS / document.image_path
        if not image_file.exists():
            raise FileNotFoundError(f"Image not found: {image_file}")

        ocr_data = ocr_image(str(image_file))
        ocr_record = OCRResult(
            document_id=document.id,
            engine=ocr_data.get("engine", "easyocr"),
            raw_text=ocr_data["raw_text"],
            confidence=ocr_data.get("confidence", 0.0),
            preprocessing_steps=ocr_data.get("preprocessing", ""),
        )
        session.add(ocr_record)
        session.commit()

        extracted = extract_fields_from_text(ocr_data["raw_text"])
        field_scores = []
        for key, value in extracted.items():
            label = key.replace("_", " ").title()
            status_val, message = validate_field(key, value)
            confidence = score_field(value, status_val)
            field_record = ExtractedField(
                document_id=document.id, field_key=key, label=label,
                value=value, confidence=confidence, status=status_val,
            )
            session.add(field_record)
            session.commit()
            session.refresh(field_record)
            session.add(ValidationResult(
                field_id=field_record.id, rule_name="field_check",
                expected_format=message, status=status_val, message=message,
            ))
            session.commit()
            field_scores.append(confidence)

        doc_conf = document_confidence(field_scores)
        document.status = "needs_review"
        document.confidence_score = doc_conf
        session.add(document)
        session.add(ExtractionRun(
            document_id=document.id,
            model=os.getenv("LANGCHAIN_MODEL", "rule-based"),
            prompt_version="v1",
            status="completed",
            confidence=doc_conf,
        ))
        session.commit()
        return {"status": "processed", "document_id": document.id, "confidence": doc_conf}

    except Exception as e:
        document.status = "failed"
        session.add(document)
        session.add(ExtractionRun(
            document_id=document.id,
            model=os.getenv("LANGCHAIN_MODEL", "rule-based"),
            prompt_version="v1",
            status="failed",
            error_message=str(e),
        ))
        session.commit()
        logger.error(f"Processing failed for document {document_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")


@router.post("/documents/{document_id}/reprocess")
def reprocess_document(
    document_id: int,
    request: Request,
    session=Depends(get_session),
    user: User = Depends(require_any_role(["admin", "supervisor"])),
):
    document = session.get(Document, document_id)
    if not document or document.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found")
    log_audit(**get_audit_params(request, user, "reprocess", "document", document.id,
                                  before={"status": document.status}, after={"status": "queued"},
                                  details="Manual reprocess triggered"))
    document.status = "queued"
    document.confidence_score = 0.0
    session.exec(__import__("sqlmodel").delete(ExtractedField).where(ExtractedField.document_id == document_id))
    session.exec(__import__("sqlmodel").delete(OCRResult).where(OCRResult.document_id == document_id))
    session.add(document)
    session.commit()
    return {"status": "queued_for_reprocess", "document_id": document.id}


@router.patch("/documents/{document_id}/fields")
def update_field(
    document_id: int,
    payload: FieldUpdate,
    request: Request,
    session=Depends(get_session),
    user: User = Depends(require_any_role(["admin", "supervisor", "checker"])),
):
    document = session.get(Document, document_id)
    if not document or document.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found")
    if document.status == "approved":
        raise HTTPException(status_code=400, detail="Cannot edit fields of an approved document")

    field = session.exec(
        select(ExtractedField).where(ExtractedField.document_id == document_id, ExtractedField.field_key == payload.field_key)
    ).first()
    if not field:
        raise HTTPException(status_code=404, detail="Field not found")

    old_value = field.value or ""
    field.value = payload.value
    status_val, message = validate_field(payload.field_key, payload.value)
    field.status = status_val
    field.confidence = score_field(payload.value, status_val)
    session.add(field)
    session.commit()

    correction = Correction(
        field_id=field.id, old_value=old_value,
        new_value=payload.value, reason="user correction", user_id=user.id,
    )
    session.add(correction)
    session.commit()

    validation = session.exec(select(ValidationResult).where(ValidationResult.field_id == field.id)).first()
    if validation:
        validation.status = status_val
        validation.message = message
        session.add(validation)
        session.commit()

    log_audit(**get_audit_params(request, user, "field_update", "extracted_field", field.id,
                                  before={"field_key": payload.field_key, "value": old_value},
                                  after={"field_key": payload.field_key, "value": payload.value},
                                  details=f"Field {payload.field_key} updated"))

    return {"field": field.dict(), "status": status_val, "message": message}


@router.post("/documents/{document_id}/approve")
def approve_document(
    document_id: int,
    request: Request,
    session=Depends(get_session),
    user: User = Depends(require_any_role(["admin", "supervisor"])),
):
    document = session.get(Document, document_id)
    if not document or document.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found")
    if document.status == "approved":
        raise HTTPException(status_code=400, detail="Document already approved")

    fields = session.exec(select(ExtractedField).where(ExtractedField.document_id == document_id)).all()
    approved_data = {field.field_key: field.value for field in fields}

    patient_keys = ["patient_last_name", "first_name", "initials", "date_of_birth", "gender", "phone", "address", "city", "province_state", "postal_code", "insurance_provider", "insurance_id"]
    physician_keys = ["physician_name", "practice_number_or_npi", "phone_physician"]

    patient_json = {k: v for k, v in approved_data.items() if k in patient_keys}
    physician_json = {k: v for k, v in approved_data.items() if k in physician_keys}
    order_json = {k: v for k, v in approved_data.items() if k not in patient_keys and k not in physician_keys}

    approved_record = ApprovedRecord(
        document_id=document.id, patient_json=patient_json,
        physician_json=physician_json, order_json=order_json, approved_by=user.id,
    )
    session.add(approved_record)
    document.status = "approved"
    session.add(document)

    batch = session.get(Batch, document.batch_id)
    if batch:
        batch.processed_count = (batch.processed_count or 0) + 1
        if batch.processed_count >= batch.total_docs:
            batch.status = "completed"
        session.add(batch)

    session.commit()

    log_audit(**get_audit_params(request, user, "approve", "document", document.id,
                                  before={"status": "needs_review"}, after={"status": "approved"},
                                  details=f"Document approved with {len(fields)} fields"))

    return {"status": "approved", "document_id": document.id}


@router.delete("/documents/{document_id}")
def soft_delete_document(
    document_id: int,
    request: Request,
    session=Depends(get_session),
    user: User = Depends(require_role("admin")),
):
    document = session.get(Document, document_id)
    if not document or document.is_deleted:
        raise HTTPException(status_code=404, detail="Document not found")
    log_audit(**get_audit_params(request, user, "soft_delete", "document", document.id,
                                  before={"status": document.status}, after={"is_deleted": True}))
    document.is_deleted = True
    document.deleted_at = datetime.utcnow()
    session.add(document)
    session.commit()
    return {"status": "deleted", "document_id": document.id}


# ─── QUEUE ────────────────────────────────────────────────────────────────────

@router.get("/queue")
def get_queue(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    session=Depends(get_session),
    user: User = Depends(get_current_user),
):
    total = session.exec(
        select(func.count(Document.id)).where(
            Document.status.in_(["queued", "needs_review", "processing"]),
            Document.is_deleted == False,
        )
    ).one()
    docs = session.exec(
        select(Document).where(
            Document.status.in_(["queued", "needs_review", "processing"]),
            Document.is_deleted == False,
        ).order_by(Document.created_at).offset((page - 1) * page_size).limit(page_size)
    ).all()
    return {"items": [d.dict() for d in docs], "total": total or 0, "page": page, "page_size": page_size}


# ─── REPORTS ──────────────────────────────────────────────────────────────────

@router.get("/reports/summary")
def reports_summary(session=Depends(get_session), user: User = Depends(get_current_user)):
    total_docs = session.exec(select(func.count(Document.id)).where(Document.is_deleted == False)).one() or 0
    approved = session.exec(select(func.count(Document.id)).where(Document.status == "approved", Document.is_deleted == False)).one() or 0
    needs_review = session.exec(select(func.count(Document.id)).where(Document.status == "needs_review", Document.is_deleted == False)).one() or 0
    queued = session.exec(select(func.count(Document.id)).where(Document.status == "queued", Document.is_deleted == False)).one() or 0
    failed = session.exec(select(func.count(Document.id)).where(Document.status == "failed", Document.is_deleted == False)).one() or 0
    confs = session.exec(select(Document.confidence_score).where(Document.status == "approved", Document.is_deleted == False)).all()
    average_confidence = round(sum(confs) / len(confs), 4) if confs else 0.0

    return {
        "total_documents": total_docs,
        "approved_documents": approved,
        "needs_review": needs_review,
        "queued_documents": queued,
        "failed_documents": failed,
        "average_confidence": average_confidence,
    }


# ─── AUDIT ────────────────────────────────────────────────────────────────────

@router.get("/audit")
def get_audit_logs(
    user_id: Optional[int] = Query(None),
    action: Optional[str] = Query(None),
    entity_type: Optional[str] = Query(None),
    days: Optional[int] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    session=Depends(get_session),
    user: User = Depends(require_any_role(["admin", "supervisor"])),
):
    query = select(AuditLog)
    total_query = select(func.count(AuditLog.id))
    if user_id:
        query = query.where(AuditLog.user_id == user_id)
        total_query = total_query.where(AuditLog.user_id == user_id)
    if action:
        query = query.where(AuditLog.action == action)
        total_query = total_query.where(AuditLog.action == action)
    if entity_type:
        query = query.where(AuditLog.entity_type == entity_type)
        total_query = total_query.where(AuditLog.entity_type == entity_type)
    if days:
        cutoff = datetime.utcnow() - timedelta(days=days)
        query = query.where(AuditLog.created_at >= cutoff)
        total_query = total_query.where(AuditLog.created_at >= cutoff)

    total = session.exec(total_query).one() or 0
    items = session.exec(
        query.order_by(AuditLog.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()

    return {
        "items": [AuditLogResponse(
            id=item.id, user_id=item.user_id, user_email=item.user_email or "",
            action=item.action, entity_type=item.entity_type, entity_id=item.entity_id,
            before_json=item.before_json, after_json=item.after_json,
            ip_address=item.ip_address or "", details=item.details or "",
            created_at=item.created_at,
        ).dict() for item in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# ─── USERS (admin only) ──────────────────────────────────────────────────────

@router.get("/users")
def list_users(
    session=Depends(get_session),
    user: User = Depends(require_role("admin")),
):
    users = session.exec(select(User)).all()
    return [UserResponse(id=u.id, name=u.name, email=u.email, role_id=u.role_id, role_name=u.role_name, status=u.status).dict() for u in users]


@router.post("/users")
def create_user(
    payload: UserCreate,
    request: Request,
    session=Depends(get_session),
    user: User = Depends(require_role("admin")),
):
    existing = session.exec(select(User).where(User.email == payload.email)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    role = session.exec(select(Role).where(Role.name == payload.role_name)).first()
    if not role:
        raise HTTPException(status_code=400, detail=f"Role '{payload.role_name}' not found")
    new_user = User(
        name=payload.name,
        email=payload.email,
        password_hash=get_password_hash(payload.password),
        role_id=role.id,
        role_name=payload.role_name,
    )
    session.add(new_user)
    session.commit()
    session.refresh(new_user)
    log_audit(**get_audit_params(request, user, "create_user", "user", new_user.id,
                                  after={"email": payload.email, "role": payload.role_name}))
    return UserResponse(id=new_user.id, name=new_user.name, email=new_user.email, role_id=new_user.role_id, role_name=new_user.role_name, status=new_user.status)


@router.patch("/users/{user_id}/deactivate")
def deactivate_user(
    user_id: int,
    request: Request,
    session=Depends(get_session),
    user: User = Depends(require_role("admin")),
):
    target = session.get(User, user_id)
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == user.id:
        raise HTTPException(status_code=400, detail="Cannot deactivate yourself")
    target.status = "inactive"
    session.add(target)
    session.commit()
    log_audit(**get_audit_params(request, user, "deactivate_user", "user", user_id,
                                  before={"status": "active"}, after={"status": "inactive"}))
    return {"status": "deactivated", "user_id": user_id}


# ─── SETTINGS ─────────────────────────────────────────────────────────────────

@router.get("/settings")
def get_settings(
    session=Depends(get_session),
    user: User = Depends(get_current_user),
):
    items = session.exec(select(Setting)).all()
    return [item.dict() for item in items]


@router.put("/settings")
def update_setting(
    payload: SettingUpdate,
    request: Request,
    session=Depends(get_session),
    user: User = Depends(require_role("admin")),
):
    setting = session.exec(select(Setting).where(Setting.key == payload.key)).first()
    before = setting.dict() if setting else None
    if not setting:
        setting = Setting(key=payload.key, value_json=payload.value_json)
    else:
        setting.value_json = payload.value_json
    setting.updated_by = user.id
    setting.updated_at = datetime.utcnow()
    session.add(setting)
    session.commit()
    log_audit(**get_audit_params(request, user, "update_setting", "setting", setting.id,
                                  before=before, after=setting.dict()))
    return setting.dict()


# ─── APPROVED RECORDS ─────────────────────────────────────────────────────────

@router.get("/approved-records")
def list_approved_records(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    session=Depends(get_session),
    user: User = Depends(get_current_user),
):
    total = session.exec(select(func.count(ApprovedRecord.id))).one() or 0
    records = session.exec(
        select(ApprovedRecord).order_by(ApprovedRecord.approved_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).all()
    return {"items": [r.dict() for r in records], "total": total, "page": page, "page_size": page_size}
