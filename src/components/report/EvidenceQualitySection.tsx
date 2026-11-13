import { EvidenceQuality, PaperQuality } from '@/lib/assessment';
import { LiteratureArticle } from '@/lib/pubmed';
import { EvidenceBreakdownSection } from '@/components/report/EvidenceBreakdownSection';
import { QualityIndicator } from '@/components/report/QualityIndicator';

type EvidenceQualitySectionProps = {
  quality: EvidenceQuality;
  papers: LiteratureArticle[];
  isDemo: boolean;
};

function matchArticleForQuality(item: PaperQuality, articles: LiteratureArticle[]): LiteratureArticle | undefined {
  const normalized = item.identifier.trim().toLowerCase().replace(/^doi:\s*/, '');
  return articles.find((article) => {
    const candidates = [article.pmid, article.doi, article.pmcid, article.title]
      .filter((v): v is string => Boolean(v?.trim()))
      .map((v) => v.trim().toLowerCase());
    return candidates.some((c) => c === normalized || c.includes(normalized) || normalized.includes(c));
  });
}

function QualityRow({ item, article, isDemo }: { item: PaperQuality; article: LiteratureArticle | undefined; isDemo: boolean }) {
  return (
    <div className={`quality-paper-row${isDemo ? ' quality-paper-row-demo' : ''}`}>
      <div className="quality-paper-header">
        <span className="quality-paper-title">{item.title}</span>
        {item.identifier && <span className="quality-paper-id">{item.identifier}</span>}
      </div>
      <div className="quality-attributes">
        <div className="quality-attribute">
          <span className="quality-attribute-label">Study type</span>
          <span className="quality-attribute-value">{item.studyType ?? 'Not available'}</span>
        </div>
        <div className="quality-attribute">
          <span className="quality-attribute-label">Sample size</span>
          <span className="quality-attribute-value">{item.sampleSize ?? 'Not available'}</span>
        </div>
        <div className="quality-attribute">
          <span className="quality-attribute-label">Publication year</span>
          <span className="quality-attribute-value">{item.publicationYear ?? 'Not available'}</span>
        </div>
        <div className="quality-attribute">
          <span className="quality-attribute-label">Evidence stage</span>
          <span className="quality-attribute-value">
            {item.isPreliminary === true ? 'Preliminary' : item.isPreliminary === false ? 'Established' : 'Not determinable'}
          </span>
        </div>
      </div>
      {item.limitations.length > 0 && (
        <ul className="quality-paper-limitations">
          {item.limitations.map((limitation, index) => <li key={index}>{limitation}</li>)}
        </ul>
      )}
      {article && (article.pubmedUrl ?? article.europePmcUrl ?? (article.doi ? `https://doi.org/${article.doi}` : undefined)) && (
        <div className="paper-links">
          <a className="paper-link" href={article.pubmedUrl ?? article.europePmcUrl ?? `https://doi.org/${article.doi}`} target="_blank" rel="noreferrer">
            View original paper
          </a>
        </div>
      )}
    </div>
  );
}

export function EvidenceQualitySection({ quality, papers, isDemo }: EvidenceQualitySectionProps) {
  return (
    <div className="evidence-quality-block">
      <div className="quality-strength-row">
        <div>
          <span className="report-field-label">Evidence-strength indicator</span>
          <p className="quality-strength-rationale">{quality.strengthRationale}</p>
        </div>
        <QualityIndicator level={quality.overallStrength} />
      </div>
      <p className="quality-disclaimer">
        BioCheck does not perform a formal systematic review or validated scientific risk-of-bias assessment. The strength indicator reflects characteristics observable in the retrieved literature, not a definitive quality judgment.
      </p>
      {quality.paperQuality.length > 0 ? (
        <div className="quality-paper-list">
          {quality.paperQuality.map((item, index) => {
            const article = matchArticleForQuality(item, papers);
            return <QualityRow key={`${item.identifier}-${index}`} item={item} article={article} isDemo={isDemo} />;
          })}
        </div>
      ) : (
        <p className="report-empty-text">No per-paper quality assessments are available.</p>
      )}
    </div>
  );
}
