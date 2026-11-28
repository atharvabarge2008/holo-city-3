from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Any
from datetime import datetime


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=64)
    password: str = Field(..., min_length=1, max_length=256)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class BuildingOut(BaseModel):
    id: int
    name: str
    type: str
    floors: int
    lat: float
    lng: float
    risk_score: float
    year_built: Optional[int]
    occupancy: Optional[int]
    synthetic: bool = True


class RoadNodeOut(BaseModel):
    id: int
    name: Optional[str]
    lat: float
    lng: float
    node_type: str


class RoadEdgeOut(BaseModel):
    id: int
    from_node: int
    to_node: int
    length_m: float
    speed_kmh: float
    blocked: bool
    flood_risk: float
    road_type: str


class FloodSimRequest(BaseModel):
    rainfall_mm_hr: float = Field(..., ge=1.0, le=300.0, description="Rainfall intensity mm/hr")
    duration_hr: float = Field(..., ge=0.1, le=72.0, description="Duration in hours")
    scenario_name: str = Field(default="Custom Scenario", max_length=128)


class RouteRequest(BaseModel):
    start_node: int = Field(..., ge=1)
    end_node: int = Field(..., ge=1)
    algorithm: str = Field(default="dijkstra", pattern="^(dijkstra|astar)$")
    blocked_edges: List[int] = Field(default_factory=list)


class AnalysisRequest(BaseModel):
    location_lat: float = Field(default=51.505, ge=-90, le=90)
    location_lng: float = Field(default=-0.09, ge=-180, le=180)
    infrastructure_type: str = Field(default="general")
    building_age: int = Field(default=0, ge=0, le=2026)
    floors: int = Field(default=1, ge=1, le=200)


class DashboardStats(BaseModel):
    total_buildings: int
    high_risk_buildings: int
    road_segments: int
    blocked_roads: int
    latest_simulation: Optional[dict]
    ai_analyses: int
    system_status: str
    synthetic_data_note: str
