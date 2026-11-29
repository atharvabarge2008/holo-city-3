// Production: VITE_API_URL (set on Vercel) → https://holo-city-3-api.onrender.com/api
// Development: unset → '/api', handled by the Vite dev proxy to localhost:8000.
// NOTE: must be a direct `import.meta.env.VITE_API_URL` reference — Vite
// statically replaces this exact expression at build time. Casting
// import.meta to `any` defeats that transform.
const BASE: string = import.meta.env.VITE_API_URL || '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('hc_token');
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options?.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  health: () => request<{ status: string; version: string }>('/health'),

  // City
  getBuildings: () => request<{ buildings: any[]; synthetic: boolean }>('/city/buildings'),
  getBuilding: (id: number) => request<any>(`/city/buildings/${id}`),
  getRoadNetwork: () => request<{ nodes: any[]; edges: any[] }>('/city/road-network'),
  getTerrain: () => request<{ cells: any[]; grid_size: number; cell_size_m: number }>('/city/terrain'),
  getCityStats: () => request<any>('/city/stats'),

  // Simulation
  runFlood: (payload: { rainfall_mm_hr: number; duration_hr: number; scenario_name: string }) =>
    request<any>('/simulation/flood', { method: 'POST', body: JSON.stringify(payload) }),
  getScenarios: () => request<{ scenarios: any[] }>('/simulation/scenarios'),
  getPresets: () => request<{ presets: any[] }>('/simulation/presets'),

  // Routing
  calculateRoute: (payload: { start_node: number; end_node: number; algorithm: string; blocked_edges: number[] }) =>
    request<any>('/routing/calculate', { method: 'POST', body: JSON.stringify(payload) }),
  getNodes: () => request<{ nodes: any[] }>('/routing/nodes'),
  blockRoad: (edgeId: number) => request<any>(`/routing/block/${edgeId}`, { method: 'POST' }),
  unblockRoad: (edgeId: number) => request<any>(`/routing/unblock/${edgeId}`, { method: 'POST' }),

  // AI Analysis
  getAIStatus: () => request<any>('/analysis/status'),
  getRiskDistribution: () => request<any>('/analysis/risk-distribution'),
  getAnalysisHistory: () => request<any>('/analysis/history'),
  analyzeImage: (formData: FormData) =>
    request<any>('/analysis/image', { method: 'POST', body: formData }),
  analyzeBuildingById: (id: number) =>
    request<any>(`/analysis/building/${id}`),

  // Auth
  login: (username: string, password: string) =>
    request<{ access_token: string; token_type: string; expires_in: number }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
};

export default api;
