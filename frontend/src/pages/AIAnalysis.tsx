import { useState, useRef } from 'react';
import { Upload, Brain, AlertTriangle, Info, CheckCircle, XCircle, Zap } from 'lucide-react';
import { useApi } from '@/hooks/useApi';
import api from '@/lib/api';
import { AIAnalysisResult } from '@/types';
import RiskBadge from '@/components/ui/RiskBadge';

const INFRA_TYPES = [
  'general', 'infrastructure', 'healthcare', 'transport',
  'residential', 'commercial', 'education', 'emergency', 'recreation',
];

export default function AIAnalysis() {
  const { data: aiStatus } = useApi(() => api.getAIStatus(), []);
  const { data: history, refetch: refetchHistory } = useApi(() => api.getAnalysisHistory(), []);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [infraType, setInfraType] = useState('general');
  const [buildingAge, setBuildingAge] = useState(1990);
  const [floors, setFloors] = useState(5);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AIAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
      setError('Please upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      setError('File must be under 10 MB.');
      return;
    }
    setFile(f);
    setError(null);
    setResult(null);
    const reader = new FileReader();
    reader.onload = e => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const analyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('infrastructure_type', infraType);
      fd.append('building_age', String(buildingAge));
      fd.append('floors', String(floors));
      const r = await api.analyzeImage(fd);
      setResult(r);
      refetchHistory();
    } catch (e: any) {
      setError(e.message || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen pt-14">
      <div className="border-b border-white/5 bg-graphite-900/80">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-white">AI Risk Intelligence</h1>
            <p className="text-sm text-gray-500 mt-0.5">Urban infrastructure image analysis and risk scoring</p>
          </div>
          <div className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
            aiStatus?.ml_available
              ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20'
              : aiStatus?.onnx_available
              ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20'
              : 'text-amber-400 bg-amber-400/10 border-amber-400/20'
          }`}>
            {aiStatus?.ml_available || aiStatus?.onnx_available
              ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
            {aiStatus?.ml_available
              ? 'ML Inference Active'
              : aiStatus?.onnx_available
              ? 'AI Active'
              : 'Mathematical Fallback'}
          </div>
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-6">
        {/* AI Status Banner */}
        <div className={`glass-panel p-4 mb-6 flex items-start gap-3 border ${
          aiStatus?.ml_available || aiStatus?.onnx_available ? 'border-emerald-500/20' : 'border-amber-500/20'
        }`}>
          <Brain className={`w-5 h-5 mt-0.5 shrink-0 ${aiStatus?.ml_available || aiStatus?.onnx_available ? 'text-emerald-400' : 'text-amber-400'}`} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <div className="text-sm font-medium text-white">
                {aiStatus?.ml_available
                  ? aiStatus?.ml_model
                  : aiStatus?.onnx_model || 'Mathematical Analysis Engine'}
              </div>
              {aiStatus?.ml_available && (
                <span className="text-xs bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold">
                  REAL ML INFERENCE
                </span>
              )}
            </div>
            <div className="text-xs text-gray-400">{aiStatus?.note}</div>
            {aiStatus?.ml_available && aiStatus?.training_report && (
              <div className="mt-2 text-xs text-gray-500 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  ['Algorithm', (aiStatus.training_report as any).algorithm],
                  ['Library', (aiStatus.training_report as any).library],
                  ['Classes', ((aiStatus.training_report as any).classes || []).join(', ')],
                  ['CV Accuracy', (aiStatus.training_report as any).cross_val_accuracy_mean
                    ? `${((aiStatus.training_report as any).cross_val_accuracy_mean * 100).toFixed(1)}%`
                    : 'loaded from cache'],
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <div className="text-gray-600">{label}</div>
                    <div className="text-gray-300 font-mono text-xs">{value as string}</div>
                  </div>
                ))}
              </div>
            )}
            {!aiStatus?.ml_available && !aiStatus?.onnx_available && (
              <div className="text-xs text-amber-400/80 mt-1">
                Mathematical fallback active — analyzes pixel statistics only. NOT machine learning inference.
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Upload + config */}
          <div className="lg:col-span-2 space-y-4">
            {/* Upload zone */}
            <div className="glass-panel p-4">
              <div className="section-title mb-3">Upload Image</div>
              <div
                onDrop={handleDrop}
                onDragOver={e => e.preventDefault()}
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  file ? 'border-cyan-500/40 bg-cyan-500/5' : 'border-white/10 hover:border-white/20'
                }`}
              >
                {preview ? (
                  <img src={preview} alt="Preview" className="max-h-40 mx-auto rounded-lg object-contain" />
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                    <div className="text-sm text-gray-400">Drop an urban infrastructure image here</div>
                    <div className="text-xs text-gray-600 mt-1">JPEG, PNG, WebP · Max 10 MB</div>
                  </>
                )}
              </div>
              <input
                ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp"
                className="hidden" onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
              {file && (
                <div className="mt-2 text-xs text-gray-500 flex justify-between">
                  <span>{file.name}</span>
                  <span>{(file.size / 1024).toFixed(0)} KB</span>
                </div>
              )}
            </div>

            {/* Context */}
            <div className="glass-panel p-4 space-y-3">
              <div className="section-title">Infrastructure Context</div>

              <div>
                <label className="text-xs text-gray-400 mb-1 block">Infrastructure Type</label>
                <select
                  value={infraType} onChange={e => setInfraType(e.target.value)}
                  className="w-full bg-graphite-700 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                >
                  {INFRA_TYPES.map(t => (
                    <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-gray-400 flex justify-between mb-1">
                  <span>Year Built</span>
                  <span className="text-cyan-400 font-mono">{buildingAge}</span>
                </label>
                <input
                  type="range" min={1900} max={2026} step={1} value={buildingAge}
                  onChange={e => setBuildingAge(+e.target.value)}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <label className="text-xs text-gray-400 flex justify-between mb-1">
                  <span>Floors</span>
                  <span className="text-cyan-400 font-mono">{floors}</span>
                </label>
                <input
                  type="range" min={1} max={80} step={1} value={floors}
                  onChange={e => setFloors(+e.target.value)}
                  className="w-full accent-cyan-400"
                />
              </div>

              {error && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2">
                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                  {error}
                </div>
              )}

              <button
                onClick={analyze} disabled={!file || analyzing}
                className="w-full btn-primary flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {analyzing ? (
                  <><div className="w-4 h-4 border-2 border-graphite-900/50 border-t-graphite-900 rounded-full animate-spin" /> Analyzing...</>
                ) : (
                  <><Zap className="w-4 h-4" /> Analyze Image</>
                )}
              </button>
            </div>

            {/* History */}
            {(history?.results?.length ?? 0) > 0 && (
              <div className="glass-panel p-4">
                <div className="section-title mb-3">Analysis History</div>
                <div className="space-y-2">
                  {history!.results.slice(0, 5).map((r: any) => (
                    <div key={r.id} className="flex items-center justify-between text-xs">
                      <span className="text-gray-500">{new Date(r.created_at).toLocaleTimeString()}</span>
                      <span className={`font-mono ${
                        r.risk_score > 0.55 ? 'text-red-400' : r.risk_score > 0.35 ? 'text-amber-400' : 'text-emerald-400'
                      }`}>
                        {(r.risk_score * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Results */}
          <div className="lg:col-span-3 space-y-4">
            {!result && !analyzing && (
              <div className="glass-panel p-12 flex flex-col items-center justify-center text-center min-h-96">
                <Brain className="w-12 h-12 text-cyan-400/30 mb-4" />
                <div className="text-gray-500 text-sm max-w-xs">
                  Upload an image of urban infrastructure and configure the context parameters to receive a risk analysis.
                </div>
              </div>
            )}

            {analyzing && (
              <div className="glass-panel p-12 flex flex-col items-center justify-center min-h-96">
                <div className="w-12 h-12 border-2 border-cyan-400/20 border-t-cyan-400 rounded-full animate-spin mb-4" />
                <div className="text-cyan-400 text-sm">Analyzing infrastructure...</div>
              </div>
            )}

            {result && !analyzing && (
              <>
                {/* Risk score */}
                <div className="glass-panel p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="section-title">Composite Risk Score</div>
                    <RiskBadge level={result.risk_level} score={result.composite_risk_score} />
                  </div>
                  <div className="flex items-end gap-4 mb-4">
                    <div className="text-5xl font-bold" style={{ color: result.risk_color }}>
                      {(result.composite_risk_score * 100).toFixed(0)}%
                    </div>
                    <div className="text-sm text-gray-500 pb-1">{result.risk_level} risk</div>
                  </div>
                  {/* Score bar */}
                  <div className="w-full h-2 bg-graphite-700 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${result.composite_risk_score * 100}%`,
                        backgroundColor: result.risk_color,
                      }}
                    />
                  </div>
                </div>

                {/* Factor breakdown */}
                <div className="glass-panel p-4">
                  <div className="section-title mb-3">Scoring Factors</div>
                  <div className="space-y-3">
                    {result.factors.map(f => (
                      <div key={f.name}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-gray-300">{f.name}</span>
                          <span className="text-cyan-400 font-mono">
                            {(f.value * 100).toFixed(0)}% × {(f.weight * 100).toFixed(0)}% weight = +{(f.contribution * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-graphite-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-cyan-500/60 rounded-full"
                            style={{ width: `${f.value * 100}%` }}
                          />
                        </div>
                        <div className="text-xs text-gray-600 mt-0.5">{f.note}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AI analysis detail */}
                <div className="glass-panel p-4">
                  <div className="section-title mb-3">Analysis Detail</div>
                  <div className="space-y-3 text-xs">
                    <div className="flex gap-2 items-center flex-wrap">
                      <span className={`px-2.5 py-1 rounded text-xs font-mono font-semibold ${
                        result.ai_analysis.mode === 'ml_inference'
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : result.ai_analysis.mode === 'onnx'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {result.ai_analysis.mode === 'ml_inference'
                          ? '✓ ML INFERENCE (RandomForest)'
                          : result.ai_analysis.mode === 'onnx'
                          ? 'AI INFERENCE (ONNX)'
                          : 'MATH FALLBACK'}
                      </span>
                      <span className="text-gray-500">{result.ai_analysis.model}</span>
                    </div>

                    {/* ML condition card — the headline result */}
                    {result.ai_analysis.mode === 'ml_inference' && (
                      <div className="bg-graphite-800/60 border border-cyan-500/20 rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-gray-500 text-xs uppercase tracking-wide">Predicted Condition</div>
                            <div className={`text-2xl font-bold ${
                              result.ai_analysis.condition === 'critical' ? 'text-red-400' :
                              result.ai_analysis.condition === 'poor' ? 'text-orange-400' :
                              result.ai_analysis.condition === 'fair' ? 'text-amber-400' :
                              'text-emerald-400'
                            }`}>
                              {result.ai_analysis.condition?.toUpperCase()}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-gray-500 text-xs">Confidence</div>
                            <div className="text-xl font-mono text-cyan-400">
                              {((result.ai_analysis.condition_confidence || 0) * 100).toFixed(1)}%
                            </div>
                          </div>
                        </div>
                        {/* Class probability bars */}
                        <div className="space-y-1.5">
                          {Object.entries(result.ai_analysis.class_probabilities || {}).map(([cls, prob]: [string, any]) => (
                            <div key={cls} className="flex items-center gap-2">
                              <span className={`w-16 text-xs ${
                                cls === result.ai_analysis.condition ? 'text-white font-semibold' : 'text-gray-500'
                              }`}>{cls}</span>
                              <div className="flex-1 h-1.5 bg-graphite-700 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    cls === 'critical' ? 'bg-red-500' :
                                    cls === 'poor' ? 'bg-orange-500' :
                                    cls === 'fair' ? 'bg-amber-500' : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${prob * 100}%` }}
                                />
                              </div>
                              <span className="text-xs font-mono text-gray-400 w-12 text-right">
                                {(prob * 100).toFixed(1)}%
                              </span>
                            </div>
                          ))}
                        </div>
                        {/* Feature vector */}
                        {result.ai_analysis.extracted_features && (
                          <details className="text-xs">
                            <summary className="cursor-pointer text-gray-500 hover:text-gray-300">
                              View extracted image features (12-dimensional)
                            </summary>
                            <div className="mt-2 grid grid-cols-2 gap-1.5">
                              {Object.entries(result.ai_analysis.extracted_features).map(([k, v]) => (
                                <div key={k} className="flex justify-between bg-graphite-700/40 px-2 py-1 rounded">
                                  <span className="text-gray-500">{k.replace(/_/g, ' ')}</span>
                                  <span className="text-cyan-400 font-mono">{String(v)}</span>
                                </div>
                              ))}
                            </div>
                          </details>
                        )}
                      </div>
                    )}

                    <div className="text-gray-400">Detection: {result.ai_analysis.primary_detection}</div>
                    {result.ai_analysis.mode !== 'ml_inference' && result.ai_analysis.top_predictions?.length > 0 && (
                      <div>
                        <div className="text-gray-500 mb-1">Top predictions:</div>
                        {result.ai_analysis.top_predictions.slice(0, 3).map((p: any) => (
                          <div key={p.label} className="flex justify-between py-0.5">
                            <span className="text-gray-400 truncate">{p.label}</span>
                            <span className="text-cyan-400 font-mono ml-2">{(p.confidence * 100).toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {result.ai_analysis.pixel_stats && (
                      <div>
                        <div className="text-gray-500 mb-1">Pixel statistics:</div>
                        {Object.entries(result.ai_analysis.pixel_stats).map(([k, v]) => (
                          <div key={k} className="flex justify-between py-0.5">
                            <span className="text-gray-400">{k}</span>
                            <span className="text-cyan-400 font-mono">{String(v)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {result.ai_analysis.disclaimer && (
                      <div className="text-amber-400/70 bg-amber-400/5 border border-amber-400/10 rounded p-2">
                        {result.ai_analysis.disclaimer}
                      </div>
                    )}
                  </div>
                </div>

                {/* Recommendations */}
                <div className="glass-panel p-4">
                  <div className="section-title mb-3">Recommendations</div>
                  <ul className="space-y-2">
                    {result.recommendations.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-400">
                        <CheckCircle className="w-4 h-4 text-cyan-400/60 mt-0.5 shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
