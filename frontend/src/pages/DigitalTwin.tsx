import { useState } from 'react';
import { useApi } from '@/hooks/useApi';
import api from '@/lib/api';
import CityScene from '@/components/city3d/CityScene';
import { PageLoader } from '@/components/ui/LoadingSpinner';
import RiskBadge from '@/components/ui/RiskBadge';
import { Building } from '@/types';
import { riskLabel, buildingTypeIcon } from '@/lib/utils';
import { Eye, EyeOff, X, Info, Layers2, ChevronLeft, ChevronRight, BrainCircuit } from 'lucide-react';

// ─── Layer toggle button ──────────────────────────────────────────────────────
function LayerBtn({
  label, active, onClick,
}: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
        active
          ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
          : 'bg-graphite-800/60 border-white/8 text-gray-500 hover:text-gray-200 hover:border-white/15'
      }`}
    >
      {active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
      {label}
    </button>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function DigitalTwin() {
  const { data: buildingsData, loading: bLoad } = useApi(() => api.getBuildings(), []);
  const { data: roadNet, loading: rLoad } = useApi(() => api.getRoadNetwork(), []);

  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [showLabels, setShowLabels] = useState(false);
  const [showFlood, setShowFlood] = useState(false);
  const [showRoads, setShowRoads] = useState(true);
  const [showBuildings, setShowBuildings] = useState(true);
  const [floodData, setFloodData] = useState<any[]>([]);
  const [simRunning, setSimRunning] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [buildingAssessment, setBuildingAssessment] = useState<any>(null);
  const [assessLoading, setAssessLoading] = useState(false);

  if (bLoad || rLoad) return <PageLoader label="Loading 3D city..." />;

  const buildings = buildingsData?.buildings || [];
  const nodes = roadNet?.nodes || [];
  const edges = roadNet?.edges || [];

  const runQuickFlood = async () => {
    setSimRunning(true);
    try {
      const result = await api.runFlood({ rainfall_mm_hr: 80, duration_hr: 4, scenario_name: 'Quick Preview' });
      setFloodData(result.grid || []);
      setShowFlood(true);
    } catch (e) {
      console.error(e);
    } finally {
      setSimRunning(false);
    }
  };

  const clearFlood = () => {
    setFloodData([]);
    setShowFlood(false);
  };

  const runBuildingAssessment = async (id: number) => {
    setAssessLoading(true);
    try {
      const r = await api.analyzeBuildingById(id);
      setBuildingAssessment(r);
    } catch (e) {
      console.error(e);
      setBuildingAssessment(null);
    } finally {
      setAssessLoading(false);
    }
  };

  return (
    /*
     * Full-screen layout: navbar (3.5rem) + controls bar (2.75rem) = ~6.25rem
     * Use fixed heights so the canvas always gets a real pixel size.
     */
    <div
      className="flex flex-col"
      style={{ height: '100vh', paddingTop: '3.5rem' /* navbar height */ }}
    >
      {/* ── Controls bar ── */}
      <div
        className="shrink-0 border-b border-white/5 bg-graphite-900/95 backdrop-blur-sm"
        style={{ height: '2.75rem' }}
      >
        <div className="h-full px-4 flex items-center justify-between gap-3">
          {/* Left: layer toggles */}
          <div className="flex items-center gap-1.5">
            <Layers2 className="w-3.5 h-3.5 text-gray-600 mr-1" />
            <LayerBtn label="Buildings" active={showBuildings} onClick={() => setShowBuildings(v => !v)} />
            <LayerBtn label="Roads" active={showRoads} onClick={() => setShowRoads(v => !v)} />
            <LayerBtn label="Labels" active={showLabels} onClick={() => setShowLabels(v => !v)} />
            <LayerBtn label="Flood" active={showFlood} onClick={() => setShowFlood(v => !v)} />
          </div>
          {/* Right: actions */}
          <div className="flex items-center gap-2">
            {showFlood && floodData.length > 0 && (
              <button onClick={clearFlood} className="text-xs text-red-400 hover:text-red-300 transition-colors px-2 py-1">
                Clear Flood
              </button>
            )}
            <button
              onClick={runQuickFlood}
              disabled={simRunning}
              className="btn-secondary text-xs py-1 px-3"
            >
              {simRunning ? (
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin inline-block" />
                  Running…
                </span>
              ) : '⚡ Preview Flood'}
            </button>
            <span className="text-xs text-gray-700 hidden lg:block">
              Drag · Scroll · Shift+drag to pan
            </span>
          </div>
        </div>
      </div>

      {/* ── Main area: canvas + sidebar ── */}
      <div className="flex-1 flex overflow-hidden" style={{ minHeight: 0 }}>

        {/* ── 3D Canvas — takes all remaining space ── */}
        <div className="flex-1 relative" style={{ minWidth: 0 }}>
          <CityScene
            buildings={buildings}
            roadNodes={nodes}
            roadEdges={edges}
            floodData={showFlood ? floodData : []}
            selectedBuilding={selectedBuilding}
            onSelectBuilding={setSelectedBuilding}
            showLabels={showLabels}
            showFlood={showFlood}
            showRoads={showRoads}
            showBuildings={showBuildings}
          />

          {/* ── Legend overlay ── */}
          <div
            className="absolute bottom-12 left-4 pointer-events-none"
            style={{
              background: 'rgba(5,10,24,0.82)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 10,
              padding: '10px 12px',
              backdropFilter: 'blur(6px)',
            }}
          >
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">
              Risk Level
            </div>
            {[
              { color: '#10b981', label: 'Low  < 35%' },
              { color: '#f59e0b', label: 'Medium  35–55%' },
              { color: '#ef4444', label: 'High  55–75%' },
              { color: '#dc2626', label: 'Critical  > 75%' },
              { color: '#1a5fbd', label: 'Flood water' },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2 mt-1">
                <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <span className="text-xs text-gray-400">{label}</span>
              </div>
            ))}
          </div>

          {/* ── Synthetic data notice ── */}
          <div
            className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none"
            style={{
              background: 'rgba(5,10,24,0.75)',
              border: '1px solid rgba(251,191,36,0.2)',
              borderRadius: 6,
              padding: '3px 10px',
              fontSize: 10,
              color: 'rgba(251,191,36,0.6)',
              letterSpacing: '0.04em',
              backdropFilter: 'blur(4px)',
            }}
          >
            SYNTHETIC DEMONSTRATION DATA — Not a real city
          </div>

          {/* ── Sidebar toggle tab ── */}
          <button
            onClick={() => setSidebarOpen(v => !v)}
            className="absolute top-1/2 -translate-y-1/2 right-0 z-20 flex items-center justify-center w-5 h-14 bg-graphite-800/90 border border-white/8 rounded-l-lg text-gray-500 hover:text-cyan-400 transition-colors"
            title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
          >
            {sidebarOpen ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
          </button>
        </div>

        {/* ── Sidebar ── */}
        <div
          className="shrink-0 border-l border-white/5 bg-graphite-900/95 backdrop-blur-sm flex flex-col overflow-hidden transition-all duration-200"
          style={{ width: sidebarOpen ? 220 : 0, minWidth: 0 }}
        >
          <div className="p-3 border-b border-white/5 shrink-0">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
              Infrastructure ({buildings.length})
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {buildings.map(b => (
              <button
                key={b.id}
                onClick={() => {
                  setSelectedBuilding(prev => prev?.id === b.id ? null : b);
                  setBuildingAssessment(null);
                }}
                className={`w-full flex items-center gap-2 px-3 py-2.5 text-left border-b border-white/[0.03] transition-colors ${
                  selectedBuilding?.id === b.id
                    ? 'bg-cyan-500/10 border-l-2 border-l-cyan-500'
                    : 'hover:bg-white/4'
                }`}
              >
                <span className="text-sm shrink-0">{buildingTypeIcon(b.type)}</span>
                <span className="text-xs text-gray-300 truncate flex-1 min-w-0">{b.name}</span>
                <div
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: b.risk_score > 0.5 ? '#ef4444' : b.risk_score > 0.3 ? '#f59e0b' : '#10b981' }}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Building info panel (floating, not in sidebar) ── */}
      {selectedBuilding && (
        <div
          className="fixed z-30 glass-panel p-4 w-72 shadow-glass"
          style={{ bottom: '5rem', right: sidebarOpen ? '236px' : '12px', transition: 'right 0.2s' }}
        >
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xl shrink-0">{buildingTypeIcon(selectedBuilding.type)}</span>
              <div className="min-w-0">
                <div className="font-semibold text-white text-sm truncate">{selectedBuilding.name}</div>
                <div className="text-xs text-gray-500 capitalize">{selectedBuilding.type}</div>
              </div>
            </div>
            <button
              onClick={() => setSelectedBuilding(null)}
              className="text-gray-600 hover:text-white transition-colors ml-2 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5 text-xs">
            {[
              ['Floors', selectedBuilding.floors],
              ['Year Built', selectedBuilding.year_built ?? 'Unknown'],
              ['Occupancy', selectedBuilding.occupancy ? `~${selectedBuilding.occupancy.toLocaleString()} people` : 'Unknown'],
              ['Location', `${selectedBuilding.lat.toFixed(4)}, ${selectedBuilding.lng.toFixed(4)}`],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex justify-between gap-2">
                <span className="text-gray-500 shrink-0">{label}</span>
                <span className="text-gray-200 text-right">{String(value)}</span>
              </div>
            ))}
            <div className="flex justify-between items-center pt-1.5 mt-1 border-t border-white/5">
              <span className="text-gray-500">Risk Score</span>
              <RiskBadge
                level={riskLabel(selectedBuilding.risk_score)}
                score={selectedBuilding.risk_score}
              />
            </div>

            {/* AI Assessment button */}
            <button
              onClick={() => runBuildingAssessment(selectedBuilding.id)}
              disabled={assessLoading}
              className="w-full mt-2.5 flex items-center justify-center gap-1.5 text-xs bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 font-medium py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              {assessLoading ? 'Analyzing…' : 'Run AI Condition Assessment'}
            </button>

            {/* Assessment result */}
            {buildingAssessment && buildingAssessment.building_id === selectedBuilding.id && (
              <div className="mt-2 bg-graphite-800/60 border border-cyan-500/20 rounded-lg p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 text-xs">AI Assessment</span>
                  <span className={`text-sm font-bold ${
                    buildingAssessment.condition_assessment === 'critical' ? 'text-red-400' :
                    buildingAssessment.condition_assessment === 'poor' ? 'text-orange-400' :
                    buildingAssessment.condition_assessment === 'fair' ? 'text-amber-400' :
                    'text-emerald-400'
                  }`}>
                    {buildingAssessment.condition_assessment?.toUpperCase()}
                  </span>
                </div>
                {buildingAssessment.recommendations?.slice(0, 2).map((rec: string, i: number) => (
                  <div key={i} className="text-xs text-gray-400 flex gap-1.5">
                    <span className="text-cyan-400 shrink-0">›</span>{rec}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center gap-1 text-xs text-amber-400/60">
            <Info className="w-3 h-3 shrink-0" />
            Synthetic demonstration data
          </div>
        </div>
      )}
    </div>
  );
}
