import { ExternalLink, Hexagon } from 'lucide-react';

const TECH = [
  { name: 'React 18 + TypeScript', role: 'UI framework', license: 'MIT' },
  { name: 'Three.js + R3F', role: '3D rendering', license: 'MIT' },
  { name: 'FastAPI', role: 'Backend API', license: 'MIT' },
  { name: 'MobileNetV2 (ONNX)', role: 'AI inference model', license: 'Apache-2.0' },
  { name: 'Tailwind CSS', role: 'Styling', license: 'MIT' },
  { name: 'Chart.js', role: 'Data visualization', license: 'MIT' },
  { name: 'argon2-cffi', role: 'Password hashing', license: 'MIT' },
  { name: 'Leaflet', role: '2D mapping', license: 'BSD-2' },
];

export default function About() {
  return (
    <div className="min-h-screen pt-14">
      <div className="border-b border-white/5 bg-graphite-900/80">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-4">
          <h1 className="text-lg font-semibold text-white">About HOLO-CITY 3.0</h1>
          <p className="text-sm text-gray-500 mt-0.5">Project information and technical details</p>
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6 max-w-3xl space-y-6">
        <div className="glass-panel p-6">
          <div className="flex items-center gap-3 mb-4">
            <Hexagon className="w-8 h-8 text-cyan-400" strokeWidth={1.5} />
            <div>
              <h2 className="text-xl font-bold text-white">HOLO-CITY 3.0</h2>
              <p className="text-sm text-cyan-400">Intelligent Urban Digital Twin</p>
            </div>
          </div>
          <p className="text-sm text-gray-400 leading-relaxed">
            A research prototype for urban infrastructure risk analysis, flood simulation and emergency routing. Built for the Unstop AI Vibeathon 2026 (Open Innovation track, 24-hour hackathon).
          </p>
          <div className="mt-4 p-3 bg-amber-400/5 border border-amber-400/20 rounded-lg text-xs text-amber-400/80">
            All city data, terrain, buildings and road networks are entirely synthetic and procedurally generated. This platform does not use real geographic data, live sensor feeds or validated hydrological models. It is intended for demonstration and research purposes only.
          </div>
        </div>

        <div className="glass-panel p-5">
          <h3 className="font-semibold text-white mb-3">AI Engine</h3>
          <p className="text-sm text-gray-400 leading-relaxed mb-3">
            The primary AI analysis engine uses <strong className="text-white">MobileNetV2</strong>, an open-source image classification model (Apache-2.0 license) obtained from the ONNX Model Zoo. It runs locally via ONNX Runtime with CPU-only inference.
          </p>
          <p className="text-sm text-gray-400 leading-relaxed mb-3">
            Because ONNX Runtime does not yet support Python 3.15, the current deployment uses a <strong className="text-white">mathematical fallback engine</strong> that analyzes pixel statistics (brightness, contrast, edge density, channel ratios) as proxies for risk indicators. This fallback is clearly identified as non-AI analysis in all outputs.
          </p>
          <p className="text-sm text-gray-400 leading-relaxed">
            The composite risk scoring combines the image analysis result with infrastructure context (type, age, height) using a transparent weighted formula. All factor contributions are displayed to the user.
          </p>
        </div>

        <div className="glass-panel p-5">
          <h3 className="font-semibold text-white mb-3">Open Source Licenses</h3>
          <div className="space-y-2">
            {TECH.map(({ name, role, license }) => (
              <div key={name} className="flex items-center justify-between text-sm py-2 border-b border-white/5 last:border-0">
                <div>
                  <span className="text-white">{name}</span>
                  <span className="text-gray-500 ml-2">{role}</span>
                </div>
                <span className="text-xs text-cyan-400/80 font-mono">{license}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel p-5">
          <h3 className="font-semibold text-white mb-3">Competition Information</h3>
          <div className="space-y-2 text-sm text-gray-400">
            <div className="flex justify-between"><span>Competition</span><span className="text-white">Unstop AI Vibeathon 2026</span></div>
            <div className="flex justify-between"><span>Track</span><span className="text-white">Open Innovation</span></div>
            <div className="flex justify-between"><span>Format</span><span className="text-white">24-hour hackathon</span></div>
            <div className="flex justify-between"><span>AI Requirement</span><span className="text-white">Local/open-source model (non-chatbot)</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
