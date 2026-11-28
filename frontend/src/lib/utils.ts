import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function riskColor(score: number): string {
  if (score >= 0.75) return '#dc2626';
  if (score >= 0.55) return '#ef4444';
  if (score >= 0.35) return '#f59e0b';
  return '#10b981';
}

export function riskLabel(score: number): string {
  if (score >= 0.75) return 'CRITICAL';
  if (score >= 0.55) return 'HIGH';
  if (score >= 0.35) return 'MEDIUM';
  return 'LOW';
}

export function riskBadgeClass(level: string): string {
  switch (level?.toUpperCase()) {
    case 'CRITICAL': return 'risk-badge-critical';
    case 'HIGH': return 'risk-badge-high';
    case 'MEDIUM': return 'risk-badge-medium';
    default: return 'risk-badge-low';
  }
}

export function floodRiskColor(depthM: number): string {
  if (depthM > 0.5) return '#dc2626';
  if (depthM > 0.2) return '#ef4444';
  if (depthM > 0.05) return '#f59e0b';
  if (depthM > 0.01) return '#3b82f6';
  return 'transparent';
}

export function floodRiskOpacity(depthM: number): number {
  if (depthM <= 0) return 0;
  return Math.min(0.85, 0.15 + depthM * 1.2);
}

export function formatDistance(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
  return `${Math.round(m)} m`;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}min`;
  return `${(seconds / 3600).toFixed(1)}hr`;
}

export function buildingTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    government: '🏛️',
    healthcare: '🏥',
    transport: '🚇',
    commercial: '🏢',
    education: '🎓',
    residential: '🏘️',
    infrastructure: '⚡',
    emergency: '🚨',
    recreation: '🌳',
  };
  return icons[type] || '🏗️';
}

export function formatPercent(v: number): string {
  return `${(v * 100).toFixed(0)}%`;
}
