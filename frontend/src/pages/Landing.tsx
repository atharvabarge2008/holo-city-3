import { Link } from 'react-router-dom';
import { ArrowRight, Hexagon, Shield, Zap, Globe, Brain, AlertTriangle } from 'lucide-react';

const FEATURES = [
  { icon: Globe, title: '3D Digital Twin', desc: 'Navigate a fully interactive 3D urban model with selectable infrastructure and real-time overlays.' },
  { icon: Zap, title: 'Flood Simulation', desc: 'Run rainfall scenarios on a synthetic terrain grid. Visualize water accumulation and affected zones.' },
  { icon: Brain, title: 'AI Risk Analysis', desc: 'Upload infrastructure images for open-source model inference with explainable risk scoring.' },
  { icon: Shield, title: 'Emergency Routing', desc: 'Calculate optimal emergency routes using Dijkstra and A* with flood-adjusted edge weights.' },
];

const TECH_STACK = [
  { label: 'Frontend', items: ['React 18', 'TypeScript', 'Three.js', 'Tailwind CSS'] },
  { label: 'Backend', items: ['Python 3.15', 'FastAPI', 'SQLite', 'Pydantic v2'] },
  { label: 'AI Engine', items: ['MobileNetV2', 'ONNX Runtime*', 'Mathematical fallback', 'Explainable scoring'] },
  { label: 'Algorithms', items: ['Dijkstra routing', 'A* pathfinding', 'Grid flood model', 'Risk compositing'] },
];

export default function Landing() {
  return (
    <div className="min-h-screen pt-14">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="grid-bg absolute inset-0 opacity-50" />
        <div className="relative max-w-screen-xl mx-auto px-4 sm:px-6 py-20 md:py-32">
          <div className="max-w-3xl">
            <div className="synthetic-badge mb-6 w-fit">
              <AlertTriangle className="w-3 h-3" />
              Research Prototype — Synthetic Data Only
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight">
              Intelligent Urban<br />
              <span className="text-cyan-400 text-glow-cyan">Digital Twin</span>
            </h1>
            <p className="mt-5 text-lg text-gray-400 max-w-2xl leading-relaxed">
              Predict urban risks. Simulate possible futures. Build resilient cities.
              A technically credible AI-powered platform for urban infrastructure analysis and disaster preparedness planning.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/dashboard" className="btn-primary flex items-center gap-2">
                Open Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/digital-twin" className="btn-secondary flex items-center gap-2">
                Explore 3D City
              </Link>
              <Link to="/simulation" className="btn-secondary">
                Run Simulation
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-screen-xl mx-auto px-4 sm:px-6 py-16">
        <div className="section-title mb-6">Core Capabilities</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass-panel p-5 group hover:border-cyan-500/20 transition-colors">
              <div className="w-9 h-9 bg-cyan-500/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-cyan-500/20 transition-colors">
                <Icon className="w-5 h-5 text-cyan-400" />
              </div>
              <h3 className="font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture */}
      <section className="border-t border-white/5 bg-graphite-800/30">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-16">
          <div className="section-title mb-6">Technology Stack</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {TECH_STACK.map(({ label, items }) => (
              <div key={label} className="glass-panel p-4">
                <div className="text-xs font-semibold text-cyan-400 mb-3">{label}</div>
                <ul className="space-y-1.5">
                  {items.map(item => (
                    <li key={item} className="text-xs text-gray-400 flex items-center gap-1.5">
                      <div className="w-1 h-1 bg-cyan-500/50 rounded-full shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-gray-600">
            * ONNX Runtime requires Python ≤3.13. Mathematical fallback active on Python 3.15. The fallback is clearly identified in all analysis outputs.
          </p>
        </div>
      </section>

      {/* Demo entry */}
      <section className="max-w-screen-xl mx-auto px-4 sm:px-6 py-16">
        <div className="glass-panel p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-white mb-2">Competition Demonstration</h2>
            <p className="text-sm text-gray-400 leading-relaxed">
              All features are accessible without an account. Try the flood simulation lab, upload an infrastructure image for AI analysis, or calculate an emergency route through the synthetic city.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link to="/ai-analysis" className="btn-primary text-center">
              Try AI Analysis
            </Link>
            <Link to="/simulation" className="btn-secondary text-center">
              Flood Simulator
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-8">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-600">
          <div className="flex items-center gap-2">
            <Hexagon className="w-4 h-4 text-cyan-400/50" />
            HOLO-CITY 3.0 — Unstop AI Vibeathon 2026
          </div>
          <div>Open Innovation Track · Research Prototype · Synthetic Data</div>
        </div>
      </footer>
    </div>
  );
}
