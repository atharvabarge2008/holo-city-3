import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Hexagon } from 'lucide-react';

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/digital-twin', label: '3D City' },
  { path: '/simulation', label: 'Simulation' },
  { path: '/ai-analysis', label: 'AI Analysis' },
  { path: '/emergency', label: 'Emergency' },
  { path: '/data', label: 'Analytics' },
  { path: '/about', label: 'About' },
];

export default function Navbar() {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-graphite-900/95 backdrop-blur-md border-b border-white/5">
      <div className="max-w-screen-xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="relative">
            <Hexagon className="w-7 h-7 text-cyan-400 group-hover:text-cyan-300 transition-colors" strokeWidth={1.5} />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2 h-2 bg-cyan-400 rounded-full group-hover:bg-cyan-300 transition-colors" />
            </div>
          </div>
          <div className="hidden sm:block">
            <span className="text-sm font-semibold text-white">HOLO-CITY</span>
            <span className="text-xs text-cyan-400 ml-1 font-mono">3.0</span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={isActive(item.path) ? 'nav-link-active' : 'nav-link'}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2.5 py-1 rounded-full">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            Live Demo
          </div>
          <Link
            to="/admin/login"
            className="hidden sm:block text-xs text-gray-500 hover:text-gray-300 transition-colors px-2 py-1"
          >
            Admin
          </Link>
          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-graphite-900 border-b border-white/5 px-4 pb-4">
          {NAV_ITEMS.map(item => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setOpen(false)}
              className={`block py-2.5 text-sm border-b border-white/5 last:border-0 ${
                isActive(item.path) ? 'text-cyan-400' : 'text-gray-400'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
