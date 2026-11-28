import { useApi } from '@/hooks/useApi';
import api from '@/lib/api';
import { PageLoader } from '@/components/ui/LoadingSpinner';
import { AlertTriangle } from 'lucide-react';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale,
  LinearScale, BarElement, Title, PointElement, LineElement, RadialLinearScale,
} from 'chart.js';
import { Doughnut, Bar, Line, Radar } from 'react-chartjs-2';

ChartJS.register(
  ArcElement, Tooltip, Legend, CategoryScale,
  LinearScale, BarElement, Title, PointElement, LineElement, RadialLinearScale,
);

const CHART_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#9ca3af', font: { size: 10 } } } },
  scales: {
    x: { ticks: { color: '#6b7280', font: { size: 10 } }, grid: { color: '#1e2535' } },
    y: { ticks: { color: '#6b7280' }, grid: { color: '#1e2535' } },
  },
};

export default function DataAnalytics() {
  const { data: buildings, loading: bLoad } = useApi(() => api.getBuildings(), []);
  const { data: riskDist, loading: rLoad } = useApi(() => api.getRiskDistribution(), []);
  const { data: scenarios } = useApi(() => api.getScenarios(), []);
  const { data: history } = useApi(() => api.getAnalysisHistory(), []);

  if (bLoad || rLoad) return <PageLoader label="Loading analytics..." />;

  const dist = riskDist?.distribution || { low: 0, medium: 0, high: 0, critical: 0 };
  const byType = riskDist?.by_type || {};
  const bldgs = buildings?.buildings || [];
  const scenarioList = scenarios?.scenarios || [];

  // Buildings by floor count
  const floorBuckets: Record<string, number> = { '1-5': 0, '6-10': 0, '11-20': 0, '21+': 0 };
  for (const b of bldgs) {
    if (b.floors <= 5) floorBuckets['1-5']++;
    else if (b.floors <= 10) floorBuckets['6-10']++;
    else if (b.floors <= 20) floorBuckets['11-20']++;
    else floorBuckets['21+']++;
  }

  // Scenario comparison
  const scenarioNames = scenarioList.slice(0, 6).map((s: any) => s.name);
  const scenarioDepths = scenarioList.slice(0, 6).map((s: any) => s.max_depth_m);
  const scenarioBuildings = scenarioList.slice(0, 6).map((s: any) => s.affected_buildings);

  // Radar: infrastructure vulnerability profile
  const radarData = {
    labels: ['Flood Risk', 'Structural Age', 'Height Risk', 'Criticality', 'Accessibility'],
    datasets: [{
      label: 'Demo City',
      data: [
        (bldgs.filter((b: any) => b.type === 'infrastructure').reduce((a: number, b: any) => a + b.risk_score, 0) / Math.max(1, bldgs.filter((b: any) => b.type === 'infrastructure').length)) * 100,
        ((2026 - 1985) / 100) * 100,
        (bldgs.reduce((a: number, b: any) => a + b.floors, 0) / Math.max(1, bldgs.length) / 20) * 100,
        (bldgs.filter((b: any) => ['healthcare', 'emergency', 'infrastructure'].includes(b.type)).length / Math.max(1, bldgs.length)) * 100,
        70,
      ],
      fill: true,
      backgroundColor: 'rgba(34,211,238,0.1)',
      borderColor: '#22d3ee',
      pointBackgroundColor: '#22d3ee',
    }],
  };

  return (
    <div className="min-h-screen pt-14">
      <div className="border-b border-white/5 bg-graphite-900/80">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-white">Urban Analytics</h1>
            <p className="text-sm text-gray-500 mt-0.5">Infrastructure and simulation data visualizations</p>
          </div>
          <div className="synthetic-badge">
            <AlertTriangle className="w-3 h-3" />
            Synthetic Dataset
          </div>
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Risk distribution */}
          <div className="glass-panel p-4">
            <div className="section-title mb-3">Risk Level Distribution</div>
            <div className="h-56">
              <Doughnut
                data={{
                  labels: ['Low', 'Medium', 'High', 'Critical'],
                  datasets: [{
                    data: [dist.low, dist.medium, dist.high, dist.critical],
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#dc2626'],
                    borderColor: '#0f1117', borderWidth: 2,
                  }],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#9ca3af', font: { size: 10 }, padding: 8 } } } }}
              />
            </div>
          </div>

          {/* Risk by type */}
          <div className="glass-panel p-4">
            <div className="section-title mb-3">Risk Score by Infrastructure Type</div>
            <div className="h-56">
              <Bar
                data={{
                  labels: Object.keys(byType),
                  datasets: [{
                    label: 'Avg Risk',
                    data: Object.values(byType),
                    backgroundColor: '#22d3ee33',
                    borderColor: '#22d3ee',
                    borderWidth: 1,
                  }],
                }}
                options={{ ...CHART_OPTS, scales: { ...CHART_OPTS.scales, y: { ...CHART_OPTS.scales.y, min: 0, max: 1 } } }}
              />
            </div>
          </div>

          {/* Vulnerability radar */}
          <div className="glass-panel p-4">
            <div className="section-title mb-3">Vulnerability Profile</div>
            <div className="h-56">
              <Radar
                data={radarData}
                options={{
                  responsive: true, maintainAspectRatio: false,
                  scales: { r: { ticks: { color: '#6b7280', backdropColor: 'transparent', font: { size: 9 } }, grid: { color: '#1e2535' }, pointLabels: { color: '#9ca3af', font: { size: 9 } } } },
                  plugins: { legend: { labels: { color: '#9ca3af', font: { size: 10 } } } },
                }}
              />
            </div>
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Buildings by floors */}
          <div className="glass-panel p-4">
            <div className="section-title mb-3">Buildings by Floor Count</div>
            <div className="h-48">
              <Bar
                data={{
                  labels: Object.keys(floorBuckets),
                  datasets: [{
                    label: 'Buildings',
                    data: Object.values(floorBuckets),
                    backgroundColor: '#3b82f633',
                    borderColor: '#3b82f6',
                    borderWidth: 1,
                  }],
                }}
                options={CHART_OPTS}
              />
            </div>
          </div>

          {/* Flood scenario comparison */}
          {scenarioList.length > 0 && (
            <div className="glass-panel p-4">
              <div className="section-title mb-3">Flood Scenario Comparison</div>
              <div className="h-48">
                <Bar
                  data={{
                    labels: scenarioNames,
                    datasets: [
                      { label: 'Max Depth (m)', data: scenarioDepths, backgroundColor: '#3b82f633', borderColor: '#3b82f6', borderWidth: 1, yAxisID: 'y' },
                      { label: 'Affected Buildings', data: scenarioBuildings, backgroundColor: '#ef444433', borderColor: '#ef4444', borderWidth: 1, yAxisID: 'y1' },
                    ],
                  }}
                  options={{
                    ...CHART_OPTS,
                    scales: {
                      x: CHART_OPTS.scales.x,
                      y: { ...CHART_OPTS.scales.y, type: 'linear', position: 'left' },
                      y1: { ...CHART_OPTS.scales.y, type: 'linear', position: 'right', grid: { drawOnChartArea: false } },
                    },
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Buildings table */}
        <div className="glass-panel p-4">
          <div className="section-title mb-3">Infrastructure Inventory ({bldgs.length} buildings · synthetic data)</div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-500 border-b border-white/5">
                  <th className="text-left pb-2 pr-4">Name</th>
                  <th className="text-left pb-2 pr-4">Type</th>
                  <th className="text-right pb-2 pr-4">Floors</th>
                  <th className="text-right pb-2 pr-4">Year</th>
                  <th className="text-right pb-2">Risk Score</th>
                </tr>
              </thead>
              <tbody>
                {bldgs.map((b: any) => (
                  <tr key={b.id} className="border-b border-white/[0.03] hover:bg-white/[0.02]">
                    <td className="py-2 pr-4 text-gray-200">{b.name}</td>
                    <td className="py-2 pr-4 text-gray-500 capitalize">{b.type}</td>
                    <td className="py-2 pr-4 text-right text-gray-400 font-mono">{b.floors}</td>
                    <td className="py-2 pr-4 text-right text-gray-400 font-mono">{b.year_built || '—'}</td>
                    <td className="py-2 text-right">
                      <span className="font-mono" style={{
                        color: b.risk_score > 0.55 ? '#ef4444' : b.risk_score > 0.35 ? '#f59e0b' : '#10b981'
                      }}>
                        {(b.risk_score * 100).toFixed(0)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
