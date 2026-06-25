import os
import json
import logging
from datetime import datetime
from celery import Celery
from dotenv import load_dotenv

load_dotenv()

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
celery_app = Celery("emp_capturing", broker=REDIS_URL, backend=REDIS_URL)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    task_soft_time_limit=300,
    task_time_limit=600,
    task_default_retry_delay=30,
    task_max_retries=3,
)

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, max_retries=3, default_retry_delay=30, autoretry_for=(Exception,))
def task_process_document(self, document_id: int):
    from .websocket import manager
    import asyncio
    from .database import get_session
    from .models import Document, OCRResult, ExtractedField, ValidationResult, ExtractionRun
    from .services.ocr_service import ocr_image
    from .services.langchain_pipeline import extract_fields_from_text
    from .services.validation_service import validate_field
    from .services.confidence_service import score_field, document_confidence
    from pathlib import Path

    session = next(get_session())
    try:
        document = session.get(Document, document_id)
        if not document:
            raise ValueError(f"Document {document_id} not found")

        document.status = "processing"
        session.add(document)
        session.commit()
        try:
            loop = asyncio.new_event_loop()
            loop.run_until_complete(manager.broadcast({"type": "status", "document_id": document_id, "status": "processing"}))
            loop.close()
        except Exception:
            pass

        base_storage = Path(__file__).resolve().parents[1] / "storage"
        forms_dir = base_storage / "forms"
        image_file = forms_dir / document.image_path

        run = ExtractionRun(
            document_id=document.id,
            model=os.getenv("LANGCHAIN_MODEL", "rule-based"),
            prompt_version="v1",
            status="running",
            started_at=datetime.utcnow(),
        )
        session.add(run)
        session.commit()
        session.refresh(run)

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
                document_id=document.id,
                field_key=key,
                label=label,
                value=value,
                confidence=confidence,
                status=status_val,
            )
            session.add(field_record)
            session.commit()
            session.refresh(field_record)
            session.add(ValidationResult(
                field_id=field_record.id,
                rule_name="field_check",
                expected_format=message,
                status=status_val,
                message=message,
            ))
            session.commit()
            field_scores.append(confidence)

        doc_conf = document_confidence(field_scores)
        document.status = "needs_review"
        document.confidence_score = doc_conf
        session.add(document)

        run.status = "completed"
        run.confidence = doc_conf
        run.completed_at = datetime.utcnow()
        session.add(run)
        session.commit()

        logger.info(f"Document {document_id} processed successfully. Confidence: {doc_conf}")
        try:
            loop = asyncio.new_event_loop()
            loop.run_until_complete(manager.broadcast({"type": "status", "document_id": document_id, "status": "needs_review", "confidence": doc_conf}))
            loop.close()
        except Exception:
            pass
        return {"status": "processed", "document_id": document_id, "confidence": doc_conf}

    except Exception as exc:
        logger.error(f"Failed to process document {document_id}: {exc}")
        try:
            doc = session.get(Document, document_id)
            if doc:
                doc.status = "failed"
                session.add(doc)
            run = session.query(ExtractionRun).filter_by(document_id=document_id).order_by(ExtractionRun.id.desc()).first()
            if run:
                run.status = "failed"
                run.error_message = str(exc)
                run.retry_count = self.request.retries
                session.add(run)
            session.commit()
        except Exception:
            session.rollback()
        raise self.retry(exc=exc)
    finally:
        session.close()


@celery_app.task(bind=True, max_retries=2, default_retry_delay=15)
def task_reprocess_document(self, document_id: int):
    return task_process_document(document_id)


@celery_app.task(bind=True, max_retries=2)
def task_approve_record(self, document_id: int, approved_by: int):
    from .database import get_session
    from .models import Document, ExtractedField, ApprovedRecord, Batch, AuditLog
    from datetime import datetime

    session = next(get_session())
    try:
        document = session.get(Document, document_id)
        if not document:
            raise ValueError(f"Document {document_id} not found")

        fields = session.exec(
            __import__("sqlmodel").select(ExtractedField).where(ExtractedField.document_id == document_id)
        ).all()

        approved_data = {field.field_key: field.value for field in fields}
        patient_keys = ["patient_last_name", "first_name", "initials", "date_of_birth", "gender", "phone", "address", "city", "province_state", "postal_code", "insurance_provider", "insurance_id"]
        physician_keys = ["physician_name", "practice_number_or_npi", "phone_physician"]

        patient_json = {k: v for k, v in approved_data.items() if k in patient_keys}
        physician_json = {k: v for k, v in approved_data.items() if k in physician_keys}
        order_json = {k: v for k, v in approved_data.items() if k not in patient_keys and k not in physician_keys}

        approved_record = ApprovedRecord(
            document_id=document.id,
            patient_json=patient_json,
            physician_json=physician_json,
            order_json=order_json,
            approved_by=approved_by,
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
        logger.info(f"Document {document_id} approved by user {approved_by}")
        return {"status": "approved", "document_id": document_id}

    except Exception as exc:
        session.rollback()
        logger.error(f"Failed to approve document {document_id}: {exc}")
        raise self.retry(exc=exc)
    finally:
        session.close()
