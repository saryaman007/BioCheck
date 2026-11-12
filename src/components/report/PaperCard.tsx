import { BookOpen, ExternalLink } from 'lucide-react';
import { LiteratureArticle, LiteratureSourceLabel } from '@/lib/pubmed';

type PaperCardProps = {
  paper: LiteratureArticle;
  excerpt?: string;
  isDemo?: boolean;
};

function getPublicationYear(date: string | undefined): string | undefined {
  if (!date) return undefined;
  const match = date.match(/\d{4}/);
  return match ? match[0] : undefined;
}

function getPaperUrl(paper: LiteratureArticle): string | undefined {
  return paper.pubmedUrl ?? paper.europePmcUrl ?? (paper.doi ? `https://doi.org/${paper.doi}` : undefined);
}

function getIdentifier(paper: LiteratureArticle): string | undefined {
  if (paper.pmid) return `PMID ${paper.pmid}`;
  if (paper.doi) return `DOI ${paper.doi}`;
  if (paper.pmcid) return `PMCID ${paper.pmcid}`;
  return undefined;
}

export function PaperCard({ paper, excerpt, isDemo = false }: PaperCardProps) {
  const url = getPaperUrl(paper);
  const identifier = getIdentifier(paper);
  const year = getPublicationYear(paper.publicationDate);
  const sourceLabel: LiteratureSourceLabel = paper.sourceLabel;

  return (
    <article className={`breakdown-paper-card${isDemo ? ' breakdown-paper-card-demo' : ''}`}>
      <div className="paper-card-topline">
        <span className={`paper-type paper-source-${sourceLabel.toLowerCase().replaceAll(' ', '-')}`}>
          <BookOpen size={13} strokeWidth={1.5} /> {sourceLabel}
        </span>
        {isDemo && <span className="demo-badge">DEMO</span>}
        {identifier && <span className="paper-pmid">{identifier}</span>}
      </div>
      <h3>{paper.title}</h3>
      <div className="paper-meta">
        {paper.authors.length > 0 ? <span>{paper.authors.join(', ')}</span> : <span>Authors not available</span>}
        {year && <span>{year}</span>}
        {paper.journal && <span>{paper.journal}</span>}
      </div>
      {excerpt && <p className="breakdown-paper-excerpt">{excerpt}</p>}
      {url && (
        <div className="paper-links">
          <a className="paper-link" href={url} target="_blank" rel="noreferrer">
            View original paper <ExternalLink size={13} strokeWidth={1.5} />
          </a>
        </div>
      )}
    </article>
  );
}
