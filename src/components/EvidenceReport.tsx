import { useState } from 'react';
import { AlertTriangle, ChevronDown, ExternalLink, ShieldAlert, ShieldCheck, ShieldQuestion, ShieldX } from 'lucide-react';
import { Assessment, ValidatedEvidenceItem } from '@/lib/assessment';

type EvidenceReportProps = {
  claim: string;
  assessment: Assessment;
  isLoading: boolean;
  error: string;
  errorStatus: 'missing-credentials' | 'api-error' | 'invalid-response' | '';
};

const verdictConfig: Record<string, { icon: typeof ShieldCheck; label: string; className: string }> = {
  SUPPORTED: { icon: ShieldCheck, label: 'Supported', className: 'verdict-supported' },
  CONTRADICTED: { icon: ShieldX, label: 'Contradicted', className: 'verdict-contradicted' },
  'MIXED EVIDENCE': { icon: ShieldAlert, label: 'Mixed Evidence', className: 'verdict-mixed' },
  'INSUFFICIENT EVIDENCE': { icon: ShieldQuestion, label: 'Insufficient Evidence', className: 'verdict-insufficient' },
};

function CollapsibleSection({ title, children, defaultOpen = false, count }: { title: string; children: React.ReactNode; defaultOpen?: boolean; count?: number }) {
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

function EvidenceItemList({ items }: { items: ValidatedEvidenceItem[] }) {
  if (items.length === 0) return <p className="report-empty-text">No evidence items in this category.</p>;
  return (
    <div className="evidence-item-list">
      {items.map((item, index) => (
        <div className="evidence-item" key={`${item.identifier}-${index}`}>
          <div className="evidence-item-header">
            {item.url ? (
              <a className="evidence-item-title" href={item.url} target="_blank" rel="noreferrer">{item.title} <ExternalLink size={11} strokeWidth={1.5} /></a>
            ) : (
              <span className="evidence-item-title">{item.title}</span>
            )}
            {item.isInvalid && <span className="evidence-item-invalid">Citation not matched</span>}
          </div>
          {item.identifier && <span className="evidence-item-id">{item.identifier}</span>}
          <p className="evidence-item-finding">{item.finding}</p>
          <p className="evidence-item-relevance">{item.relevance}</p>
        </div>
      ))}
    </div>
  );
}

function StringList({ items }: { items: string[] }) {
  if (items.length === 0) return <p className="report-empty-text">None identified.</p>;
  return (
    <ul className="report-string-list">
      {items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  );
}

export function EvidenceReport({ claim, assessment, isLoading, error, errorStatus }: EvidenceReportProps) {
  const verdict = verdictConfig[assessment.verdict] ?? verdictConfig['INSUFFICIENT EVIDENCE'];
  const VerdictIcon = verdict.icon;

  if (isLoading) {
    return (
      <section className="report-section-wrapper" id="ai-report" aria-labelledby="report-heading">
        <div className="report-header">
          <span className="eyebrow">AI evidence assessment</span>
          <h2 id="report-heading">The verdict</h2>
        </div>
        <div className="report-loading"><span className="state-pulse" /> Analyzing retrieved literature...</div>
      </section>
    );
  }

  if (error) {
    const isCredentials = errorStatus === 'missing-credentials';
    return (
      <section className="report-section-wrapper" id="ai-report" aria-labelledby="report-heading">
        <div className="report-header">
          <span className="eyebrow">AI evidence assessment</span>
          <h2 id="report-heading">The verdict</h2>
        </div>
        <div className="report-error" role="alert">
          <AlertTriangle size={16} strokeWidth={1.5} />
          <div>
            <p className="report-error-title">{isCredentials ? 'AI analysis is not configured' : 'Assessment could not be completed'}</p>
            <p className="report-error-body">{error}</p>
            {isCredentials && <p className="report-error-body">Set the <code>OPENAI_API_KEY</code> secret on the Supabase project to enable AI evidence assessments.</p>}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="report-section-wrapper" id="ai-report" aria-labelledby="report-heading">
      <div className="report-header">
        <div>
          <span className="eyebrow">AI evidence assessment</span>
          <h2 id="report-heading">The verdict</h2>
        </div>
        <div className={`verdict-badge ${verdict.className}`}>
          <VerdictIcon size={16} strokeWidth={1.5} />
          <span>{verdict.label}</span>
        </div>
      </div>

      <div className="report-claim-block">
        <span className="report-field-label">Submitted claim</span>
        <p className="report-claim-text">“{claim}”</p>
      </div>

      <div className="report-grid">
        <div className="report-field-block">
          <span className="report-field-label">Claim interpretation</span>
          <p>{assessment.claim_interpretation}</p>
        </div>
        <div className="report-field-block">
          <span className="report-field-label">Executive summary</span>
          <p>{assessment.executive_summary}</p>
        </div>
      </div>

      <CollapsibleSection title="Supporting evidence" count={assessment.supporting_evidence.length} defaultOpen={assessment.supporting_evidence.length > 0}>
        <EvidenceItemList items={assessment.supporting_evidence as ValidatedEvidenceItem[]} />
      </CollapsibleSection>

      <CollapsibleSection title="Contradicting evidence" count={assessment.contradicting_evidence.length} defaultOpen={assessment.contradicting_evidence.length > 0}>
        <EvidenceItemList items={assessment.contradicting_evidence as ValidatedEvidenceItem[]} />
      </CollapsibleSection>

      <CollapsibleSection title="Mixed or qualifying findings" count={assessment.mixed_or_qualifying_findings.length} defaultOpen={false}>
        <EvidenceItemList items={assessment.mixed_or_qualifying_findings as ValidatedEvidenceItem[]} />
      </CollapsibleSection>

      <CollapsibleSection title="Limitations" defaultOpen={false}>
        <StringList items={assessment.limitations} />
      </CollapsibleSection>

      <CollapsibleSection title="Evidence gaps" defaultOpen={false}>
        <StringList items={assessment.evidence_gaps} />
      </CollapsibleSection>

      <CollapsibleSection title="Overall assessment" defaultOpen={false}>
        <p className="report-overall-text">{assessment.overall_assessment}</p>
      </CollapsibleSection>

      <p className="report-disclaimer">
        BioCheck provides AI-assisted evidence assessments based on retrieved scientific literature. Assessments may be incomplete or incorrect and should not replace expert scientific judgment.
      </p>
    </section>
  );
}
