import { riskBadgeClass } from '@/lib/utils';

interface RiskBadgeProps {
  level: string;
  score?: number;
}

export default function RiskBadge({ level, score }: RiskBadgeProps) {
  return (
    <span className={riskBadgeClass(level)}>
      {level}{score !== undefined ? ` (${(score * 100).toFixed(0)}%)` : ''}
    </span>
  );
}
