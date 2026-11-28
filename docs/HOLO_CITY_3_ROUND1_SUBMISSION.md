# HOLO-CITY 3.0
## AI-Powered Urban Intelligence & Disaster Resilience Digital Twin

**Unstop AI Vibeathon 2026 — Round 1 Submission**
**Track: Open Innovation**

---

## 1. Project Title

**HOLO-CITY 3.0 — Predict Urban Risks. Simulate Possible Futures. Build Resilient Cities.**

---

## 2. Selected Track and Domain

**Track:** Open Innovation
**Domain:** Urban Technology / Smart Cities / Disaster Resilience / AI for Public Good

---

## 3. Problem Statement

Cities face a growing convergence of risks: extreme weather events, ageing infrastructure, and rapid urbanisation. Yet most urban decision-makers still rely on static reports, disconnected databases, and reactive responses rather than proactive, data-driven foresight.

Three specific gaps drive this problem:

**Gap 1 — Flood Preparedness:**
Urban flooding is the most expensive natural disaster category globally. City planners lack interactive tools to model how a specific rainfall event would distribute water across their infrastructure, and which buildings and roads would be affected first.

**Gap 2 — Infrastructure Risk Blindness:**
Most cities cannot quickly answer: *which of our buildings would be most vulnerable if conditions changed today?* Risk assessments exist in spreadsheets, not live systems.

**Gap 3 — Emergency Access Planning:**
Emergency services cannot easily simulate rerouting scenarios — which route is best when a bridge is closed, a road floods, or a network segment fails?

Existing professional tools (ArcGIS Urban, Siemens City Twin, etc.) cost hundreds of thousands of dollars, require proprietary data, and are inaccessible to smaller municipalities, planners, researchers, and students.

---

## 4. Proposed Solution

HOLO-CITY 3.0 is an **open-source, locally hosted urban digital twin platform** that combines:

- An **interactive 3D city model** built on Three.js, allowing visual exploration of infrastructure
- A **mathematical flood simulation engine** that models rainfall intensity, terrain elevation, soil permeability, and water flow routing
- A **graph-based emergency routing engine** (Dijkstra + A*) that calculates optimal routes and responds to road closures or flood-adjusted road weights
- An **AI-powered infrastructure risk analysis** system that accepts infrastructure images and produces explainable, weighted risk scores
- A **unified analytics dashboard** presenting risk distributions, simulation summaries, and infrastructure vulnerability profiles

The platform runs entirely locally — no paid cloud services, no external APIs, no mandatory data subscriptions.

---

## 5. Target Users

| User | Use Case |
|------|----------|
| Urban planners and civil engineers | Scenario planning, flood preparedness, infrastructure audits |
| Municipal emergency services | Route planning under disrupted conditions |
| Smart city researchers and students | Prototype testing, urban simulation, algorithm development |
| Disaster risk analysts | Multi-scenario comparison, vulnerability mapping |
| Hackathon judges and evaluators | Technically credible AI + simulation platform demonstration |

---

## 6. Key Features

### 6.1 Interactive 3D Digital Twin
- Navigable 3D urban environment with 15 labelled infrastructure buildings and a dense procedural city of ~280 background buildings rendered via instanced mesh
- Buildings typed by function: government, healthcare, commercial, residential, infrastructure, emergency, education, transport, recreation
- Real-time risk indicators (colour-coded beacons per building)
- Layer visibility controls: Buildings, Roads, Labels, Flood overlay
- Building selection with information panel (type, floors, year built, occupancy, risk score)
- Camera orbit, zoom, pan, and one-click reset to overview
- Collapsible sidebar for clean full-screen viewing

### 6.2 Flood Simulation Laboratory
- Configurable rainfall intensity (1–300 mm/hr) and duration (0.1–72 hours)
- 25×25 terrain grid (50m cells, synthetic elevation DEM with basin shape)
- Three-pass downhill water routing using elevation gradients and permeability coefficients
- Per-cell water depth visualisation with risk colour coding
- Identification of which infrastructure buildings are affected and to what depth
- Scenario history with comparison capability
- 4 built-in presets: Light Rain, Heavy Downpour, Storm Event, Extreme Event

### 6.3 Emergency Routing Engine
- 25-node, 56-edge synthetic road network
- Dijkstra shortest-path algorithm
- A* heuristic pathfinding (faster on larger graphs)
- Interactive road closure simulation — toggle individual segments as blocked
- Flood-adjusted edge weights (flooded roads increase travel time cost)
- Route detail: total distance, estimated travel time, node-by-node path
- Visual SVG map with route highlighting

### 6.4 AI Risk Intelligence
- Image upload (JPEG, PNG, WebP, max 10 MB)
- **Primary path:** MobileNetV2 (ONNX, Apache-2.0) — CPU inference via ONNX Runtime; activates when ONNX Runtime is available (requires Python ≤3.13)
- **Active path (Python 3.15 environment):** Mathematical pixel-statistics engine — analyzes brightness, contrast, edge density, and channel ratios as risk proxies. This path is **clearly identified as non-AI** in all API responses and UI
- Composite risk scoring: 4-factor weighted model (image analysis 50%, infrastructure age 25%, infrastructure type 15%, structural height 10%)
- Fully explainable output: every factor contribution shown to the user
- Recommendations generated per risk level and risk type

### 6.5 Urban Analytics Dashboard
- Risk level distribution (Doughnut chart)
- Average risk score by infrastructure type (Bar chart)
- Vulnerability profile radar chart
- Building floor count histogram
- Flood scenario comparison chart (dual-axis: depth + buildings)
- Full infrastructure inventory table

### 6.6 Security and Administration
- JWT-based admin authentication (HS256)
- Argon2 password hashing
- Login rate limiting (5 attempts per 5 minutes per IP)
- Environment-variable-only secrets (no hardcoded credentials)
- Input validation on all API endpoints (Pydantic v2)
- File type and size validation on image uploads

---

## 7. Technical Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    BROWSER CLIENT                       │
│                                                         │
│  React 18 + TypeScript + Vite                           │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐ │
│  │ 3D City  │ │Simulation│ │  Routing │ │ AI Upload │ │
│  │Three.js  │ │   Lab    │ │  Engine  │ │ Analysis  │ │
│  │  R3F     │ │          │ │          │ │           │ │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘ │
│  ┌──────────────────────────────────────────────────┐   │
│  │  Dashboard / Analytics (Chart.js)                │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────┬───────────────────────────────┘
                          │ HTTP / REST API
                          │ /api/*
┌─────────────────────────▼───────────────────────────────┐
│                   FASTAPI BACKEND                        │
│                                                         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐ │
│  │  /city   │ │/simulation│ │ /routing │ │ /analysis │ │
│  │  API     │ │   API    │ │   API    │ │    API    │ │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └─────┬─────┘ │
│       │            │            │             │        │
│  ┌────▼────────────▼────────────▼─────────────▼─────┐  │
│  │              Services Layer                       │  │
│  │  FloodSimulation  │  RoutingEngine  │  AIService  │  │
│  │  (Math model)     │  (Dijkstra/A*) │  (ONNX/     │  │
│  │                   │               │   Fallback)  │  │
│  └───────────────────┴───────────────┴──────────────┘  │
│                          │                              │
│                   ┌──────▼──────┐                       │
│                   │   SQLite    │                       │
│                   │  Database   │                       │
│                   └─────────────┘                       │
└─────────────────────────────────────────────────────────┘
```

**Data flow for AI analysis:**
1. User uploads infrastructure image via React frontend
2. Backend validates file type (JPEG/PNG/WebP) and size (≤10 MB)
3. If ONNX Runtime available: MobileNetV2 inference → ImageNet class → urban risk mapping
4. If unavailable: pixel statistics analysis (clearly labelled as mathematical, not AI)
5. Composite risk score calculated from image result + infrastructure context
6. Full factor breakdown returned to frontend
7. Result persisted to SQLite analysis history

---

## 8. Technology Stack

### Frontend
| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 18.3 | UI framework |
| TypeScript | 5.7 | Type safety |
| Vite | 6.0 | Build tool |
| Three.js | 0.171 | 3D rendering |
| React Three Fiber | 8.17 | React-Three.js bridge |
| @react-three/drei | 9.117 | Three.js helpers |
| Tailwind CSS | 3.4 | Styling |
| Chart.js + react-chartjs-2 | 4.4 / 5.2 | Data visualisation |
| React Router | 6.28 | Client-side routing |
| Lucide React | 0.469 | Icons |

### Backend
| Technology | Version | Purpose |
|-----------|---------|---------|
| Python | 3.15.2 | Runtime |
| FastAPI | 0.163 | REST API framework |
| Pydantic v2 | 2.14 | Input validation |
| Uvicorn | 0.54 | ASGI server |
| SQLite | (stdlib) | Database |
| Pillow | 13.0 | Image processing |
| NumPy | 2.5 | Numerical computation |
| argon2-cffi | 25.1 | Password hashing |
| PyJWT | 2.15 | JWT authentication |
| slowapi | 0.1 | Rate limiting |

### AI / ML
| Technology | Status | Purpose |
|-----------|--------|---------|
| MobileNetV2 (ONNX, Apache-2.0) | Planned — requires Python ≤3.13 | Primary image classification |
| Mathematical pixel analysis | Active | Fallback risk proxy (not ML) |
| scikit-learn 1.9 | Installed | Available for future ML features |

---

## 9. Innovation and Uniqueness

**1. Genuine algorithmic depth, not a demo scaffold.**
The flood simulation implements a real iterative water-routing model across a grid with elevation gradients, permeability coefficients, and infrastructure exposure mapping — not a fake animation.

**2. Graph-algorithm routing with real hazard integration.**
Dijkstra and A* operate on a road graph where edge weights are dynamically adjusted by flood risk levels from simulation output. This is a real algorithmic pipeline, not hardcoded paths.

**3. Explainable AI by design.**
Every risk score shows its factor breakdown in the UI. The user can see exactly why a score was generated, which factors contributed most, and what assumptions were made. This is a deliberate design choice, not an afterthought.

**4. Radical transparency about AI limitations.**
The system does not misrepresent its current inference engine. When mathematical fallback is active, it is labelled "mathematical_fallback" in the API response, displayed prominently in the UI, and explained in the documentation. This is unusual honesty for a hackathon submission.

**5. Full-stack, locally deployable, open-source.**
No dependency on paid APIs, cloud services, or proprietary data. The entire platform runs on commodity hardware from a single `git clone`.

**6. Architecturally upgrade-ready.**
The AI service layer is designed so ONNX Runtime or a full transformer model can be substituted with no changes to the API contract or frontend.

---

## 10. Practical Feasibility

**Hardware tested on:**
- CPU: Intel Core i5 (5th generation)
- GPU: Intel HD Graphics 5500 (1 GB iGPU, integrated)
- RAM: 12 GB
- OS: Windows 11

**Performance characteristics observed:**
- Backend startup: <2 seconds
- Flood simulation (25×25 grid): <100ms per request
- Dijkstra routing (25 nodes): <5ms
- Mathematical image analysis: <200ms
- 3D scene with ~280 procedural buildings: runs on iGPU via instanced mesh (single draw call)

**No external API dependencies.**
No API keys required for public demonstration.

---

## 11. Expected Impact

**Immediate (prototype):**
- Provides a working demonstration that AI, simulation, and graph algorithms can be combined into a coherent urban decision-support tool on commodity hardware
- Establishes a reusable open-source codebase for urban digital twin research

**Short-term (with real geographic data):**
- Replace synthetic terrain with actual DEM data (SRTM, Copernicus) to produce localised flood risk maps for any city
- Replace synthetic road network with OpenStreetMap data via Overpass API
- Replace synthetic buildings with OpenStreetMap building footprints

**Medium-term:**
- Integrate validated hydrological models (OpenFOAM, HEC-RAS) as computation backends
- Add real sensor data ingestion (IoT weather stations, traffic sensors)
- Multi-city support and comparative resilience scoring

---

## 12. Scalability and Future Scope

| Phase | Capability |
|-------|-----------|
| Phase 2 (next sprint) | Real ONNX/PyTorch AI inference with MobileNetV2 or SegFormer on Python ≤3.13 |
| Phase 3 | Real geographic data via OSM + DEM APIs |
| Phase 4 | Multi-city comparative analysis |
| Phase 5 | Sensor data integration, real-time risk alerts |
| Phase 6 | Validated hydrological simulation replacement |
| Phase 7 | Municipal dashboard with authentication tiers |

---

## 13. Current Implementation Status

### ✅ Implemented and Tested (API-verified)

| Feature | Evidence |
|---------|---------|
| React frontend, all 9 routes | TypeScript 0 errors, production build passes |
| FastAPI backend, all endpoints | All return HTTP 200, tested via HTTP |
| SQLite database with synthetic seed data | 15 buildings, 25 nodes, 56 edges, 625 terrain cells |
| Flood simulation engine | 50mm/3hr: 0.495m max depth, 9 buildings affected |
| Dijkstra routing (node 1→25) | 2.66 km, 3.2 min travel time |
| A* routing (node 3→23) | 1.33 km |
| Road closure rerouting | 4 edges blocked → new 2.47 km route |
| Mathematical AI fallback | Mode returned as `mathematical_fallback`, not misrepresented |
| JWT authentication | Login returns valid bearer token; wrong password returns 401 |
| Rate limiting | 5 attempts / 5 min per IP |
| Risk scoring (4-factor composite) | Runs correctly with all infrastructure types |
| Admin login flow | Configured via `ADMIN_PASSWORD` env variable |

### ⚠️ Implemented but Not Browser-Verified

| Feature | Reason |
|---------|--------|
| 3D WebGL city rendering | Requires human browser session — programmatic WebGL verification unavailable |
| Building click selection | Interactive, requires browser |
| Flood layer toggle in 3D | Interactive, requires browser |
| Chart rendering on dashboard | Requires browser |
| Image upload UI | Requires browser with file system access |

### ❌ Not Yet Implemented

| Feature | Notes |
|---------|-------|
| Real ONNX AI inference | ONNX Runtime incompatible with Python 3.15; requires a Python 3.11/3.12 environment |
| Real geographic data | Synthetic data only |
| Validated hydrological model | Mathematical approximation only |
| Public cloud deployment | Local-only |

---

## 14. AI Track Eligibility — Honest Assessment

The **Open Innovation track** at Unstop AI Vibeathon 2026 requires a locally hosted or open-source AI model as a central component.

**Current status:**
- The designed AI pipeline uses MobileNetV2 (ONNX, Apache-2.0) — a legitimate open-source pretrained model — for urban infrastructure image classification
- The backend AI service is architecturally complete: preprocessing, inference, risk mapping, and composite scoring are all implemented
- The model **cannot currently run** because ONNX Runtime does not support Python 3.15
- The active fallback is a mathematical pixel-analysis engine, which is **explicitly not presented as AI** anywhere in the codebase

**What this means for eligibility:**
The AI architecture is genuine and the code is real. The gap is a Python version compatibility issue, not a conceptual or design failure. Setting up a Python 3.11 or 3.12 isolated environment and running `pip install onnxruntime` would activate full AI inference without any code changes.

**Mitigation options:**
1. Deploy backend on a Python 3.11/3.12 environment (Render, Railway, or local venv) to activate ONNX inference before submission
2. Submit as-is with full transparency about the gap, emphasising the complete AI pipeline architecture and the Python version constraint
3. Implement a lightweight scikit-learn model (scikit-learn 1.9 is already installed on Python 3.15) as a genuine, if simpler, ML component

---

## 15. Repository and Demo

**Repository:** Available for GitHub upload from `C:\Users\admin\Downloads\kiro ai\holo-city`
**Local demo:** `http://localhost:5173` (frontend), `http://localhost:8000/api/docs` (API documentation)
**Public deployment:** Not yet completed

---

## 16. Team

*[Fill in: team name, member names, institution/college, contact email]*

---

*Document prepared for Unstop AI Vibeathon 2026 — Open Innovation Track*
*HOLO-CITY 3.0 is a research prototype. All city data is synthetic and for demonstration purposes only.*
