import io
import json
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.services.ai_service import (
    analyze_image_onnx, analyze_image_fallback, analyze_urban_risk, ONNX_AVAILABLE
)
from app.core.database import get_connection
from app.core.config import settings

router = APIRouter(prefix="/analysis", tags=["analysis"])

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_BYTES = settings.MAX_UPLOAD_MB * 1024 * 1024


@router.get("/status")
async def ai_status():
    return {
        "onnx_available": ONNX_AVAILABLE,
        "model": "MobileNetV2 (ONNX, Apache-2.0)" if ONNX_AVAILABLE else None,
        "fallback": "Mathematical pixel analysis",
        "note": "ONNX Runtime not yet compatible with Python 3.15. Mathematical fallback active." if not ONNX_AVAILABLE else "AI inference operational.",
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
    # Validate file type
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

    # Try ONNX first, fall back to mathematical
    image_result = None
    if ONNX_AVAILABLE:
        image_result = analyze_image_onnx(image_bytes)

    if image_result is None:
        image_result = analyze_image_fallback(image_bytes, file.filename or "")

    # Urban risk composite analysis
    urban_analysis = analyze_urban_risk(
        image_result=image_result,
        location_lat=location_lat,
        location_lng=location_lng,
        infrastructure_type=infrastructure_type,
        building_age=building_age,
        floors=floors,
    )

    # Persist result
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO analysis_results (type, input_data, result_data, risk_score) VALUES (?,?,?,?)",
            (
                "image_analysis",
                json.dumps({"filename": file.filename, "size": len(image_bytes), "type": infrastructure_type}),
                json.dumps(urban_analysis),
                urban_analysis["composite_risk_score"],
            )
        )
        conn.commit()

    return urban_analysis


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
        "distribution": {
            "low": low,
            "medium": medium,
            "high": high,
            "critical": critical,
        },
        "by_type": type_avg,
        "total": len(buildings),
    }
