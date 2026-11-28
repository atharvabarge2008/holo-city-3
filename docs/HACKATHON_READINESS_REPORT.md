# HOLO-CITY 3.0 — Hackathon Readiness Report
_After ML integration milestone (git 0821a8a)_

---

## 1. Features Genuinely Implemented

| Feature | Implementation |
|---------|---------------|
| React 18 + TypeScript + Vite frontend | 9 routes, strict typing, production build passes |
| FastAPI backend | 13+ REST endpoints, Pydantic v2 validation |
| SQLite database | 6 tables, 15 buildings, 25 nodes, 56 edges, 625 terrain cells |
| 3D digital twin | ~295 buildings (15 data + 280 procedural), parks, water, roads, selection |
| Flood simulation | Iterative grid water routing (25×25, permeability, 3 passes) |
| Emergency routing | Dijkstra + A*, road closures, flood-adjusted edge weights |
| **ML inference (RandomForest)** | **scikit-learn 1.9.1, trained, persisted, serving** |
| Building condition assessment | Attribute-based + ML image-based |
| Composite risk scoring | 4-factor transparent weighted model |
| JWT authentication | HS256, argon2 hashing, rate limiting |
| Analytics dashboard | Chart.js visualisations on real API data |

## 2. Features Successfully Tested

| Test | Result |
|------|--------|
| Backend unit tests (15) | **15/15 pass** |
| ML model training | 1,600 samples, CV accuracy 99.94% |
| ML inference (bright image) | "good" condition, 68% confidence ✓ |
| ML inference (dark image) | "poor" condition, 51% confidence ✓ |
| ML discrimination test | bright≠dark classes ✓ |
| Model disk persistence | infrastructure_rf.joblib loads and predicts ✓ |
| All API endpoints (13 GET) | HTTP 200 ✓ |
| Flood simulation API | 60mm/4hr → 0.792m ✓ |
| Dijkstra routing API | 1→25: 2.66km ✓ |
| Blocked-edge rerouting | 2.47km alternative ✓ |
| Auth (wrong pw) | 401 ✓ |
| Frontend TypeScript | 0 errors ✓ |
| Frontend production build | success (22.78s) ✓ |

## 3. AI Model Details and Inference Evidence

**Model:** RandomForestClassifier
**Library:** scikit-learn 1.9.1 (BSD-3-Clause, open source)
**Task:** Infrastructure condition classification (good/fair/poor/critical)
**Input:** 12-dimensional image feature vector
**Training:** 1,600 procedurally generated, seeded samples (seed=42)
**Persistence:** joblib → backend/ml_models/infrastructure_rf.joblib
**Cross-validation accuracy:** 0.9994 (±0.0013) on training distribution

**Live inference evidence (actual test run, 2026-11-29):**
```
DARK/DETERIORATED IMAGE → mode: ml_inference
  condition: poor | confidence: 0.51 | composite risk: 0.574 (HIGH)

BRIGHT/WELL-MAINTAINED IMAGE → mode: ml_inference
  condition: good | confidence: 0.68 | composite risk: 0.172 (LOW)
```

**Honest limitations:**
- Training data is synthetic (procedurally generated feature signatures)
- Performance on real-world out-of-distribution images is unvalidated
- The model discriminates condition proxies (brightness, texture, edge density), not semantic damage
- All outputs are labelled with model metadata; the mathematical fallback (if ever used) is never presented as AI

## 4. Browser Screenshots

**Not yet captured.** No browser session was used in this milestone. All testing was API-level. Screenshots should be captured before final submission.

## 5. Known Limitations

1. ML training data is synthetic — disclosed everywhere
2. 3D rendering requires human browser verification
3. No public deployment yet (local :5173/:8000)
4. No real geographic data
5. ONNX Runtime unavailable on Python 3.15 (documented, workaround exists)

## 6. Deployment Status

**Local development environment:**
- Frontend: http://localhost:5173 (Vite dev server)
- Backend: http://localhost:8000 (uvicorn)
- API docs: http://localhost:8000/api/docs

**Public deployment: not completed.** Frontend can deploy to Vercel (static build in `dist/`). Backend can deploy to Render/Railway. Requires:
- `VITE_API_URL` env var on frontend
- `ADMIN_PASSWORD` + `SECRET_KEY` env vars on backend

## 7. Demo URL

**None yet — local only.** Do not claim a public URL until deployed and verified.

---

## Open Innovation Track Eligibility

| Requirement | Status |
|------------|--------|
| Locally hosted or open-source AI model | ✅ **YES** — scikit-learn RandomForest, BSD-3, local inference |
| AI central to solution | ✅ Yes — infrastructure condition classification drives risk scoring |
| Real functional AI prototype | ✅ Yes — trained model, live inference, verified through API |
| No paid API dependency | ✅ None |

**The AI eligibility gap from previous milestones is now CLOSED.**
