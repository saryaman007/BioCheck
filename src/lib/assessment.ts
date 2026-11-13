import { LiteratureArticle } from '@/lib/pubmed';

export type Verdict = 'SUPPORTED' | 'CONTRADICTED' | 'MIXED EVIDENCE' | 'INSUFFICIENT EVIDENCE';

export type EvidenceItem = {
  identifier: string;
  title: string;
  finding: string;
  stance: 'supports' | 'contradicts' | 'qualifies';
  relevance: string;
};

export type QualityLevel = 'High' | 'Moderate' | 'Low' | 'Insufficient information';

export type PaperQuality = {
  identifier: string;
  title: string;
  studyType: string | null;
  sampleSize: string | null;
  publicationYear: string | null;
  isPreliminary: boolean | null;
  limitations: string[];
};

export type EvidenceQuality = {
  overallStrength: QualityLevel;
  strengthRationale: string;
  paperQuality: PaperQuality[];
};

export type Assessment = {
  verdict: Verdict;
  claim_interpretation: string;
  executive_summary: string;
  supporting_evidence: EvidenceItem[];
  contradicting_evidence: EvidenceItem[];
  mixed_or_qualifying_findings: EvidenceItem[];
  limitations: string[];
  evidence_gaps: string[];
  overall_assessment: string;
  evidenceQuality: EvidenceQuality;
};

export type AssessmentResult =
  | { ok: true; assessment: Assessment }
  | { ok: false; error: string; status: 'missing-credentials' | 'api-error' | 'invalid-response' };

type RawEvidenceItem = {
  identifier?: string;
  title?: string;
  finding?: string;
  stance?: string;
  relevance?: string;
};

type RawPaperQuality = {
  identifier?: string;
  title?: string;
  studyType?: string;
  sampleSize?: string;
  publicationYear?: string;
  isPreliminary?: boolean;
  limitations?: unknown;
};

type RawEvidenceQuality = {
  overallStrength?: string;
  strengthRationale?: string;
  paperQuality?: RawPaperQuality[];
};

type RawAssessment = {
  verdict?: string;
  claim_interpretation?: string;
  executive_summary?: string;
  supporting_evidence?: RawEvidenceItem[];
  contradicting_evidence?: RawEvidenceItem[];
  mixed_or_qualifying_findings?: RawEvidenceItem[];
  limitations?: unknown;
  evidence_gaps?: unknown;
  overall_assessment?: string;
  evidenceQuality?: RawEvidenceQuality;
};

const VALID_VERDICTS: Verdict[] = ['SUPPORTED', 'CONTRADICTED', 'MIXED EVIDENCE', 'INSUFFICIENT EVIDENCE'];
const VALID_QUALITY_LEVELS: QualityLevel[] = ['High', 'Moderate', 'Low', 'Insufficient information'];

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim()).map((item) => item.trim());
}

function asEvidenceItems(value: unknown): EvidenceItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const raw = (item && typeof item === 'object' ? item : {}) as RawEvidenceItem;
    const stance = raw.stance === 'supports' || raw.stance === 'contradicts' || raw.stance === 'qualifies'
      ? raw.stance
      : 'qualifies';
    return {
      identifier: typeof raw.identifier === 'string' ? raw.identifier.trim() : '',
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Untitled record',
      finding: typeof raw.finding === 'string' && raw.finding.trim() ? raw.finding.trim() : 'Finding not described.',
      relevance: typeof raw.relevance === 'string' && raw.relevance.trim() ? raw.relevance.trim() : 'Relevance not described.',
      stance,
    };
  }).filter((item) => item.identifier || item.title !== 'Untitled record');
}

function asPaperQuality(value: unknown): PaperQuality[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const raw = (item && typeof item === 'object' ? item : {}) as RawPaperQuality;
    return {
      identifier: typeof raw.identifier === 'string' ? raw.identifier.trim() : '',
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Untitled record',
      studyType: typeof raw.studyType === 'string' && raw.studyType.trim() ? raw.studyType.trim() : null,
      sampleSize: typeof raw.sampleSize === 'string' && raw.sampleSize.trim() ? raw.sampleSize.trim() : null,
      publicationYear: typeof raw.publicationYear === 'string' && raw.publicationYear.trim() ? raw.publicationYear.trim() : null,
      isPreliminary: typeof raw.isPreliminary === 'boolean' ? raw.isPreliminary : null,
      limitations: asStringArray(raw.limitations),
    };
  }).filter((item) => item.identifier || item.title !== 'Untitled record');
}

function asEvidenceQuality(value: unknown): EvidenceQuality {
  const raw = (value && typeof value === 'object' ? value : {}) as RawEvidenceQuality;
  const strengthRaw = typeof raw.overallStrength === 'string' ? raw.overallStrength.trim() : '';
  const overallStrength = VALID_QUALITY_LEVELS.find((level) => level.toLowerCase() === strengthRaw.toLowerCase()) ?? 'Insufficient information';
  return {
    overallStrength,
    strengthRationale: typeof raw.strengthRationale === 'string' && raw.strengthRationale.trim() ? raw.strengthRationale.trim() : 'The AI did not provide a rationale for the evidence-strength indicator.',
    paperQuality: asPaperQuality(raw.paperQuality),
  };
}

function validateAssessment(raw: RawAssessment): Assessment {
  const verdict = VALID_VERDICTS.find((valid) => valid === (raw.verdict ?? '').toUpperCase());
  if (!verdict) throw new Error('The AI returned an unrecognized verdict.');

  return {
    verdict,
    claim_interpretation: raw.claim_interpretation?.trim() || 'The AI did not provide a claim interpretation.',
    executive_summary: raw.executive_summary?.trim() || 'The AI did not provide an executive summary.',
    supporting_evidence: asEvidenceItems(raw.supporting_evidence),
    contradicting_evidence: asEvidenceItems(raw.contradicting_evidence),
    mixed_or_qualifying_findings: asEvidenceItems(raw.mixed_or_qualifying_findings),
    limitations: asStringArray(raw.limitations),
    evidence_gaps: asStringArray(raw.evidence_gaps),
    overall_assessment: raw.overall_assessment?.trim() || 'The AI did not provide an overall assessment.',
    evidenceQuality: asEvidenceQuality(raw.evidenceQuality),
  };
}

export type CitationMatch = {
  article: LiteratureArticle;
  isValid: boolean;
};

export function matchCitation(identifier: string, articles: LiteratureArticle[]): CitationMatch | null {
  const normalized = identifier.trim().toLowerCase().replace(/^doi:\s*/, '');
  if (!normalized) return null;

  const match = articles.find((article) => {
    const candidates = [
      article.pmid,
      article.pmcid,
      article.doi,
      article.title,
    ].filter((value): value is string => Boolean(value?.trim())).map((value) => value.trim().toLowerCase());
    return candidates.some((candidate) => candidate === normalized || candidate.includes(normalized) || normalized.includes(candidate));
  });

  return match ? { article: match, isValid: true } : null;
}

function linkForArticle(article: LiteratureArticle): string | undefined {
  return article.pubmedUrl ?? article.europePmcUrl ?? (article.doi ? `https://doi.org/${article.doi}` : undefined);
}

export type ValidatedEvidenceItem = EvidenceItem & {
  matchedArticle?: LiteratureArticle;
  url?: string;
  isInvalid: boolean;
};

export function validateCitations(assessment: Assessment, articles: LiteratureArticle[]): Assessment {
  const validate = (items: EvidenceItem[]): ValidatedEvidenceItem[] =>
    items.map((item) => {
      const match = matchCitation(item.identifier, articles);
      return {
        ...item,
        matchedArticle: match?.article,
        url: match ? linkForArticle(match.article) : undefined,
        isInvalid: !match,
      };
    });

  return {
    ...assessment,
    supporting_evidence: validate(assessment.supporting_evidence),
    contradicting_evidence: validate(assessment.contradicting_evidence),
    mixed_or_qualifying_findings: validate(assessment.mixed_or_qualifying_findings),
  };
}

type AnalyzeRequest = {
  claim: string;
  papers: LiteratureArticle[];
};

export async function requestAssessment({ claim, papers }: AnalyzeRequest): Promise<AssessmentResult> {
  const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-evidence`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Client-Info': 'biocheck-web',
  };
  if (import.meta.env.VITE_SUPABASE_ANON_KEY) {
    headers.Authorization = `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`;
    headers.Apikey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  }

  let response: Response;
  try {
    response = await fetch(functionUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        claim,
        papers: papers.map((paper) => ({
          pmid: paper.pmid,
          pmcid: paper.pmcid,
          doi: paper.doi,
          title: paper.title,
          authors: paper.authors,
          journal: paper.journal,
          publicationDate: paper.publicationDate,
          abstract: paper.abstract,
          articleType: paper.articleType,
        })),
      }),
    });
  } catch {
    return { ok: false, error: 'The evidence analysis service could not be reached.', status: 'api-error' };
  }

  if (response.status === 503) {
    return { ok: false, error: 'AI analysis is not configured. The OPENAI_API_KEY server secret must be set.', status: 'missing-credentials' };
  }

  if (!response.ok) {
    let message = `The analysis request failed (${response.status}).`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch { /* keep default */ }
    return { ok: false, error: message, status: 'api-error' };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { ok: false, error: 'The analysis service returned an unreadable response.', status: 'invalid-response' };
  }

  const rawAssessment = (body as { assessment?: RawAssessment }).assessment;
  if (!rawAssessment || typeof rawAssessment !== 'object') {
    return { ok: false, error: 'The analysis service did not return an assessment.', status: 'invalid-response' };
  }

  try {
    return { ok: true, assessment: validateAssessment(rawAssessment) };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'The AI response was not valid.';
    return { ok: false, error: message, status: 'invalid-response' };
  }
}
