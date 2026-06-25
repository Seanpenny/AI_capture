import json
import re
import logging
from typing import Dict, List, Optional
from langchain_core.prompts import ChatPromptTemplate
from langchain_ollama import OllamaLLM as Ollama
from langchain_core.output_parsers import StrOutputParser

logger = logging.getLogger(__name__)

LLM_MODEL = "llama3.1:8b"
OLLAMA_BASE_URL = "http://localhost:11434"

_llm = None


def _get_llm():
    global _llm
    if _llm is None:
        _llm = Ollama(model=LLM_MODEL, base_url=OLLAMA_BASE_URL, temperature=0.1, num_predict=2048)
    return _llm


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


class DocumentLoader:
    def load(self, raw_text: str) -> str:
        return raw_text


class LLMFieldExtractor:
    def __init__(self, labels: Dict[str, List[str]] = None):
        self.labels = labels or LABELS
        self.llm = _get_llm()

    def extract(self, text: str) -> Dict[str, str]:
        field_descriptions = []
        for key, variants in self.labels.items():
            field_descriptions.append(f'  "{key}": {variants}')
        fields_str = ",\n".join(field_descriptions)

        prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                "You are a medical document field extraction AI. "
                "Extract the requested fields from the provided OCR text. "
                "Return ONLY valid JSON with field keys and extracted values. "
                "If a field is not found, use an empty string. "
                "Do not include any explanation or markdown formatting."
            ),
            (
                "human",
                "Extract these fields from the OCR text below:\n\n"
                "Fields to extract:\n{{\n{fields}\n}}\n\n"
                "OCR Text:\n{ocr_text}\n\n"
                "Return ONLY a JSON object with the extracted values."
            ),
        ])
        chain = prompt | self.llm | StrOutputParser()

        try:
            raw = chain.invoke({"fields": fields_str, "ocr_text": text}).strip()
            raw = raw.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
            extracted = json.loads(raw)
            for key in self.labels:
                if key not in extracted:
                    extracted[key] = ""
            return extracted
        except Exception as e:
            logger.warning(f"LLM extraction failed: {e}, falling back to regex")
            return self._regex_fallback(text)

    def _regex_fallback(self, text: str) -> Dict[str, str]:
        text_lower = text.lower()
        extracted = {}
        for key, variants in self.labels.items():
            extracted[key] = self._regex_extract(text_lower, variants)
        return extracted

    def _regex_extract(self, text: str, label_variants: List[str]) -> str:
        for label in label_variants:
            pattern = rf"{re.escape(label)}\s*[:\-]*\s*([\w \d\.,\+/]+)"
            match = re.search(pattern, text)
            if match:
                return match.group(1).strip()
        return ""


class SchemaMapper:
    def map(self, extracted: Dict[str, str]) -> Dict[str, str]:
        return {k: v for k, v in extracted.items()}


class LLMValidationAgent:
    def __init__(self):
        self.llm = _get_llm()

    def validate(self, extracted: Dict[str, str]) -> Dict[str, Dict]:
        try:
            prompt = ChatPromptTemplate.from_messages([
                (
                    "system",
                    "You are a medical form validation AI. "
                    "Check each extracted field for correctness and completeness. "
                    "Return a JSON object where each key has: "
                    '"value", "status" ("valid"/"invalid"/"missing"), and "message".'
                ),
                (
                    "human",
                    "Validate these extracted medical form fields:\n{fields}\n\n"
                    "Return ONLY a JSON object."
                ),
            ])
            fields_json = json.dumps(extracted, indent=2)
            chain = prompt | self.llm | StrOutputParser()
            raw = chain.invoke({"fields": fields_json}).strip()
            raw = raw.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
            validation = json.loads(raw)
            for key in extracted:
                if key not in validation:
                    from .validation_service import validate_field
                    status, message = validate_field(key, extracted[key])
                    validation[key] = {"value": extracted[key], "status": status, "message": message}
            return validation
        except Exception as e:
            logger.warning(f"LLM validation failed: {e}, using rule-based fallback")
            return self._rule_fallback(extracted)

    def _rule_fallback(self, extracted: Dict[str, str]) -> Dict[str, Dict]:
        from .validation_service import validate_field
        results = {}
        for key, value in extracted.items():
            status, message = validate_field(key, value)
            results[key] = {"value": value, "status": status, "message": message}
        return results


class LangChainPipeline:
    def __init__(self):
        self.loader = DocumentLoader()
        self.extractor = LLMFieldExtractor()
        self.mapper = SchemaMapper()
        self.validator = LLMValidationAgent()

    def run(self, raw_text: str) -> Dict:
        text = self.loader.load(raw_text)
        extracted = self.extractor.extract(text)
        mapped = self.mapper.map(extracted)
        validated = self.validator.validate(mapped)
        return {
            "extracted": mapped,
            "validation": validated,
            "pipeline_version": "v3.0",
            "engine": "langchain+ollama",
            "model": LLM_MODEL,
        }


def extract_fields_from_text(raw_text: str, use_pipeline: bool = True) -> Dict[str, str]:
    if use_pipeline:
        pipeline = LangChainPipeline()
        result = pipeline.run(raw_text)
        return result["extracted"]
    text_lower = raw_text.lower()
    extracted = {}
    for key, variants in LABELS.items():
        value = ""
        for label in variants:
            pattern = rf"{re.escape(label)}\s*[:\-]*\s*([\w \d\.,\+/]+)"
            match = re.search(pattern, text_lower)
            if match:
                value = match.group(1).strip()
                break
        extracted[key] = value
    return extracted
