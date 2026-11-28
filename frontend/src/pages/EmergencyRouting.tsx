import { useState } from 'react';
import { Navigation, AlertTriangle, CheckCircle, XCircle, Lock, Unlock, Route } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import api from '@/lib/api';
import { RouteResult } from '@/types';
import { formatDistance, formatDuration } from '@/lib/utils';

export default function EmergencyRouting() {
  const { data: nodesData } = useApi(() => api.getNodes(), []);
  const { data: netData, refetch: refetchNet } = useApi(() => api.getRoadNetwork(), []);

  const [startNode, setStartNode] = useState(1);
  const [endNode, setEndNode] = useState(25);
  const [algorithm, setAlgorithm] = useState<'dijkstra' | 'astar'>('dijkstra');
  const [blockedEdges, setBlockedEdges] = useState<number[]>([]);
  const [calculating, setCalculating] = useState(false);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const nodes = nodesData?.nodes || [];
  const edges = netData?.edges || [];

  const calculate = async () => {
    setCalculating(true);
    setError(null);
    try {
      const r = await api.calculateRoute({
        start_node: startNode,
        end_node: endNode,
        algorithm,
        blocked_edges: blockedEdges,
      });
      setRoute(r);
    } catch (e: any) {
      setError(e.message || 'Route calculation failed');
    } finally {
      setCalculating(false);
    }
  };

  const toggleEdge = async (edgeId: number, currentlyBlocked: boolean) => {
    try {
      if (currentlyBlocked) {
        await api.unblockRoad(edgeId);
        setBlockedEdges(prev => prev.filter(id => id !== edgeId));
      } else {
        await api.blockRoad(edgeId);
        setBlockedEdges(prev => [...prev, edgeId]);
      }
      refetchNet();
    } catch (e) {
      console.error(e);
    }
  };

  // Grid visualization of route
  const routeNodeSet = new Set(route?.path_nodes || []);
  const GRID = 5;

  return (
    <div className="min-h-screen pt-14">
      <div className="border-b border-white/5 bg-graphite-900/80">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-4">
          <h1 className="text-lg font-semibold text-white">Emergency Routing</h1>
          <p className="text-sm text-gray-500 mt-0.5">Graph-based pathfinding on synthetic road network</p>
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Config panel */}
          <div className="space-y-4">
            <div className="glass-panel p-4 space-y-4">
              <div className="section-title">Route Parameters</div>

              <div>
                <label className="text-xs text-gray-400 mb-1 block">Start Node</label>
                <select
                  value={startNode} onChange={e => setStartNode(+e.target.value)}
                  className="w-full bg-graphite-700 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                >
                  {nodes.map((n: any) => (
                    <option key={n.id} value={n.id}>{n.name || `Node ${n.id}`}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-400 mb-1 block">End Node</label>
                <select
                  value={endNode} onChange={e => setEndNode(+e.target.value)}
                  className="w-full bg-graphite-700 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                >
                  {nodes.map((n: any) => (
                    <option key={n.id} value={n.id}>{n.name || `Node ${n.id}`}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-400 mb-2 block">Algorithm</label>
                <div className="flex gap-2">
                  {(['dijkstra', 'astar'] as const).map(algo => (
                    <button
                      key={algo}
                      onClick={() => setAlgorithm(algo)}
                      className={`flex-1 py-2 text-xs rounded-lg border transition-colors ${
                        algorithm === algo
                          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                          : 'bg-graphite-700/40 border-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      {algo === 'dijkstra' ? 'Dijkstra' : 'A*'}
                    </button>
                  ))}
                </div>
                <div className="text-xs text-gray-600 mt-1">
                  {algorithm === 'dijkstra' ? 'Optimal shortest path' : 'Heuristic-guided, faster on large graphs'}
                </div>
              </div>

              {blockedEdges.length > 0 && (
                <div className="text-xs text-amber-400 bg-amber-400/10 border border-amber-400/20 rounded-lg p-2">
                  {blockedEdges.length} road(s) manually blocked. Route will avoid these segments.
                </div>
              )}

              <button
                onClick={calculate} disabled={calculating || startNode === endNode}
                className="w-full btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {calculating ? (
                  <><div className="w-4 h-4 border-2 border-graphite-900/50 border-t-graphite-900 rounded-full animate-spin" /> Calculating...</>
                ) : (
                  <><Navigation className="w-4 h-4" /> Calculate Route</>
                )}
              </button>
            </div>

            {/* Route result summary */}
            {route && (
              <div className="glass-panel p-4">
                <div className="section-title mb-3">Route Result</div>
                {route.reachable ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-emerald-400">
                      <CheckCircle className="w-4 h-4" />
                      <span className="text-sm font-medium">Route found</span>
                    </div>
                    {[
                      { label: 'Algorithm', value: route.algorithm },
                      { label: 'Distance', value: formatDistance(route.total_distance_m || 0) },
                      { label: 'Travel Time', value: formatDuration(route.estimated_travel_time_s || 0) },
                      { label: 'Nodes', value: route.path_nodes.length },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex justify-between text-xs">
                        <span className="text-gray-500">{label}</span>
                        <span className="text-cyan-400 font-mono">{value}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-start gap-2 text-red-400">
                    <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span className="text-sm">{route.message || 'No route found'}</span>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="glass-panel p-3 border-red-500/20 text-red-400 text-sm flex gap-2">
                <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* Road network visualization */}
          <div className="lg:col-span-2 space-y-4">
            {/* Grid map */}
            <div className="glass-panel p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="section-title">Road Network (5×5 node grid)</div>
                <div className="synthetic-badge">
                  <AlertTriangle className="w-3 h-3" />
                  Synthetic
                </div>
              </div>
              <div className="bg-graphite-900 rounded-xl p-4" style={{ aspectRatio: '1/1', maxHeight: 400 }}>
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  {/* Draw edges */}
                  {edges.map((e: any) => {
                    const fn = nodes.find((n: any) => n.id === e.from_node);
                    const tn = nodes.find((n: any) => n.id === e.to_node);
                    if (!fn || !tn) return null;
                    // Map node IDs to grid positions
                    const nf = fn.id - 1;
                    const nt = tn.id - 1;
                    const fx = (nf % 5) * 20 + 10;
                    const fy = Math.floor(nf / 5) * 20 + 10;
                    const tx = (nt % 5) * 20 + 10;
                    const ty = Math.floor(nt / 5) * 20 + 10;

                    const isOnRoute = route?.path_edges?.includes(e.id);
                    const isBlocked = e.blocked || blockedEdges.includes(e.id);

                    return (
                      <line
                        key={e.id}
                        x1={fx} y1={fy} x2={tx} y2={ty}
                        stroke={isBlocked ? '#dc2626' : isOnRoute ? '#22d3ee' : '#1e2535'}
                        strokeWidth={isOnRoute ? 2.5 : isBlocked ? 1.5 : 1}
                        strokeDasharray={isBlocked ? '2,2' : 'none'}
                        style={{ cursor: 'pointer' }}
                        onClick={() => toggleEdge(e.id, isBlocked || blockedEdges.includes(e.id))}
                      />
                    );
                  })}
                  {/* Draw nodes */}
                  {nodes.map((n: any) => {
                    const idx = n.id - 1;
                    const cx = (idx % 5) * 20 + 10;
                    const cy = Math.floor(idx / 5) * 20 + 10;
                    const isStart = n.id === startNode;
                    const isEnd = n.id === endNode;
                    const onRoute = routeNodeSet.has(n.id);
                    return (
                      <g key={n.id}>
                        <circle
                          cx={cx} cy={cy} r={3.5}
                          fill={isStart ? '#10b981' : isEnd ? '#ef4444' : onRoute ? '#22d3ee' : '#2d3748'}
                          stroke={isStart || isEnd ? '#fff' : onRoute ? '#22d3ee' : '#1e2535'}
                          strokeWidth={1}
                        />
                        <text x={cx} y={cy - 5} textAnchor="middle" fontSize={3} fill="#6b7280">
                          {n.id}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-emerald-500" /> Start</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500" /> End</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-cyan-400" /> Route path</div>
                <div className="flex items-center gap-1.5"><div className="w-5 h-0.5 bg-red-500" style={{ borderTop: '2px dashed #dc2626' }} /> Blocked</div>
                <span className="text-gray-600">Click an edge to toggle road closure</span>
              </div>
            </div>

            {/* Road closure controls */}
            <div className="glass-panel p-4">
              <div className="section-title mb-3">Road Segments ({edges.length} total · {blockedEdges.length} blocked)</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                {edges.slice(0, 24).map((e: any) => {
                  const isBlocked = e.blocked || blockedEdges.includes(e.id);
                  return (
                    <button
                      key={e.id}
                      onClick={() => toggleEdge(e.id, isBlocked)}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs transition-colors ${
                        isBlocked
                          ? 'bg-red-500/10 border-red-500/30 text-red-400'
                          : 'bg-graphite-700/40 border-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      {isBlocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      Edge {e.id} ({e.road_type})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Path detail */}
            {route?.reachable && route.path_coords.length > 0 && (
              <div className="glass-panel p-4">
                <div className="section-title mb-3">Path Detail</div>
                <div className="flex flex-wrap gap-1.5">
                  {route.path_coords.map((c, i) => (
                    <div key={c.node_id} className="flex items-center gap-1">
                      <span className="text-xs bg-graphite-700 px-2 py-1 rounded text-gray-300 font-mono">
                        {c.name || `N${c.node_id}`}
                      </span>
                      {i < route.path_coords.length - 1 && (
                        <span className="text-gray-600 text-xs">→</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
