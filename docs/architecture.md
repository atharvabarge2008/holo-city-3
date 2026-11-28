# HOLO-CITY 3.0 — Technical Architecture

## Stack

### Frontend
- React 18 + TypeScript + Vite 6
- Tailwind CSS (dark graphite/navy design system)
- Three.js + React Three Fiber (3D city)
- React Leaflet (2D map overlays)
- Chart.js + react-chartjs-2 (analytics)
- React Router v6 (navigation)
- Lucide React (icons)

### Backend
- Python 3.15 + FastAPI
- Pydantic v2 (data validation)
- SQLite + raw SQL (lightweight, no ORM overhead)
- Uvicorn (ASGI server)
- Argon2-cffi (password hashing)
- Pillow + NumPy (image processing)
- ONNX Runtime (CPU AI inference)
- aiofiles (async file I/O)

### AI Engine
- Model: MobileNetV2 (ONNX, Apache-2.0, ~14 MB)
- Source: ONNX Model Zoo
- Inference: CPU-only via onnxruntime
- Pipeline: image → resize 224×224 → normalize → inference → top-5 classes → risk mapping
- Fallback: mathematical rule-based scoring when model unavailable

## Routes
| Path | Component |
|------|-----------|
| / | LandingPage |
| /dashboard | Dashboard |
| /digital-twin | DigitalTwin |
| /simulation | SimulationLab |
| /ai-analysis | AIAnalysis |
| /emergency | EmergencyRouting |
| /data | DataAnalytics |
| /about | About |
| /admin/login | AdminLogin |

## Data Model
- City: synthetic demo dataset (clearly labelled)
- Buildings: id, name, type, floors, lat, lng, risk_score
- Roads: id, from_node, to_node, length, speed, blocked
- Terrain grid: 50×50 cells, elevation, permeability
- Scenarios: flood simulations with parameter sets

## AI Pipeline
1. Upload image (max 10 MB, JPEG/PNG/WebP)
2. Backend validates file type + size
3. Preprocess: resize 224×224, normalize with ImageNet stats
4. MobileNetV2 ONNX inference → softmax → top-5 predictions
5. Map ImageNet classes to urban risk categories
6. Combine with location/infrastructure context
7. Return structured response with confidence, risk score, explanation

## Flood Simulation
- 50×50 grid cells (25m each = 1.25km × 1.25km city)
- Synthetic elevation DEM (Gaussian + noise)
- Water accumulation: rainfall × area × (1 - permeability) × duration
- Flow: iterative downhill redistribution (3 passes)
- Output: per-cell water depth, affected zones, infrastructure exposure

## Emergency Routing
- Graph: 60 nodes, ~120 edges
- Algorithm: Dijkstra with hazard-weighted edges
- Features: road closures, flood-adjusted weights, A* heuristic
- Visualization: canvas overlay or Three.js line segments
