from app.services.validation_service import validate_field
from app.services.confidence_service import score_field, document_confidence


def test_validate_field_valid_date():
    status, msg = validate_field("date_of_birth", "1990-01-15")
    assert status == "valid"


def test_validate_field_invalid_date():
    status, msg = validate_field("date_of_birth", "not-a-date")
    assert status == "invalid"


def test_validate_field_phone_valid():
    status, msg = validate_field("phone", "+1-555-123-4567")
    assert status == "valid"


def test_validate_field_phone_short():
    status, msg = validate_field("phone", "123")
    assert status == "invalid"


def test_validate_field_missing():
    status, msg = validate_field("first_name", "")
    assert status == "missing"


def test_validate_field_quantity():
    status, msg = validate_field("quantity", "5")
    assert status == "valid"


def test_validate_field_diagnosis_code():
    status, msg = validate_field("diagnosis_code_1", "E11.9")
    assert status == "valid"


def test_score_field_valid():
    score = score_field("test value", "valid")
    assert 0.5 <= score <= 1.0


def test_score_field_invalid():
    score = score_field("bad", "invalid")
    assert score < 0.6


def test_document_confidence():
    scores = [0.8, 0.9, 0.7]
    avg = document_confidence(scores)
    assert round(avg, 2) == 0.80


def test_document_confidence_empty():
    assert document_confidence([]) == 0.0
