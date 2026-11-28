import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import DigitalTwin from './pages/DigitalTwin';
import SimulationLab from './pages/SimulationLab';
import AIAnalysis from './pages/AIAnalysis';
import EmergencyRouting from './pages/EmergencyRouting';
import DataAnalytics from './pages/DataAnalytics';
import About from './pages/About';
import AdminLogin from './pages/AdminLogin';

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/digital-twin" element={<DigitalTwin />} />
        <Route path="/simulation" element={<SimulationLab />} />
        <Route path="/ai-analysis" element={<AIAnalysis />} />
        <Route path="/emergency" element={<EmergencyRouting />} />
        <Route path="/data" element={<DataAnalytics />} />
        <Route path="/about" element={<About />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="*" element={
          <div className="min-h-screen pt-14 flex items-center justify-center">
            <div className="text-center">
              <div className="text-6xl font-bold text-gray-700 mb-4">404</div>
              <div className="text-gray-500">Page not found</div>
              <a href="/" className="mt-4 inline-block text-cyan-400 hover:text-cyan-300">← Home</a>
            </div>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  );
}
