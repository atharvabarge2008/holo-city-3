"""
AI Service — Urban Risk Intelligence Engine
 
Primary path: MobileNetV2 (ONNX Runtime, Apache-2.0).
Fallback path: Mathematical rule-based scoring (clearly labelled).

ONNX Runtime does not yet support Python 3.15. The service detects availability
at startup and transparently falls back to the mathematical engine.
"""

import io
import json
import math
import logging
from typing import Optional
from pathlib import Path
from PIL import Image
import numpy as np

logger = logging.getLogger(__name__)

# --- ONNX availability probe ---
ONNX_AVAILABLE = False
_ort_session = None

try:
    import onnxruntime as ort
    ONNX_AVAILABLE = True
    logger.info("ONNX Runtime available")
except ImportError:
    logger.warning("ONNX Runtime not available (Python 3.15 incompatibility). Using mathematical fallback.")

MODEL_PATH = Path(__file__).parent.parent.parent / "ml_models" / "mobilenetv2.onnx"
LABELS_PATH = Path(__file__).parent.parent.parent / "ml_models" / "imagenet_labels.json"

_imagenet_labels: list[str] = []


def _load_imagenet_labels() -> list[str]:
    global _imagenet_labels
    if _imagenet_labels:
        return _imagenet_labels
    if LABELS_PATH.exists():
        with open(LABELS_PATH) as f:
            _imagenet_labels = json.load(f)
    else:
        # Minimal fallback label set for urban-relevant ImageNet classes
        _imagenet_labels = [f"class_{i}" for i in range(1000)]
    return _imagenet_labels


def _load_onnx_model():
    global _ort_session
    if not ONNX_AVAILABLE:
        return None
    if _ort_session is not None:
        return _ort_session
    if not MODEL_PATH.exists():
        logger.warning(f"ONNX model not found at {MODEL_PATH}. Run download_model.py to fetch it.")
        return None
    try:
        opts = ort.SessionOptions()
        opts.inter_op_num_threads = 2
        opts.intra_op_num_threads = 2
        _ort_session = ort.InferenceSession(str(MODEL_PATH), opts, providers=["CPUExecutionProvider"])
        logger.info("MobileNetV2 ONNX model loaded")
        return _ort_session
    except Exception as e:
        logger.error(f"Failed to load ONNX model: {e}")
        return None


def _preprocess_image(image_bytes: bytes) -> np.ndarray:
    """Standard ImageNet preprocessing: resize 224x224, normalize."""
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img = img.resize((224, 224), Image.BILINEAR)
    arr = np.array(img, dtype=np.float32) / 255.0
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    arr = (arr - mean) / std
    arr = arr.transpose(2, 0, 1)  # HWC -> CHW
    return arr[np.newaxis, ...]    # add batch dim


def _softmax(x: np.ndarray) -> np.ndarray:
    e = np.exp(x - np.max(x))
    return e / e.sum()


# Urban risk mapping from ImageNet super-categories
URBAN_RISK_MAPPING = {
    "construction": {"risk": "infrastructure", "score": 0.65, "keywords": ["crane", "construction", "wall", "steel"]},
    "flood_related": {"risk": "flood", "score": 0.80, "keywords": ["dam", "breakwater", "seawall", "pier", "dock"]},
    "road": {"risk": "transport", "score": 0.40, "keywords": ["traffic", "street", "highway", "crosswalk", "parking"]},
    "structure": {"risk": "structural", "score": 0.55, "keywords": ["bridge", "suspension", "viaduct", "arch"]},
    "vegetation": {"risk": "natural", "score": 0.20, "keywords": ["tree", "forest", "bush", "grass", "park"]},
    "vehicle": {"risk": "transport", "score": 0.30, "keywords": ["ambulance", "fire", "police", "truck", "bus"]},
    "building": {"risk": "structural", "score": 0.35, "keywords": ["building", "tower", "skyscraper", "apartment", "house"]},
}


def _map_to_urban_risk(label: str, confidence: float) -> dict:
    label_lower = label.lower()
    for category, info in URBAN_RISK_MAPPING.items():
        for kw in info["keywords"]:
            if kw in label_lower:
                return {
                    "category": category,
                    "risk_type": info["risk"],
                    "base_risk_score": info["score"],
                    "adjusted_score": min(1.0, info["score"] * (0.5 + confidence)),
                }
    return {
        "category": "general",
        "risk_type": "unknown",
        "base_risk_score": 0.25,
        "adjusted_score": 0.25 * confidence,
    }


def analyze_image_onnx(image_bytes: bytes) -> dict:
    """Run MobileNetV2 inference on uploaded image."""
    session = _load_onnx_model()
    if session is None:
        return None  # Signal to caller to use fallback

    labels = _load_imagenet_labels()
    input_tensor = _preprocess_image(image_bytes)
    input_name = session.get_inputs()[0].name

    outputs = session.run(None, {input_name: input_tensor})
    logits = outputs[0][0]
    probs = _softmax(logits)

    top5_idx = probs.argsort()[-5:][::-1]
    top5 = [
        {"label": labels[i] if i < len(labels) else f"class_{i}", "confidence": float(probs[i])}
        for i in top5_idx
    ]

    top1 = top5[0]
    risk_info = _map_to_urban_risk(top1["label"], top1["confidence"])

    return {
        "mode": "onnx",
        "model": "MobileNetV2 (ONNX, Apache-2.0)",
        "top_predictions": top5,
        "primary_detection": top1["label"],
        "primary_confidence": top1["confidence"],
        "risk_category": risk_info["risk_type"],
        "risk_score": risk_info["adjusted_score"],
        "urban_category": risk_info["category"],
    }


def analyze_image_fallback(image_bytes: bytes, filename: str = "") -> dict:
    """
    Mathematical image analysis fallback.
    Uses pixel statistics (brightness, contrast, edge density) as proxies.
    Clearly identified as rule-based, NOT AI inference.
    """
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img_small = img.resize((64, 64))
    arr = np.array(img_small, dtype=np.float32)

    brightness = float(arr.mean() / 255.0)
    contrast = float(arr.std() / 255.0)

    # Channel ratios
    r_mean = arr[:, :, 0].mean() / 255.0
    g_mean = arr[:, :, 1].mean() / 255.0
    b_mean = arr[:, :, 2].mean() / 255.0

    # Simple edge density (gradient magnitude)
    gray = arr.mean(axis=2)
    gx = np.abs(np.diff(gray, axis=1)).mean()
    gy = np.abs(np.diff(gray, axis=0)).mean()
    edge_density = float((gx + gy) / 255.0)

    # Heuristic risk mapping
    # Dark + high edge = dense built environment, higher structural risk
    # Blue-dominant = water presence, flood risk
    # Green-dominant = vegetation, lower risk
    structural_risk = min(1.0, edge_density * 3.0 + (1 - brightness) * 0.3)
    flood_risk = min(1.0, b_mean * 1.5 - r_mean * 0.5)
    flood_risk = max(0.0, flood_risk)
    vegetation_score = g_mean - max(r_mean, b_mean)
    natural_risk = max(0.0, min(1.0, 0.1 - vegetation_score * 0.5))

    overall_risk = (structural_risk * 0.5 + flood_risk * 0.3 + natural_risk * 0.2)

    if flood_risk > 0.4:
        risk_type = "flood"
    elif structural_risk > 0.5:
        risk_type = "structural"
    elif vegetation_score > 0.1:
        risk_type = "natural"
    else:
        risk_type = "general"

    return {
        "mode": "mathematical_fallback",
        "model": "Rule-based pixel analysis (NOT AI inference)",
        "top_predictions": [],
        "primary_detection": f"Statistical analysis ({risk_type} indicators)",
        "primary_confidence": 0.0,
        "risk_category": risk_type,
        "risk_score": round(overall_risk, 3),
        "urban_category": risk_type,
        "pixel_stats": {
            "brightness": round(brightness, 3),
            "contrast": round(contrast, 3),
            "edge_density": round(edge_density, 3),
            "blue_dominance": round(b_mean - r_mean, 3),
            "green_dominance": round(vegetation_score, 3),
        },
        "disclaimer": "ONNX Runtime unavailable on Python 3.15. This analysis uses pixel statistics only and is NOT machine learning inference.",
    }


def analyze_urban_risk(
    image_result: dict,
    location_lat: float = 51.505,
    location_lng: float = -0.09,
    infrastructure_type: str = "general",
    building_age: int = 0,
    floors: int = 1,
) -> dict:
    """
    Combine image analysis with urban context for a composite risk score.
    Fully transparent scoring with per-factor breakdown.
    """
    base_score = image_result.get("risk_score", 0.3)

    # Context modifiers
    age_factor = min(1.0, max(0.0, (2026 - building_age) / 100)) if building_age > 0 else 0.3
    height_factor = min(1.0, floors / 30.0)

    type_risk = {
        "infrastructure": 0.6,
        "healthcare": 0.5,
        "emergency": 0.4,
        "transport": 0.45,
        "residential": 0.35,
        "commercial": 0.3,
        "education": 0.25,
        "recreation": 0.15,
        "general": 0.3,
    }.get(infrastructure_type, 0.3)

    # Composite score (weighted)
    composite = (
        base_score * 0.50 +
        age_factor * 0.25 +
        type_risk * 0.15 +
        height_factor * 0.10
    )
    composite = round(min(1.0, composite), 3)

    # Risk level classification
    if composite >= 0.75:
        level = "CRITICAL"
        color = "#dc2626"
    elif composite >= 0.55:
        level = "HIGH"
        color = "#ef4444"
    elif composite >= 0.35:
        level = "MEDIUM"
        color = "#f59e0b"
    else:
        level = "LOW"
        color = "#10b981"

    factors = [
        {
            "name": "Image/Visual Analysis",
            "weight": 0.50,
            "value": round(base_score, 3),
            "contribution": round(base_score * 0.50, 3),
            "note": f"From {image_result.get('model', 'analysis engine')}",
        },
        {
            "name": "Infrastructure Age",
            "weight": 0.25,
            "value": round(age_factor, 3),
            "contribution": round(age_factor * 0.25, 3),
            "note": f"Building age factor (year built: {building_age or 'unknown'})",
        },
        {
            "name": "Infrastructure Type",
            "weight": 0.15,
            "value": round(type_risk, 3),
            "contribution": round(type_risk * 0.15, 3),
            "note": f"Type: {infrastructure_type}",
        },
        {
            "name": "Structural Height",
            "weight": 0.10,
            "value": round(height_factor, 3),
            "contribution": round(height_factor * 0.10, 3),
            "note": f"{floors} floor(s)",
        },
    ]

    return {
        "composite_risk_score": composite,
        "risk_level": level,
        "risk_color": color,
        "factors": factors,
        "ai_analysis": image_result,
        "location": {"lat": location_lat, "lng": location_lng},
        "recommendations": _generate_recommendations(level, image_result.get("risk_category", "general"), infrastructure_type),
    }


def _generate_recommendations(level: str, risk_type: str, infra_type: str) -> list[str]:
    base = {
        "CRITICAL": [
            "Immediate structural inspection required.",
            "Activate emergency response protocols.",
            "Consider temporary evacuation of adjacent zones.",
        ],
        "HIGH": [
            "Schedule priority engineering assessment within 30 days.",
            "Review emergency access routes for this zone.",
            "Increase monitoring frequency.",
        ],
        "MEDIUM": [
            "Include in next scheduled maintenance cycle.",
            "Update digital twin model with latest survey data.",
            "Review flood mitigation provisions.",
        ],
        "LOW": [
            "Continue routine monitoring.",
            "Maintain current maintenance schedule.",
        ],
    }.get(level, [])

    type_specific = {
        "flood": ["Install or verify flood sensors and early warning systems."],
        "structural": ["Conduct non-destructive testing on load-bearing elements."],
        "transport": ["Check road surface condition and drainage channels."],
        "infrastructure": ["Verify backup power and redundancy systems."],
    }.get(risk_type, [])

    return base + type_specific
