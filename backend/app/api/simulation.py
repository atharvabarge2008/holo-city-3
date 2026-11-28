from fastapi import APIRouter, HTTPException
from app.models.schemas import FloodSimRequest
from app.services.simulation_service import run_flood_simulation, get_scenarios

router = APIRouter(prefix="/simulation", tags=["simulation"])


@router.post("/flood")
async def run_flood(req: FloodSimRequest):
    result = run_flood_simulation(
        rainfall_mm_hr=req.rainfall_mm_hr,
        duration_hr=req.duration_hr,
        scenario_name=req.scenario_name,
    )
    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])
    return result


@router.get("/scenarios")
async def list_scenarios():
    return {"scenarios": get_scenarios()}


@router.get("/presets")
async def get_presets():
    """Return predefined demonstration scenarios."""
    return {
        "presets": [
            {"name": "Light Rain", "rainfall_mm_hr": 10, "duration_hr": 2, "description": "Minor shower, minimal impact"},
            {"name": "Heavy Downpour", "rainfall_mm_hr": 50, "duration_hr": 3, "description": "Significant urban flooding risk"},
            {"name": "Storm Event", "rainfall_mm_hr": 100, "duration_hr": 6, "description": "Major storm, widespread impact"},
            {"name": "Extreme Event", "rainfall_mm_hr": 200, "duration_hr": 12, "description": "100-year event simulation"},
        ]
    }
