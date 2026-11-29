# BioCheck — Scientific Evidence Checker for Biotechnology Claims

BioCheck is an independent evidence examination desk designed to evaluate biotechnology and biomedical assertions against peer-reviewed scientific literature retrieved from global repositories.

---

## Problem Statement

Biotechnology claims move fast—often outpacing public understanding and rigorous scientific consensus. Between press releases, preliminary preprints, and commercial wellness narratives, evaluating what the scientific community actually knows can be overwhelming. Non-specialists and researchers alike face significant hurdles:
- Determining whether an assertion is backed by empirical research or mere speculation.
- Identifying contradicting studies and nuance often omitted from promotional headlines.
- Synthesizing large volumes of complex medical abstracts without technical distortion.

---

## Value Proposition

BioCheck bridges the gap between scientific literature and public health inquiries. Rather than answering queries from ungrounded parametric model memory, BioCheck anchors every assessment to verifiable, peer-reviewed publications. It transparently visualizes supporting data, contradictory evidence, research limitations, and evidence gaps, providing a balanced synthesis without artificially resolving genuine scientific debates.

---

## Implemented Features

- **Multi-Source Literature Retrieval**: Simultaneously queries NCBI PubMed and Europe PMC REST APIs to retrieve relevant scientific publications.
- **Automated Deduplication & Entity Merging**: Merges overlapping citations across PubMed and Europe PMC using PMIDs, PMCIDs, and DOIs.
- **Hybrid AI Assessment Engine**:
  - **On-Device Inference**: Evaluates claims directly inside Chrome using Built-in Gemini Nano (`window.ai.languageModel`) for zero-latency, private analysis.
  - **Cloud Fallback**: Leverages Firebase AI Logic (`firebase/ai`) with Google's Gemini models (`gemini-3.5-flash-lite`) when on-device execution is unavailable.
- **Structured Evidence Synthesis**:
  - **Scientific Verdict**: Distinct verdicts categorized into `SUPPORTED`, `CONTRADICTED`, `MIXED EVIDENCE`, and `INSUFFICIENT EVIDENCE`.
  - **Evidence Stance Breakdown**: Categorizes studies into *Supporting Findings*, *Contradicting Findings*, and *Mixed or Qualifying Findings*.
  - **Study Quality & Limitations**: Extracts study designs, sample sizes, publication years, preliminary status, and stated research boundaries.
  - **Evidence Gaps**: Identifies unaddressed questions where further research is needed.
- **Interactive Evidence Verification**:
  - Programmatic citation matching against retrieved papers.
  - Direct outbound links to PubMed, Europe PMC, and DOI resolver.
  - Full abstract drawers for primary source inspection.
- **Local Permanent Archive**:
  - **All Claims**: Searchable list of all past queries saved in browser storage (`localStorage`).
  - **By Topic**: Deterministic scientific categorization (Genomics, Immunotherapy, Longevity, Neuroscience, etc.).
  - **By Verdict**: Groups archives by evidence confidence level with collapsible accordions.
  - **Zero-API Reopening**: Previously analyzed reports open instantly from local storage without recalling Gemini.
- **Editorial UI & Modals**:
  - Methodology modal detailing workflow and evidence scoring criteria.
  - About modal providing platform context and background.
  - Interactive Demo Mode demonstrating evidence report capabilities with sample data.

---

## Literature Retrieval Pipeline

BioCheck connects to open biomedical repositories over standard HTTP protocols:
1. **NCBI PubMed**: Uses Entrez E-utilities (`esearch.fcgi` and `efetch.fcgi`) to search biomedical literature and parse structured XML abstracts, publication dates, and author lists.
2. **Europe PMC**: Uses the Europe PMC REST API (`/webservices/rest/search`) with core metadata retrieval to cross-reference open-access papers and citations.
3. **Deduplication Engine**: Normalizes DOIs, PMIDs, and PMCIDs across both sources into unified `LiteratureArticle` records.

---

## Firebase AI Logic & Gemini Integration

BioCheck integrates Firebase AI Logic using the modern modular SDK (`@firebase/ai` v1.4.1 / `firebase` v11.3.1):
- **Backend Protocol**: Configured with `GoogleAIBackend`, interfacing directly with Google's Gemini Developer API.
- **App Check Attestation**: Secured by Firebase App Check (`firebase/app-check`) using `CustomProvider` for local testing and debug token exchange.
- **Structured Generation**: Utilizes strict JSON schema output formatting (`responseMimeType: 'application/json'`) and zero-hallucination system prompts ensuring findings reference supplied paper identifiers.

---

## Architecture Overview

```
                      +---------------------------------------+
                      |               BioCheck                |
                      |         (React 18 + Vite SPA)         |
                      +-------------------+-------------------+
                                          |
                      +-------------------+-------------------+
                      |         Literature Retrieval          |
                      |       PubMed & Europe PMC APIs        |
                      +-------------------+-------------------+
                                          |
                                 [ Retrieved Papers ]
                                          |
                                          v
                      +-------------------+-------------------+
                      |        Firebase AI Logic SDK          |
                      |   (firebase/ai + firebase/app-check)  |
                      +-------------------+-------------------+
                                          |
                               Hybrid Inference Routing
                                          |
                     +--------------------+--------------------+
                     |                                         |
            [Gemini Nano Available?]                           |
              /                     \                          |
           YES                       NO                        |
            v                         v                        |
+-----------------------+  +------------------------+          |
|  Gemini Nano          |  |  Gemini 3.5 Flash Lite |          |
|  (On-Device Chrome AI)|  |  (Firebase Cloud AI)   |          |
|  - Instant Latency    |  |  - High Throughput     |          |
|  - Zero API Cost      |  |  - Deep Synthesis      |          |
|  - 100% Client Privacy|  |  - App Check Protected |          |
+-----------------------+  +------------------------+          |
            \                         /                        |
             +-----------+-----------+                         |
                         |                                     |
                         v                                     |
              [ Structured Assessment ]                        |
              - Scientific Verdict                             |
              - Supporting & Contradicting Findings            |
              - Study Quality & Limitations                    |
              - Evidence Gaps & Full Citations                 |
```

---

## Technology Stack

- **Framework**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS & custom dark-graphite editorial CSS
- **AI Inference**: Firebase AI Logic (`firebase/ai`), Gemini Developer API, Chrome Built-in AI (Prompt API / Gemini Nano)
- **Security**: Firebase App Check (`firebase/app-check`)
- **APIs**: NCBI PubMed E-utilities, Europe PMC REST API
- **Icons**: Lucide React
- **Local Persistence**: Browser `localStorage` (decoupled, offline-first archive)

---

## Installation & Local Setup

### Prerequisites
- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)

### Setup Steps

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd biocheck
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Copy the example environment configuration:
   ```bash
   cp .env.example .env
   ```
   Open `.env` and fill in your Firebase project credentials obtained from the Firebase Console (Project Settings > General > Your Apps > Web App):
   ```ini
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

## Verification Commands

Run the test and verification suite:

```bash
# Type check TypeScript definitions
npm run typecheck

# Run ESLint validation
npm run lint

# Build optimized production bundle
npm run build
```

---

## Limitations & Responsible-Use Disclaimer

> **Important**: BioCheck is a research-assistance and evidence-exploration tool. It is not an automated medical provider, diagnostic tool, or infallible authority on scientific truth.

1. **AI Synthesis Limitations**: Language models can misinterpret nuance or context in complex medical literature.
2. **Retrieval Constraints**: Automated retrieval queries PubMed and Europe PMC abstracts; papers in specialized journals or full-text paywalled publications may not be represented.
3. **Abstract vs. Full-Text**: Assessments are derived from published abstracts and open summaries; detailed methodological variations in full manuscripts may alter conclusions.
4. **Preliminary vs. Clinical**: Early in vitro and animal studies must not be conflated with validated human clinical trials.
5. **Medical Advice**: BioCheck outputs should never be used as a substitute for professional medical advice, clinical diagnosis, or specialized scientific review. Always inspect the cited primary sources directly.
