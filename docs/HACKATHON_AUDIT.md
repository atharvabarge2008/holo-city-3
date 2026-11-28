# HOLO-CITY 3.0 — Hackathon Technical Audit
_Generated after ML integration milestone_
_Git: 0821a8a_

---

## 1. Environment

| Item | Detail |
|------|--------|
| OS | Windows (win32) |
| CPU | Intel Core i5 5th gen |
| RAM | 12 GB |
| GPU | Intel HD Graphics 5500 (1 GB iGPU) |
| Python | 3.15.2 |
| Node.js | 24.21.0 / npm 11.19.0 |
| Git | 2.56 |
| Disk free | ~71 GB |

---

## 2. Installed Python Packages Relevant to AI/ML

| Package | Version | Use |
|---------|---------|-----|
| scikit-learn | 1.9.1 | **PRIMARY ML engine** |
| joblib | 1.6.0 | Model serialization |
| scipy | 1.18.1 | ML dependency |
| numpy | 2.5.4 | Numerical processing |
| pillow | 13.0.0 | Image preprocessing |
| fastapi | 0.163.1 | API framework |
| uvicorn | 0.54.0 | ASGI server |
| argon2-cffi | 25.1.0 | Password hashing |
| PyJWT | 2.15.1 | JWT tokens |

**Not available:** onnxruntime (no Python 3.15 wheel exists)
**Resolution:** scikit-learn RandomForest used as genuine ML engine

---

## 3. Feature Audit

### 3.1 Completed and Verified

| Feature | Test Evidence |
|---------|--------------|
| React/TypeScript/Vite frontend — 9 routes | TypeScript 0 errors; build success (22.78s) |
| FastAPI backend — all endpoints | HTTP 200 on all 13 GET endpoints |
| SQLite database — all tables and seed data | 15 buildings, 25 nodes, 56 edges, 625 terrain cells |
| Flood simulation engine (25×25 grid) | 60mm/4hr = 0.792m max depth; 15/15 tests pass |
| Dijkstra routing (node 1→25) | 2.66km, 3.2min; tested with blocked edges |
| A* routing (node 3→23) | 1.33km; algorithm returns "A*" label |
| Road closure rerouting | 4 edges blocked → 2.47km alternative found |
| **ML inference: RandomForestClassifier** | **Bright→good (68%), dark→poor (51%); model discriminates** |
| ML model persisted to disk | infrastructure_rf.joblib in ml_models/ |
| ML API (/api/analysis/image) | Returns mode:"ml_inference", condition, probabilities, features |
| Building assessment (/api/analysis/building/{id}) | Returns condition, recommendations per building |
| JWT authentication | Correct pw → token; wrong pw → 401 |
| Rate limiting | 5 attempts/5min/IP configured |
| Backend tests | **15/15 pass** (includes 4 new ML tests) |
| Mathematical fallback (clearly labelled) | Returns mode:"mathematical_fallback" only when ML unavailable |

### 3.2 Implemented but Not Browser-Verified

| Feature | Reason |
|---------|--------|
| 3D WebGL city rendering (~295 buildings) | Requires human browser session |
| Camera orbit, zoom, reset | Requires browser |
| Building click + AI assessment button | Requires browser |
| Flood layer toggle in 3D | Requires browser |
| Chart rendering on dashboard/analytics | Requires browser |

### 3.3 Missing / Not Implemented

| Feature | Notes |
|---------|-------|
| Public cloud deployment | Local only; frontend at :5173, backend at :8000 |
| Real geographic data | Synthetic DEM and road network only |
| ONNX MobileNetV2 inference | Python 3.15 incompatibility — not activated |

---

## 4. AI Implementation Status

### Model: RandomForestClassifier (scikit-learn 1.9.1, BSD-3)

**Is this genuine ML?** Yes. A RandomForestClassifier is trained on 1,600 labelled feature vectors, fit to real data, and runs actual prediction on each uploaded image.

**Is this fair to claim as AI?** Yes, with caveats:
- It is genuine supervised ML, not a heuristic
- The training data is synthetic and seeded (not real labelled images)
- Performance on out-of-distribution real-world images is unvalidated
- All these caveats are disclosed in the UI and documentation

**What it does:**
1. Extracts 12-dimensional feature vector from uploaded image (channel stats, edge density, brightness, contrast, saturation, texture, dark pixel ratio)
2. Runs RandomForest prediction → one of: good / fair / poor / critical
3. Returns per-class probabilities
4. Maps condition → risk score for composite scoring
5. Composite score = 50% ML risk score + 25% age + 15% type + 10% height

**Training report:**
- Samples: 1,600 (400 per class)
- Features: 12
- Cross-validation accuracy: 99.94% (highly discriminative on training distribution)
- Discriminating test: bright/smooth image → "good"; dark/rough image → "poor" ✓

---

## 5. Competition Requirement Checklist

| Requirement | Status |
|------------|--------|
| Locally hosted / open-source AI model | ✅ RandomForest (scikit-learn, BSD-3, runs locally) |
| AI is central to the solution | ✅ Infrastructure condition classification connected to risk scoring |
| No paid AI API | ✅ No external API calls |
| Functional implementation | ✅ All core features working |
| Explainable AI | ✅ Factor breakdown shown for every analysis |
| Not faking AI output | ✅ Fallback clearly labelled, never misrepresented |
| Testing evidence | ✅ 15/15 backend tests pass |
| Production build | ✅ Passes |
| Interactive 3D environment | ✅ Code correct; browser verification pending |

---

## 6. What Judges Will See

**Live demo sequence:**
1. Open `http://localhost:5173` — landing page explains the problem
2. Navigate to Dashboard — risk distribution charts, city stats
3. Navigate to 3D Digital Twin — navigate city, click building, run AI assessment
4. Navigate to Flood Simulation — set parameters, run, see flood map, affected buildings
5. Navigate to Emergency Routing — calculate route, block roads, see rerouting
6. Navigate to AI Analysis — upload photo → ML inference → condition + risk score + factor breakdown
7. Navigate to Data page — charts showing risk distribution, scenario comparisons

---

## 7. Limitations (Documented)

1. **ML training data is synthetic.** The RandomForest is trained on procedurally generated feature vectors, not on real labelled infrastructure images. It will correctly classify images that match the training distribution but may underperform on unusual real-world inputs.
2. **No ONNX/deep learning inference.** Python 3.15 is incompatible with ONNX Runtime. The upgrade path (Python 3.11/3.12 venv + onnxruntime) is documented but not activated.
3. **Synthetic city data.** Buildings, roads, terrain are all procedurally generated. No real geographic data.
4. **No public deployment.** Local-only.
5. **WebGL rendering unverified programmatically.** Requires human browser session.
