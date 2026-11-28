import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon?: ReactNode;
  accent?: 'cyan' | 'green' | 'amber' | 'red' | 'blue';
  className?: string;
}

const accentClasses = {
  cyan: 'text-cyan-400',
  green: 'text-emerald-400',
  amber: 'text-amber-400',
  red: 'text-red-400',
  blue: 'text-blue-400',
};

export default function StatCard({ label, value, sub, icon, accent = 'cyan', className }: StatCardProps) {
  return (
    <div className={cn('stat-card', className)}>
      <div className="flex items-start justify-between">
        <span className="section-title">{label}</span>
        {icon && <span className={cn('opacity-60', accentClasses[accent])}>{icon}</span>}
      </div>
      <span className={cn('text-2xl font-semibold mt-1', accentClasses[accent])}>{value}</span>
      {sub && <span className="text-xs text-gray-500">{sub}</span>}
    </div>
  );
}
