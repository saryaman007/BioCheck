# Project memory

## Product intent & audience

- BioCheck is a biomedical research and evidence assessment tool: users submit claims, the system retrieves relevant papers from PubMed and Europe PMC, and AI assesses the evidence to provide verified verdicts and study quality breakdowns.
- Aimed at researchers, fact-checkers, clinicians, and biotech analysts who need literature-backed claim evaluations.

## Visual design & UX direction

- Editorial dark theme with Georgia serif headings, Courier New monospace metadata, and subtle muted purple/sage/gold accents.
- Responsive layout with claim input, literature search results list, structured AI verdict badge, supporting/contradicting breakdowns, and paper quality analysis.
- Live indicator tags for AI inference engine: `⚡ On-Device: Gemini Nano` vs `☁️ Cloud: Gemini 2.5 Flash`.

## Decisions, constraints & rationale

- **Frontend**: Vite + React 18 (TypeScript), Tailwind CSS, Lucide React icons, `@/` path alias to `src/`.
- **Literature Retrieval**: Direct client-side queries to PubMed E-utilities and Europe PMC Search APIs with deduplication across PMID, PMCID, and DOI.
- **AI Backend**: **Firebase AI Logic** (`firebase/ai`) with Google AI Backend (`gemini-2.5-flash`).
- **Hybrid Inference**: Configured with `InferenceMode.PREFER_ON_DEVICE` to run **Gemini Nano** locally via Chrome Built-in AI / Prompt API whenever supported, with seamless automatic fallback to cloud **Gemini 2.5 Flash**.
- **Security & Attestation**: **Firebase App Check** (`firebase/app-check`) using reCAPTCHA v3 / Enterprise in production and automatic debug token logging during local development (`localhost`).
- **History**: Local storage persistence via `src/lib/history.ts`.
