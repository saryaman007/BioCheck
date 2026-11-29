import { useEffect, useRef } from 'react';
import { X, ArrowRight } from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenMethod: () => void;
}

export function AboutModal({ isOpen, onClose, onOpenMethod }: AboutModalProps) {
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

  function handleExploreMethodology() {
    onClose();
    onOpenMethod();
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
        className="method-modal about-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-modal-title"
        tabIndex={-1}
      >
        {/* ── Close button ── */}
        <button
          className="method-modal-close"
          type="button"
          onClick={onClose}
          aria-label="Close About modal"
        >
          <X size={18} strokeWidth={1.5} />
        </button>

        {/* ── Eyebrow ── */}
        <p className="method-modal-eyebrow">BioCheck / About</p>

        <h2 id="about-modal-title" className="method-modal-title">
          About BioCheck
        </h2>

        {/* ── Section 1: Overview ── */}
        <section className="method-modal-section">
          <p className="method-modal-body">
            <strong>BioCheck</strong> is a scientific evidence examination desk for biotechnology claims. Rather than taking commercial headlines or bold medical assertions at face value, BioCheck grounds inquiry in peer-reviewed scientific literature retrieved directly from global repositories.
          </p>
        </section>

        <div className="method-modal-rule" />

        {/* ── Section 2: Our Purpose ── */}
        <section className="method-modal-section">
          <h3 className="method-modal-section-heading">Our Purpose</h3>
          <p className="method-modal-body">
            Biotechnology claims move fast—often far faster than public understanding or rigorous scientific consensus. Between press releases, preliminary preprints, and sensationalized wellness narratives, evaluating what the scientific community actually knows can be overwhelming.
          </p>
          <p className="method-modal-body">
            BioCheck was built to bridge that divide: providing a structured, dispassionate framework to investigate biomedical claims, surface contradicting and supporting findings, and bring clarity to complex scientific questions.
          </p>
        </section>

        <div className="method-modal-rule" />

        {/* ── Section 3: Our History ── */}
        <section className="method-modal-section">
          <h3 className="method-modal-section-heading">Our History</h3>
          <p className="method-modal-body">
            BioCheck was created as an open, evidence-driven project committed to making peer-reviewed biomedical literature accessible and interrogable. From its inception, the project has focused on building an independent evidence desk where inquiry is guided by empirical published data rather than performance or hype.
          </p>
        </section>

        <div className="method-modal-rule" />

        {/* ── Section 4: What BioCheck Does ── */}
        <section className="method-modal-section">
          <h3 className="method-modal-section-heading">What BioCheck Does</h3>
          <p className="method-modal-body">
            When you enter an assertion into BioCheck, the platform executes a multi-stage evidence synthesis workflow:
          </p>
          <ol className="method-modal-steps">
            <li>
              <span className="method-step-num">01</span>
              <span><strong>Literature Retrieval:</strong> BioCheck connects simultaneously to <strong>PubMed</strong> and <strong>Europe PMC</strong> to pull relevant, peer-reviewed scientific papers.</span>
            </li>
            <li>
              <span className="method-step-num">02</span>
              <span><strong>AI Evidence Synthesis:</strong> Powered by <strong>Gemini AI</strong>, the system reads and cross-examines the retrieved studies.</span>
            </li>
            <li>
              <span className="method-step-num">03</span>
              <span><strong>Categorized Breakdown:</strong> Evidence is organized into <em>Supporting Findings</em>, <em>Contradicting Findings</em>, and <em>Mixed or Qualifying Findings</em>.</span>
            </li>
            <li>
              <span className="method-step-num">04</span>
              <span><strong>Comprehensive Reporting:</strong> Generates a structured assessment complete with an evidence-based verdict, methodological limitations, and identified evidence gaps.</span>
            </li>
          </ol>
        </section>

        <div className="method-modal-rule" />

        {/* ── Section 5: A Note on Scientific Responsibility ── */}
        <section className="method-modal-section">
          <h3 className="method-modal-section-heading">A Note on Scientific Responsibility</h3>
          <p className="method-modal-body">
            BioCheck is an evidence-exploration and research-assistance tool—not an infallible arbiter of scientific truth. Automated searches can miss pertinent papers, abstracts may lack critical full-text nuance, and artificial intelligence models can misinterpret scientific context.
          </p>
          <p className="method-modal-body">
            BioCheck should never be treated as a substitute for professional medical advice, clinical diagnosis, or specialized scientific review. We provide direct links to every cited paper so you can examine the primary research yourself.
          </p>
        </section>

        <div className="method-modal-rule" />

        {/* ── Section 6: Link to Method Modal ── */}
        <div className="about-modal-footer">
          <button
            type="button"
            className="about-method-link"
            onClick={handleExploreMethodology}
          >
            Explore Our Methodology <ArrowRight size={15} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
