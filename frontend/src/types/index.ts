export interface Building {
  id: number;
  name: string;
  type: string;
  floors: number;
  lat: number;
  lng: number;
  risk_score: number;
  year_built?: number;
  occupancy?: number;
  synthetic: boolean;
}

export interface RoadNode {
  id: number;
  name?: string;
  lat: number;
  lng: number;
  node_type: string;
}

export interface RoadEdge {
  id: number;
  from_node: number;
  to_node: number;
  length_m: number;
  speed_kmh: number;
  blocked: boolean;
  flood_risk: number;
  road_type: string;
}

export interface TerrainCell {
  id?: number;
  x: number;
  y: number;
  elevation_m: number;
  water_depth_m: number;
  water_depth_mm?: number;
  risk_level: 'none' | 'low' | 'medium' | 'high' | 'critical';
  land_use: string;
}

export interface FloodScenario {
  id: number;
  name: string;
  rainfall_mm_hr: number;
  duration_hr: number;
  created_at: string;
  affected_buildings: number;
  max_depth_m: number;
}

export interface FloodSimResult {
  synthetic: boolean;
  disclaimer: string;
  parameters: { rainfall_mm_hr: number; duration_hr: number; total_rainfall_mm: number };
  grid: TerrainCell[];
  summary: {
    max_water_depth_m: number;
    affected_cells: number;
    total_cells: number;
    affected_percent: number;
    affected_buildings: number;
  };
  affected_buildings: Array<{ id: number; name: string; type: string; water_depth_m: number }>;
}

export interface RouteResult {
  reachable: boolean;
  algorithm?: string;
  start_node?: number;
  end_node?: number;
  path_nodes: number[];
  path_coords: Array<{ node_id: number; lat: number; lng: number; name: string }>;
  path_edges: number[];
  total_distance_m?: number;
  total_distance_km?: number;
  estimated_travel_time_s?: number;
  estimated_travel_time_min?: number;
  message?: string;
}

export interface AIAnalysisResult {
  composite_risk_score: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  risk_color: string;
  factors: Array<{
    name: string;
    weight: number;
    value: number;
    contribution: number;
    note: string;
  }>;
  ai_analysis: {
    mode: string;
    model: string;
    top_predictions: Array<{ label: string; confidence: number }>;
    primary_detection: string;
    primary_confidence: number;
    risk_category: string;
    risk_score: number;
    is_real_ml?: boolean;
    condition?: string;
    condition_confidence?: number;
    class_probabilities?: Record<string, number>;
    extracted_features?: Record<string, number>;
    pixel_stats?: Record<string, number>;
    disclaimer?: string;
  };
  location: { lat: number; lng: number };
  recommendations: string[];
}

export interface CityStats {
  total_buildings: number;
  high_risk_buildings: number;
  road_segments: number;
  blocked_roads: number;
  ai_analyses: number;
  latest_simulation: FloodScenario | null;
  system_status: string;
  synthetic_data_note: string;
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
