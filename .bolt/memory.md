# Project memory

## Product intent & audience

- App appears to be a research/evidence assessment tool: users submit claims, the system retrieves papers, and AI assesses evidence.
- Likely aimed at researchers, fact-checkers, or analysts who need literature-backed claim evaluation.

## Brand personality & voice

- Tone: credible, precise, utility-oriented. Likely favors clarity and trust over playful language.

## Visual design & UX direction

- (No design specifics inferred yet; pending first UI request.)

## Decisions, constraints & rationale

- Stack: Vite + React (JSX), Tailwind CSS, Lucide React icons, `@/` path alias to `src/`.
- Backend: Supabase project; uses edge functions for AI workflows.
- `OPENAI_API_KEY` is stored as a Supabase secret (not client-side) and consumed by an edge function for evidence assessment.
- Feature flow: submit claim → retrieve papers → AI analyzes papers → return assessment.

## Open questions & assumptions

- Claim submission UI and results presentation not yet shown; exact UX flow TBD.
- Paper retrieval source/mechanism unknown (Supabase vector search? external API?).
- No auth/role details confirmed yet.
- No visual design direction established yet.