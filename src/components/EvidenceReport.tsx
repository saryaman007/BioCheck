import { Assessment, ValidatedEvidenceItem } from '@/lib/assessment';
import { LiteratureArticle } from '@/lib/pubmed';
import { EvidenceBreakdownSection } from '@/components/report/EvidenceBreakdownSection';
import { PaperCard } from '@/components/report/PaperCard';
import { VerdictBadge } from '@/components/report/VerdictBadge';
import { AssessmentErrorState } from '@/components/report/AssessmentErrorState';
import { DemoBanner } from '@/components/report/DemoBanner';
import { EvidenceQualitySection } from '@/components/report/EvidenceQualitySection';
import { demoData } from '@/lib/demoData';
import { Cloud, Cpu } from 'lucide-react';

type EvidenceReportProps = {
  claim: string;
  assessment: Assessment;
  isLoading: boolean;
  error: string;
  errorStatus: 'missing-credentials' | 'api-error' | 'invalid-response' | '';
  results: LiteratureArticle[];
  isDemo?: boolean;
};

function matchArticleForItem(item: ValidatedEvidenceItem, articles: LiteratureArticle[]): LiteratureArticle | undefined {
  if (item.matchedArticle) return item.matchedArticle;
  const normalized = item.identifier.trim().toLowerCase().replace(/^doi:\s*/, '');
  return articles.find((article) => {
    const candidates = [article.pmid, article.doi, article.pmcid, article.title]
      .filter((v): v is string => Boolean(v?.trim()))
      .map((v) => v.trim().toLowerCase());
    return candidates.some((c) => c === normalized || c.includes(normalized) || normalized.includes(c));
  });
}

function EvidenceItemCards({ items, articles, isDemo }: { items: ValidatedEvidenceItem[]; articles: LiteratureArticle[]; isDemo: boolean }) {
  if (items.length === 0) return <p className="report-empty-text">No evidence items in this category.</p>;
  return (
    <div className="breakdown-paper-list">
      {items.map((item, index) => {
        const article = matchArticleForItem(item, articles);
        if (!article) {
          return (
            <div className="evidence-item" key={`${item.identifier}-${index}`}>
              <div className="evidence-item-header">
                <span className="evidence-item-title">{item.title}</span>
                {item.isInvalid && <span className="evidence-item-invalid">Citation not matched</span>}
              </div>
              {item.identifier && <span className="evidence-item-id">{item.identifier}</span>}
              <p className="evidence-item-finding">{item.finding}</p>
              <p className="evidence-item-relevance">{item.relevance}</p>
            </div>
          );
        }
        return <PaperCard key={`${item.identifier}-${index}`} paper={article} excerpt={`${item.finding} ${item.relevance}`} isDemo={isDemo} />;
      })}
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

export function EvidenceReport({ claim, assessment, isLoading, error, errorStatus, results, isDemo = false }: EvidenceReportProps) {
  if (isDemo) {
    const demo = demoData;
    return (
      <section className="report-section-wrapper" id="ai-report" aria-labelledby="report-heading">
        <DemoBanner />
        <div className="report-header">
          <div>
            <div className="report-eyebrow-row">
              <span className="eyebrow">AI evidence assessment — demo</span>
              {demo.assessment.modelUsed && (
                <span className={`ai-engine-tag ${demo.assessment.inferenceSource === 'ON_DEVICE' ? 'ai-engine-local' : 'ai-engine-cloud'}`}>
                  {demo.assessment.inferenceSource === 'ON_DEVICE' ? (
                    <><Cpu size={12} strokeWidth={1.5} /> On-Device: Gemini Nano</>
                  ) : (
                    <><Cloud size={12} strokeWidth={1.5} /> {demo.assessment.modelUsed}</>
                  )}
                </span>
              )}
            </div>
            <h2 id="report-heading">The verdict</h2>
          </div>
          <VerdictBadge verdict={demo.assessment.verdict} />
        </div>

        <div className="report-claim-block">
          <span className="report-field-label">Submitted claim</span>
          <p className="report-claim-text">“{demo.claim}”</p>
        </div>

        <div className="report-grid">
          <div className="report-field-block">
            <span className="report-field-label">Claim interpretation</span>
            <p>{demo.assessment.claim_interpretation}</p>
          </div>
          <div className="report-field-block">
            <span className="report-field-label">Executive summary</span>
            <p>{demo.assessment.executive_summary}</p>
          </div>
        </div>

        <EvidenceBreakdownSection title="Supporting evidence" count={demo.assessment.supporting_evidence.length} defaultOpen>
          <EvidenceItemCards items={demo.assessment.supporting_evidence as ValidatedEvidenceItem[]} articles={demo.papers} isDemo />
        </EvidenceBreakdownSection>

        <EvidenceBreakdownSection title="Contradicting evidence" count={demo.assessment.contradicting_evidence.length} defaultOpen>
          <EvidenceItemCards items={demo.assessment.contradicting_evidence as ValidatedEvidenceItem[]} articles={demo.papers} isDemo />
        </EvidenceBreakdownSection>

        <EvidenceBreakdownSection title="Mixed or inconclusive findings" count={demo.assessment.mixed_or_qualifying_findings.length}>
          <EvidenceItemCards items={demo.assessment.mixed_or_qualifying_findings as ValidatedEvidenceItem[]} articles={demo.papers} isDemo />
        </EvidenceBreakdownSection>

        <EvidenceBreakdownSection title="Research limitations">
          <StringList items={demo.assessment.limitations} />
        </EvidenceBreakdownSection>

        <EvidenceBreakdownSection title="Evidence gaps">
          <StringList items={demo.assessment.evidence_gaps} />
        </EvidenceBreakdownSection>

        <EvidenceBreakdownSection title="Evidence quality" defaultOpen>
          <EvidenceQualitySection quality={demo.assessment.evidenceQuality} papers={demo.papers} isDemo />
        </EvidenceBreakdownSection>

        <EvidenceBreakdownSection title="Overall assessment">
          <p className="report-overall-text">{demo.assessment.overall_assessment}</p>
        </EvidenceBreakdownSection>

        <p className="report-disclaimer">
          BioCheck provides AI-assisted evidence assessments based on retrieved scientific literature. Assessments may be incomplete or incorrect and should not replace expert scientific judgment.
        </p>
      </section>
    );
  }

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
    return (
      <section className="report-section-wrapper" id="ai-report" aria-labelledby="report-heading">
        <div className="report-header">
          <span className="eyebrow">AI evidence assessment</span>
          <h2 id="report-heading">The verdict</h2>
        </div>
        <AssessmentErrorState error={error} errorStatus={errorStatus} />
      </section>
    );
  }

  const evidenceItems = assessment as Assessment;

  return (
    <section className="report-section-wrapper" id="ai-report" aria-labelledby="report-heading">
      <div className="report-header">
        <div>
          <div className="report-eyebrow-row">
            <span className="eyebrow">AI evidence assessment</span>
            {assessment.modelUsed && (
              <span className={`ai-engine-tag ${assessment.inferenceSource === 'ON_DEVICE' ? 'ai-engine-local' : 'ai-engine-cloud'}`}>
                {assessment.inferenceSource === 'ON_DEVICE' ? (
                  <><Cpu size={12} strokeWidth={1.5} /> On-Device: Gemini Nano</>
                ) : (
                  <><Cloud size={12} strokeWidth={1.5} /> {assessment.modelUsed}</>
                )}
              </span>
            )}
          </div>
          <h2 id="report-heading">The verdict</h2>
        </div>
        <VerdictBadge verdict={assessment.verdict} />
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

      <EvidenceBreakdownSection title="Supporting evidence" count={evidenceItems.supporting_evidence.length} defaultOpen={evidenceItems.supporting_evidence.length > 0}>
        <EvidenceItemCards items={evidenceItems.supporting_evidence as ValidatedEvidenceItem[]} articles={results} isDemo={false} />
      </EvidenceBreakdownSection>

      <EvidenceBreakdownSection title="Contradicting evidence" count={evidenceItems.contradicting_evidence.length} defaultOpen={evidenceItems.contradicting_evidence.length > 0}>
        <EvidenceItemCards items={evidenceItems.contradicting_evidence as ValidatedEvidenceItem[]} articles={results} isDemo={false} />
      </EvidenceBreakdownSection>

      <EvidenceBreakdownSection title="Mixed or inconclusive findings" count={evidenceItems.mixed_or_qualifying_findings.length}>
        <EvidenceItemCards items={evidenceItems.mixed_or_qualifying_findings as ValidatedEvidenceItem[]} articles={results} isDemo={false} />
      </EvidenceBreakdownSection>

      <EvidenceBreakdownSection title="Research limitations">
        <StringList items={assessment.limitations} />
      </EvidenceBreakdownSection>

      <EvidenceBreakdownSection title="Evidence gaps">
        <StringList items={assessment.evidence_gaps} />
      </EvidenceBreakdownSection>

      <EvidenceBreakdownSection title="Evidence quality" defaultOpen>
        <EvidenceQualitySection quality={assessment.evidenceQuality} papers={results} isDemo={false} />
      </EvidenceBreakdownSection>

      <EvidenceBreakdownSection title="Overall assessment">
        <p className="report-overall-text">{assessment.overall_assessment}</p>
      </EvidenceBreakdownSection>

      <p className="report-disclaimer">
        BioCheck provides AI-assisted evidence assessments based on retrieved scientific literature. Assessments may be incomplete or incorrect and should not replace expert scientific judgment.
      </p>
    </section>
  );
}
