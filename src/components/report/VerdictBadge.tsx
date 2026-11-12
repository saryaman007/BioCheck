import { ShieldAlert, ShieldCheck, ShieldQuestion, ShieldX } from 'lucide-react';
import { Verdict } from '@/lib/assessment';

type VerdictBadgeProps = {
  verdict: Verdict;
};

const verdictConfig: Record<Verdict, { icon: typeof ShieldCheck; label: string; className: string }> = {
  SUPPORTED: { icon: ShieldCheck, label: 'Supported', className: 'verdict-supported' },
  CONTRADICTED: { icon: ShieldX, label: 'Contradicted', className: 'verdict-contradicted' },
  'MIXED EVIDENCE': { icon: ShieldAlert, label: 'Mixed Evidence', className: 'verdict-mixed' },
  'INSUFFICIENT EVIDENCE': { icon: ShieldQuestion, label: 'Insufficient Evidence', className: 'verdict-insufficient' },
};

export function VerdictBadge({ verdict }: VerdictBadgeProps) {
  const config = verdictConfig[verdict] ?? verdictConfig['INSUFFICIENT EVIDENCE'];
  const Icon = config.icon;
  return (
    <div className={`verdict-badge ${config.className}`}>
      <Icon size={16} strokeWidth={1.5} />
      <span>{config.label}</span>
    </div>
  );
}
