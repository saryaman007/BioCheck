import { getGenerativeModel } from 'firebase/ai';
import { getFirebaseAI, isFirebaseConfigured } from './firebase';
import { LiteratureArticle } from './pubmed';
import { Assessment, RawAssessment, validateAssessment } from './assessment';

export type InferenceModeType = 'prefer_on_device' | 'only_on_device' | 'only_in_cloud';

export type FirebaseAIAnalysisResult =
  | { ok: true; assessment: Assessment }
  | { ok: false; error: string; status: 'missing-credentials' | 'api-error' | 'invalid-response' };

interface ChromeLanguageModelSession {
  prompt: (input: string) => Promise<string>;
  destroy?: () => void;
}

interface ChromeLanguageModelFactory {
  capabilities: () => Promise<{ available: 'readily' | 'after-download' | 'no' }>;
  create: (options?: { systemPrompt?: string }) => Promise<ChromeLanguageModelSession>;
}

export function buildSystemPrompt(): string {
  return [
    'You are BioCheck, a scientific evidence assessment assistant.',
    'You analyze ONLY the literature records provided by the user. You must NOT use general knowledge to answer the claim.',
    'Do not invent papers, authors, DOIs, PMIDs, PMCIDs, journals, or publication details.',
    'If abstracts are missing or evidence is insufficient, state that explicitly rather than guessing.',
    'Distinguish direct evidence from indirect evidence.',
    'Consider study types when available, and identify limitations and conflicts.',
    'Do not treat absence of evidence as evidence of falsity, and do not treat a single study as conclusive.',
    'Do not generate confidence percentages or numerical scores.',
    'Return strict JSON matching the requested schema. Use one verdict from: SUPPORTED, CONTRADICTED, MIXED EVIDENCE, INSUFFICIENT EVIDENCE.',
    'Each evidence item must reference a paper supplied to you using its PMID, PMCID, or DOI as the identifier. If a paper has no identifier, use its title.',
    'For evidence quality assessment: assess the study type, sample size, publication year, and whether the evidence is preliminary or established for each paper, based ONLY on what is explicitly stated in the abstract or metadata.',
    'Do NOT infer sample sizes, study designs, or limitations when they are not available in the retrieved metadata or abstract. Use null for unavailable fields.',
    'Do NOT automatically equate publication in a prestigious journal with high evidence quality.',
    'Do NOT equate the number of papers with scientific certainty.',
    'Assign an overall evidence-strength indicator from: High, Moderate, Low, Insufficient information.',
    'Provide a clear rationale for the evidence-strength indicator that references the actual study characteristics observed.',
    'BioCheck does not perform a formal systematic review or validated scientific risk-of-bias assessment.',
  ].join(' ');
}

export function buildUserPrompt(claim: string, papers: LiteratureArticle[]): string {
  // Cap at top 10 most relevant papers to stay within Gemini Nano's fast on-device context window'Gemini 2.5 Flash (Cloud)'
  const selectedPapers = papers.slice(0, 10);
  const paperRecords = selectedPapers.map((paper, index) => {
    const identifiers = [
      paper.pmid ? `PMID: ${paper.pmid}` : null,
      paper.pmcid ? `PMCID: ${paper.pmcid}` : null,
      paper.doi ? `DOI: ${paper.doi}` : null,
    ].filter(Boolean).join(' | ');

    // Truncate overly long abstracts to 600 chars to remain fast on-device
    let abstract = paper.abstract || 'No abstract available.';
    if (abstract.length > 600) {
      abstract = abstract.slice(0, 600).trim() + '…';
    }

    return [
      `Paper ${index + 1}:`,
      `Title: ${paper.title}`,
      identifiers ? `Identifiers: ${identifiers}` : 'Identifiers: none',
      paper.authors?.length ? `Authors: ${paper.authors.join(', ')}` : 'Authors: unavailable',
      paper.journal ? `Journal: ${paper.journal}` : 'Journal: unavailable',
      paper.publicationDate ? `Publication date: ${paper.publicationDate}` : 'Publication date: unavailable',
      paper.articleType ? `Article type: ${paper.articleType}` : 'Article type: unavailable',
      `Abstract: ${abstract}`,
    ].join('\n');
  }).join('\n\n');

  return [
    `Claim to assess: "${claim}"`,
    '',
    `Retrieved literature (${selectedPapers.length} papers):`,
    paperRecords || 'No papers were retrieved.',
    '',
    'Analyze the retrieved literature and return JSON with these fields:',
    '- verdict: one of SUPPORTED, CONTRADICTED, MIXED EVIDENCE, INSUFFICIENT EVIDENCE',
    '- claim_interpretation: what the claim means in scientific terms',
    '- executive_summary: 2-3 sentence summary of the evidence assessment',
    '- supporting_evidence: array of { identifier, title, finding, stance: "supports", relevance }',
    '- contradicting_evidence: array of { identifier, title, finding, stance: "contradicts", relevance }',
    '- mixed_or_qualifying_findings: array of { identifier, title, finding, stance: "qualifies", relevance }',
    '- limitations: array of strings describing evidence and analysis limitations',
    '- evidence_gaps: array of strings describing what additional research is needed',
    '- overall_assessment: a measured narrative assessment grounded in the retrieved evidence',
    '- evidenceQuality: object with:',
    '    - overallStrength: one of High, Moderate, Low, Insufficient information',
    '    - strengthRationale: explanation of why this strength was assigned, referencing actual study characteristics',
    '    - paperQuality: array of { identifier, title, studyType, sampleSize, publicationYear, isPreliminary, limitations } for each paper',
    '        - studyType: the study type if explicitly stated (e.g. in vitro, animal study, observational study, randomized controlled trial, systematic review, meta-analysis), or null if not available',
    '        - sampleSize: the sample size if explicitly stated in the abstract, or null if not available',
    '        - publicationYear: the publication year, or null if not available',
    '        - isPreliminary: true if the evidence appears preliminary (early-stage, pilot, or exploratory work), false if it appears established (confirmed, replicated, or widely accepted), or null if not determinable',
    '        - limitations: array of strings describing important study limitations explicitly mentioned or evident from the abstract; empty array if none identified',
    'Only cite papers from the retrieved literature above. If no papers were retrieved or evidence is insufficient, return INSUFFICIENT EVIDENCE with empty evidence arrays and evidenceQuality.overallStrength of "Insufficient information".',
  ].join('\n');
}

/**
 * Extracts and cleans JSON text, even if wrapped in markdown code fences or preamble text.
 */
function cleanJsonText(rawText: string): string {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }

  return cleaned;
}

/**
 * Checks Chrome Built-in AI (Gemini Nano) availability in the current browser.
 */
export async function checkGeminiNanoAvailability(): Promise<'readily' | 'after-download' | 'no' | 'unsupported'> {
  if (typeof window === 'undefined') return 'unsupported';
  try {
    const globalAI = (window as unknown as {
      ai?: {
        languageModel?: ChromeLanguageModelFactory;
      };
    }).ai;
    if (globalAI?.languageModel?.capabilities) {
      const caps = await globalAI.languageModel.capabilities();
      return caps.available;
    }
  } catch {
    // ignore
  }
  return 'unsupported';
}

/**
 * Attempts to execute the prompt on-device using Chrome's Built-in AI (Gemini Nano).
 */
async function tryOnDeviceGeminiNano(userPrompt: string): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  try {
    const globalAI = (window as unknown as {
      ai?: {
        languageModel?: ChromeLanguageModelFactory;
      };
    }).ai;

    if (!globalAI?.languageModel) return null;

    const capabilities = await globalAI.languageModel.capabilities();
    if (capabilities.available !== 'readily') {
      console.info('[Gemini Nano] On-device model status:', capabilities.available);
      return null;
    }

    console.info('[Gemini Nano] Running assessment on-device via Chrome Built-in AI...');
    const session = await globalAI.languageModel.create({
      systemPrompt: buildSystemPrompt(),
    });

    try {
      const response = await session.prompt(userPrompt);
      return response;
    } finally {
      session.destroy?.();
    }
  } catch (err) {
    console.warn('[Gemini Nano] On-device assessment note:', err);
    return null;
  }
}

/**
 * Analyzes biomedical claim and literature using hybrid AI inference:
 * 1. Executes on-device via Gemini Nano (Chrome Prompt API) if available.
 * 2. Seamlessly falls back to cloud Gemini 2.5 Flash via Firebase AI Logic.
 * 3. Protected by Firebase App Check attestation.
 */
export async function analyzeEvidenceWithFirebaseAI(
  claim: string,
  papers: LiteratureArticle[]
): Promise<FirebaseAIAnalysisResult> {
  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      error: 'Firebase is not configured. Please supply your Firebase credentials in .env to enable AI evidence assessment.',
      status: 'missing-credentials',
    };
  }

  let ai;
  try {
    ai = getFirebaseAI();
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to initialize Firebase AI service.';
    return { ok: false, error: msg, status: 'missing-credentials' };
  }

  try {
    const userPrompt = buildUserPrompt(claim, papers);
    let rawText: string | null = null;
    let inferenceSource: 'ON_DEVICE' | 'IN_CLOUD' = 'IN_CLOUD';

    // 1. Attempt on-device Gemini Nano execution first
    rawText = await tryOnDeviceGeminiNano(userPrompt);

    if (rawText) {
      inferenceSource = 'ON_DEVICE';
    } else {
      // 2. Cloud fallback: Firebase AI Logic (Gemini 2.5 Flash)
      const model = getGenerativeModel(ai, {
        model: 'gemini-3.5-flash-lite',
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
        systemInstruction: buildSystemPrompt(),
      });

      const result = await model.generateContent(userPrompt);
      const response = await result.response;
      rawText = response.text();
      inferenceSource = 'IN_CLOUD';
    }

    if (!rawText) {
      return { ok: false, error: 'The AI model returned an empty response.', status: 'invalid-response' };
    }

    const cleanedText = cleanJsonText(rawText);
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleanedText);
    } catch {
      return { ok: false, error: 'The AI service returned an unreadable response format.', status: 'invalid-response' };
    }

    const modelUsed = inferenceSource === 'ON_DEVICE' ? 'Gemini Nano (On-Device)' : 'Gemini 3.5 Flash-Lite (Cloud)';
    const validatedAssessment = validateAssessment(parsed as RawAssessment);
    validatedAssessment.inferenceSource = inferenceSource;
    validatedAssessment.modelUsed = modelUsed;

    return {
      ok: true,
      assessment: validatedAssessment,
    };
  } catch (error: unknown) {
    console.error('[Firebase AI Logic] Evidence assessment error:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);

    // Differentiate App Check and authentication issues
    if (errorMessage.toLowerCase().includes('app-check') || errorMessage.toLowerCase().includes('permission-denied')) {
      return {
        ok: false,
        error: 'Firebase App Check or permission denied. Verify that App Check debug tokens or reCAPTCHA are registered for this app, and that Firebase AI Logic is provisioned (`npx firebase-tools init ailogic`).',
        status: 'api-error',
      };
    }

    if (errorMessage.toLowerCase().includes('quota') || errorMessage.toLowerCase().includes('429')) {
      return {
        ok: false,
        error: 'Gemini API quota exceeded. Please wait a moment or check your Firebase quota limits.',
        status: 'api-error',
      };
    }

    return {
      ok: false,
      error: `AI Assessment failed: ${errorMessage}`,
      status: 'api-error',
    };
  }
}