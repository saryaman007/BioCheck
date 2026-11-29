import { LiteratureArticle } from '@/lib/pubmed';
import { analyzeEvidenceWithFirebaseAI } from './firebaseAi';
import { isFirebaseConfigured } from './firebase';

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
  inferenceSource?: 'ON_DEVICE' | 'IN_CLOUD';
  modelUsed?: string;
};

export type AssessmentResult =
  | { ok: true; assessment: Assessment }
  | { ok: false; error: string; status: 'missing-credentials' | 'api-error' | 'invalid-response' };

export type RawEvidenceItem = {
  identifier?: string;
  title?: string;
  finding?: string;
  stance?: string;
  relevance?: string;
};

export type RawPaperQuality = {
  identifier?: string;
  title?: string;
  studyType?: string;
  sampleSize?: string;
  publicationYear?: string;
  isPreliminary?: boolean;
  limitations?: unknown;
};

export type RawEvidenceQuality = {
  overallStrength?: string;
  strengthRationale?: string;
  paperQuality?: RawPaperQuality[];
};

export type RawAssessment = {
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
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map((item) => (item as string).trim());
}

function asEvidenceItems(value: unknown): EvidenceItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const raw = (item && typeof item === 'object' ? item : {}) as RawEvidenceItem;
    const stance: 'supports' | 'contradicts' | 'qualifies' = raw.stance === 'supports' || raw.stance === 'contradicts' || raw.stance === 'qualifies'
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

export function validateAssessment(raw: RawAssessment): Assessment {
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
  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      error: 'Firebase AI Logic is not configured. Please add your Firebase credentials to the .env file.',
      status: 'missing-credentials',
    };
  }

  return analyzeEvidenceWithFirebaseAI(claim, papers);
}
