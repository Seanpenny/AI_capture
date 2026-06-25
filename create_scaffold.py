from pathlib import Path

base = Path(__file__).resolve().parent
files = {
    'backend/requirements.txt': '''
fastapi
uvicorn[standard]
sqlmodel
pydantic
langchain
sentence-transformers
chromadb
faiss-cpu
opencv-python
pillow
python-multipart
passlib[bcrypt]
python-jose[cryptography]
python-dotenv
''',
    'backend/.env.example': '''
SECRET_KEY=change_this_secret
ACCESS_TOKEN_EXPIRE_MINUTES=1440
BACKEND_CORS_ORIGINS=http://localhost:5173
''',
    'backend/README.md': '''
# EMP Capturing AI Backend

## Setup

1. Create a Python virtual environment.
2. Install dependencies:
   ```powershell
   python -m pip install -r requirements.txt
   ```
3. Copy `.env.example` to `.env` and update values if needed.
4. Start the backend server:
   ```powershell
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

## Default login

- Email: admin@example.com
- Password: password123
''',
    'backend/app/database.py': '''
from pathlib import Path
from sqlmodel import SQLModel, create_engine, Session

DATABASE_PATH = Path(__file__).resolve().parents[1] / 'app.db'
DATABASE_URL = f"sqlite:///{DATABASE_PATH}"
engine = create_engine(DATABASE_URL, echo=False, connect_args={"check_same_thread": False})


def get_session():
    with Session(engine) as session:
        yield session


def init_db():
    SQLModel.metadata.create_all(engine)
''',
    'backend/app/auth.py': '''
from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import select
from .models import User
from .database import get_session

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
SECRET_KEY = "changemeplease"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(token: str = Depends(oauth2_scheme), session=Depends(get_session)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if not email:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    statement = select(User).where(User.email == email)
    user = session.exec(statement).one()
    return user
''',
    'backend/app/models.py': '''
from datetime import datetime
from typing import Optional
from sqlmodel import SQLModel, Field, JSON


class Role(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    permissions: str = "{}"


class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    email: str = Field(index=True, unique=True)
    password_hash: str
    role_id: Optional[int] = Field(default=None, foreign_key="role.id")
    status: str = "active"
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Batch(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    source: str
    status: str = "queued"
    total_docs: int = 0
    processed_count: int = 0
    created_by: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Document(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    batch_id: Optional[int] = Field(default=None, foreign_key="batch.id")
    file_name: str
    image_path: str
    status: str = "queued"
    page_count: int = 1
    current_page: int = 1
    confidence_score: float = 0.0
    created_at: datetime = Field(default_factory=datetime.utcnow)


class OCRResult(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: Optional[int] = Field(default=None, foreign_key="document.id")
    engine: str = "easyocr"
    raw_text: str
    confidence: float = 0.0
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ExtractionRun(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: Optional[int] = Field(default=None, foreign_key="document.id")
    model: str
    prompt_version: str
    status: str = "completed"
    confidence: float = 0.0
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ExtractedField(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: Optional[int] = Field(default=None, foreign_key="document.id")
    field_key: str
    label: str
    value: Optional[str] = ""
    confidence: float = 0.0
    status: str = "needs_review"
    source_page: int = 1


class ValidationResult(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    field_id: Optional[int] = Field(default=None, foreign_key="extractedfield.id")
    rule_name: str
    expected_format: str
    status: str
    message: str


class ApprovedRecord(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: Optional[int] = Field(default=None, foreign_key="document.id")
    patient_json: JSON
    physician_json: JSON
    order_json: JSON
    approved_by: Optional[int] = None
    approved_at: datetime = Field(default_factory=datetime.utcnow)


class Correction(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    field_id: Optional[int] = Field(default=None, foreign_key="extractedfield.id")
    old_value: str
    new_value: str
    reason: str
    user_id: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class AuditLog(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: Optional[int] = None
    action: str
    entity_type: str
    entity_id: Optional[int] = None
    before_json: Optional[JSON] = None
    after_json: Optional[JSON] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Setting(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    key: str
    value_json: Optional[JSON] = None
    updated_at: datetime = Field(default_factory=datetime.utcnow)
''',
    'backend/app/schemas.py': '''
from typing import Optional
from pydantic import BaseModel


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class FieldUpdate(BaseModel):
    field_key: str
    value: str


class DemoBatchRequest(BaseModel):
    count: int


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role_id: Optional[int]
''',
    'backend/app/services/form_generator.py': '''
from random import choice, randint
from datetime import date, timedelta
from pathlib import Path
from PIL import Image, ImageDraw

FORM_PATH = Path(__file__).resolve().parents[1] / "storage" / "forms"
THUMB_PATH = Path(__file__).resolve().parents[1] / "storage" / "thumbnails"
FORM_PATH.mkdir(parents=True, exist_ok=True)
THUMB_PATH.mkdir(parents=True, exist_ok=True)

FIRST_NAMES = ["Ava", "Liam", "Noah", "Emma", "Sophia", "Mason", "Olivia", "Ethan", "Isabella", "Mia"]
LAST_NAMES = ["Nguyen", "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Martinez"]
GENDERS = ["Male", "Female", "Other"]
INSURANCE_PROVIDERS = ["Ampath Health", "BlueShield", "CareOne", "MediTrust", "Nova Health"]
DIAGNOSIS_CODES = ["R51", "E11.9", "I10", "J20.9", "M54.5"]
ORDER_TYPES = ["Physical Therapy", "Diagnostic Imaging", "Lab Test", "Medication", "Specialist Consultation"]


def random_date(start_year=1980, end_year=2024):
    start = date(start_year, 1, 1)
    end = date(end_year, 12, 31)
    return start + timedelta(days=randint(0, (end - start).days))


def build_demo_form(document_index: int):
    patient_first = choice(FIRST_NAMES)
    patient_last = choice(LAST_NAMES)
    dob = random_date(1950, 2010)
    order_date = random_date(2023, 2024)
    start_date = order_date + timedelta(days=1)
    insurance = choice(INSURANCE_PROVIDERS)
    diagnosis = choice(DIAGNOSIS_CODES)
    physician = choice(["Dr. Avery Cole", "Dr. Maya Patel", "Dr. Noah Reed", "Dr. Elena Cruz"])
    practice_number = f"NPI{randint(1000000000, 9999999999)}"
    data = {
        "patient_last_name": patient_last,
        "first_name": patient_first,
        "initials": f"{patient_first[0]}{patient_last[0]}",
        "date_of_birth": dob.isoformat(),
        "gender": choice(GENDERS),
        "phone": f"+1-{randint(200,999)}-{randint(200,999)}-{randint(1000,9999)}",
        "address": f"{randint(100,999)} Maple Street",
        "city": choice(["Austin", "Houston", "Dallas", "Phoenix", "Miami"]),
        "province_state": choice(["TX", "AZ", "FL", "CA", "NY"]),
        "postal_code": f"{randint(10000,99999)}",
        "insurance_provider": insurance,
        "insurance_id": f"{randint(200000000,999999999)}",
        "physician_name": physician,
        "practice_number_or_npi": practice_number,
        "phone_physician": f"+1-{randint(200,999)}-{randint(200,999)}-{randint(1000,9999)}",
        "date_of_order": order_date.isoformat(),
        "start_date": start_date.isoformat(),
        "length_of_need": f"{randint(7,60)} days",
        "diagnosis_code_1": diagnosis,
        "medical_condition_description": "Chronic pain requiring ongoing monitoring and treatment.",
        "order_type_checkboxes": "Bracing, Therapy",
        "item_or_service": choice(ORDER_TYPES),
        "hcpcs_or_lab_code": f"{choice(['A1234', 'G5678', 'J9101', 'L2345'])}",
        "quantity": str(randint(1, 10)),
        "frequency": choice(["Daily", "Weekly", "Monthly"]),
        "length_of_need_if_different": "",
        "certification_statement": "I certify that the above information is true and complete.",
        "physician_signature": physician,
        "date_signed": order_date.isoformat(),
    }
    width, height = 1200, 1700
    image = Image.new("RGB", (width, height), "#f5f7ff")
    draw = ImageDraw.Draw(image)
    header_color = "#0f1b43"
    draw.rectangle([0, 0, width, 180], fill=header_color)
    draw.text((50, 30), "EMP Capturing", fill="#ffffff")
    draw.text((50, 80), "Artificial Intelligence System", fill="#aad4ff")
    draw.text((width - 320, 60), "MEDICAL NECESSITY ORDER", fill="#ffffff")
    draw.rectangle([40, 200, width - 40, height - 40], outline="#0f1b43", width=3)
    y = 220
    line_height = 48
    for label, key in [
        ("Patient Last Name", "patient_last_name"),
        ("First Name", "first_name"),
        ("Initials", "initials"),
        ("Date of Birth", "date_of_birth"),
        ("Gender", "gender"),
        ("Phone", "phone"),
        ("Address", "address"),
        ("City", "city"),
        ("State", "province_state"),
        ("Postal Code", "postal_code"),
        ("Insurance Provider", "insurance_provider"),
        ("Insurance ID", "insurance_id"),
        ("Physician Name", "physician_name"),
        ("Practice Number / NPI", "practice_number_or_npi"),
        ("Physician Phone", "phone_physician"),
        ("Date of Order", "date_of_order"),
        ("Start Date", "start_date"),
        ("Length of Need", "length_of_need"),
        ("Diagnosis Code", "diagnosis_code_1"),
        ("Medical Condition", "medical_condition_description"),
        ("Order Type", "order_type_checkboxes"),
        ("Item/Service", "item_or_service"),
        ("HCPCS / Lab Code", "hcpcs_or_lab_code"),
        ("Quantity", "quantity"),
        ("Frequency", "frequency"),
        ("Signature", "physician_signature"),
        ("Signed Date", "date_signed"),
    ]:
        draw.text((80, y), f"{label}: {data.get(key, '')}", fill="#0f1b43")
        y += line_height
        if y > height - 180:
            break
    filename = f"demo_form_{document_index}.png"
    image_path = FORM_PATH / filename
    image.save(image_path)
    thumb = image.resize((300, int(300 * height / width)))
    thumb_path = THUMB_PATH / filename
    thumb.save(thumb_path)
    return str(image_path.name), str(thumb_path.name), data
''',
    'backend/app/services/ocr_service.py': '''
from pathlib import Path
import easyocr

reader = easyocr.Reader(['en'], gpu=False)


def ocr_image(image_path: str):
    result = reader.readtext(image_path, detail=0)
    text = "\n".join(result)
    return {"engine": "easyocr", "raw_text": text, "confidence": 0.85}
''',
    'backend/app/services/langchain_pipeline.py': '''
import json
import re
from langchain.llms.base import LLM
from langchain.prompts import PromptTemplate
from langchain.chains import LLMChain

LABELS = {
    "patient_last_name": ["patient last name", "patient last", "last name"],
    "first_name": ["first name", "first name"],
    "initials": ["initials"],
    "date_of_birth": ["date of birth", "dob"],
    "gender": ["gender"],
    "phone": ["phone", "phone number"],
    "address": ["address"],
    "city": ["city"],
    "province_state": ["province/state", "state", "province"],
    "postal_code": ["postal code", "zip"],
    "insurance_provider": ["insurance provider"],
    "insurance_id": ["insurance id"],
    "physician_name": ["physician name", "doctor"],
    "practice_number_or_npi": ["practice number", "npi"],
    "phone_physician": ["physician phone", "doctor phone"],
    "date_of_order": ["date of order"],
    "start_date": ["start date"],
    "length_of_need": ["length of need"],
    "diagnosis_code_1": ["diagnosis code"],
    "medical_condition_description": ["medical condition"],
    "order_type_checkboxes": ["order type", "checkboxes"],
    "item_or_service": ["item/service"],
    "hcpcs_or_lab_code": ["hcpcs", "lab code"],
    "quantity": ["quantity"],
    "frequency": ["frequency"],
    "length_of_need_if_different": ["length of need if different"],
    "certification_statement": ["certification statement"],
    "physician_signature": ["signature"],
    "date_signed": ["signed date", "date signed"],
}


class RuleBasedLLM(LLM):
    def _call(self, prompt: str, stop=None) -> str:
        return self.run(prompt)

    @property
    def _identifying_params(self):
        return {}

    @property
    def _llm_type(self):
        return "rule-based"

    def run(self, prompt: str) -> str:
        text = prompt.lower()
        extracted = {}
        for key, variants in LABELS.items():
            extracted[key] = self.extract_text_for_key(text, variants)
        return json.dumps(extracted)

    @staticmethod
    def extract_text_for_key(text: str, label_variants):
        for label in label_variants:
            pattern = rf"{re.escape(label)}\s*[:\-]*\s*([\w \d\.,\+/]+)"
            match = re.search(pattern, text)
            if match:
                value = match.group(1).strip()
                return value
        return ""


def extract_fields_from_text(raw_text: str):
    prompt = PromptTemplate(
        input_variables=["text"],
        template="Extract structured medical form values from the text below into JSON with keys for the form fields.\n\n{text}",
    )
    chain = LLMChain(llm=RuleBasedLLM(), prompt=prompt)
    response = chain.run(text=raw_text)
    try:
        return json.loads(response)
    except ValueError:
        return {key: "" for key in LABELS.keys()}
''',
    'backend/app/services/validation_service.py': '''
from datetime import datetime
import re


def validate_field(field_key: str, value: str):
    normalized = value.strip()
    if not normalized:
        return "missing", "Value is missing"
    if field_key in ["date_of_birth", "date_of_order", "start_date", "date_signed"]:
        for fmt in ["%Y-%m-%d", "%m/%d/%Y", "%d/%m/%Y"]:
            try:
                datetime.strptime(normalized, fmt)
                return "valid", "Date format accepted"
            except ValueError:
                continue
        return "invalid", "Date format should be YYYY-MM-DD"
    if field_key in ["phone", "phone_physician"]:
        digits = re.sub(r"\D", "", normalized)
        if len(digits) < 10:
            return "invalid", "Phone number looks too short"
        return "valid", "Phone number valid"
    if field_key == "insurance_id":
        if len(re.sub(r"\D", "", normalized)) < 6:
            return "invalid", "Insurance ID looks too short"
        return "valid", "Insurance ID valid"
    if field_key == "diagnosis_code_1":
        if re.match(r"^[A-Z0-9\.]{2,10}$", normalized):
            return "valid", "Diagnosis code looks valid"
        return "invalid", "Diagnosis code format invalid"
    if field_key == "quantity":
        if normalized.isdigit():
            return "valid", "Quantity is numeric"
        return "invalid", "Quantity should be a number"
    return "valid", "Field looks good"
''',
    'backend/app/services/confidence_service.py': '''
def score_field(value: str, validation_status: str):
    base = 0.5
    if value:
        base += 0.3
    if validation_status == "valid":
        base += 0.15
    if validation_status == "invalid":
        base -= 0.2
    return min(max(base, 0.2), 1.0)


def document_confidence(field_scores):
    if not field_scores:
        return 0.0
    return sum(field_scores) / len(field_scores)
''',
    'backend/app/routes.py': '''
from datetime import datetime
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import select

from .auth import verify_password, create_access_token, get_current_user, get_password_hash
from .database import get_session
from .models import (
    User, Role, Batch, Document, OCRResult, ExtractionRun, ExtractedField,
    ValidationResult, ApprovedRecord, Correction, AuditLog, Setting
)
from .schemas import LoginRequest, TokenResponse, DemoBatchRequest, FieldUpdate
from .services.form_generator import build_demo_form
from .services.ocr_service import ocr_image
from .services.langchain_pipeline import extract_fields_from_text
from .services.validation_service import validate_field
from .services.confidence_service import score_field, document_confidence

router = APIRouter()
BASE_STORAGE = Path(__file__).resolve().parents[1] / "storage"
FORMS = BASE_STORAGE / "forms"
THUMBS = BASE_STORAGE / "thumbnails"


def seed_default_data(session):
    if not session.exec(select(Role)).first():
        admin_role = Role(name="admin")
        checker_role = Role(name="checker")
        session.add(admin_role)
        session.add(checker_role)
        session.commit()
    if not session.exec(select(User).where(User.email == "admin@example.com")).first():
        role = session.exec(select(Role).where(Role.name == "admin")).one()
        user = User(
            name="Admin User",
            email="admin@example.com",
            password_hash=get_password_hash("password123"),
            role_id=role.id,
        )
        session.add(user)
        session.commit()


@router.get("/health")
def health():
    return {"status": "ok", "message": "EMP Capturing AI backend is running."}


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, session=Depends(get_session)):
    statement = select(User).where(User.email == payload.email)
    user = session.exec(statement).one()
    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}


@router.get("/batches")
def list_batches(session=Depends(get_session), user: User = Depends(get_current_user)):
    batches = session.exec(select(Batch).order_by(Batch.created_at.desc())).all()
    return [batch.dict() for batch in batches]


@router.post("/batches/generate-demo")
def generate_demo_batch(payload: DemoBatchRequest, session=Depends(get_session), user: User = Depends(get_current_user)):
    batch = Batch(name=f"Demo Batch {datetime.utcnow().strftime('%Y%m%d%H%M%S')}", source="demo", status="queued", total_docs=payload.count, processed_count=0, created_by=user.id)
    session.add(batch)
    session.commit()
    session.refresh(batch)
    documents = []
    for index in range(1, payload.count + 1):
        image_name, thumb_name, data = build_demo_form(index)
        document = Document(batch_id=batch.id, file_name=f"demo_form_{index}.png", image_path=str(image_name), status="queued")
        session.add(document)
        session.commit()
        session.refresh(document)
        documents.append(document.dict())
    return {"batch": batch.dict(), "documents": documents}


@router.get("/batches/{batch_id}")
def get_batch(batch_id: int, session=Depends(get_session), user: User = Depends(get_current_user)):
    batch = session.get(Batch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    documents = session.exec(select(Document).where(Document.batch_id == batch_id)).all()
    return {"batch": batch.dict(), "documents": [doc.dict() for doc in documents]}


@router.get("/documents")
def list_documents(session=Depends(get_session), user: User = Depends(get_current_user)):
    documents = session.exec(select(Document).order_by(Document.created_at.desc())).all()
    return [doc.dict() for doc in documents]


@router.get("/documents/{document_id}")
def get_document(document_id: int, session=Depends(get_session), user: User = Depends(get_current_user)):
    document = session.get(Document, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    fields = session.exec(select(ExtractedField).where(ExtractedField.document_id == document_id)).all()
    ocr = session.exec(select(OCRResult).where(OCRResult.document_id == document_id).order_by(OCRResult.created_at.desc())).all()
    validations = session.exec(select(ValidationResult).where(ValidationResult.field_id.in_([field.id for field in fields]))).all()
    return {
        "document": document.dict(),
        "fields": [field.dict() for field in fields],
        "ocr": [item.dict() for item in ocr],
        "validations": [item.dict() for item in validations],
        "storage_url": "/storage/forms/",
        "thumbnail_url": "/storage/thumbnails/",
    }


@router.post("/documents/{document_id}/process")
def process_document(document_id: int, session=Depends(get_session), user: User = Depends(get_current_user)):
    document = session.get(Document, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    document.status = "processing"
    session.add(document)
    session.commit()
    image_file = FORMS / document.image_path
    ocr_data = ocr_image(str(image_file))
    ocr_record = OCRResult(document_id=document.id, raw_text=ocr_data["raw_text"], confidence=ocr_data["confidence"])
    session.add(ocr_record)
    session.commit()
    extracted = extract_fields_from_text(ocr_data["raw_text"])
    field_scores = []
    for key, value in extracted.items():
        label = key.replace("_", " ").title()
        status, message = validate_field(key, value)
        confidence = score_field(value, status)
        field_record = ExtractedField(document_id=document.id, field_key=key, label=label, value=value, confidence=confidence, status=status)
        session.add(field_record)
        session.commit()
        session.add(ValidationResult(field_id=field_record.id, rule_name="field_check", expected_format=message, status=status, message=message))
        session.commit()
        field_scores.append(confidence)
    document.status = "needs_review"
    document.confidence_score = document_confidence(field_scores)
    session.add(document)
    session.add(ExtractionRun(document_id=document.id, model="langchain-rule", prompt_version="v1", status="completed", confidence=document.confidence_score))
    session.commit()
    return {"status": "processed", "document_id": document.id}


@router.patch("/documents/{document_id}/fields")
def update_field(document_id: int, payload: FieldUpdate, session=Depends(get_session), user: User = Depends(get_current_user)):
    field = session.exec(select(ExtractedField).where(ExtractedField.document_id == document_id, ExtractedField.field_key == payload.field_key)).one()
    old_value = field.value or ""
    field.value = payload.value
    status, message = validate_field(payload.field_key, payload.value)
    field.status = status
    field.confidence = score_field(payload.value, status)
    session.add(field)
    session.commit()
    correction = Correction(field_id=field.id, old_value=old_value, new_value=payload.value, reason="user correction", user_id=user.id)
    session.add(correction)
    session.commit()
    validation = session.exec(select(ValidationResult).where(ValidationResult.field_id == field.id)).one()
    validation.status = status
    validation.message = message
    session.add(validation)
    session.commit()
    return {"field": field.dict(), "status": status, "message": message}


@router.post("/documents/{document_id}/approve")
def approve_document(document_id: int, session=Depends(get_session), user: User = Depends(get_current_user)):
    document = session.get(Document, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    fields = session.exec(select(ExtractedField).where(ExtractedField.document_id == document_id)).all()
    approved_data = {field.field_key: field.value for field in fields}
    patient_json = {k: v for k, v in approved_data.items() if k in ["patient_last_name", "first_name", "initials", "date_of_birth", "gender", "phone", "address", "city", "province_state", "postal_code", "insurance_provider", "insurance_id"]}
    physician_json = {k: v for k, v in approved_data.items() if k in ["physician_name", "practice_number_or_npi", "phone_physician"]}
    order_json = {k: v for k, v in approved_data.items() if k not in patient_json and k not in physician_json}
    approved_record = ApprovedRecord(document_id=document.id, patient_json=patient_json, physician_json=physician_json, order_json=order_json, approved_by=user.id)
    session.add(approved_record)
    document.status = "approved"
    session.add(document)
    batch = session.get(Batch, document.batch_id)
    if batch:
        batch.processed_count += 1
        if batch.processed_count >= batch.total_docs:
            batch.status = "completed"
        session.add(batch)
    session.commit()
    audit = AuditLog(user_id=user.id, action="approve", entity_type="document", entity_id=document.id, before_json=None, after_json={"status": "approved"})
    session.add(audit)
    session.commit()
    return {"status": "approved", "document_id": document.id}


@router.get("/queue")
def get_queue(session=Depends(get_session), user: User = Depends(get_current_user)):
    docs = session.exec(select(Document).where(Document.status != "approved").order_by(Document.created_at)).all()
    return [doc.dict() for doc in docs]


@router.get("/reports/summary")
def reports_summary(session=Depends(get_session), user: User = Depends(get_current_user)):
    total_docs = session.exec(select(Document)).count()
    approved = session.exec(select(Document).where(Document.status == "approved")).count()
    needs_review = session.exec(select(Document).where(Document.status == "needs_review")).count()
    queued = session.exec(select(Document).where(Document.status == "queued")).count()
    avg_conf = [item[0] for item in session.exec(select(Document.confidence_score)).all()]
    average_confidence = round(sum(avg_conf) / len(avg_conf), 2) if avg_conf else 0.0
    return {
        "total_documents": total_docs,
        "approved_documents": approved,
        "needs_review": needs_review,
        "queued_documents": queued,
        "average_confidence": average_confidence,
    }


@router.get("/users")
def list_users(session=Depends(get_session), user: User = Depends(get_current_user)):
    users = session.exec(select(User)).all()
    return [u.dict(exclude={"password_hash"}) for u in users]


@router.get("/settings")
def get_settings(session=Depends(get_session), user: User = Depends(get_current_user)):
    items = session.exec(select(Setting)).all()
    return [item.dict() for item in items]
''',
    'backend/app/main.py': '''
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path
from .database import init_db, get_session
from .routes import router, seed_default_data

app = FastAPI(title="EMP Capturing AI Backend")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
storage_path = Path(__file__).resolve().parents[1] / "storage"
app.mount("/storage", StaticFiles(directory=storage_path), name="storage")
app.include_router(router, prefix="/api")


@app.on_event("startup")
def on_startup():
    init_db()
    for session in get_session():
        seed_default_data(session)
''',
    'frontend/package.json': '''
{
  "name": "emp-capturing-ai-frontend",
  "private": true,
  "version": "0.0.1",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "axios": "^1.7.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.4",
    "vite": "^5.4.1"
  }
}
''',
    'frontend/vite.config.js': '''
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
''',
    'frontend/tailwind.config.js': '''
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#07112b',
        sky: '#0f5cff',
        panel: '#0f183d',
      },
    },
  },
  plugins: [],
}
''',
    'frontend/postcss.config.js': '''
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
''',
    'frontend/index.html': '''
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>EMP Capturing AI</title>
  </head>
  <body class="bg-[#07112b] text-white">
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
''',
    'frontend/src/main.jsx': '''
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
''',
    'frontend/src/index.css': '''
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root {
  min-height: 100%;
}
body {
  background: radial-gradient(circle at top, rgba(15,92,255,0.18), transparent 28%),
    linear-gradient(180deg, #07112b 0%, #050917 100%);
  color: white;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
::-webkit-scrollbar {
  width: 10px;
}
::-webkit-scrollbar-thumb {
  background: rgba(15,92,255,0.4);
  border-radius: 9999px;
}
''',
    'frontend/src/App.jsx': '''
import { useEffect, useMemo, useState } from 'react'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Splash from './screens/Splash'
import Onboarding from './screens/Onboarding'
import Dashboard from './screens/Dashboard'
import DocumentProcessing from './screens/DocumentProcessing'
import ValidationQueue from './screens/ValidationQueue'
import Reports from './screens/Reports'
import SystemSettings from './screens/SystemSettings'
import UserManagement from './screens/UserManagement'
import Login from './screens/Login'

const apiBase = 'http://localhost:8000/api'

function App() {
  const [page, setPage] = useState('splash')
  const [token, setToken] = useState(localStorage.getItem('emp_token') || '')
  const [user, setUser] = useState(null)
  const [metrics, setMetrics] = useState(null)
  const [currentDocument, setCurrentDocument] = useState(null)
  const [queue, setQueue] = useState([])
  const [lastUpdate, setLastUpdate] = useState(Date.now())

  useEffect(() => {
    if (token) {
      fetchSummary()
      fetchQueue()
    }
  }, [token, lastUpdate])

  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token])

  async function fetchSummary() {
    try {
      const resp = await fetch(`${apiBase}/reports/summary`, { headers: authHeaders })
      if (!resp.ok) throw new Error('summary failed')
      setMetrics(await resp.json())
    } catch (error) {
      console.error(error)
    }
  }

  async function fetchQueue() {
    if (!token) return
    const resp = await fetch(`${apiBase}/queue`, { headers: authHeaders })
    if (resp.ok) {
      setQueue(await resp.json())
    }
  }

  async function handleLogin({ token, user }) {
    localStorage.setItem('emp_token', token)
    setToken(token)
    setUser(user)
    setPage('dashboard')
  }

  function handleLogout() {
    localStorage.removeItem('emp_token')
    setToken('')
    setUser(null)
    setPage('login')
  }

  function onSplashDone() {
    setPage(token ? 'dashboard' : 'login')
  }

  function onCompleteOnboarding() {
    setPage('dashboard')
  }

  function refreshData() {
    setLastUpdate(Date.now())
  }

  if (page === 'splash') {
    return <Splash onFinish={onSplashDone} />
  }

  if (!token) {
    return <Login onLogin={handleLogin} />
  }

  return (
    <div className="min-h-screen text-white">
      <div className="grid grid-cols-[320px_1fr] gap-6 p-4">
        <Sidebar active={page} onNavigate={setPage} />
        <div className="space-y-4">
          <Topbar user={user} onLogout={handleLogout} />
          {page === 'onboarding' && <Onboarding onComplete={onCompleteOnboarding} />}
          {page === 'dashboard' && (
            <Dashboard
              metrics={metrics}
              queue={queue}
              onRefresh={refreshData}
              onOpenDocument={(doc) => {
                setCurrentDocument(doc)
                setPage('document-processing')
              }}
            />
          )}
          {page === 'document-processing' && (
            <DocumentProcessing
              document={currentDocument || queue[0]}
              token={token}
              onSaveNext={() => {
                refreshData()
                fetchQueue()
              }}
            />
          )}
          {page === 'validation-queue' && <ValidationQueue queue={queue} token={token} onRefresh={refreshData} />}
          {page === 'reports' && <Reports metrics={metrics} />}
          {page === 'settings' && <SystemSettings />}
          {page === 'users' && <UserManagement />}
        </div>
      </div>
    </div>
  )
}

export default App
''',
    'frontend/src/components/Sidebar.jsx': '''
const items = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'document-processing', label: 'Document Processing' },
  { id: 'validation-queue', label: 'Validation Queue' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'System Settings' },
  { id: 'users', label: 'User Management' },
]

export default function Sidebar({ active, onNavigate }) {
  return (
    <aside className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
      <div className="mb-8">
        <div className="mb-3 text-sm uppercase tracking-[0.22em] text-sky-300">EMP Capturing AI</div>
        <div className="text-3xl font-semibold">Command Center</div>
        <p className="mt-3 text-sm text-slate-300">Medical form AI validation, queue workflows, analytics, and demo batch generation.</p>
      </div>
      <div className="space-y-2">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`block w-full rounded-2xl px-4 py-3 text-left text-sm transition ${active === item.id ? 'bg-sky-500/15 text-white' : 'text-slate-300 hover:bg-white/5'}`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </aside>
  )
}
''',
    'frontend/src/components/Topbar.jsx': '''
export default function Topbar({ user, onLogout }) {
  return (
    <div className="flex items-center justify-between rounded-3xl border border-white/10 bg-slate-950/80 p-5 shadow-lg shadow-slate-950/15">
      <div>
        <div className="text-sm uppercase tracking-[0.22em] text-sky-300">Live System</div>
        <div className="text-xl font-semibold">Ready for intelligent capture</div>
      </div>
      <div className="flex items-center gap-4">
        <div className="rounded-2xl bg-slate-900/90 px-4 py-3 text-sm text-slate-200">user: {user?.email || 'demo'}</div>
        <button onClick={onLogout} className="rounded-2xl bg-sky-500 px-4 py-3 text-sm font-semibold transition hover:bg-sky-400">Logout</button>
      </div>
    </div>
  )
}
''',
    'frontend/src/screens/Splash.jsx': '''
import { useEffect } from 'react'

export default function Splash({ onFinish }) {
  useEffect(() => {
    const timer = setTimeout(onFinish, 1900)
    return () => clearTimeout(timer)
  }, [onFinish])

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-3xl rounded-[3rem] border border-white/10 bg-slate-950/90 p-12 text-center shadow-2xl shadow-slate-950/40">
        <div className="mb-8 inline-flex h-24 w-24 items-center justify-center rounded-full bg-sky-500/15 text-4xl">EMP</div>
        <div className="text-4xl font-semibold text-white">EMP Capturing</div>
        <p className="mx-auto mt-4 max-w-xl text-slate-300">Welcome to the medical document AI command center. Initializing secure capture, extraction, and validation workflow.</p>
        <div className="mt-10 rounded-3xl bg-slate-900/90 p-4">
          <div className="mb-3 text-sm uppercase tracking-[0.22em] text-sky-300">Loading</div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full w-[75%] animate-pulse rounded-full bg-sky-500" />
          </div>
        </div>
      </div>
    </div>
  )
}
''',
    'frontend/src/screens/Onboarding.jsx': '''
import { useState } from 'react'

const slides = [
  {
    title: 'Fast & Intelligent Capture',
    description: 'EMP instantly extracts medical form fields, scores confidence, and surfaces only items that need review.',
  },
  {
    title: 'AI-Powered Validation',
    description: 'Language-based extraction, rule validation, and correction memory work together to reduce manual typing.',
  },
  {
    title: 'Ready for Command Center',
    description: 'Dashboard metrics, validation queue, reports, and user management give you operational visibility.',
  },
]

export default function Onboarding({ onComplete }) {
  const [index, setIndex] = useState(0)
  const slide = slides[index]

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-8 shadow-xl shadow-slate-950/20">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.32em] text-sky-300">Onboarding</div>
          <h2 className="mt-3 text-3xl font-semibold">{slide.title}</h2>
        </div>
        <div className="text-right text-sm text-slate-400">{index + 1} / {slides.length}</div>
      </div>
      <p className="mt-6 max-w-2xl text-slate-300">{slide.description}</p>
      <div className="mt-10 flex items-center justify-between gap-3">
        <button disabled={index === 0} onClick={() => setIndex((i) => Math.max(i - 1, 0))} className="rounded-2xl bg-white/5 px-5 py-3 text-sm text-slate-200 disabled:cursor-not-allowed disabled:opacity-40">
          Back
        </button>
        <div className="flex gap-2">
          {slides.map((_, idx) => (
            <button key={idx} onClick={() => setIndex(idx)} className={`h-3 w-12 rounded-full ${index === idx ? 'bg-sky-400' : 'bg-white/10'}`} />
          ))}
        </div>
        <button onClick={() => (index + 1 === slides.length ? onComplete() : setIndex((i) => i + 1))} className="rounded-2xl bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400">
          {index + 1 === slides.length ? 'Start' : 'Next'}
        </button>
      </div>
    </div>
  )
}
''',
    'frontend/src/screens/Dashboard.jsx': '''
import { useState } from 'react'

export default function Dashboard({ metrics, queue, onRefresh, onOpenDocument }) {
  const [demoCount, setDemoCount] = useState(15)

  async function generateDemo() {
    await fetch('http://localhost:8000/api/batches/generate-demo', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'Authorization': localStorage.getItem('emp_token') ? `Bearer ${localStorage.getItem('emp_token')}` : ''},
      body: JSON.stringify({ count: demoCount }),
    })
    onRefresh()
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Documents', value: metrics?.total_documents ?? 0 },
          { label: 'Approved', value: metrics?.approved_documents ?? 0 },
          { label: 'Pending Review', value: metrics?.needs_review ?? 0 },
          { label: 'Average Confidence', value: `${metrics?.average_confidence ?? 0}%` },
        ].map((card) => (
          <div key={card.label} className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
            <div className="text-sm uppercase tracking-[0.22em] text-sky-300">{card.label}</div>
            <div className="mt-4 text-4xl font-semibold">{card.value}</div>
          </div>
        ))}
      </div>
      <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-sm uppercase tracking-[0.22em] text-sky-300">Generate Demo Batch</div>
            <div className="mt-2 text-lg text-slate-200">Create test forms and run the AI extraction workflow in one click.</div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="number"
              value={demoCount}
              min={1}
              max={100}
              onChange={(event) => setDemoCount(Number(event.target.value))}
              className="rounded-2xl border border-white/10 bg-slate-900/90 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button onClick={generateDemo} className="rounded-2xl bg-sky-500 px-6 py-3 font-semibold text-white transition hover:bg-sky-400">Generate Batch</button>
          </div>
        </div>
      </div>
      <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-sm uppercase tracking-[0.22em] text-sky-300">Validation Queue</div>
            <div className="text-2xl font-semibold">Pending Documents</div>
          </div>
          <button onClick={onRefresh} className="rounded-2xl bg-white/5 px-4 py-2 text-sm text-slate-200 hover:bg-white/10">Refresh</button>
        </div>
        <div className="space-y-3">
          {queue.slice(0, 6).map((doc) => (
            <button key={doc.id} onClick={() => onOpenDocument(doc)} className="w-full rounded-3xl border border-white/10 bg-slate-900/80 p-4 text-left hover:bg-white/5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">Document {doc.id}</div>
                  <div className="text-sm text-slate-400">{doc.file_name}</div>
                </div>
                <div className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">{doc.status}</div>
              </div>
            </button>
          ))}
          {queue.length === 0 && <div className="text-slate-400">No documents are currently queued or pending review.</div>}
        </div>
      </div>
    </div>
  )
}
''',
    'frontend/src/screens/DocumentProcessing.jsx': '''
import { useEffect, useState } from 'react'

const TABS = ['fields', 'raw', 'validation']

export default function DocumentProcessing({ document, token, onSaveNext }) {
  const [details, setDetails] = useState(null)
  const [activeTab, setActiveTab] = useState('fields')
  const [fieldUpdates, setFieldUpdates] = useState({})

  useEffect(() => {
    if (document?.id) {
      fetchDetails(document.id)
    }
  }, [document])

  async function fetchDetails(id) {
    const resp = await fetch(`http://localhost:8000/api/documents/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    setDetails(await resp.json())
  }

  async function processDocument() {
    if (!document?.id) return
    await fetch(`http://localhost:8000/api/documents/${document.id}/process`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
    await fetchDetails(document.id)
  }

  async function saveField(fieldKey, value) {
    await fetch(`http://localhost:8000/api/documents/${document.id}/fields`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ field_key: fieldKey, value }),
    })
    await fetchDetails(document.id)
  }

  async function approveDocument() {
    await fetch(`http://localhost:8000/api/documents/${document.id}/approve`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
    onSaveNext()
  }

  if (!document) {
    return <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-8 text-center">Select a document from the queue to begin processing.</div>
  }

  const imageUrl = details ? `http://localhost:8000/storage/forms/${details.document.image_path}` : ''

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-sm uppercase tracking-[0.22em] text-sky-300">Document Processing</div>
              <div className="text-xl font-semibold">{document.file_name}</div>
            </div>
            <button onClick={processDocument} className="rounded-2xl bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-400">Run AI Extraction</button>
          </div>
          <div className="rounded-3xl border border-white/10 overflow-hidden bg-slate-900/90">
            {imageUrl && <img src={imageUrl} alt="Document preview" className="w-full object-cover" />}
          </div>
        </div>
        <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
          <div className="mb-4 text-sm uppercase tracking-[0.22em] text-sky-300">Document summary</div>
          <div className="grid gap-3">
            <div className="rounded-3xl bg-slate-900/90 p-4">
              <div className="text-sm text-slate-400">Status</div>
              <div className="mt-2 text-lg font-semibold">{details?.document.status || document.status}</div>
            </div>
            <div className="rounded-3xl bg-slate-900/90 p-4">
              <div className="text-sm text-slate-400">Confidence</div>
              <div className="mt-2 text-lg font-semibold">{details ? `${Math.round(details.document.confidence_score * 100)}%` : '—'}</div>
            </div>
            <div className="rounded-3xl bg-slate-900/90 p-4">
              <div className="text-sm text-slate-400">OCR Snapshot</div>
              <div className="mt-2 max-h-40 overflow-auto text-sm leading-6 text-slate-200">{details?.ocr?.[0]?.raw_text || 'No OCR results yet.'}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-800 pb-4">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${activeTab === tab ? 'bg-sky-500/20 text-white' : 'bg-white/5 text-slate-300'}`}
            >
              {tab === 'fields' ? 'Form Fields' : tab === 'raw' ? 'Raw Data' : 'Validation'}
            </button>
          ))}
        </div>
        {activeTab === 'fields' && (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {details?.fields?.map((field) => (
              <div key={field.field_key} className="rounded-3xl border border-white/10 bg-slate-900/90 p-4">
                <div className="mb-2 text-sm uppercase tracking-[0.18em] text-slate-400">{field.label}</div>
                <input
                  value={fieldUpdates[field.field_key] ?? field.value}
                  onChange={(event) => setFieldUpdates({ ...fieldUpdates, [field.field_key]: event.target.value })}
                  className="w-full rounded-2xl border border-white/10 bg-slate-950/90 px-3 py-3 text-sm text-white outline-none focus:border-sky-400"
                />
                <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                  <span>{field.status.toUpperCase()}</span>
                  <button onClick={() => saveField(field.field_key, fieldUpdates[field.field_key] ?? field.value)} className="rounded-2xl bg-sky-500/20 px-3 py-1 text-sky-200">Save</button>
                </div>
              </div>
            ))}
          </div>
        )}
        {activeTab === 'raw' && (
          <div className="mt-6 rounded-3xl bg-slate-900/90 p-4">
            <div className="text-sm text-slate-400">Raw OCR text and field candidates appear after AI processing.</div>
            <pre className="mt-4 max-h-[420px] overflow-auto whitespace-pre-wrap text-sm text-slate-200">{details?.ocr?.map((item) => item.raw_text).join('\n\n') || 'No OCR results available.'}</pre>
          </div>
        )}
        {activeTab === 'validation' && (
          <div className="mt-6 grid gap-4">
            {details?.validations?.map((validation) => (
              <div key={validation.id} className="rounded-3xl border border-white/10 bg-slate-900/90 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-white">{validation.rule_name}</div>
                  <div className={`rounded-full px-3 py-1 text-xs ${validation.status === 'valid' ? 'bg-emerald-500/15 text-emerald-200' : validation.status === 'invalid' ? 'bg-rose-500/15 text-rose-200' : 'bg-amber-500/15 text-amber-200'}`}>{validation.status}</div>
                </div>
                <p className="mt-2 text-sm text-slate-300">{validation.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button onClick={approveDocument} className="rounded-3xl bg-emerald-500 px-6 py-4 font-semibold text-slate-950 transition hover:bg-emerald-400">Approve & Save</button>
        <div className="rounded-3xl bg-slate-900/90 px-5 py-4 text-sm text-slate-300">After approval, the document becomes part of the approved records and the next queued item is ready.</div>
      </div>
    </div>
  )
}
''',
    'frontend/src/screens/ValidationQueue.jsx': '''
export default function ValidationQueue({ queue, onRefresh }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="text-sm uppercase tracking-[0.22em] text-sky-300">Validation Queue</div>
          <div className="text-2xl font-semibold">Pending Documents</div>
        </div>
        <button onClick={onRefresh} className="rounded-2xl bg-white/5 px-4 py-2 text-sm text-slate-200 hover:bg-white/10">Refresh</button>
      </div>
      <div className="space-y-4">
        {queue.map((doc) => (
          <div key={doc.id} className="rounded-3xl border border-white/10 bg-slate-900/90 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold">Document {doc.id}</div>
                <div className="text-sm text-slate-400">{doc.file_name}</div>
              </div>
              <div className="rounded-full bg-amber-500/15 px-3 py-1 text-xs uppercase tracking-[0.18em] text-amber-200">{doc.status}</div>
            </div>
          </div>
        ))}
        {queue.length === 0 && <div className="text-slate-400">No documents require validation right now.</div>}
      </div>
    </div>
  )
}
''',
    'frontend/src/screens/Reports.jsx': '''
export default function Reports({ metrics }) {
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
        <div className="text-sm uppercase tracking-[0.22em] text-sky-300">Analytics Summary</div>
        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-3xl bg-slate-900/90 p-5">
            <div className="text-sm text-slate-400">Documents processed</div>
            <div className="mt-3 text-3xl font-semibold">{metrics?.total_documents ?? 0}</div>
          </div>
          <div className="rounded-3xl bg-slate-900/90 p-5">
            <div className="text-sm text-slate-400">Approved records</div>
            <div className="mt-3 text-3xl font-semibold">{metrics?.approved_documents ?? 0}</div>
          </div>
          <div className="rounded-3xl bg-slate-900/90 p-5">
            <div className="text-sm text-slate-400">Average confidence</div>
            <div className="mt-3 text-3xl font-semibold">{metrics?.average_confidence ?? 0}%</div>
          </div>
        </div>
      </div>
      <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-6 shadow-xl shadow-slate-950/20">
        <div className="text-sm uppercase tracking-[0.22em] text-sky-300">Reports</div>
        <div className="mt-4 text-slate-300">Use the validated documents to generate detailed dashboards, export CSV files, and monitor extraction performance. This prototype includes the core metrics required for commercial readiness.</div>
      </div>
    </div>
  )
}
''',
    'frontend/src/screens/SystemSettings.jsx': '''
export default function SystemSettings() {
  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-8 shadow-xl shadow-slate-950/20">
      <div className="text-sm uppercase tracking-[0.22em] text-sky-300">System Settings</div>
      <div className="mt-4 text-slate-300">This section is prepared for AI provider selection, OCR settings, validation thresholds, and demo mode configuration. In this MVP, the backend uses local open-source services and demo document generation.</div>
    </div>
  )
}
''',
    'frontend/src/screens/UserManagement.jsx': '''
export default function UserManagement() {
  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/80 p-8 shadow-xl shadow-slate-950/20">
      <div className="text-sm uppercase tracking-[0.22em] text-sky-300">User Management</div>
      <div className="mt-4 text-slate-300">This prototype supports authentication with an admin user. Full user and role management is scaffolded and can be expanded for production deployment.</div>
    </div>
  )
}
''',
    'frontend/src/screens/Login.jsx': '''
import { useState } from 'react'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@example.com')
  const [password, setPassword] = useState('password123')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const resp = await fetch('http://localhost:8000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!resp.ok) {
      setError('Login failed. Use admin@example.com / password123')
      return
    }
    const data = await resp.json()
    onLogin({ token: data.access_token, user: { email } })
  }

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-xl rounded-[3rem] border border-white/10 bg-slate-950/90 p-10 shadow-2xl shadow-slate-950/40">
        <div className="mb-8 text-center">
          <div className="text-3xl font-semibold">EMP Capturing AI Login</div>
          <p className="mt-3 text-slate-400">Secure access to the medical AI validation command center.</p>
        </div>
        <div className="space-y-5">
          <label className="block text-sm text-slate-300">
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-3xl border border-white/10 bg-slate-900/90 px-4 py-3 text-white outline-none focus:border-sky-400" />
          </label>
          <label className="block text-sm text-slate-300">
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full rounded-3xl border border-white/10 bg-slate-900/90 px-4 py-3 text-white outline-none focus:border-sky-400" />
          </label>
          <button type="submit" className="w-full rounded-3xl bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400">Sign in</button>
          {error && <div className="rounded-3xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>}
        </div>
      </form>
    </div>
  )
}
''',
}

for rel, content in files.items():
    path = base / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content.lstrip('\n'), encoding='utf-8')

print('created', len(files), 'files')
