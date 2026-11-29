"""Live API regression test — run against running server."""
import requests
import io
import sys
from PIL import Image
import numpy as np

BASE = "http://localhost:8000/api"
results = []


def chk(label, cond, detail=""):
    status = "PASS" if cond else "FAIL"
    results.append((status, label))
    suffix = f" — {detail}" if detail else ""
    print(f"  {status}  {label}{suffix}")


# Health
r = requests.get(f"{BASE}/health")
chk("health endpoint", r.status_code == 200)

# AI status
r = requests.get(f"{BASE}/analysis/status")
d = r.json()
chk("ML engine active", d.get("ml_available") is True, d.get("active_engine", ""))
chk("ONNX correctly absent on Py3.15", d.get("onnx_available") is False)

# City data
r = requests.get(f"{BASE}/city/buildings")
chk("buildings (expect 15)", r.status_code == 200 and len(r.json()["buildings"]) == 15)
r = requests.get(f"{BASE}/city/road-network")
net = r.json()
chk("road network (25 nodes, 56 edges)",
    len(net["nodes"]) == 25 and len(net["edges"]) == 56)

r = requests.get(f"{BASE}/city/stats")
stats = r.json()
chk("city stats endpoint", r.status_code == 200)
chk("synthetic_data_note present", "synthetic" in stats.get("synthetic_data_note", "").lower())

# Flood simulation
r = requests.post(f"{BASE}/simulation/flood",
    json={"rainfall_mm_hr": 50, "duration_hr": 3, "scenario_name": "Regression Check"})
sim = r.json()
chk("flood simulation runs", r.status_code == 200)
chk("flood returns grid (625 cells)", len(sim.get("grid", [])) == 625)
chk("flood max depth > 0", sim["summary"]["max_water_depth_m"] > 0,
    str(sim["summary"]["max_water_depth_m"]) + "m")
chk("flood labelled synthetic", sim.get("synthetic") is True)
chk("affected buildings list present", isinstance(sim.get("affected_buildings"), list))

# Routing
r = requests.post(f"{BASE}/routing/calculate",
    json={"start_node": 1, "end_node": 25, "algorithm": "dijkstra", "blocked_edges": []})
rj = r.json()
chk("dijkstra 1->25 reachable", rj.get("reachable") is True)
chk("dijkstra distance > 0", (rj.get("total_distance_km") or 0) > 0, str(rj.get("total_distance_km")) + "km")

r = requests.post(f"{BASE}/routing/calculate",
    json={"start_node": 3, "end_node": 23, "algorithm": "astar", "blocked_edges": []})
rj2 = r.json()
chk("a* algorithm label", rj2.get("algorithm") == "A*")
chk("a* reachable", rj2.get("reachable") is True)

r = requests.post(f"{BASE}/routing/calculate",
    json={"start_node": 1, "end_node": 25, "algorithm": "dijkstra", "blocked_edges": [1, 2, 6, 7]})
chk("blocked-edge rerouting finds path", r.json().get("reachable") is True)

# ML inference through image API
arr = (np.ones((128, 128, 3)) * 0.72).astype(np.float32)
img = Image.fromarray((arr * 255).astype("uint8"))
buf = io.BytesIO()
img.save(buf, format="JPEG")
buf.seek(0)
r = requests.post(f"{BASE}/analysis/image",
    files={"file": ("bright.jpg", buf, "image/jpeg")},
    data={"infrastructure_type": "healthcare", "building_age": "2015", "floors": "6"})
ai_data = r.json()
ai = ai_data.get("ai_analysis", {})
chk("ML image endpoint 200", r.status_code == 200)
chk("mode=ml_inference", ai.get("mode") == "ml_inference", ai.get("mode", "?"))
chk("condition in [good,fair]", ai.get("condition") in ("good", "fair"), ai.get("condition", "?"))
chk("is_real_ml=True", ai.get("is_real_ml") is True)
chk("class_probabilities present", isinstance(ai.get("class_probabilities"), dict))
chk("extracted_features 12-dim", len(ai.get("extracted_features", {})) == 12)
chk("composite_risk_score 0-1", 0 <= ai_data.get("composite_risk_score", -1) <= 1)
chk("factors list (4)", len(ai_data.get("factors", [])) == 4)
chk("recommendations present", len(ai_data.get("recommendations", [])) > 0)

# Building assessment endpoint
r = requests.get(f"{BASE}/analysis/building/9")  # Power Substation
ba = r.json()
chk("building/9 assessment 200", r.status_code == 200)
chk("condition in known classes", ba.get("condition_assessment") in ("good", "fair", "poor", "critical"))
chk("recommendations present in building", len(ba.get("recommendations", [])) > 0)

# Risk distribution
r = requests.get(f"{BASE}/analysis/risk-distribution")
chk("risk distribution endpoint", r.status_code == 200)
chk("distribution totals 15", sum(r.json()["distribution"].values()) == 15)

# Auth
r = requests.post(f"{BASE}/auth/login", json={"username": "admin", "password": "wrong"})
chk("auth rejects wrong password (401)", r.status_code == 401)

# Summary
passed = sum(1 for s, _ in results if s == "PASS")
failed = [(l) for s, l in results if s == "FAIL"]
print(f"\n{'='*50}")
print(f"  {passed}/{len(results)} checks passed")
if failed:
    print("  FAILED:")
    for f in failed:
        print(f"    - {f}")
sys.exit(0 if not failed else 1)
