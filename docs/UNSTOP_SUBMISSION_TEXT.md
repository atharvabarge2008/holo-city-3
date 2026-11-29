# UNSTOP SUBMISSION — COPY-PASTE TEXT (v2)
# HOLO-CITY 3.0 · AI Vibeathon 2026 · Open Innovation Track
# Updated after ML integration (git bf8c6d9)

Paste each section into the matching Unstop form field.

---

## FIELD: Project Title

HOLO-CITY 3.0 — AI-Powered Urban Intelligence & Disaster Resilience Digital Twin

---

## FIELD: One-Line Tagline / Short Description (≤ 160 characters)

AI digital twin that predicts flood risks, runs ML infrastructure condition analysis, and calculates emergency routes in an interactive 3D city.

---

## FIELD: Track

Open Innovation

---

## FIELD: Problem Statement (200–400 words)

Cities face a growing convergence of risks: extreme weather events, ageing infrastructure, and rapid urbanisation. Yet most urban decision-makers still operate on static reports, disconnected databases, and reactive responses rather than proactive, integrated decision-support tools.

Three specific problems drive our solution:

**1. Flood preparedness gap.** Urban flooding is the most expensive natural disaster category globally. City planners lack interactive tools to model how a specific rainfall event would distribute water across their infrastructure — which buildings flood first, which roads become impassable, which emergency access routes survive.

**2. Infrastructure risk blindness.** Most municipalities cannot quickly identify which of their buildings is most vulnerable today. Risk assessments sit in PDF documents, not live systems, and there is no visual, interactive layer connecting risk data to real infrastructure.

**3. Emergency access fragility.** Emergency services cannot easily simulate rerouting when a bridge closes, a road floods, or network conditions change rapidly. Static maps do not reflect dynamic hazard states.

Existing professional platforms (ArcGIS Urban, Siemens City Twin) address these problems but cost hundreds of thousands of dollars, require proprietary datasets, and are inaccessible to smaller cities, planners, researchers, and students.

We believe urban resilience tools should be open, accessible, and genuinely computational — not just visually impressive dashboards.

---

## FIELD: Proposed Solution (200–400 words)

HOLO-CITY 3.0 is an open-source, locally hosted urban digital twin platform that integrates four functional systems:

**1. Interactive 3D Digital Twin.**
A navigable Three.js city model with ~295 buildings optimised for commodity hardware via GPU instancing. Buildings are categorised by function, carry risk indicators, and are selectable with full information panels. Layer controls independently toggle roads, flood overlays, and risk beacons.

**2. Flood Simulation Laboratory.**
A configurable mathematical flood model on a 25×25 terrain grid with elevation gradients, permeability coefficients, and three-pass downhill water routing. Users set rainfall intensity (1–300 mm/hr) and duration; the system returns per-cell water depth, affected buildings, and risk levels.

**3. Graph-Based Emergency Routing.**
Dijkstra and A* algorithms on a road network where edge weights are dynamically adjusted by flood risk from simulation output. Users can toggle road closures and observe alternative routes with distance and travel time.

**4. ML Infrastructure Risk Intelligence.**
A RandomForest classifier (scikit-learn, BSD-3, locally hosted) analyses uploaded infrastructure images. It extracts a 12-dimensional feature vector (channel statistics, edge density, brightness, contrast, saturation, texture roughness, dark-pixel ratio) and classifies condition into good / fair / poor / critical with per-class probabilities. The classification feeds a transparent 4-factor composite risk score (image analysis 50%, infrastructure age 25%, type 15%, height 10%) with full factor breakdown. Every result displays model metadata and honest confidence values.

The platform requires no paid APIs and no external AI services. All inference runs locally on CPU.

---

## FIELD: Innovation / Uniqueness (100–200 words)

HOLO-CITY 3.0 is unusual in four ways:

First, the systems are genuinely integrated. Flood simulation output feeds into routing edge weights, so emergency routes change when flooding changes — the modules form one pipeline, not a collection of demos.

Second, every visual element connects to a real algorithm. The flood map shows real water-routing results. The route map shows real Dijkstra output. The risk scores show real model probabilities.

Third, the AI is explainable by design. Every risk score shows all four factor contributions, the ML model's class probabilities, and the 12 extracted image features. Users can inspect exactly why a score was generated.

Fourth, the project is technically honest. The ML model is trained on procedurally generated feature signatures, not real labelled inspection photos — and we say so in the UI, the API response, and this document. The 99.94% cross-validation accuracy is measured on that synthetic distribution, not real-world data. When the ML engine is unavailable, the mathematical fallback is explicitly labelled as non-AI.

---

## FIELD: Technology Stack (brief)

Frontend: React 18, TypeScript, Vite 6, Three.js 0.171, React Three Fiber, Tailwind CSS, Chart.js, React Router
Backend: Python 3.15, FastAPI, Pydantic v2, SQLite, Uvicorn
AI/ML: RandomForestClassifier (scikit-learn 1.9.1, BSD-3, locally hosted, CPU inference)
Auth/Security: Argon2, PyJWT, rate limiting
Algorithms: Dijkstra, A*, iterative grid water routing

---

## FIELD: AI Model Details (if the form asks)

- **Model:** RandomForestClassifier, 100 estimators, max depth 10
- **Library:** scikit-learn 1.9.1 (BSD-3-Clause, open source)
- **Hosting:** Fully local, CPU-only inference, no cloud API
- **Task:** Infrastructure condition classification (good / fair / poor / critical)
- **Input:** 12-dimensional image feature vector extracted via image processing
- **Training:** 1,600 procedurally generated, seeded samples (seed=42), 400 per class
- **Cross-validation accuracy:** 99.94% ± 0.13% (on synthetic training distribution — NOT real-world accuracy)
- **Persistence:** joblib-serialised model file included in repository
- **Verification:** live discrimination test — bright/smooth image classified "good" (68% confidence), dark/rough image classified "poor" (51% confidence)
- **Honest limitation:** training data is synthetic; performance on real out-of-distribution images is unvalidated. This is disclosed in the UI and documentation.

---

## FIELD: Target Users

- Urban planners and civil engineers conducting scenario planning or infrastructure audits
- Municipal emergency services planning routes under hazard conditions
- Smart city researchers and university students
- Disaster risk analysts and resilience consultants
- Civic technology organisations building open urban tools

---

## FIELD: Expected Impact

**Immediate:** A working, open-source platform combining ML, simulation, and graph algorithms for urban risk analysis on commodity hardware.

**Short-term (with real geographic data):** Replace synthetic terrain with SRTM/Copernicus DEM data for localised flood maps; replace the synthetic road network with OpenStreetMap data via Overpass API — both free and openly licensed.

**Medium-term:** Integration with validated hydrological models (HEC-RAS, OpenFOAM), live IoT sensor ingestion, and multi-city comparative resilience scoring.

**Long-term:** An accessible, open-source alternative to proprietary urban digital twin platforms, deployable by any municipality or research institution.

---

## FIELD: Current Development Status

Functional prototype, verified by 15/15 backend unit tests and 32/32 live API checks:

- React frontend: 9 routes, TypeScript strict, production build passes
- FastAPI backend: all endpoints verified
- **ML inference live: RandomForest condition classifier, verified through API**
- Flood simulation: tested (50 mm/hr × 3 hr = 0.495 m max depth, 9 buildings affected)
- Dijkstra routing: tested (node 1→25 = 2.66 km, 3.2 min)
- A* routing: tested; algorithm label confirmed
- Road closure rerouting: tested (4 blocked edges → alternative route)
- Building AI assessment: per-building condition + recommendations
- Authentication: JWT, argon2, rate limiting; wrong password returns 401
- 3D digital twin: ~295 buildings, iGPU-optimised (requires browser for visual verification)

All city data is synthetic and labelled as such in every interface.

---

## FIELD: GitHub Repository URL

[Add your GitHub repository URL here before submitting]

To push: cd "C:\Users\admin\Downloads\kiro ai\holo-city" then:
git remote add origin https://github.com/[username]/holo-city-3.git
git push -u origin master

The ML model file (infrastructure_rf.joblib) is committed, so the deployment environment can load it directly.

---

## FIELD: Demo URL / Video

Local demo: http://localhost:5173
Public deployment: [Add if deployed before the deadline]
Demo video: [A 2–3 minute screen recording is highly recommended]

---

## RECOMMENDED TRACK

**Open Innovation.** The project spans smart cities, disaster resilience, urban AI, and civic technology — it does not fit a single vertical track. The AI requirement (locally hosted, open-source model) is now satisfied by the scikit-learn RandomForest running locally.

---

## AI TRACK ELIGIBILITY — STATUS: SATISFIED

✅ Locally hosted AI model: RandomForest (scikit-learn, BSD-3, CPU, no cloud)
✅ Open-source: yes, BSD-3-Clause library
✅ No paid APIs, no personal API keys
✅ AI is central: infrastructure condition classification drives the composite risk pipeline
✅ Not a chatbot wrapper: real classification model with feature extraction
✅ Verified: 15/15 backend tests + 32/32 API checks + discrimination test
✅ Honest: synthetic training data limitation disclosed everywhere

The previous ONNX/Python-3.15 gap has been resolved by switching the ML engine to scikit-learn, which fully supports Python 3.15.

---

## ITEMS YOU MUST FILL IN MANUALLY

1. [ ] Team name
2. [ ] Team member name(s)
3. [ ] Institution / College / University
4. [ ] Contact email
5. [ ] GitHub repository URL (create repo and push)
6. [ ] Demo URL or video link (optional but recommended)
7. [ ] Screenshots (capture manually — see list below)

---

## SCREENSHOTS TO CAPTURE (manual browser session)

1. **Landing page** — hero with features (http://localhost:5173)
2. **3D Digital Twin** — full city view (http://localhost:5173/digital-twin)
3. **Building selected** — info panel open, AI assessment result visible
4. **Flood simulation** — after running a scenario, flood map with results
5. **Emergency routing** — calculated route highlighted on network map
6. **AI Analysis** — after uploading an image, ML condition card with probability bars
7. **Dashboard** — charts and statistics
8. **Analytics page** — risk distribution charts
