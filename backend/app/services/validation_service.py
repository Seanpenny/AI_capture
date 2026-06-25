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
