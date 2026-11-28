import { useState } from 'react';
import { AlertTriangle, Play, RotateCcw, Droplets, Clock, TrendingUp, Building2 } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import api from '@/lib/api';
import { PageLoader } from '@/components/ui/LoadingSpinner';
import { FloodSimResult } from '@/types';
import { floodRiskColor } from '@/lib/utils';

const GRID_SIZE = 25;

export default function SimulationLab() {
  const { data: presets } = useApi(() => api.getPresets(), []);
  const { data: scenarios, refetch: refetchScenarios } = useApi(() => api.getScenarios(), []);

  const [rainfall, setRainfall] = useState(50);
  const [duration, setDuration] = useState(3);
  const [scenarioName, setScenarioName] = useState('Custom Scenario');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<FloodSimResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const r = await api.runFlood({ rainfall_mm_hr: rainfall, duration_hr: duration, scenario_name: scenarioName });
      setResult(r);
      refetchScenarios();
    } catch (e: any) {
      setError(e.message || 'Simulation failed');
    } finally {
      setRunning(false);
    }
  };

  const applyPreset = (p: any) => {
    setRainfall(p.rainfall_mm_hr);
    setDuration(p.duration_hr);
    setScenarioName(p.name);
  };

  const reset = () => { setResult(null); setError(null); };

  return (
    <div className="min-h-screen pt-14">
      <div className="border-b border-white/5 bg-graphite-900/80">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-white">Flood Simulation Laboratory</h1>
            <p className="text-sm text-gray-500 mt-0.5">Mathematical model on synthetic 25×25 terrain grid</p>
          </div>
          <div className="synthetic-badge">
            <AlertTriangle className="w-3 h-3" />
            Synthetic Model
          </div>
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Controls */}
          <div className="space-y-4">
            {/* Presets */}
            {presets?.presets && (
              <div className="glass-panel p-4">
                <div className="section-title mb-3">Quick Presets</div>
                <div className="grid grid-cols-2 gap-2">
                  {presets.presets.map((p: any) => (
                    <button
                      key={p.name}
                      onClick={() => applyPreset(p)}
                      className="text-left p-2.5 bg-graphite-700/40 hover:bg-graphite-700 rounded-lg border border-white/5 transition-colors"
                    >
                      <div className="text-xs font-medium text-white">{p.name}</div>
                      <div className="text-xs text-gray-500 mt-0.5">{p.description}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Parameters */}
            <div className="glass-panel p-4 space-y-4">
              <div className="section-title">Parameters</div>

              <div>
                <label className="text-xs text-gray-400 flex justify-between mb-2">
                  <span>Rainfall Intensity</span>
                  <span className="text-cyan-400 font-mono">{rainfall} mm/hr</span>
                </label>
                <input
                  type="range" min={1} max={300} step={1} value={rainfall}
                  onChange={e => setRainfall(+e.target.value)}
                  className="w-full accent-cyan-400"
                />
                <div className="flex justify-between text-xs text-gray-600 mt-1">
                  <span>Light (1)</span><span>Heavy (100)</span><span>Extreme (300)</span>
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-400 flex justify-between mb-2">
                  <span>Duration</span>
                  <span className="text-cyan-400 font-mono">{duration} hrs</span>
                </label>
                <input
                  type="range" min={0.5} max={24} step={0.5} value={duration}
                  onChange={e => setDuration(+e.target.value)}
                  className="w-full accent-cyan-400"
                />
                <div className="flex justify-between text-xs text-gray-600 mt-1">
                  <span>0.5hr</span><span>12hr</span><span>24hr</span>
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-400 mb-1 block">Scenario Name</label>
                <input
                  type="text" value={scenarioName}
                  onChange={e => setScenarioName(e.target.value)}
                  className="w-full bg-graphite-700 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50"
                />
              </div>

              <div className="pt-2 space-y-2">
                <div className="text-xs text-gray-500 bg-graphite-700/40 rounded-lg p-2">
                  Total rainfall: <span className="text-cyan-400 font-mono">{(rainfall * duration).toFixed(0)} mm</span>
                </div>
                <button onClick={run} disabled={running} className="w-full btn-primary flex items-center justify-center gap-2">
                  <Play className="w-4 h-4" />
                  {running ? 'Simulating...' : 'Run Simulation'}
                </button>
                {result && (
                  <button onClick={reset} className="w-full btn-secondary flex items-center justify-center gap-2">
                    <RotateCcw className="w-4 h-4" /> Reset
                  </button>
                )}
              </div>
            </div>

            {/* Scenario history */}
            {(scenarios?.scenarios?.length ?? 0) > 0 && (
              <div className="glass-panel p-4">
                <div className="section-title mb-3">Recent Scenarios</div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {scenarios!.scenarios.slice(0, 8).map((s: any) => (
                    <div key={s.id} className="flex items-center justify-between text-xs">
                      <div>
                        <div className="text-gray-300">{s.name}</div>
                        <div className="text-gray-600">{s.rainfall_mm_hr}mm/hr · {s.duration_hr}hr</div>
                      </div>
                      <div className="text-right">
                        <div className="text-amber-400">{s.max_depth_m}m</div>
                        <div className="text-gray-600">{s.affected_buildings} bldgs</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Results */}
          <div className="lg:col-span-2 space-y-4">
            {error && (
              <div className="glass-panel p-4 border-red-500/20 text-red-400 text-sm">
                Error: {error}
              </div>
            )}

            {!result && !running && (
              <div className="glass-panel p-12 flex flex-col items-center justify-center text-center min-h-64">
                <Droplets className="w-12 h-12 text-blue-400/40 mb-4" />
                <div className="text-gray-500 text-sm">Configure parameters and run a simulation to see results</div>
              </div>
            )}

            {running && (
              <div className="glass-panel p-12 flex flex-col items-center justify-center min-h-64">
                <div className="w-10 h-10 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin mb-4" />
                <div className="text-sm text-blue-400">Running flood simulation...</div>
              </div>
            )}

            {result && !running && (
              <>
                {/* Summary stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { icon: Droplets, label: 'Max Depth', value: `${result.summary.max_water_depth_m}m`, accent: 'text-blue-400' },
                    { icon: TrendingUp, label: 'Affected Cells', value: `${result.summary.affected_percent}%`, accent: 'text-amber-400' },
                    { icon: Building2, label: 'Affected Buildings', value: result.summary.affected_buildings, accent: 'text-red-400' },
                    { icon: Clock, label: 'Total Rainfall', value: `${result.parameters.total_rainfall_mm}mm`, accent: 'text-cyan-400' },
                  ].map(({ icon: Icon, label, value, accent }) => (
                    <div key={label} className="glass-panel p-3">
                      <div className="section-title mb-1">{label}</div>
                      <div className={`text-xl font-semibold ${accent}`}>{value}</div>
                    </div>
                  ))}
                </div>

                {/* Grid visualization */}
                <div className="glass-panel p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="section-title">Flood Map (25×25 grid · 50m cells)</div>
                    <div className="synthetic-badge">
                      <AlertTriangle className="w-3 h-3" />
                      Synthetic terrain
                    </div>
                  </div>
                  <div
                    className="w-full overflow-hidden rounded-lg"
                    style={{ aspectRatio: '1/1', maxHeight: 400 }}
                  >
                    <svg viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`} className="w-full h-full" style={{ imageRendering: 'pixelated' }}>
                      {result.grid.map(cell => (
                        <rect
                          key={`${cell.x}-${cell.y}`}
                          x={cell.x}
                          y={cell.y}
                          width={1.05}
                          height={1.05}
                          fill={
                            cell.water_depth_m > 0.5 ? '#dc2626' :
                            cell.water_depth_m > 0.2 ? '#ef4444' :
                            cell.water_depth_m > 0.05 ? '#3b82f6' :
                            cell.water_depth_m > 0.01 ? '#60a5fa' :
                            cell.land_use === 'park' ? '#0f2a1a' :
                            cell.land_use === 'suburban' ? '#1a2535' :
                            '#0d1520'
                          }
                          fillOpacity={cell.water_depth_m > 0 ? Math.min(1, 0.3 + cell.water_depth_m * 2) : 0.9}
                        />
                      ))}
                    </svg>
                  </div>
                  {/* Legend */}
                  <div className="flex flex-wrap gap-3 mt-3 text-xs">
                    {[
                      { color: '#60a5fa', label: '< 50mm' },
                      { color: '#3b82f6', label: '50-200mm' },
                      { color: '#ef4444', label: '200-500mm' },
                      { color: '#dc2626', label: '> 500mm' },
                      { color: '#0f2a1a', label: 'Park' },
                    ].map(({ color, label }) => (
                      <div key={label} className="flex items-center gap-1.5">
                        <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} />
                        <span className="text-gray-500">{label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Affected buildings */}
                {result.affected_buildings.length > 0 && (
                  <div className="glass-panel p-4">
                    <div className="section-title mb-3">Affected Infrastructure ({result.affected_buildings.length})</div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-gray-500 border-b border-white/5">
                            <th className="text-left pb-2">Building</th>
                            <th className="text-left pb-2">Type</th>
                            <th className="text-right pb-2">Water Depth</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.affected_buildings.map(b => (
                            <tr key={b.id} className="border-b border-white/[0.03]">
                              <td className="py-2 text-gray-200">{b.name}</td>
                              <td className="py-2 text-gray-500 capitalize">{b.type}</td>
                              <td className="py-2 text-right font-mono text-blue-400">{(b.water_depth_m * 1000).toFixed(0)}mm</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Disclaimer */}
                <div className="text-xs text-gray-600 bg-graphite-800/40 rounded-lg p-3">
                  ⚠️ {result.disclaimer}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
