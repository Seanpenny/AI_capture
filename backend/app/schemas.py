from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class FieldUpdate(BaseModel):
    field_key: str
    value: str


class DemoBatchRequest(BaseModel):
    count: int


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role_id: Optional[int] = None
    role_name: str = "viewer"
    status: str = "active"


class UserCreate(BaseModel):
    name: str
    email: str
    password: str
    role_name: str = "viewer"


class SettingUpdate(BaseModel):
    key: str
    value_json: Any


class AuditLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    user_email: Optional[str] = ""
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    before_json: Optional[Any] = None
    after_json: Optional[Any] = None
    ip_address: Optional[str] = ""
    details: Optional[str] = ""
    created_at: datetime


class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    page_size: int


class HealthResponse(BaseModel):
    status: str
    database: str
    redis: str
    worker: str
    version: str = "1.0.0"
