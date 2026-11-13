// BioCheck evidence analysis edge function.
// Proxies an AI provider server-side so API keys never reach the browser.
// Provider is OpenAI by default (supports JSON mode); swap the call in
// `requestAssessment` to change providers without touching the frontend.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini";

type PaperInput = {
  pmid?: string;
  pmcid?: string;
  doi?: string;
  title: string;
  authors?: string[];
  journal?: string;
  publicationDate?: string;
  abstract?: string;
  articleType?: string;
};

type PaperQuality = {
  identifier: string;
  title: string;
  studyType: string | null;
  sampleSize: string | null;
  publicationYear: string | null;
  isPreliminary: boolean | null;
  limitations: string[];
};

type EvidenceQuality = {
  overallStrength: string;
  strengthRationale: string;
  paperQuality: PaperQuality[];
};

type AssessmentResponse = {
  verdict: string;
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

type EvidenceItem = {
  identifier: string;
  title: string;
  finding: string;
  stance: "supports" | "contradicts" | "qualifies";
  relevance: string;
};

const VALID_VERDICTS = new Set([
  "SUPPORTED",
  "CONTRADICTED",
  "MIXED EVIDENCE",
  "INSUFFICIENT EVIDENCE",
]);

const VALID_QUALITY_LEVELS = new Set([
  "High",
  "Moderate",
  "Low",
  "Insufficient information",
]);

function buildSystemPrompt(): string {
  return [
    "You are BioCheck, a scientific evidence assessment assistant.",
    "You analyze ONLY the literature records provided by the user. You must NOT use general knowledge to answer the claim.",
    "Do not invent papers, authors, DOIs, PMIDs, PMCIDs, journals, or publication details.",
    "If abstracts are missing or evidence is insufficient, state that explicitly rather than guessing.",
    "Distinguish direct evidence from indirect evidence.",
    "Consider study types when available, and identify limitations and conflicts.",
    "Do not treat absence of evidence as evidence of falsity, and do not treat a single study as conclusive.",
    "Do not generate confidence percentages or numerical scores.",
    "Return strict JSON matching the requested schema. Use one verdict from: SUPPORTED, CONTRADICTED, MIXED EVIDENCE, INSUFFICIENT EVIDENCE.",
    "Each evidence item must reference a paper supplied to you using its PMID, PMCID, or DOI as the identifier. If a paper has no identifier, use its title.",
    "For evidence quality assessment: assess the study type, sample size, publication year, and whether the evidence is preliminary or established for each paper, based ONLY on what is explicitly stated in the abstract or metadata.",
    "Do NOT infer sample sizes, study designs, or limitations when they are not available in the retrieved metadata or abstract. Use null for unavailable fields.",
    "Do NOT automatically equate publication in a prestigious journal with high evidence quality.",
    "Do NOT equate the number of papers with scientific certainty.",
    "Assign an overall evidence-strength indicator from: High, Moderate, Low, Insufficient information.",
    "Provide a clear rationale for the evidence-strength indicator that references the actual study characteristics observed.",
    "BioCheck does not perform a formal systematic review or validated scientific risk-of-bias assessment.",
  ].join(" ");
}

function buildUserPrompt(claim: string, papers: PaperInput[]): string {
  const paperRecords = papers.map((paper, index) => {
    const identifiers = [
      paper.pmid ? `PMID: ${paper.pmid}` : null,
      paper.pmcid ? `PMCID: ${paper.pmcid}` : null,
      paper.doi ? `DOI: ${paper.doi}` : null,
    ].filter(Boolean).join(" | ");

    return [
      `Paper ${index + 1}:`,
      `Title: ${paper.title}`,
      identifiers ? `Identifiers: ${identifiers}` : "Identifiers: none",
      paper.authors?.length ? `Authors: ${paper.authors.join(", ")}` : "Authors: unavailable",
      paper.journal ? `Journal: ${paper.journal}` : "Journal: unavailable",
      paper.publicationDate ? `Publication date: ${paper.publicationDate}` : "Publication date: unavailable",
      paper.articleType ? `Article type: ${paper.articleType}` : "Article type: unavailable",
      `Abstract: ${paper.abstract || "No abstract available."}`,
    ].join("\n");
  }).join("\n\n");

  return [
    `Claim to assess: "${claim}"`,
    "",
    `Retrieved literature (${papers.length} papers):`,
    paperRecords || "No papers were retrieved.",
    "",
    "Analyze the retrieved literature and return JSON with these fields:",
    "- verdict: one of SUPPORTED, CONTRADICTED, MIXED EVIDENCE, INSUFFICIENT EVIDENCE",
    "- claim_interpretation: what the claim means in scientific terms",
    "- executive_summary: 2-3 sentence summary of the evidence assessment",
    "- supporting_evidence: array of { identifier, title, finding, stance: \"supports\", relevance }",
    "- contradicting_evidence: array of { identifier, title, finding, stance: \"contradicts\", relevance }",
    "- mixed_or_qualifying_findings: array of { identifier, title, finding, stance: \"qualifies\", relevance }",
    "- limitations: array of strings describing evidence and analysis limitations",
    "- evidence_gaps: array of strings describing what additional research is needed",
    "- overall_assessment: a measured narrative assessment grounded in the retrieved evidence",
    "- evidenceQuality: object with:",
    "    - overallStrength: one of High, Moderate, Low, Insufficient information",
    "    - strengthRationale: explanation of why this strength was assigned, referencing actual study characteristics",
    "    - paperQuality: array of { identifier, title, studyType, sampleSize, publicationYear, isPreliminary, limitations } for each paper",
    "        - studyType: the study type if explicitly stated (e.g. in vitro, animal study, observational study, randomized controlled trial, systematic review, meta-analysis), or null if not available",
    "        - sampleSize: the sample size if explicitly stated in the abstract, or null if not available",
    "        - publicationYear: the publication year, or null if not available",
    "        - isPreliminary: true if the evidence appears preliminary (early-stage, pilot, or exploratory work), false if it appears established (confirmed, replicated, or widely accepted), or null if not determinable",
    "        - limitations: array of strings describing important study limitations explicitly mentioned or evident from the abstract; empty array if none identified",
    "Only cite papers from the retrieved literature above. If no papers were retrieved or evidence is insufficient, return INSUFFICIENT EVIDENCE with empty evidence arrays and evidenceQuality.overallStrength of \"Insufficient information\".",
  ].join("\n");
}

function validateAssessment(raw: unknown): AssessmentResponse {
  if (!raw || typeof raw !== "object") throw new Error("AI returned an invalid response.");
  const candidate = raw as Record<string, unknown>;

  const verdict = typeof candidate.verdict === "string" ? candidate.verdict.toUpperCase() : "";
  if (!VALID_VERDICTS.has(verdict)) throw new Error("AI returned an unrecognized verdict.");

  const coerceString = (value: unknown, fallback: string): string =>
    typeof value === "string" && value.trim() ? value.trim() : fallback;

  const coerceStringArray = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim()).map((item) => item.trim()) : [];

  const coerceEvidence = (value: unknown): EvidenceItem[] => {
    if (!Array.isArray(value)) return [];
    return value.map((item) => {
      const record = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const stance = record.stance;
      return {
        identifier: coerceString(record.identifier, ""),
        title: coerceString(record.title, "Untitled record"),
        finding: coerceString(record.finding, "Finding not described."),
        relevance: coerceString(record.relevance, "Relevance not described."),
        stance: stance === "supports" || stance === "contradicts" || stance === "qualifies" ? stance : "qualifies",
      };
    }).filter((item) => item.identifier || item.title !== "Untitled record");
  };

  const coercePaperQuality = (value: unknown): PaperQuality[] => {
    if (!Array.isArray(value)) return [];
    return value.map((item) => {
      const record = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      const studyType = typeof record.studyType === "string" && record.studyType.trim() ? record.studyType.trim() : null;
      const sampleSize = typeof record.sampleSize === "string" && record.sampleSize.trim() ? record.sampleSize.trim() : null;
      const publicationYear = typeof record.publicationYear === "string" && record.publicationYear.trim() ? record.publicationYear.trim() : null;
      const isPreliminary = typeof record.isPreliminary === "boolean" ? record.isPreliminary : null;
      return {
        identifier: coerceString(record.identifier, ""),
        title: coerceString(record.title, "Untitled record"),
        studyType,
        sampleSize,
        publicationYear,
        isPreliminary,
        limitations: coerceStringArray(record.limitations),
      };
    }).filter((item) => item.identifier || item.title !== "Untitled record");
  };

  const coerceEvidenceQuality = (value: unknown): EvidenceQuality => {
    const record = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
    const strengthRaw = typeof record.overallStrength === "string" ? record.overallStrength.trim() : "";
    const overallStrength = [...VALID_QUALITY_LEVELS].find((level) => level.toLowerCase() === strengthRaw.toLowerCase()) ?? "Insufficient information";
    return {
      overallStrength,
      strengthRationale: coerceString(record.strengthRationale, "The AI did not provide a rationale for the evidence-strength indicator."),
      paperQuality: coercePaperQuality(record.paperQuality),
    };
  };

  return {
    verdict,
    claim_interpretation: coerceString(candidate.claim_interpretation, "The AI did not provide a claim interpretation."),
    executive_summary: coerceString(candidate.executive_summary, "The AI did not provide an executive summary."),
    supporting_evidence: coerceEvidence(candidate.supporting_evidence),
    contradicting_evidence: coerceEvidence(candidate.contradicting_evidence),
    mixed_or_qualifying_findings: coerceEvidence(candidate.mixed_or_qualifying_findings),
    limitations: coerceStringArray(candidate.limitations),
    evidence_gaps: coerceStringArray(candidate.evidence_gaps),
    overall_assessment: coerceString(candidate.overall_assessment, "The AI did not provide an overall assessment."),
    evidenceQuality: coerceEvidenceQuality(candidate.evidenceQuality),
  };
}

async function requestAssessment(claim: string, papers: PaperInput[]): Promise<AssessmentResponse> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured.");

  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemPrompt() },
        { role: "user", content: buildUserPrompt(claim, papers) },
      ],
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "unknown");
    throw new Error(`AI provider request failed (${response.status}): ${errorText}`);
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("AI provider returned no message content.");

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("AI provider returned malformed JSON.");
  }

  return validateAssessment(parsed);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed." }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const claim = typeof body?.claim === "string" ? body.claim.trim() : "";
    const papers = Array.isArray(body?.papers) ? body.papers : [];

    if (!claim) {
      return new Response(JSON.stringify({ error: "A claim is required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (papers.length === 0) {
      return new Response(JSON.stringify({
        assessment: {
          verdict: "INSUFFICIENT EVIDENCE",
          claim_interpretation: "No retrieved literature was available for analysis.",
          executive_summary: "BioCheck could not analyze this claim because no papers were retrieved from PubMed or Europe PMC.",
          supporting_evidence: [],
          contradicting_evidence: [],
          mixed_or_qualifying_findings: [],
          limitations: ["No literature was retrieved, so no evidence-based assessment could be performed."],
          evidence_gaps: ["A literature search that returns relevant papers is required before an assessment can be made."],
          overall_assessment: "Without retrieved literature, BioCheck cannot provide an evidence-based assessment of this claim.",
          evidenceQuality: {
            overallStrength: "Insufficient information",
            strengthRationale: "No literature was retrieved, so no evidence quality assessment could be performed.",
            paperQuality: [],
          },
        },
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({
        error: "AI analysis is not configured. The OPENAI_API_KEY secret must be set on the server.",
      }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const assessment = await requestAssessment(claim, papers);
    return new Response(JSON.stringify({ assessment }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unexpected error occurred during analysis.";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
