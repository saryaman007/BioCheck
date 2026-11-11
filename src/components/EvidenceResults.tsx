import { useState } from 'react';
import { ArrowUpRight, BookOpen, FileSearch } from 'lucide-react';
import { LiteratureArticle, LiteratureSourceName } from '@/lib/pubmed';

type EvidenceResultsProps = {
  claim: string;
  results: LiteratureArticle[];
  isLoading: boolean;
  error: string;
  sourceWarnings: string[];
};

type SourceFilter = 'All Sources' | LiteratureSourceName;

const sourceFilters: SourceFilter[] = ['All Sources', 'PubMed', 'Europe PMC'];

function getAbstractExcerpt(abstract: string): string {
  return abstract.length > 320 ? `${abstract.slice(0, 320).trim()}…` : abstract;
}

export function EvidenceResults({ claim, results, isLoading, error, sourceWarnings }: EvidenceResultsProps) {
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('All Sources');
  const [expandedPapers, setExpandedPapers] = useState<Set<string>>(new Set());
  const visibleResults = sourceFilter === 'All Sources'
    ? results
    : results.filter((paper) => paper.sources.includes(sourceFilter));

  function toggleAbstract(pmid: string | undefined, title: string) {
    const key = pmid || title;
    setExpandedPapers((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <section className="evidence-section" id="evidence-results" aria-labelledby="evidence-heading">
      <div className="evidence-header">
        <div>
          <span className="eyebrow">Literature search results</span>
          <h2 id="evidence-heading">Evidence, not verdict.</h2>
          <p className="evidence-query">Query: “{claim}”</p>
        </div>
        {!isLoading && !error && <span className="archive-count">{results.length} unique papers <FileSearch size={15} strokeWidth={1.5} /></span>}
      </div>

      {isLoading && <div className="evidence-state"><span className="state-pulse" /> Searching PubMed and Europe PMC...</div>}
      {!isLoading && error && <div className="evidence-state evidence-error" role="alert">{error}</div>}
      {!isLoading && !error && sourceWarnings.length > 0 && <div className="source-warning" role="status">{sourceWarnings.join(' ')}</div>}
      {!isLoading && !error && results.length === 0 && <div className="evidence-state">No papers were found in either literature source for this claim.</div>}

      {!isLoading && !error && results.length > 0 && (
        <>
          <div className="source-filters" aria-label="Filter literature by source">
            {sourceFilters.map((filter) => (
              <button className={sourceFilter === filter ? 'source-filter source-filter-active' : 'source-filter'} type="button" key={filter} onClick={() => setSourceFilter(filter)} aria-pressed={sourceFilter === filter}>
                {filter}
              </button>
            ))}
          </div>
          {visibleResults.length === 0 ? (
            <div className="evidence-state">No papers from {sourceFilter} are in this combined result set.</div>
          ) : (
            <div className="paper-list">
              {visibleResults.map((paper) => {
                const paperKey = paper.pmid || paper.doi || paper.title;
                const isExpanded = expandedPapers.has(paperKey);
                return (
                  <article className="paper-card" key={paperKey}>
                    <div className="paper-card-topline">
                      <span className={`paper-type paper-source-${paper.sourceLabel.toLowerCase().replaceAll(' ', '-')}`}><BookOpen size={13} strokeWidth={1.5} /> {paper.sourceLabel}</span>
                      <span className="paper-pmid">{paper.pmid ? `PMID ${paper.pmid}` : 'Literature record'}</span>
                    </div>
                    <h3>{paper.title}</h3>
                    <div className="paper-meta">
                      {paper.authors.length > 0 && <span>{paper.authors.join(', ')}</span>}
                      {paper.journal && <span>{paper.journal}</span>}
                      {paper.publicationDate && <span>{paper.publicationDate}</span>}
                    </div>
                    {(paper.articleType || paper.pmcid || paper.doi || paper.isOpenAccess === true) && (
                      <div className="paper-identifiers">
                        {paper.articleType && <span>{paper.articleType}</span>}
                        {paper.pmcid && <span>PMCID {paper.pmcid}</span>}
                        {paper.doi && <a href={`https://doi.org/${paper.doi}`} target="_blank" rel="noreferrer">DOI {paper.doi}</a>}
                        {paper.isOpenAccess === true && <span className="open-access">Open access</span>}
                      </div>
                    )}
                    {paper.abstract && (
                      <div className="abstract-block">
                        <p>{isExpanded ? paper.abstract : getAbstractExcerpt(paper.abstract)}</p>
                        {paper.abstract.length > 320 && <button className="abstract-toggle" type="button" onClick={() => toggleAbstract(paper.pmid, paper.title)}>{isExpanded ? 'Collapse abstract' : 'Read full abstract'}</button>}
                      </div>
                    )}
                    <div className="paper-links">
                      {paper.pubmedUrl && <a className="paper-link" href={paper.pubmedUrl} target="_blank" rel="noreferrer">View on PubMed <ArrowUpRight size={15} strokeWidth={1.5} /></a>}
                      {paper.europePmcUrl && <a className="paper-link" href={paper.europePmcUrl} target="_blank" rel="noreferrer">View on Europe PMC <ArrowUpRight size={15} strokeWidth={1.5} /></a>}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
