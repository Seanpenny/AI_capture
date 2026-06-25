import os
import logging
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

logger = logging.getLogger(__name__)

OCR_ENGINE = os.getenv("OCR_ENGINE", "easyocr")
USE_PADDLE = OCR_ENGINE.lower() == "paddleocr"

_reader = None
_paddle_ocr = None


def _get_easyocr_reader():
    global _reader
    if _reader is None:
        import easyocr
        _reader = easyocr.Reader(["en"], gpu=False)
    return _reader


def _get_paddle_ocr():
    global _paddle_ocr
    if _paddle_ocr is None:
        try:
            from paddleocr import PaddleOCR
            _paddle_ocr = PaddleOCR(use_angle_cls=True, lang="en", use_gpu=False, show_log=False)
        except ImportError:
            logger.warning("PaddleOCR not installed, falling back to easyocr")
            return None
    return _paddle_ocr


def preprocess_image(image_path: str, output_path: str = None) -> str:
    img = Image.open(image_path).convert("L")
    img = img.filter(ImageFilter.SHARPEN)
    enhancer = ImageEnhance.Contrast(img)
    img = enhancer.enhance(1.5)
    img = img.filter(ImageFilter.MedianFilter(size=3))
    threshold = 180
    img = img.point(lambda p: 255 if p > threshold else 0)
    if output_path:
        img.save(output_path)
        return output_path
    preprocessed_path = image_path.replace(".png", "_pp.png").replace(".jpg", "_pp.jpg")
    img.save(preprocessed_path)
    return preprocessed_path


def ocr_image(image_path: str) -> dict:
    pp_path = preprocess_image(image_path)
    engine_name = OCR_ENGINE
    try:
        if USE_PADDLE:
            ocr = _get_paddle_ocr()
            if ocr:
                result = ocr.ocr(pp_path, cls=True)
                if result and result[0]:
                    texts = [line[1][0] for line in result[0]]
                    confidence = sum(line[1][1] for line in result[0]) / len(result[0]) if result[0] else 0.0
                else:
                    texts = []
                    confidence = 0.0
                raw_text = "\n".join(texts)
                engine_name = "paddleocr"
            else:
                raise ImportError("PaddleOCR unavailable")
        else:
            reader = _get_easyocr_reader()
            result = reader.readtext(pp_path, detail=0)
            raw_text = "\n".join(result)
            detail_result = reader.readtext(pp_path, detail=1)
            confidence = sum(item[2] for item in detail_result) / len(detail_result) if detail_result else 0.0

        if os.path.exists(pp_path) and "_pp." in pp_path:
            try:
                os.remove(pp_path)
            except OSError:
                pass

        return {
            "engine": engine_name,
            "raw_text": raw_text,
            "confidence": round(confidence, 4),
            "preprocessing": "grayscale,sharpen,contrast,median,threshold",
        }

    except Exception as e:
        logger.error(f"OCR failed for {image_path}: {e}")
        try:
            reader = _get_easyocr_reader()
            result = reader.readtext(image_path, detail=0)
            raw_text = "\n".join(result)
            return {
                "engine": "easyocr_fallback",
                "raw_text": raw_text,
                "confidence": 0.5,
                "preprocessing": "none",
            }
        except Exception as fallback_e:
            logger.error(f"OCR fallback also failed: {fallback_e}")
            return {
                "engine": "failed",
                "raw_text": "",
                "confidence": 0.0,
                "preprocessing": "none",
            }
