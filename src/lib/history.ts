import { LiteratureArticle } from '@/lib/pubmed';
import { Assessment } from '@/lib/assessment';

export type SearchStatus = 'Searching' | 'Complete' | 'No papers found' | 'Failed';

export type SearchHistoryEntry = {
  id: string;
  claim: string;
  submittedAt: string;
  paperCount: number;
  pubmedCount: number;
  europePmcCount: number;
  status: SearchStatus;
  sourceWarnings?: string[];
  error?: string;
  results: LiteratureArticle[];
  assessment?: Assessment | null;
  assessmentError?: string;
  assessmentStatus?: 'missing-credentials' | 'api-error' | 'invalid-response' | '';
};

const STORAGE_KEY = 'biocheck-search-history';

export function loadSearchHistory(): SearchHistoryEntry[] {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];

  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is SearchHistoryEntry => {
      if (!entry || typeof entry !== 'object') return false;
      const candidate = entry as Partial<SearchHistoryEntry>;
      return typeof candidate.id === 'string'
        && typeof candidate.claim === 'string'
        && typeof candidate.submittedAt === 'string'
        && typeof candidate.paperCount === 'number'
        && Array.isArray(candidate.results);
    }).map((entry) => ({
      ...entry,
      pubmedCount: entry.pubmedCount ?? 0,
      europePmcCount: entry.europePmcCount ?? 0,
      sourceWarnings: entry.sourceWarnings ?? [],
      assessment: entry.assessment ?? null,
      assessmentError: entry.assessmentError ?? '',
      assessmentStatus: entry.assessmentStatus ?? '',
      results: entry.results.map((result) => {
        const legacyResult = result as LiteratureArticle & { url?: string };
        return legacyResult.sources?.length
          ? legacyResult
          : {
              ...legacyResult,
              sources: ['PubMed' as const],
              sourceLabel: 'PubMed' as const,
              pubmedUrl: legacyResult.pubmedUrl ?? legacyResult.url,
            };
      }),
      ...(entry.status === 'Searching' ? { status: 'Failed' as const, error: 'Search interrupted before results were saved.' } : {}),
    }));
  } catch {
    return [];
  }
}

export function saveSearchHistory(entries: SearchHistoryEntry[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function createSearchId(): string {
  return `BC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}
