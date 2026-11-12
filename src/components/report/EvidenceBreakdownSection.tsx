import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

type EvidenceBreakdownSectionProps = {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  count?: number;
};

export function EvidenceBreakdownSection({ title, children, defaultOpen = false, count }: EvidenceBreakdownSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="report-section">
      <button className="report-section-header" type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="report-section-title">{title}{typeof count === 'number' ? ` (${count})` : ''}</span>
        <ChevronDown size={16} strokeWidth={1.5} className={open ? 'report-chevron report-chevron-open' : 'report-chevron'} />
      </button>
      {open && <div className="report-section-body">{children}</div>}
    </div>
  );
}
