import { Gauge } from 'lucide-react';
import { QualityLevel } from '@/lib/assessment';

type QualityIndicatorProps = {
  level: QualityLevel;
};

const levelConfig: Record<QualityLevel, { className: string }> = {
  High: { className: 'quality-indicator-high' },
  Moderate: { className: 'quality-indicator-moderate' },
  Low: { className: 'quality-indicator-low' },
  'Insufficient information': { className: 'quality-indicator-insufficient' },
};

export function QualityIndicator({ level }: QualityIndicatorProps) {
  const config = levelConfig[level] ?? levelConfig['Insufficient information'];
  return (
    <div className={`quality-indicator ${config.className}`}>
      <Gauge size={15} strokeWidth={1.5} />
      <span>{level}</span>
    </div>
  );
}
