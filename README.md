# HOLO-CITY 3.0 — Intelligent Urban Digital Twin

> Predict Urban Risks. Simulate Possible Futures. Build Resilient Cities.

**Unstop AI Vibeathon 2026 · Open Innovation Track**

---

## Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.10–3.13 (see AI note below)

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env and set a secure ADMIN_PASSWORD
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:5173**  
Backend API at **http://localhost:8000/api/docs**

---

## Configuration

Copy `backend/.env.example` to `backend/.env`:

```
ADMIN_PASSWORD=your_secure_password_here
SECRET_KEY=64_random_characters_here
```

**Never commit `.env` to Git.**

---

## AI Engine

The AI engine uses **MobileNetV2** (ONNX, Apache-2.0) for urban infrastructure image analysis.

**ONNX Runtime requires Python ≤3.13.** On Python 3.15, the system automatically uses a mathematical fallback engine that analyzes pixel statistics. The fallback is clearly identified in all outputs and is not represented as AI inference.

To enable full ONNX inference: use Python 3.11 or 3.12.

```bash
# Download model (run from backend directory)
python ml_models/download_model.py
```

---

## Features

| Feature | Status |
|---------|--------|
| Interactive 3D city | ✅ Three.js / React Three Fiber |
| Building selection & info | ✅ Click any building |
| Flood simulation | ✅ 25×25 grid, rainfall + duration |
| Emergency routing | ✅ Dijkstra + A*, road closures |
| AI image analysis | ✅ Math fallback (ONNX on Python ≤3.13) |
| Risk scoring & explanation | ✅ 4-factor transparent breakdown |
| Analytics & charts | ✅ Chart.js with synthetic data |
| Admin authentication | ✅ JWT + argon2 rate-limited |
| Responsive layout | ✅ Mobile, tablet, desktop |
| Production build | ✅ Vite, TypeScript strict |

---

## Routes

| Path | Description |
|------|-------------|
| `/` | Landing page |
| `/dashboard` | Urban intelligence dashboard |
| `/digital-twin` | Interactive 3D city |
| `/simulation` | Flood simulation laboratory |
| `/ai-analysis` | AI risk intelligence |
| `/emergency` | Emergency routing |
| `/data` | Data & analytics |
| `/about` | Project information |
| `/admin/login` | Protected admin login |

---

## Data Disclaimer

All city data (buildings, roads, terrain) is **entirely synthetic** and procedurally generated. This platform does not represent any real city, use live sensor feeds, or make real-world predictions. It is a research prototype for demonstration purposes only.

---

## License

Application code: MIT  
MobileNetV2 model: Apache-2.0 (ONNX Model Zoo)  
See `about` page for full dependency license list.
