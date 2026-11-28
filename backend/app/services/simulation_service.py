"""
Flood Simulation Engine
Transparent mathematical model on a 25×25 synthetic terrain grid.
Clearly labelled as synthetic — not a validated hydrological model.
"""

import math
import random
from typing import Optional
from app.core.database import get_connection


GRID_SIZE = 25
CELL_SIZE_M = 50.0  # 50m per cell = 1.25km × 1.25km city


def run_flood_simulation(
    rainfall_mm_hr: float,
    duration_hr: float,
    scenario_name: str = "Custom Scenario",
) -> dict:
    """
    Simulate flood water accumulation on the synthetic terrain grid.

    Model:
    1. Calculate rainfall volume per cell
    2. Subtract infiltration (permeability × volume)
    3. Route excess water downhill (3 iterations)
    4. Identify affected infrastructure
    """
    rainfall_mm_hr = max(0.1, min(300.0, rainfall_mm_hr))
    duration_hr = max(0.1, min(72.0, duration_hr))

    with get_connection() as conn:
        cells = conn.execute(
            "SELECT grid_x, grid_y, elevation_m, permeability, land_use FROM terrain_cells ORDER BY grid_x, grid_y"
        ).fetchall()

        buildings = conn.execute(
            "SELECT id, name, lat, lng, type FROM buildings"
        ).fetchall()

    if not cells:
        return {"error": "Terrain data not available"}

    # Build elevation grid
    grid = {}
    for c in cells:
        grid[(c["grid_x"], c["grid_y"])] = {
            "elev": c["elevation_m"],
            "perm": c["permeability"],
            "land_use": c["land_use"],
            "water": 0.0,
        }

    # Step 1: Rainfall volume
    # Volume (m³) = area (m²) × depth (m)
    rainfall_m = (rainfall_mm_hr / 1000.0) * duration_hr
    for key, cell in grid.items():
        volume_m3 = CELL_SIZE_M * CELL_SIZE_M * rainfall_m
        infiltration_m3 = volume_m3 * cell["perm"]
        runoff_m3 = volume_m3 - infiltration_m3
        # Convert back to water depth on cell surface
        cell["water"] = max(0.0, runoff_m3 / (CELL_SIZE_M * CELL_SIZE_M))

    # Step 2: Downhill flow routing (3 passes)
    for _ in range(3):
        new_water = {k: v["water"] for k, v in grid.items()}
        for (x, y), cell in grid.items():
            if cell["water"] <= 0.001:
                continue
            # Find lower neighbours
            neighbours = []
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                nx, ny = x + dx, y + dy
                if (nx, ny) in grid:
                    n = grid[(nx, ny)]
                    if n["elev"] < cell["elev"]:
                        neighbours.append(((nx, ny), cell["elev"] - n["elev"]))
            if not neighbours:
                continue
            total_drop = sum(d for _, d in neighbours)
            transfer = cell["water"] * 0.4  # 40% flows each pass
            for (nx, ny), drop in neighbours:
                fraction = drop / total_drop
                new_water[(nx, ny)] = new_water.get((nx, ny), 0) + transfer * fraction
            new_water[(x, y)] -= transfer

        for k, cell in grid.items():
            cell["water"] = max(0.0, new_water.get(k, 0.0))

    # Step 3: Build result map
    cells_result = []
    max_depth = 0.0
    affected_count = 0
    for (x, y), cell in grid.items():
        depth = round(cell["water"] * 1000, 1)  # convert to mm
        depth_m = cell["water"]
        risk_level = "none"
        if depth_m > 0.5:
            risk_level = "critical"
            affected_count += 1
        elif depth_m > 0.2:
            risk_level = "high"
            affected_count += 1
        elif depth_m > 0.05:
            risk_level = "medium"
        elif depth_m > 0.01:
            risk_level = "low"
        max_depth = max(max_depth, depth_m)
        cells_result.append({
            "x": x,
            "y": y,
            "elevation_m": cell["elev"],
            "water_depth_m": round(depth_m, 4),
            "water_depth_mm": depth,
            "risk_level": risk_level,
            "land_use": cell["land_use"],
        })

    # Step 4: Identify affected buildings (approximation using grid coordinates)
    # Map building lat/lng to grid coords (synthetic mapping)
    affected_buildings = []
    LAT_MIN, LAT_MAX = 51.498, 51.510
    LNG_MIN, LNG_MAX = -0.098, -0.086
    for b in buildings:
        bx = int((b["lat"] - LAT_MIN) / (LAT_MAX - LAT_MIN) * (GRID_SIZE - 1))
        by = int((b["lng"] - LNG_MIN) / (LNG_MAX - LNG_MIN) * (GRID_SIZE - 1))
        bx = max(0, min(GRID_SIZE - 1, bx))
        by = max(0, min(GRID_SIZE - 1, by))
        depth_at_building = grid.get((bx, by), {}).get("water", 0.0)
        if depth_at_building > 0.05:
            affected_buildings.append({
                "id": b["id"],
                "name": b["name"],
                "type": b["type"],
                "water_depth_m": round(depth_at_building, 3),
            })

    # Save scenario to DB
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO flood_scenarios (name, rainfall_mm_hr, duration_hr, affected_buildings, max_depth_m) VALUES (?,?,?,?,?)",
            (scenario_name, rainfall_mm_hr, duration_hr, len(affected_buildings), round(max_depth, 3))
        )
        conn.commit()

    return {
        "synthetic": True,
        "disclaimer": "SYNTHETIC DATA — Simplified mathematical model on procedurally generated terrain. Not a validated hydrological simulation.",
        "parameters": {
            "rainfall_mm_hr": rainfall_mm_hr,
            "duration_hr": duration_hr,
            "total_rainfall_mm": round(rainfall_mm_hr * duration_hr, 1),
        },
        "grid": cells_result,
        "summary": {
            "max_water_depth_m": round(max_depth, 3),
            "affected_cells": affected_count,
            "total_cells": len(cells_result),
            "affected_percent": round(affected_count / len(cells_result) * 100, 1),
            "affected_buildings": len(affected_buildings),
        },
        "affected_buildings": affected_buildings,
    }


def get_scenarios() -> list:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM flood_scenarios ORDER BY created_at DESC LIMIT 20"
        ).fetchall()
    return [dict(r) for r in rows]
