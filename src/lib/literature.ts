import { LiteratureArticle, LiteratureSourceName } from '@/lib/pubmed';
import { searchEuropePmc } from '@/lib/europePmc';
import { searchPubMed } from '@/lib/pubmed';

export type LiteratureSearchOutcome = {
  results: LiteratureArticle[];
  sourceErrors: string[];
  pubmedCount: number;
  europePmcCount: number;
};

function normalize(value: string | undefined): string | undefined {
  return value?.trim().toLowerCase().replace(/^doi:\s*/, '') || undefined;
}

function mergeArticle(existing: LiteratureArticle, incoming: LiteratureArticle): LiteratureArticle {
  const sources = Array.from(new Set([...existing.sources, ...incoming.sources])) as LiteratureSourceName[];
  return {
    ...existing,
    ...Object.fromEntries(Object.entries(incoming).filter(([, value]) => value !== undefined && value !== '')),
    authors: existing.authors.length > 0 ? existing.authors : incoming.authors,
    abstract: existing.abstract || incoming.abstract,
    sources,
    sourceLabel: sources.length > 1 ? 'Both Sources' : sources[0],
  } as LiteratureArticle;
}

function deduplicateArticles(articles: LiteratureArticle[]): LiteratureArticle[] {
  const byIdentifier = new Map<string, LiteratureArticle>();
  const unkeyed: LiteratureArticle[] = [];

  for (const article of articles) {
    const identifiers = [article.pmid, article.doi, article.pmcid]
      .map(normalize)
      .filter((identifier): identifier is string => Boolean(identifier));
    const existingKey = identifiers.find((identifier) => byIdentifier.has(identifier));

    if (existingKey) {
      const merged = mergeArticle(byIdentifier.get(existingKey) as LiteratureArticle, article);
      for (const identifier of identifiers) byIdentifier.set(identifier, merged);
      continue;
    }

    if (identifiers.length === 0) {
      unkeyed.push(article);
      continue;
    }

    for (const identifier of identifiers) byIdentifier.set(identifier, article);
  }

  return Array.from(new Set([...byIdentifier.values(), ...unkeyed]));
}

export async function searchLiterature(claim: string): Promise<LiteratureSearchOutcome> {
  const [pubmedResult, europePmcResult] = await Promise.allSettled([
    searchPubMed(claim),
    searchEuropePmc(claim),
  ]);
  const pubmedArticles = pubmedResult.status === 'fulfilled' ? pubmedResult.value : [];
  const europePmcArticles = europePmcResult.status === 'fulfilled' ? europePmcResult.value : [];
  const sourceErrors: string[] = [];

  if (pubmedResult.status === 'rejected') sourceErrors.push(pubmedResult.reason instanceof Error ? `PubMed: ${pubmedResult.reason.message}` : 'PubMed could not be reached.');
  if (europePmcResult.status === 'rejected') sourceErrors.push(europePmcResult.reason instanceof Error ? `Europe PMC: ${europePmcResult.reason.message}` : 'Europe PMC could not be reached.');
  if (sourceErrors.length === 2) throw new Error(sourceErrors.join(' '));

  return {
    results: deduplicateArticles([...pubmedArticles, ...europePmcArticles]),
    sourceErrors,
    pubmedCount: pubmedArticles.length,
    europePmcCount: europePmcArticles.length,
  };
}
