import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface MethodModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MethodModal({ isOpen, onClose }: MethodModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  /* ── Escape key & body scroll lock ── */
  useEffect(() => {
    if (!isOpen) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';

    // Focus modal on open for accessibility
    modalRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  /* ── Click-outside: only close if the backdrop itself is clicked ── */
  function handleBackdropClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div
      className="method-modal-backdrop"
      role="presentation"
      onClick={handleBackdropClick}
      aria-hidden={!isOpen}
    >
      <div
        ref={modalRef}
        className="method-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="method-modal-title"
        tabIndex={-1}
      >
        {/* ── Close button ── */}
        <button
          className="method-modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close methodology modal"
        >
          <X size={18} strokeWidth={1.5} />
        </button>

        {/* ── Eyebrow ── */}
        <p className="method-modal-eyebrow">BioCheck / Methodology</p>

        <h2 id="method-modal-title" className="method-modal-title">
          How BioCheck Works
        </h2>

        {/* ── Section 1: How BioCheck Works ── */}
        <section className="method-modal-section">
          <h3 className="method-modal-section-heading">The Workflow</h3>
          <ol className="method-modal-steps">
            <li>
              <span className="method-step-num">01</span>
              <span>You submit a biotechnology claim — a statement or assertion you want examined.</span>
            </li>
            <li>
              <span className="method-step-num">02</span>
              <span>BioCheck queries <strong>PubMed</strong> and <strong>Europe PMC</strong> simultaneously to retrieve peer-reviewed scientific literature relevant to your claim.</span>
            </li>
            <li>
              <span className="method-step-num">03</span>
              <span><strong>Gemini AI</strong> reads the retrieved abstracts and full-text excerpts, reasoning across the evidence.</span>
            </li>
            <li>
              <span className="method-step-num">04</span>
              <span>Evidence is organised into five categories: <em>Supporting Findings</em>, <em>Contradicting Findings</em>, <em>Mixed or Qualifying Findings</em>, <em>Research Limitations</em>, and <em>Evidence Gaps</em>.</span>
            </li>
            <li>
              <span className="method-step-num">05</span>
              <span>BioCheck generates an evidence-based <strong>verdict</strong> grounded in the retrieved literature, not assumption.</span>
            </li>
          </ol>
        </section>

        <div className="method-modal-rule" />

        {/* ── Section 2: Our Approach ── */}
        <section className="method-modal-section">
          <h3 className="method-modal-section-heading">Our Approach</h3>
          <p className="method-modal-body">
            BioCheck evaluates claims by examining what the published scientific literature actually says — not by accepting or dismissing a claim at face value. Every verdict is anchored to real papers, with citations surfaced so you can read the source directly.
          </p>
          <p className="method-modal-body">
            The quality and depth of an assessment depend on the relevance and completeness of the studies retrieved. Claims that are well-studied in the literature receive fuller analysis; emerging or niche topics may yield fewer papers and a correspondingly limited assessment.
          </p>
        </section>

        <div className="method-modal-rule" />

        {/* ── Section 3: Evidence & Reliability ── */}
        <section className="method-modal-section">
          <h3 className="method-modal-section-heading">Evidence &amp; Reliability</h3>
          <p className="method-modal-body">
            Both supporting and contradictory findings are considered together. A claim supported by many studies may still face meaningful contradicting evidence; a claim with little support may have no contradicting evidence simply because it has not been studied. BioCheck surfaces both sides without artificially resolving scientific disagreement.
          </p>
          <p className="method-modal-body">
            Study limitations — small sample sizes, non-human models, single-institution trials, and so on — are noted where the AI identifies them. Evidence gaps flag areas the literature has not yet addressed, which are as informative as what the literature has covered.
          </p>
        </section>

        <div className="method-modal-rule" />

        {/* ── Section 4: Limitations ── */}
        <section className="method-modal-section">
          <h3 className="method-modal-section-heading">Limitations — Reality Check</h3>
          <ul className="method-modal-list">
            <li>AI-generated assessments can contain errors or misinterpret scientific findings — especially in nuanced or contested areas.</li>
            <li>Literature retrieval is automated and may miss relevant papers, particularly those in specialised databases or non-English journals.</li>
            <li>Analysis is performed on abstracts and available excerpts; full-text details may alter interpretation.</li>
            <li>Scientific evidence is often conflicting, preliminary, or incomplete — the literature itself does not always converge on a single answer.</li>
            <li>A verdict is not a guarantee of absolute scientific truth. It reflects what the retrieved evidence suggests at the time of the search.</li>
            <li>BioCheck is a research-assistance tool, not a replacement for expert scientific review, clinical judgement, or regulatory guidance.</li>
          </ul>
        </section>

        <div className="method-modal-rule" />

        {/* ── Section 5: Responsible Interpretation ── */}
        <section className="method-modal-section">
          <h3 className="method-modal-section-heading">Responsible Interpretation</h3>
          <p className="method-modal-body">
            Every verdict comes with citations. We encourage you to follow them — read the actual papers, check their methodology and sample sizes, and consider whether the conclusions transfer to the specific context of your claim.
          </p>
          <p className="method-modal-body">
            Interpret verdicts in the context of the underlying evidence, not in isolation. A "Supported" verdict backed by two small pilot studies means something different from one backed by decades of replicated randomised trials. The evidence panel is there for exactly that reason.
          </p>
        </section>
      </div>
    </div>
  );
}
