# UNSTOP SUBMISSION — COPY-PASTE TEXT
# HOLO-CITY 3.0 · AI Vibeathon 2026 · Open Innovation Track

This file contains the exact text for each Unstop submission form field.
Paste each section into the matching field on the platform.

---

## FIELD: Project Title

HOLO-CITY 3.0 — AI-Powered Urban Intelligence & Disaster Resilience Digital Twin

---

## FIELD: One-Line Tagline / Short Description (≤ 160 characters)

Predict urban flood risks, simulate disasters, and calculate emergency routes using AI, simulation algorithms, and an interactive 3D city.

---

## FIELD: Track

Open Innovation

---

## FIELD: Problem Statement (200–400 words)

Cities face a growing convergence of risks: extreme weather events, ageing infrastructure, and rapid urbanisation. Yet most urban decision-makers still operate on static reports, disconnected databases, and reactive responses rather than proactive, integrated decision-support tools.

Three specific problems drive our solution:

**1. Flood preparedness gap.** Urban flooding is the most expensive natural disaster category globally. City planners lack interactive tools to model how a specific rainfall event would distribute water across their infrastructure — which buildings flood first, which roads become impassable, which emergency access routes survive.

**2. Infrastructure risk blindness.** Most municipalities cannot quickly identify which of their buildings is most vulnerable today. Risk assessments sit in PDF documents, not live systems. There is no visual, interactive layer connecting risk data to real infrastructure.

**3. Emergency access fragility.** Emergency services cannot easily simulate rerouting scenarios when a bridge closes, a road floods, or network conditions change rapidly. They operate on static maps that don't reflect dynamic hazard states.

Existing professional platforms (ArcGIS Urban, Siemens City Twin) address these problems but cost hundreds of thousands of dollars, require proprietary datasets, and are entirely inaccessible to smaller cities, planners, researchers, and students.

We believe urban resilience tools should be open, accessible, and genuinely computational — not just visually impressive dashboards.

---

## FIELD: Proposed Solution (200–400 words)

HOLO-CITY 3.0 is an open-source, locally hosted urban digital twin platform that integrates four functional systems into one coherent tool:

**1. Interactive 3D Digital Twin.**
A navigable Three.js city model with ~295 buildings rendered on commodity hardware (Intel iGPU). Buildings are categorised by function (healthcare, infrastructure, emergency, commercial, etc.), carry real-time risk indicators, and are selectable for detailed information. Layer controls show roads, flood overlays, and risk beacons independently.

**2. Flood Simulation Laboratory.**
A configurable mathematical flood model running on a 25×25 synthetic terrain grid with elevation gradients, permeability coefficients, and three-pass downhill water routing. Users set rainfall intensity (1–300 mm/hr) and duration (0.1–72 hours); the system returns per-cell water depth, affected buildings, and risk levels. This is genuine algorithm output, not animation.

**3. Graph-Based Emergency Routing.**
Dijkstra and A* algorithms on a 25-node, 56-edge road network. Edge weights are dynamically adjusted by flood risk levels from simulation output — a flooded road costs more to traverse, automatically rerouting emergency vehicles. Users can toggle road closures and compare routes.

**4. AI Risk Intelligence.**
Infrastructure image analysis with an explainable 4-factor composite risk score. The AI pipeline is designed around MobileNetV2 (ONNX, Apache-2.0), a legitimate open-source pretrained model. Due to a Python 3.15 compatibility gap with ONNX Runtime, a mathematical pixel-analysis fallback is active — which we clearly label as non-AI in all outputs. The full AI pipeline activates with no code changes on Python ≤3.13.

The platform requires no paid APIs, no cloud services, no mandatory account. It runs entirely from a Git clone on commodity hardware.

---

## FIELD: Innovation / Uniqueness (100–200 words)

HOLO-CITY 3.0 is unusual in four ways:

First, the systems are genuinely integrated. Flood simulation output feeds into routing edge weights, so emergency routes change when flooding changes. Most hackathon projects present independent modules that happen to share a UI.

Second, every visual element connects to a real algorithm. The flood map shows real water routing results. The route map shows real Dijkstra output. This is not a mockup.

Third, the AI is explainable by design. Every risk score shows all four factor contributions. Users understand why a score was generated, not just what it is.

Fourth, the project is technically honest about its limitations. The AI fallback is clearly labelled as non-AI everywhere — in the API response, in the UI, and in the documentation. We do not misrepresent mathematical analysis as machine learning.

---

## FIELD: Technology Stack (brief)

Frontend: React 18, TypeScript, Vite 6, Three.js 0.171, React Three Fiber, Tailwind CSS, Chart.js, React Router
Backend: Python 3.15, FastAPI, Pydantic v2, SQLite, Uvicorn
Auth/Security: Argon2, PyJWT, slowapi (rate limiting)
AI: MobileNetV2 ONNX (Apache-2.0, ONNX Model Zoo) — requires Python ≤3.13; mathematical fallback active on Python 3.15
Algorithms: Dijkstra, A*, iterative grid water routing

---

## FIELD: Target Users

- Urban planners and civil engineers conducting scenario planning or infrastructure audits
- Municipal emergency services planning routes under hazard conditions
- Smart city researchers and university students
- Disaster risk analysts and resilience consultants
- Civic technology organisations building open urban tools

---

## FIELD: Expected Impact

**Immediate:** Demonstrates a working, open-source platform combining AI, simulation, and graph algorithms for urban risk analysis on commodity hardware.

**Short-term (with real geographic data):** Replace synthetic terrain with SRTM/Copernicus DEM data for localised flood maps; replace synthetic roads with OpenStreetMap data via Overpass API — both free and openly licensed.

**Medium-term:** Integration with validated hydrological models (HEC-RAS, OpenFOAM), live IoT sensor ingestion, and multi-city comparative resilience scoring.

**Long-term:** An accessible, open-source alternative to proprietary urban digital twin platforms, deployable by any municipality or research institution.

---

## FIELD: Current Development Status

Functional prototype with the following verified components:
- React frontend: 9 routes, TypeScript type-safe, production build passes
- FastAPI backend: all API endpoints verified (HTTP 200)
- Flood simulation: tested (50 mm/hr × 3 hr = 0.495 m max depth, 9 buildings affected)
- Dijkstra routing: tested (node 1→25 = 2.66 km, 3.2 min)
- A* routing: tested (node 3→23 = 1.33 km)
- Road closure rerouting: tested (4 blocked edges → new 2.47 km route)
- Authentication: JWT login tested; rate limiting configured
- Backend unit tests: 11/11 pass

Browser rendering of the 3D city and charts requires human visual verification.
Public deployment not yet completed.
Full ONNX AI inference requires Python ≤3.13 environment (resolution planned for Round 2).

---

## FIELD: GitHub Repository URL

[Add your GitHub repository URL here before submitting]

Format: https://github.com/[your-username]/holo-city-3

To push: cd "C:\Users\admin\Downloads\kiro ai\holo-city" then git remote add origin [URL] then git push -u origin master

---

## FIELD: Demo URL / Video

Local demo: http://localhost:5173 (not publicly accessible)
Public deployment: [Add if deployed before submission deadline]
Demo video: [Add a short screen recording if possible — Loom or YouTube unlisted]

---

## ITEMS YOU MUST FILL IN MANUALLY

1. [ ] Team name
2. [ ] Team member name(s)
3. [ ] Institution / College / University
4. [ ] Contact email
5. [ ] GitHub repository URL (create repo and push before submitting)
6. [ ] Demo URL or video link (optional for Round 1 but strengthens submission)
7. [ ] Any Unstop-specific category fields not covered above

---

## RECOMMENDED TRACK

**Open Innovation**

Rationale: The project does not fit narrowly into education, healthcare, or agriculture. It sits at the intersection of smart cities, disaster resilience, urban AI, and civic technology. Open Innovation gives judges the most appropriate framework to evaluate technical depth, real-world impact, and architectural originality.

---

## ELIGIBILITY RISK — BE AWARE

The Open Innovation track requires a locally hosted or open-source AI model as a central component.

**Current state:** The AI pipeline is architecturally complete and uses a legitimate open-source model (MobileNetV2, Apache-2.0). The gap is a Python 3.15 / ONNX Runtime compatibility issue. The active fallback is mathematical analysis, clearly not presented as AI.

**Mitigation before submitting:**
Option A — Run the backend on Python 3.11/3.12 (virtual environment), install onnxruntime, and run download_model.py. Full inference activates with no code changes.
Option B — Implement a scikit-learn classifier (scikit-learn 1.9 is already installed) as the AI component for Round 1, then upgrade to ONNX for Round 2.
Option C — Submit as-is with full transparency in the submission description, noting the Python version gap and the complete AI architecture.

Option A or B is strongly recommended if you want to maximise Round 1 score on the AI requirement.
