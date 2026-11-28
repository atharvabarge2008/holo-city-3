# HOLO-CITY 3.0 — Testing Record

## Test Environment
- Node 24.21.0 / npm 11.19.0
- Python 3.15.2
- Windows 11 / Intel HD 5500

---

## Backend Unit Tests

| # | Test | Result | Notes |
|---|------|--------|-------|
| 1 | DB initialization | ✅ PASS | `init_db()` creates all tables |
| 2 | Demo data seeding | ✅ PASS | 15 buildings, 25 nodes, 56 edges, 625 terrain cells |
| 3 | Dijkstra routing (1→25) | ✅ PASS | 2.66 km, reachable=True |
| 4 | Dijkstra with blocked edges | ✅ PASS | Alternative route found |
| 5 | A* routing (1→13) | ✅ PASS | 1.33 km |
| 6 | Flood sim (50mm/hr, 3hr) | ✅ PASS | max 0.495m, 7.8% cells affected |
| 7 | Flood sim (100mm/hr, 6hr) | ✅ PASS | max 1.979m, 53.8% cells affected |
| 8 | AI fallback analysis | ✅ PASS | Pixel stats returned, mode=mathematical_fallback |
| 9 | Config loading | ✅ PASS | Settings from .env |
| 10 | Security module | ✅ PASS | JWT create/decode, argon2 available |

## API Integration Tests (via HTTP)

| # | Endpoint | Method | Result |
|---|----------|--------|--------|
| 11 | /api/health | GET | ✅ 200 OK |
| 12 | /api/city/stats | GET | ✅ 15 buildings, 56 roads |
| 13 | /api/simulation/flood | POST | ✅ Grid returned with water depths |
| 14 | /api/routing/calculate (Dijkstra) | POST | ✅ 2.66km, 3.2min |
| 15 | /api/analysis/status | GET | ✅ fallback active, correctly identified |
| 16 | /api/simulation/presets | GET | ✅ 4 presets returned |
| 17 | /api/city/buildings | GET | ✅ 15 synthetic buildings |
| 18 | /api/routing/nodes | GET | ✅ 25 nodes returned |
| 19 | /api/analysis/risk-distribution | GET | ✅ distribution by level and type |

## Frontend Tests

| # | Test | Result | Notes |
|---|------|--------|-------|
| 20 | TypeScript compilation | ✅ PASS | 0 errors, 0 warnings |
| 21 | Production build | ✅ PASS | 24.97s, all chunks generated |
| 22 | Dev server startup | ✅ PASS | Vite ready in 843ms |
| 23 | Landing page loads | ✅ PASS | http://localhost:5173 |
| 24 | All routes registered | ✅ PASS | 9 routes in App.tsx |
| 25 | 3D scene component | ✅ PASS | No TypeScript errors |

## Tests Not Yet Executed (require browser)

| # | Test | Status |
|---|------|--------|
| 26 | Camera orbit/zoom/pan | ⏳ Requires browser |
| 27 | Building selection popup | ⏳ Requires browser |
| 28 | Layer visibility toggle | ⏳ Requires browser |
| 29 | Flood visualization update | ⏳ Requires browser |
| 30 | Route path rendering | ⏳ Requires browser |
| 31 | Image upload validation | ⏳ Requires browser |
| 32 | Admin login flow | ⏳ Requires browser |
| 33 | Mobile layout | ⏳ Requires browser/DevTools |

## Phase 2 Audit Fixes (applied)

| # | Fix | File |
|---|-----|------|
| 34 | Removed `useThree` unused import | CityScene.tsx |
| 35 | Removed dead `CameraController` function | CityScene.tsx |
| 36 | Fixed `useMemo`→`useEffect` for instancedMesh mutation (ref was null at memo time) | CityScene.tsx |
| 37 | Removed `floodRiskColor` unused import | SimulationLab.tsx |
| 38 | Removed `view`/`setView` unused state | SimulationLab.tsx |

## Known Issues

- ONNX Runtime not compatible with Python 3.15. Mathematical fallback is active and clearly labelled.
- Three.js chunk size (688KB) is larger than Vite's default warning threshold. This is expected for a 3D application.
- Road block toggles via the API persist to the database; refresh page to reset.
