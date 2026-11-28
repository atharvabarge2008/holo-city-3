import { useState, Suspense } from 'react';
import { useApi } from '@/hooks/useApi';
import api from '@/lib/api';
import CityScene from '@/components/city3d/CityScene';
import { PageLoader } from '@/components/ui/LoadingSpinner';
import RiskBadge from '@/components/ui/RiskBadge';
import { Building } from '@/types';
import { riskLabel, buildingTypeIcon } from '@/lib/utils';
import { Layers, Eye, EyeOff, X, Building2, Info } from 'lucide-react';

export default function DigitalTwin() {
  const { data: buildingsData, loading: bLoad } = useApi(() => api.getBuildings(), []);
  const { data: roadNet, loading: rLoad } = useApi(() => api.getRoadNetwork(), []);

  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [showLabels, setShowLabels] = useState(false);
  const [showFlood, setShowFlood] = useState(false);
  const [showRoads, setShowRoads] = useState(true);
  const [floodData, setFloodData] = useState<any[]>([]);
  const [simRunning, setSimRunning] = useState(false);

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

  return (
    <div className="min-h-screen pt-14 flex flex-col">
      {/* Controls bar */}
      <div className="border-b border-white/5 bg-graphite-900/90 backdrop-blur-sm z-10">
        <div className="max-w-full px-4 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1">
            <span className="text-sm font-semibold text-white mr-3">3D Digital Twin</span>
            {[
              { key: 'roads', label: 'Roads', state: showRoads, toggle: () => setShowRoads(v => !v) },
              { key: 'labels', label: 'Labels', state: showLabels, toggle: () => setShowLabels(v => !v) },
              { key: 'flood', label: 'Flood', state: showFlood, toggle: () => setShowFlood(v => !v) },
            ].map(({ key, label, state, toggle }) => (
              <button
                key={key}
                onClick={toggle}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                  state
                    ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                    : 'bg-graphite-700/40 border-white/5 text-gray-500 hover:text-gray-300'
                }`}
              >
                {state ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={runQuickFlood}
              disabled={simRunning}
              className="btn-secondary text-xs py-1.5"
            >
              {simRunning ? 'Running...' : 'Preview Flood'}
            </button>
            <span className="text-xs text-gray-600 hidden sm:block">Orbit: drag · Zoom: scroll · Select: click</span>
          </div>
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="flex-1 relative" style={{ height: 'calc(100vh - 7rem)' }}>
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
        />

        {/* Legend */}
        <div className="absolute bottom-4 left-4 glass-panel p-3 text-xs space-y-1.5 pointer-events-none">
          <div className="section-title mb-2">Legend</div>
          {[
            { color: '#10b981', label: 'Low risk' },
            { color: '#f59e0b', label: 'Medium risk' },
            { color: '#ef4444', label: 'High risk' },
            { color: '#dc2626', label: 'Critical risk' },
            { color: '#3b82f6', label: 'Flood water' },
          ].map(({ color, label }) => (
            <div key={label} className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-gray-400">{label}</span>
            </div>
          ))}
        </div>

        {/* Building info panel */}
        {selectedBuilding && (
          <div className="absolute top-4 right-4 glass-panel p-4 w-72">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">{buildingTypeIcon(selectedBuilding.type)}</span>
                <div>
                  <div className="font-semibold text-white text-sm">{selectedBuilding.name}</div>
                  <div className="text-xs text-gray-500 capitalize">{selectedBuilding.type}</div>
                </div>
              </div>
              <button onClick={() => setSelectedBuilding(null)} className="text-gray-500 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { label: 'Floors', value: selectedBuilding.floors },
                { label: 'Year Built', value: selectedBuilding.year_built || 'Unknown' },
                { label: 'Occupancy', value: selectedBuilding.occupancy ? `~${selectedBuilding.occupancy} people` : 'Unknown' },
                { label: 'Coordinates', value: `${selectedBuilding.lat.toFixed(4)}, ${selectedBuilding.lng.toFixed(4)}` },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <span className="text-gray-500">{label}</span>
                  <span className="text-gray-200">{value}</span>
                </div>
              ))}
              <div className="flex justify-between items-center pt-1 border-t border-white/5">
                <span className="text-gray-500">Risk Score</span>
                <RiskBadge level={riskLabel(selectedBuilding.risk_score)} score={selectedBuilding.risk_score} />
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-white/5">
              <div className="flex items-center gap-1 text-xs text-amber-400/70">
                <Info className="w-3 h-3" />
                Synthetic demonstration data
              </div>
            </div>
          </div>
        )}

        {/* Buildings list (mini) */}
        <div className="absolute top-4 left-4 glass-panel overflow-hidden w-52 max-h-72">
          <div className="p-2 border-b border-white/5">
            <div className="section-title">Infrastructure ({buildings.length})</div>
          </div>
          <div className="overflow-y-auto max-h-56">
            {buildings.map(b => (
              <button
                key={b.id}
                onClick={() => setSelectedBuilding(b)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-white/5 transition-colors border-b border-white/[0.03] ${
                  selectedBuilding?.id === b.id ? 'bg-cyan-500/10' : ''
                }`}
              >
                <span className="text-base">{buildingTypeIcon(b.type)}</span>
                <span className="text-xs text-gray-300 truncate flex-1">{b.name}</span>
                <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{
                  backgroundColor: b.risk_score > 0.5 ? '#ef4444' : b.risk_score > 0.3 ? '#f59e0b' : '#10b981'
                }} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
