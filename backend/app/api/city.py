from fastapi import APIRouter, HTTPException
from app.core.database import get_connection

router = APIRouter(prefix="/city", tags=["city"])


@router.get("/buildings")
async def get_buildings():
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM buildings").fetchall()
    return {"buildings": [dict(r) for r in rows], "synthetic": True}


@router.get("/buildings/{building_id}")
async def get_building(building_id: int):
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM buildings WHERE id=?", (building_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Building not found")
    return dict(row)


@router.get("/road-network")
async def get_road_network():
    from app.services.routing_service import get_road_network
    return get_road_network()


@router.get("/terrain")
async def get_terrain():
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM terrain_cells ORDER BY grid_x, grid_y").fetchall()
    return {"cells": [dict(r) for r in rows], "grid_size": 25, "cell_size_m": 50, "synthetic": True}


@router.get("/stats")
async def get_city_stats():
    with get_connection() as conn:
        total_buildings = conn.execute("SELECT COUNT(*) FROM buildings").fetchone()[0]
        high_risk = conn.execute("SELECT COUNT(*) FROM buildings WHERE risk_score > 0.5").fetchone()[0]
        road_segments = conn.execute("SELECT COUNT(*) FROM road_edges").fetchone()[0]
        blocked_roads = conn.execute("SELECT COUNT(*) FROM road_edges WHERE blocked=1").fetchone()[0]
        analyses = conn.execute("SELECT COUNT(*) FROM analysis_results").fetchone()[0]
        latest_sim = conn.execute(
            "SELECT * FROM flood_scenarios ORDER BY created_at DESC LIMIT 1"
        ).fetchone()

    return {
        "total_buildings": total_buildings,
        "high_risk_buildings": high_risk,
        "road_segments": road_segments,
        "blocked_roads": blocked_roads,
        "ai_analyses": analyses,
        "latest_simulation": dict(latest_sim) if latest_sim else None,
        "system_status": "operational",
        "synthetic_data_note": "All city data is synthetic and for demonstration purposes only.",
    }
