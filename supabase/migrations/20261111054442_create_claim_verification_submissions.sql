/*
# Create claim verification submissions

1. New Tables
- `claim_verification_submissions` stores each claim submitted through BioCheck.
- `id` is a generated unique identifier for each submission.
- `claim` stores the exact claim text entered by the visitor.
- `submitted_at` stores the submission timestamp in UTC.
- `examination_details` stores optional structured examination context for future stored details.

2. Security
- Row level security is enabled on the table.
- The app currently has no sign-in screen, so the table is intentionally available to the anonymous and authenticated application roles.
- Separate read, insert, update, and delete policies are defined for the single-tenant experience.
- The frontend only uses read and insert access.

3. Important Notes
- The register reads the latest row for each claim by ordering `submitted_at` descending and limiting to one record.
- No existing tables or user data are modified.
*/

CREATE TABLE IF NOT EXISTS public.claim_verification_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim text NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  examination_details jsonb
);

CREATE INDEX IF NOT EXISTS claim_verification_submissions_claim_submitted_at_idx
  ON public.claim_verification_submissions (claim, submitted_at DESC);

ALTER TABLE public.claim_verification_submissions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.claim_verification_submissions TO anon, authenticated;

DROP POLICY IF EXISTS "Public can read claim submissions" ON public.claim_verification_submissions;
CREATE POLICY "Public can read claim submissions"
  ON public.claim_verification_submissions
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can submit claims" ON public.claim_verification_submissions;
CREATE POLICY "Public can submit claims"
  ON public.claim_verification_submissions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can update claim submissions" ON public.claim_verification_submissions;
CREATE POLICY "Public can update claim submissions"
  ON public.claim_verification_submissions
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can delete claim submissions" ON public.claim_verification_submissions;
CREATE POLICY "Public can delete claim submissions"
  ON public.claim_verification_submissions
  FOR DELETE
  TO anon, authenticated
  USING (true);