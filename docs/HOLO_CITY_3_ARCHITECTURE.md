# HOLO-CITY 3.0 — Technical Architecture Reference

> Version 3.0 | Unstop AI Vibeathon 2026 | Open Innovation Track

---

## 1. System Overview

HOLO-CITY 3.0 is a full-stack urban digital twin platform. It has three independently runnable tiers:

```
Frontend (React/Vite)  ←→  Backend (FastAPI)  ←→  Database (SQLite)
         ↑                        ↑
    Browser / CDN           AI Engine (ONNX / Fallback)
```

The frontend communicates with the backend exclusively via REST API. The backend owns all computation: simulation, routing, AI inference, and database access.

---

## 2. Frontend Architecture

### 2.1 Stack
- **React 18** with TypeScript 5.7, strict mode
- **Vite 6** for bundling (dev HMR + production build)
- **Tailwind CSS 3.4** with custom design system (dark graphite + cyan accents)
- **Three.js 0.171** + **React Three Fiber 8.17** + **@react-three/drei 9.117** for 3D
- **Chart.js 4.4** + **react-chartjs-2** for analytics charts
- **React Router 6.28** for client-side routing

### 2.2 Route Map
```
/                   Landing page (hero, features, tech stack)
/dashboard          Urban intelligence dashboard (stats, charts, risk summary)
/digital-twin       Interactive 3D city (Three.js WebGL canvas)
/simulation         Flood simulation laboratory (parameter controls + SVG grid map)
/ai-analysis        AI risk intelligence (image upload + factor breakdown)
/emergency          Emergency routing (node selector + SVG network map)
/data               Urban analytics (Chart.js visualisations)
/about              Project information and licensing
/admin/login        Protected admin login (JWT)
```

### 2.3 State Management
No global state store. Each page manages its own state via React `useState`/`useEffect`. API calls are centralised in `src/lib/api.ts` via a typed `request<T>` wrapper. Data fetching uses the `useApi<T>` custom hook with loading/error states.

### 2.4 3D City Architecture (CityScene.tsx)
```
CityScene (Canvas wrapper)
├── Scene (R3F scene graph)
│   ├── Lighting (ambient + directional + point lights)
│   ├── Atmosphere (distant ground plane)
│   ├── Ground (city block base)
│   ├── RoadNetwork (asphalt + sidewalk box meshes)
│   ├── ProceduralCityBlocks (InstancedMesh, ~280 buildings, 1 draw call)
│   ├── Parks (circle geometry + cone trees)
│   ├── WaterBody (animated emissive plane + quay)
│   ├── Grid (drei Grid overlay)
│   ├── DataBuilding[] (15 API buildings with interaction)
│   ├── DataRoads (line primitives from API network)
│   ├── FloodOverlay (conditional, water depth boxes)
│   ├── RoutePath (conditional, cyan line from routing result)
│   └── OrbitControls (drei, with min/max distance)
└── Reset Camera button (outside Canvas, HTML DOM)
```

**Coordinate system:** lat/lng → scene XZ via `SCALE=14000`, city center at `(51.504, -0.091)`. X = longitude deviation × 14000, Z = −(latitude deviation) × 14000. Resulting city extent: ~168 × 168 scene units.

**Camera initial position:** `[0, 220, 280]`, target `[0, 0, 0]`, FOV 42°. Full city visible on first render.

**iGPU optimisation:**
- Procedural buildings use a single `InstancedMesh` (1 GPU draw call for ~280 buildings)
- Shadow map capped at 1024×1024
- Device pixel ratio capped at 1.5
- `powerPreference: 'default'` to avoid forcing discrete GPU

---

## 3. Backend Architecture

### 3.1 Stack
- **Python 3.15.2** + **FastAPI 0.163** + **Uvicorn 0.54** (ASGI)
- **Pydantic v2** for all request/response validation
- **SQLite** via raw `sqlite3` stdlib (no ORM overhead)
- **argon2-cffi** for password hashing
- **PyJWT** for JWT token creation/verification
- **slowapi** for per-IP rate limiting

### 3.2 Module Map
```
backend/
├── main.py                     FastAPI app, CORS, lifespan (DB init)
├── app/
│   ├── api/
│   │   ├── auth.py             POST /api/auth/login → JWT token
│   │   ├── city.py             GET /api/city/{buildings,road-network,terrain,stats}
│   │   ├── simulation.py       POST /api/simulation/flood, GET /presets, /scenarios
│   │   ├── routing.py          POST /api/routing/calculate, /block/{id}, /unblock/{id}
│   │   └── analysis.py         POST /api/analysis/image, GET /status, /history, /risk-distribution
│   ├── core/
│   │   ├── config.py           Settings from .env (Pydantic BaseSettings)
│   │   ├── database.py         SQLite connection + init_db() + seed_demo_data()
│   │   └── security.py         Argon2 hash/verify, JWT create/decode
│   ├── models/
│   │   └── schemas.py          Pydantic request/response models
│   └── services/
│       ├── ai_service.py       ONNX inference + mathematical fallback + risk scoring
│       ├── simulation_service.py  Grid-based flood model
│       └── routing_service.py  Dijkstra + A* on SQLite road graph
└── ml_models/
    └── download_model.py       Script to download MobileNetV2 ONNX weights
```

### 3.3 Database Schema
```sql
buildings      (id, name, type, floors, lat, lng, risk_score, year_built, occupancy, synthetic)
road_nodes     (id, name, lat, lng, node_type)
road_edges     (id, from_node, to_node, length_m, speed_kmh, blocked, flood_risk, road_type)
terrain_cells  (id, grid_x, grid_y, elevation_m, permeability, land_use, water_depth)
flood_scenarios (id, name, rainfall_mm_hr, duration_hr, created_at, affected_buildings, max_depth_m)
analysis_results (id, type, input_data, result_data, risk_score, created_at)
```

All seeded data is synthetic and procedurally generated. No real-world data.

---

## 4. Flood Simulation Engine

**Algorithm: Iterative Grid Water Routing**

```
Input: rainfall_mm_hr, duration_hr
Output: per-cell water_depth_m, affected_buildings[]

Steps:
1. For each of 625 cells (25×25):
   rainfall_m = (rainfall_mm_hr / 1000) × duration_hr
   volume_m3 = cell_area_m2 × rainfall_m
   infiltration = volume_m3 × permeability  (0.0–1.0)
   water_depth = (volume_m3 - infiltration) / cell_area_m2

2. For 3 passes:
   For each cell with water > 1mm:
     Find lower-elevation neighbours
     Transfer 40% of water proportional to elevation drop

3. Map building lat/lng to grid coords
   Flag buildings where water_depth > 50mm
```

**Limitations (documented):**
- Synthetic DEM, not real terrain data
- No channel flow, no infiltration time decay
- Not validated against hydrological standards

---

## 5. Routing Engine

**Algorithm: Dijkstra (default) + A* (optional)**

```
Graph: 25 nodes (5×5 grid), 56 edges (horizontal + vertical + diagonal shortcuts)
Edge weight: travel_time_seconds = (length_m / speed_kmh × 3600) × (1 + flood_risk × 3)
Flood penalty: flooded edge increases travel time by up to 4× (flood_risk=1.0)

Dijkstra: standard priority queue, finds globally optimal path
A*: adds lat/lng Euclidean heuristic, faster convergence on larger graphs
Both: respect manually blocked edges (persist to DB)
```

---

## 6. AI Service Architecture

```
                      ┌─────────────────┐
   Upload image ──────► Input validation │
                      │ (type, size)     │
                      └────────┬────────┘
                               │
                 ┌─────────────▼──────────────┐
                 │      ONNX_AVAILABLE?        │
                 └──────┬──────────┬───────────┘
                 YES    │          │  NO
        ┌────────▼───┐  │  ┌───────▼─────────────┐
        │ MobileNetV2│  │  │ Mathematical Fallback│
        │ ONNX infer │  │  │ (pixel statistics)   │
        │ CPU-only   │  │  │ mode="math_fallback" │
        └────────┬───┘  │  └───────┬──────────────┘
                 │      │          │
                 └──────┴──────────┘
                               │
                  ┌────────────▼────────────┐
                  │   Urban Risk Composite  │
                  │   50% image result      │
                  │   25% infrastructure age│
                  │   15% infrastructure type│
                  │   10% structural height  │
                  └────────────┬────────────┘
                               │
                  ┌────────────▼────────────┐
                  │  Response: score, level, │
                  │  factors[], recommendations[]│
                  └─────────────────────────┘
```

**MobileNetV2 (ONNX):**
- Source: ONNX Model Zoo
- License: Apache-2.0
- Size: ~14 MB
- Input: 224×224 RGB, ImageNet normalisation
- Output: 1000-class softmax → urban risk category mapping
- Runtime: ONNX Runtime CPU execution provider
- Status: Requires Python ≤3.13; download script at `backend/ml_models/download_model.py`

---

## 7. Security Architecture

| Component | Implementation |
|-----------|---------------|
| Password storage | Argon2id via argon2-cffi |
| Session tokens | JWT HS256, 60-minute expiry |
| Rate limiting | slowapi, 5 login attempts / 5 min / IP |
| Input validation | Pydantic v2 on all request bodies |
| File upload | Type allowlist (JPEG/PNG/WebP), 10 MB max |
| Secrets | Environment variables only (.env, never committed) |
| CORS | Explicit origin allowlist in config |

---

## 8. Data Architecture

All data is **synthetic and procedurally generated**. No real geographic, sensor, or infrastructure data is used.

**Buildings (15):** Manually defined with realistic attributes
**Road network (25 nodes, 56 edges):** 5×5 grid with diagonal shortcuts
**Terrain (625 cells):** Basin-shaped Gaussian + noise DEM, seeded PRNG (seed=42)
**Flood scenarios:** Generated on demand, persisted to SQLite

---

## 9. Development and Testing

### Local Setup
```bash
# Backend
cd backend
cp .env.example .env   # Set ADMIN_PASSWORD and SECRET_KEY
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000

# Frontend
cd frontend
npm install
npm run dev             # http://localhost:5173
```

### Test Commands
```bash
# Backend unit tests (11 tests)
cd backend && python tests/test_backend.py

# TypeScript check
cd frontend && npm run typecheck

# Production build
cd frontend && npm run build
```

### Verified Test Results
- Backend tests: 11/11 pass
- TypeScript: 0 errors
- Production build: success (19.10s)
- All API endpoints: HTTP 200

---

## 10. Deployment Considerations

### Frontend
- Build output: `frontend/dist/` — static files, deployable to any CDN
- Vercel-compatible (single-page app with React Router)
- Requires `VITE_API_URL` env variable for production API URL

### Backend
- Deployable to Render, Railway, or any Python-compatible host
- Requires Python 3.10–3.15 (ONNX needs ≤3.13 for AI inference)
- SQLite for prototyping; PostgreSQL recommended for production
- Requires `ADMIN_PASSWORD` and `SECRET_KEY` env variables

---

*HOLO-CITY 3.0 — Unstop AI Vibeathon 2026*
*All synthetic data. Research prototype only.*
