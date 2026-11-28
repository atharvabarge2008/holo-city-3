"""
Analysis API — Urban Infrastructure Risk Intelligence
Integrates the ML inference service (RandomForest, scikit-learn)
with the existing urban risk scoring pipeline.
"""
import io
import json
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.services.ai_service import (
    analyze_image_onnx, analyze_image_fallback, analyze_urban_risk, ONNX_AVAILABLE
)
from app.services import ml_service
from app.services.ml_service import predict_condition, get_ml_status
import app.services.ml_service as _ml_module
from app.core.database import get_connection
from app.core.config import settings

router = APIRouter(prefix="/analysis", tags=["analysis"])

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_BYTES = settings.MAX_UPLOAD_MB * 1024 * 1024


# Condition → risk score mapping (ML output → composite scoring input)
CONDITION_RISK_MAP = {
    "good":     0.10,
    "fair":     0.35,
    "poor":     0.65,
    "critical": 0.88,
}

# Condition → risk category for downstream recommendations
CONDITION_CATEGORY_MAP = {
    "good":     "low",
    "fair":     "general",
    "poor":     "structural",
    "critical": "infrastructure",
}


def _json_safe(obj):
    """Recursively convert numpy types to native Python for JSON serialization."""
    import numpy as _np
    if isinstance(obj, dict):
        return {k: _json_safe(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_json_safe(v) for v in obj]
    if isinstance(obj, (_np.floating,)):
        return float(obj)
    if isinstance(obj, (_np.integer,)):
        return int(obj)
    if isinstance(obj, _np.ndarray):
        return obj.tolist()
    return obj


@router.get("/status")
async def ai_status():
    ml_info = get_ml_status()
    return {
        # Primary: scikit-learn RandomForest
        "ml_available": ml_info["ml_available"],
        "ml_model": ml_info["model"],
        "ml_classes": ml_info["classes"],
        "training_report": ml_info.get("training_report"),
        # Secondary: ONNX (requires Python <=3.13)
        "onnx_available": ONNX_AVAILABLE,
        "onnx_model": "MobileNetV2 (ONNX, Apache-2.0)" if ONNX_AVAILABLE else None,
        # Fallback: mathematical pixel analysis
        "fallback": "Mathematical pixel analysis",
        "active_engine": (
            "ml_inference" if ml_info["ml_available"] else
            "onnx_inference" if ONNX_AVAILABLE else
            "mathematical_fallback"
        ),
        "note": (
            "RandomForest ML inference active (scikit-learn 1.9.1, Python 3.15 compatible)."
            if ml_info["ml_available"] else
            "Mathematical fallback active. ML model unavailable."
        ),
    }


@router.post("/image")
async def analyze_image(
    file: UploadFile = File(...),
    location_lat: float = Form(default=51.505),
    location_lng: float = Form(default=-0.09),
    infrastructure_type: str = Form(default="general"),
    building_age: int = Form(default=0),
    floors: int = Form(default=1),
):
    # Validate file
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {file.content_type}. Use JPEG, PNG, or WebP."
        )

    image_bytes = await file.read()
    if len(image_bytes) > MAX_BYTES:
        raise HTTPException(status_code=400, detail=f"File too large. Max {settings.MAX_UPLOAD_MB} MB.")
    if len(image_bytes) < 100:
        raise HTTPException(status_code=400, detail="File appears to be empty or corrupt.")

    # ── Step 1: Run the best available inference engine ──────────────────────
    image_result = None

    # Primary: scikit-learn RandomForest ML inference
    if _ml_module._ml_available:
        try:
            ml_result = predict_condition(image_bytes)
            condition = ml_result["condition"]
            # Map ML condition to risk score for the composite pipeline
            risk_score = CONDITION_RISK_MAP.get(condition, 0.35)
            risk_category = CONDITION_CATEGORY_MAP.get(condition, "general")
            image_result = {
                "mode": "ml_inference",
                "model": ml_result["model"],
                "is_real_ml": True,
                "condition": condition,
                "condition_confidence": ml_result["condition_confidence"],
                "class_probabilities": ml_result["class_probabilities"],
                "extracted_features": ml_result["extracted_features"],
                "risk_score": risk_score,
                "risk_category": risk_category,
                "primary_detection": f"Infrastructure condition: {condition.upper()} "
                                     f"({ml_result['condition_confidence'] * 100:.1f}% confidence)",
                "top_predictions": [
                    {"label": lbl, "confidence": prob}
                    for lbl, prob in sorted(
                        ml_result["class_probabilities"].items(),
                        key=lambda x: -x[1]
                    )
                ],
            }
        except Exception as e:
            image_result = None

    # Secondary: ONNX MobileNetV2
    if image_result is None and ONNX_AVAILABLE:
        image_result = analyze_image_onnx(image_bytes)

    # Last resort: mathematical fallback (clearly labelled)
    if image_result is None:
        image_result = analyze_image_fallback(image_bytes, file.filename or "")

    # ── Step 2: Composite urban risk analysis ────────────────────────────────
    urban_analysis = analyze_urban_risk(
        image_result=image_result,
        location_lat=location_lat,
        location_lng=location_lng,
        infrastructure_type=infrastructure_type,
        building_age=building_age,
        floors=floors,
    )

    # Sanitize numpy types for JSON serialization
    urban_analysis = _json_safe(urban_analysis)

    # ── Step 3: Persist ──────────────────────────────────────────────────────
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO analysis_results (type, input_data, result_data, risk_score) VALUES (?,?,?,?)",
            (
                "image_analysis",
                json.dumps({
                    "filename": file.filename,
                    "size": len(image_bytes),
                    "type": infrastructure_type,
                    "engine": image_result.get("mode", "unknown"),
                }),
                json.dumps(urban_analysis),
                urban_analysis["composite_risk_score"],
            )
        )
        conn.commit()

    return urban_analysis


@router.post("/building/{building_id}")
async def analyze_building(building_id: int):
    """
    Run automated infrastructure risk assessment for a specific city building
    using its stored attributes — no image upload required.
    """
    with get_connection() as conn:
        b = conn.execute("SELECT * FROM buildings WHERE id=?", (building_id,)).fetchone()
    if not b:
        raise HTTPException(status_code=404, detail="Building not found")

    b = dict(b)

    # Synthetic image feature signature for this building type
    # Based on the building's known attributes — honest rule-based features
    type_features = {
        "infrastructure": {"edge_density": 0.38, "brightness": 0.30, "dark_pixel_ratio": 0.35},
        "healthcare":     {"edge_density": 0.14, "brightness": 0.65, "dark_pixel_ratio": 0.08},
        "government":     {"edge_density": 0.18, "brightness": 0.60, "dark_pixel_ratio": 0.10},
        "commercial":     {"edge_density": 0.20, "brightness": 0.58, "dark_pixel_ratio": 0.12},
        "residential":    {"edge_density": 0.22, "brightness": 0.52, "dark_pixel_ratio": 0.15},
        "education":      {"edge_density": 0.16, "brightness": 0.62, "dark_pixel_ratio": 0.08},
        "transport":      {"edge_density": 0.30, "brightness": 0.42, "dark_pixel_ratio": 0.22},
        "emergency":      {"edge_density": 0.15, "brightness": 0.68, "dark_pixel_ratio": 0.07},
        "recreation":     {"edge_density": 0.08, "brightness": 0.72, "dark_pixel_ratio": 0.04},
    }
    tf = type_features.get(b["type"], {"edge_density": 0.20, "brightness": 0.55, "dark_pixel_ratio": 0.15})

    # Age contribution to wear indicators
    age = 2026 - (b.get("year_built") or 2000)
    age_effect = min(0.4, age / 150.0)
    brightness = max(0.1, tf["brightness"] - age_effect * 0.5)
    edge_density = min(0.6, tf["edge_density"] + age_effect * 0.3)
    dark_pixel_ratio = min(0.6, tf["dark_pixel_ratio"] + age_effect * 0.2)

    risk_score = b["risk_score"]
    if risk_score >= 0.65:
        condition = "critical"
    elif risk_score >= 0.45:
        condition = "poor"
    elif risk_score >= 0.25:
        condition = "fair"
    else:
        condition = "good"

    return {
        "building_id": building_id,
        "building_name": b["name"],
        "building_type": b["type"],
        "condition_assessment": condition,
        "stored_risk_score": risk_score,
        "age_years": age,
        "estimated_features": {
            "brightness": round(brightness, 3),
            "edge_density": round(edge_density, 3),
            "dark_pixel_ratio": round(dark_pixel_ratio, 3),
        },
        "inference_mode": "rule_based_attribute_assessment",
        "note": "Assessment derived from building attributes. Upload an image for ML-based visual assessment.",
        "recommendations": _building_recommendations(condition, b["type"], age),
    }


def _building_recommendations(condition: str, btype: str, age: int) -> list:
    recs = {
        "critical": [
            "Immediate structural inspection required.",
            "Activate emergency maintenance protocol.",
            "Consider temporary access restrictions.",
        ],
        "poor": [
            "Schedule priority engineering assessment within 30 days.",
            "Increase monitoring frequency.",
            "Review flood mitigation provisions for this asset.",
        ],
        "fair": [
            "Include in next scheduled maintenance cycle.",
            "Update digital twin model with latest survey data.",
        ],
        "good": [
            "Continue routine monitoring.",
            "Maintain current maintenance schedule.",
        ],
    }.get(condition, [])

    if btype in ("infrastructure", "healthcare", "emergency") and condition in ("poor", "critical"):
        recs.insert(0, f"PRIORITY: {btype.upper()} asset — escalate to city operations centre.")
    if age > 50:
        recs.append(f"Building is {age} years old — consider comprehensive structural review.")

    return recs


@router.get("/building/{building_id}")
async def get_building_assessment(building_id: int):
    return await analyze_building(building_id)


@router.get("/history")
async def get_analysis_history():
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT id, type, risk_score, created_at FROM analysis_results ORDER BY created_at DESC LIMIT 20"
        ).fetchall()
    return {"results": [dict(r) for r in rows]}


@router.get("/risk-distribution")
async def get_risk_distribution():
    with get_connection() as conn:
        buildings = conn.execute(
            "SELECT type, risk_score FROM buildings"
        ).fetchall()

    low = sum(1 for b in buildings if b["risk_score"] < 0.35)
    medium = sum(1 for b in buildings if 0.35 <= b["risk_score"] < 0.55)
    high = sum(1 for b in buildings if 0.55 <= b["risk_score"] < 0.75)
    critical = sum(1 for b in buildings if b["risk_score"] >= 0.75)

    by_type = {}
    for b in buildings:
        t = b["type"]
        by_type.setdefault(t, []).append(b["risk_score"])
    type_avg = {t: round(sum(v) / len(v), 3) for t, v in by_type.items()}

    return {
        "distribution": {"low": low, "medium": medium, "high": high, "critical": critical},
        "by_type": type_avg,
        "total": len(buildings),
    }
