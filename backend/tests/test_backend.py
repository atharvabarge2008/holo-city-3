"""
HOLO-CITY 3.0 — Backend Test Suite
Run: python -m pytest tests/ -v
"""

import sys
import os
import io
import pytest

# Add backend root to path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

os.environ.setdefault("ADMIN_PASSWORD", "test-admin-pw")
os.environ.setdefault("SECRET_KEY", "test-secret-key-64chars-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa")


def test_database_init():
    from app.core.database import init_db, get_connection
    init_db()
    with get_connection() as conn:
        count = conn.execute("SELECT COUNT(*) FROM buildings").fetchone()[0]
    assert count >= 15, f"Expected ≥15 buildings, got {count}"


def test_seed_data():
    from app.core.database import get_connection
    with get_connection() as conn:
        nodes = conn.execute("SELECT COUNT(*) FROM road_nodes").fetchone()[0]
        edges = conn.execute("SELECT COUNT(*) FROM road_edges").fetchone()[0]
        terrain = conn.execute("SELECT COUNT(*) FROM terrain_cells").fetchone()[0]
    assert nodes == 25
    assert edges >= 40
    assert terrain == 625


def test_dijkstra_basic():
    from app.services.routing_service import dijkstra
    r = dijkstra(1, 25)
    assert r["reachable"] is True
    assert r["total_distance_km"] > 0
    assert len(r["path_nodes"]) > 1


def test_astar_basic():
    from app.services.routing_service import a_star
    r = a_star(1, 13)
    assert r["reachable"] is True
    assert r["total_distance_km"] > 0


def test_dijkstra_with_blocks():
    from app.services.routing_service import dijkstra
    # Even with some edges blocked, there should still be a path in a grid
    r = dijkstra(1, 25, blocked_edges=[1, 2, 3])
    assert r["reachable"] is True


def test_flood_simulation_light():
    from app.services.simulation_service import run_flood_simulation
    r = run_flood_simulation(10, 1, "Test Light")
    assert r["synthetic"] is True
    assert r["summary"]["total_cells"] == 625
    assert r["summary"]["max_water_depth_m"] >= 0


def test_flood_simulation_heavy():
    from app.services.simulation_service import run_flood_simulation
    r = run_flood_simulation(200, 12, "Test Heavy")
    assert r["summary"]["affected_cells"] > r["summary"]["total_cells"] * 0.1
    assert r["summary"]["max_water_depth_m"] > 0.5


def test_ai_fallback():
    from app.services.ai_service import analyze_image_fallback
    from PIL import Image
    img = Image.new("RGB", (100, 100), color=(80, 120, 180))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    r = analyze_image_fallback(buf.getvalue(), "test.jpg")
    assert r["mode"] == "mathematical_fallback"
    assert 0 <= r["risk_score"] <= 1
    assert "pixel_stats" in r
    assert "disclaimer" in r


def test_urban_risk_analysis():
    from app.services.ai_service import analyze_urban_risk, analyze_image_fallback
    from PIL import Image
    img = Image.new("RGB", (64, 64), color=(50, 50, 50))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    img_result = analyze_image_fallback(buf.getvalue())
    r = analyze_urban_risk(img_result, infrastructure_type="infrastructure", building_age=1960, floors=3)
    assert 0 <= r["composite_risk_score"] <= 1
    assert r["risk_level"] in ("LOW", "MEDIUM", "HIGH", "CRITICAL")
    assert len(r["factors"]) == 4
    assert len(r["recommendations"]) > 0


def test_security_jwt():
    from app.core.security import create_access_token, decode_access_token
    token = create_access_token({"sub": "admin", "role": "admin"})
    assert token
    payload = decode_access_token(token)
    assert payload["sub"] == "admin"
    assert payload["role"] == "admin"


def test_security_invalid_token():
    from app.core.security import decode_access_token
    result = decode_access_token("invalid.token.here")
    assert result is None


if __name__ == "__main__":
    # Allow running directly without pytest
    tests = [
        test_database_init, test_seed_data, test_dijkstra_basic,
        test_astar_basic, test_dijkstra_with_blocks,
        test_flood_simulation_light, test_flood_simulation_heavy,
        test_ai_fallback, test_urban_risk_analysis,
        test_security_jwt, test_security_invalid_token,
    ]
    passed = 0
    for t in tests:
        try:
            t()
            print(f"  ✓ {t.__name__}")
            passed += 1
        except Exception as e:
            print(f"  ✗ {t.__name__}: {e}")
    print(f"\n{passed}/{len(tests)} tests passed")
