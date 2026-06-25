from datetime import datetime
from typing import Optional
from sqlmodel import SQLModel, Field, JSON, Column, Integer, String, DateTime, Float, Text, ForeignKey


class Role(SQLModel, table=True):
    __tablename__ = "roles"
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(sa_column=Column(String(50), unique=True, nullable=False))
    permissions: str = Field(default="{}", sa_column=Column(Text))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class User(SQLModel, table=True):
    __tablename__ = "users"
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(sa_column=Column(String(200), nullable=False))
    email: str = Field(sa_column=Column(String(200), unique=True, index=True, nullable=False))
    password_hash: str = Field(sa_column=Column(String(200), nullable=False))
    role_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("roles.id")))
    role_name: str = Field(default="viewer", sa_column=Column(String(50)))
    status: str = Field(default="active", sa_column=Column(String(20)))
    is_demo: bool = Field(default=False)
    last_login: Optional[datetime] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class RefreshToken(SQLModel, table=True):
    __tablename__ = "refresh_tokens"
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(sa_column=Column(Integer, ForeignKey("users.id"), nullable=False))
    token_hash: str = Field(sa_column=Column(String(200), nullable=False))
    expires_at: datetime = Field(nullable=False)
    revoked: bool = Field(default=False)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Batch(SQLModel, table=True):
    __tablename__ = "batches"
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(sa_column=Column(String(200), nullable=False))
    source: str = Field(sa_column=Column(String(50)))
    status: str = Field(default="queued", sa_column=Column(String(20)))
    total_docs: int = Field(default=0)
    processed_count: int = Field(default=0)
    is_demo: bool = Field(default=False)
    created_by: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("users.id")))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Document(SQLModel, table=True):
    __tablename__ = "documents"
    id: Optional[int] = Field(default=None, primary_key=True)
    batch_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("batches.id")))
    file_name: str = Field(sa_column=Column(String(200)))
    image_path: str = Field(sa_column=Column(String(500)))
    status: str = Field(default="queued", sa_column=Column(String(20)))
    page_count: int = Field(default=1)
    current_page: int = Field(default=1)
    confidence_score: float = Field(default=0.0)
    is_demo: bool = Field(default=False)
    is_deleted: bool = Field(default=False)
    deleted_at: Optional[datetime] = Field(default=None)
    created_by: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("users.id")))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class OCRResult(SQLModel, table=True):
    __tablename__ = "ocr_results"
    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("documents.id")))
    engine: str = Field(default="easyocr", sa_column=Column(String(50)))
    raw_text: str = Field(sa_column=Column(Text))
    confidence: float = Field(default=0.0)
    preprocessing_steps: Optional[str] = Field(default="", sa_column=Column(String(200)))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ExtractionRun(SQLModel, table=True):
    __tablename__ = "extraction_runs"
    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("documents.id")))
    model: str = Field(sa_column=Column(String(100)))
    prompt_version: str = Field(sa_column=Column(String(50)))
    status: str = Field(default="pending", sa_column=Column(String(20)))
    confidence: float = Field(default=0.0)
    error_message: Optional[str] = Field(default=None, sa_column=Column(Text))
    retry_count: int = Field(default=0)
    started_at: Optional[datetime] = Field(default=None)
    completed_at: Optional[datetime] = Field(default=None)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ExtractedField(SQLModel, table=True):
    __tablename__ = "extracted_fields"
    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("documents.id")))
    field_key: str = Field(sa_column=Column(String(100)))
    label: str = Field(sa_column=Column(String(200)))
    value: Optional[str] = Field(default="", sa_column=Column(Text))
    confidence: float = Field(default=0.0)
    status: str = Field(default="needs_review", sa_column=Column(String(20)))
    source_page: int = Field(default=1)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ValidationResult(SQLModel, table=True):
    __tablename__ = "validation_results"
    id: Optional[int] = Field(default=None, primary_key=True)
    field_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("extracted_fields.id")))
    rule_name: str = Field(sa_column=Column(String(100)))
    expected_format: str = Field(sa_column=Column(String(200)))
    status: str = Field(sa_column=Column(String(20)))
    message: str = Field(sa_column=Column(Text))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ApprovedRecord(SQLModel, table=True):
    __tablename__ = "approved_records"
    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("documents.id")))
    patient_json: dict = Field(default={}, sa_column=Column(JSON))
    physician_json: dict = Field(default={}, sa_column=Column(JSON))
    order_json: dict = Field(default={}, sa_column=Column(JSON))
    approved_by: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("users.id")))
    approved_at: datetime = Field(default_factory=datetime.utcnow)


class Correction(SQLModel, table=True):
    __tablename__ = "corrections"
    id: Optional[int] = Field(default=None, primary_key=True)
    field_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("extracted_fields.id")))
    old_value: str = Field(sa_column=Column(Text))
    new_value: str = Field(sa_column=Column(Text))
    reason: str = Field(sa_column=Column(String(200)))
    user_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("users.id")))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class AuditLog(SQLModel, table=True):
    __tablename__ = "audit_logs"
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("users.id")))
    user_email: Optional[str] = Field(default="", sa_column=Column(String(200)))
    user_role: Optional[str] = Field(default="", sa_column=Column(String(50)))
    action: str = Field(sa_column=Column(String(50), nullable=False))
    entity_type: str = Field(sa_column=Column(String(50)))
    entity_id: Optional[int] = Field(default=None)
    before_json: Optional[dict] = Field(default=None, sa_column=Column(JSON))
    after_json: Optional[dict] = Field(default=None, sa_column=Column(JSON))
    ip_address: Optional[str] = Field(default="", sa_column=Column(String(50)))
    details: Optional[str] = Field(default="", sa_column=Column(Text))
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Setting(SQLModel, table=True):
    __tablename__ = "settings"
    id: Optional[int] = Field(default=None, primary_key=True)
    key: str = Field(sa_column=Column(String(100), unique=True))
    value_json: Optional[dict] = Field(default=None, sa_column=Column(JSON))
    updated_by: Optional[int] = Field(default=None, sa_column=Column(Integer, ForeignKey("users.id")))
    updated_at: datetime = Field(default_factory=datetime.utcnow)
