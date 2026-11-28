import { Link } from 'react-router-dom';
import { Building2, Route, Activity, AlertTriangle, Layers, TrendingUp } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import api from '@/lib/api';
import StatCard from '@/components/ui/StatCard';
import { PageLoader } from '@/components/ui/LoadingSpinner';
import RiskBadge from '@/components/ui/RiskBadge';
import { riskLabel, riskColor, buildingTypeIcon } from '@/lib/utils';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale,
  LinearScale, BarElement, Title,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const CHART_DEFAULTS = {
  plugins: { legend: { labels: { color: '#9ca3af', font: { size: 11 } } } },
  scales: {
    x: { ticks: { color: '#6b7280' }, grid: { color: '#1e2535' } },
    y: { ticks: { color: '#6b7280' }, grid: { color: '#1e2535' } },
  },
};

export default function Dashboard() {
  const { data: stats, loading: sLoad } = useApi(() => api.getCityStats(), []);
  const { data: buildings, loading: bLoad } = useApi(() => api.getBuildings(), []);
  const { data: riskDist, loading: rLoad } = useApi(() => api.getRiskDistribution(), []);
  const { data: scenarios } = useApi(() => api.getScenarios(), []);

  if (sLoad || bLoad || rLoad) return <PageLoader label="Loading dashboard..." />;

  const dist = riskDist?.distribution || { low: 0, medium: 0, high: 0, critical: 0 };
  const byType = riskDist?.by_type || {};

  const doughnutData = {
    labels: ['Low', 'Medium', 'High', 'Critical'],
    datasets: [{
      data: [dist.low, dist.medium, dist.high, dist.critical],
      backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#dc2626'],
      borderColor: '#0f1117',
      borderWidth: 2,
    }],
  };

  const barData = {
    labels: Object.keys(byType),
    datasets: [{
      label: 'Avg Risk Score',
      data: Object.values(byType),
      backgroundColor: Object.values(byType).map((v: any) => riskColor(v) + '99'),
      borderColor: Object.values(byType).map((v: any) => riskColor(v)),
      borderWidth: 1,
    }],
  };

  const topRiskBuildings = [...(buildings?.buildings || [])]
    .sort((a, b) => b.risk_score - a.risk_score)
    .slice(0, 6);

  return (
    <div className="min-h-screen pt-14">
      <div className="border-b border-white/5 bg-graphite-900/80">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-white">Urban Intelligence Dashboard</h1>
              <p className="text-sm text-gray-500 mt-0.5">Synthetic demo city — research prototype</p>
            </div>
            <div className="synthetic-badge">
              <AlertTriangle className="w-3 h-3" />
              Synthetic Data
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <StatCard
            label="Buildings" value={stats?.total_buildings || 0}
            icon={<Building2 className="w-4 h-4" />} accent="cyan"
          />
          <StatCard
            label="High Risk" value={stats?.high_risk_buildings || 0}
            icon={<AlertTriangle className="w-4 h-4" />} accent="red"
            sub="risk > 50%"
          />
          <StatCard
            label="Road Segments" value={stats?.road_segments || 0}
            icon={<Route className="w-4 h-4" />} accent="blue"
          />
          <StatCard
            label="Blocked Roads" value={stats?.blocked_roads || 0}
            icon={<Layers className="w-4 h-4" />} accent="amber"
          />
          <StatCard
            label="AI Analyses" value={stats?.ai_analyses || 0}
            icon={<Activity className="w-4 h-4" />} accent="green"
          />
          <StatCard
            label="Simulations" value={scenarios?.scenarios?.length || 0}
            icon={<TrendingUp className="w-4 h-4" />} accent="cyan"
          />
        </div>

        {/* Charts + Buildings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Risk distribution */}
          <div className="glass-panel p-4">
            <div className="section-title mb-3">Risk Distribution</div>
            <div className="h-48 flex items-center justify-center">
              <Doughnut
                data={doughnutData}
                options={{
                  responsive: true, maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom', labels: { color: '#9ca3af', font: { size: 10 }, padding: 8 } } },
                }}
              />
            </div>
          </div>

          {/* Risk by type */}
          <div className="glass-panel p-4 md:col-span-2">
            <div className="section-title mb-3">Average Risk by Infrastructure Type</div>
            <div className="h-48">
              <Bar
                data={barData}
                options={{
                  responsive: true, maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { ticks: { color: '#6b7280', font: { size: 10 } }, grid: { color: '#1e2535' } },
                    y: { ticks: { color: '#6b7280' }, grid: { color: '#1e2535' }, min: 0, max: 1 },
                  },
                }}
              />
            </div>
          </div>
        </div>

        {/* Top risk buildings */}
        <div className="glass-panel p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="section-title">Highest Risk Infrastructure</div>
            <Link to="/digital-twin" className="text-xs text-cyan-400 hover:text-cyan-300">View in 3D →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {topRiskBuildings.map(b => (
              <div key={b.id} className="flex items-center gap-3 p-3 bg-graphite-700/40 rounded-lg border border-white/5">
                <span className="text-xl">{buildingTypeIcon(b.type)}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white truncate">{b.name}</div>
                  <div className="text-xs text-gray-500 capitalize">{b.type}</div>
                </div>
                <RiskBadge level={riskLabel(b.risk_score)} score={b.risk_score} />
              </div>
            ))}
          </div>
        </div>

        {/* Latest simulation */}
        {stats?.latest_simulation && (
          <div className="glass-panel p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="section-title">Latest Flood Simulation</div>
              <Link to="/simulation" className="text-xs text-cyan-400 hover:text-cyan-300">Run new →</Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Rainfall', value: `${stats.latest_simulation.rainfall_mm_hr} mm/hr` },
                { label: 'Duration', value: `${stats.latest_simulation.duration_hr} hrs` },
                { label: 'Max Depth', value: `${stats.latest_simulation.max_depth_m} m` },
                { label: 'Affected Buildings', value: stats.latest_simulation.affected_buildings },
              ].map(({ label, value }) => (
                <div key={label}>
                  <div className="section-title mb-1">{label}</div>
                  <div className="value-display text-base">{value}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { to: '/digital-twin', label: 'Explore 3D City', desc: 'Interactive twin' },
            { to: '/simulation', label: 'Flood Lab', desc: 'Run scenarios' },
            { to: '/ai-analysis', label: 'AI Analysis', desc: 'Upload & analyze' },
            { to: '/emergency', label: 'Emergency Route', desc: 'Find safe paths' },
          ].map(({ to, label, desc }) => (
            <Link key={to} to={to} className="glass-panel p-4 hover:border-cyan-500/20 transition-colors group">
              <div className="font-medium text-sm text-white group-hover:text-cyan-400 transition-colors">{label}</div>
              <div className="text-xs text-gray-500 mt-1">{desc}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
