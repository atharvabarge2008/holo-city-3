"""
HOLO-CITY 3.0 — Backend API Server
FastAPI + SQLite + ONNX (optional)
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import logging
import os

from app.core.config import settings
from app.core.database import init_db
from app.api import auth, city, simulation, routing, analysis

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("holo-city")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("HOLO-CITY 3.0 starting up...")
    # Ensure upload dir exists
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    # Initialize database and seed demo data
    init_db()
    logger.info("Database initialized with synthetic demo data")
    # Initialize ML model (train if needed)
    try:
        from app.services.ml_service import init_ml_model
        ok = init_ml_model()
        if ok:
            logger.info("ML model (RandomForest) loaded and ready for inference")
        else:
            logger.warning("ML model unavailable — mathematical fallback will be used")
    except Exception as e:
        logger.error(f"ML model init failed: {e}")
    yield
    logger.info("HOLO-CITY 3.0 shutting down")


app = FastAPI(
    title="HOLO-CITY 3.0 API",
    description="Intelligent Urban Digital Twin — Unstop AI Vibeathon 2026",
    version="3.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix="/api")
app.include_router(city.router, prefix="/api")
app.include_router(simulation.router, prefix="/api")
app.include_router(routing.router, prefix="/api")
app.include_router(analysis.router, prefix="/api")


@app.get("/api/health")
async def health():
    return {
        "status": "operational",
        "version": settings.APP_VERSION,
        "app": settings.APP_NAME,
        "note": "Research prototype — synthetic data only",
    }


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Unhandled error: {exc}")
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})
