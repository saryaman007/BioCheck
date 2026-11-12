import { AlertTriangle } from 'lucide-react';

export function DemoBanner() {
  return (
    <div className="demo-banner" role="status">
      <AlertTriangle size={16} strokeWidth={1.5} />
      <span>DEMO — NOT A REAL SCIENTIFIC ASSESSMENT</span>
    </div>
  );
}
