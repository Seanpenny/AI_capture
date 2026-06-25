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
