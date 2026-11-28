# HOLO-CITY 3.0 — Credit Log

## Phase 0 — Inspection (COMPLETE)
- Node 24.21 / npm 11.19 / Python 3.15.2 / Git 2.56
- RAM: 12 GB | Disk C: 73.6 GB free | GPU: Intel HD 5500 1GB (CPU-only)
- Pre-installed: fastapi, pydantic, uvicorn, pillow, numpy
- Missing: onnxruntime, scikit-learn, aiofiles
- Decision: MobileNetV2 ONNX (14 MB, Apache-2.0) for CPU inference

## Phase 1 — Architecture (COMPLETE)
- Technical plan documented in architecture.md
- File structure created
- Git initialized

## Phases 2–8 — Foundation through Testing (COMPLETE)

### Files Created
- Backend: main.py, config, database (seed data), security, all API routers (auth/city/simulation/routing/analysis), all services (AI/flood/routing), schemas, tests
- Frontend: App.tsx, all 9 pages, Navbar, layout, UI components, 3D CityScene, all hooks/lib/types
- Docs: README.md, TESTING.md, architecture.md, download_model.py

### Tests Executed
- TypeScript: 0 errors ✓
- Production build: successful (24.97s) ✓
- Backend unit tests: 11/11 pass ✓
- API integration tests: 9/9 pass via HTTP ✓
- Routing: Dijkstra + A* verified ✓
- Simulation: light + heavy scenarios verified ✓

### Known Issues
- ONNX Runtime: Python 3.15 incompatible — mathematical fallback active, clearly labelled
- DB files excluded from .gitignore (need to add)

## Phase 2 Audit (COMPLETE)

### Inspection Summary
- Both servers verified running: backend :8000, frontend :5173
- All 10 GET endpoints: 200 OK
- All POST endpoints tested: flood sim, Dijkstra, A*, blocked routing, auth
- TypeScript: 0 errors after fixes
- Production build: successful (19.10s)
- Backend tests: 11/11 pass

### Bugs Found and Fixed
1. CityScene.tsx: `useThree` imported but unused → removed
2. CityScene.tsx: `CameraController` function defined but dead → removed
3. CityScene.tsx: `useMemo` used to mutate `instancedMesh` ref (fires before mount, ref is null) → changed to `useEffect`
4. SimulationLab.tsx: `floodRiskColor` imported but never called → removed
5. SimulationLab.tsx: `view`/`setView` state declared but never used → removed

### APIs Verified (HTTP tests)
- GET /api/health → operational
- GET /api/city/buildings → 15 buildings
- GET /api/city/road-network → 25 nodes, 56 edges
- GET /api/city/terrain → 625 cells
- GET /api/city/stats → all counts correct
- GET /api/simulation/presets → 4 presets
- GET /api/simulation/scenarios → history list
- GET /api/routing/nodes → 25 nodes
- GET /api/analysis/status → fallback active, correctly labelled
- GET /api/analysis/risk-distribution → distribution by level and type
- POST /api/simulation/flood (50mm/3hr) → 0.495m max, 9 buildings
- POST /api/routing/calculate Dijkstra 1→25 → 2.66km, 3.2min
- POST /api/routing/calculate A* 3→23 → 1.33km
- POST /api/routing/calculate Dijkstra with 4 blocked → 2.47km (rerouted)
- POST /api/auth/login wrong pw → 401 ✓
- POST /api/auth/login correct pw → JWT bearer token ✓

### Visual Verification
Cannot programmatically verify WebGL rendering — browser required.
See manual verification steps in TESTING.md.

### Known Limitations
- ONNX Runtime: Python 3.15 not supported. Mathematical fallback active, clearly labelled.
- Three.js chunk 688KB (expected for 3D app, warned by Vite but not an error)
- instancedMesh color updates require browser render cycle to confirm

## Status: ML INTEGRATION COMPLETE — Git 0821a8a + docs

### Real ML Inference Implemented (2026-11-29)
- RandomForestClassifier (scikit-learn 1.9.1, BSD-3)
- 12-feature image vector, 1600 training samples, CV accuracy 99.94%
- Live API inference verified: bright→good, dark→poor
- /api/analysis/building/{id} attribute assessment added
- 15/15 backend tests pass
- Frontend updated with ML status banner, condition cards, building assessment
- TypeScript 0 errors, production build passes

### End of Session State
- Backend: localhost:8000 (running)
- Frontend: localhost:5173 (running)
- Real ML: ACTIVE



