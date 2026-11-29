import { FormEvent, useEffect, useState, useRef } from 'react';
import { ArrowUpRight, ChevronDown, Circle, Eye, EyeOff, Menu, Minus, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { EvidenceResults } from '@/components/EvidenceResults';
import { EvidenceReport } from '@/components/EvidenceReport';
import { SearchHistory } from '@/components/SearchHistory';
import { MethodModal } from '@/components/MethodModal';
import { AboutModal } from '@/components/AboutModal';
import { ArchiveAllClaims } from '@/components/ArchiveAllClaims';
import { ArchiveByTopic } from '@/components/ArchiveByTopic';
import { ArchiveByVerdict } from '@/components/ArchiveByVerdict';
import { createSearchId, loadSearchHistory, saveSearchHistory, SearchHistoryEntry } from '@/lib/history';
import { LiteratureArticle } from '@/lib/pubmed';
import { searchLiterature } from '@/lib/literature';
import { Assessment, requestAssessment, validateCitations } from '@/lib/assessment';

type ActiveSearch = {
  claim: string;
  results: LiteratureArticle[];
  isLoading: boolean;
  error: string;
  sourceWarnings: string[];
  assessment: Assessment | null;
  assessmentLoading: boolean;
  assessmentError: string;
  assessmentStatus: 'missing-credentials' | 'api-error' | 'invalid-response' | '';
};

function getToday(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function App() {
  const [claim, setClaim] = useState('');
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>([]);
  const [activeSearch, setActiveSearch] = useState<ActiveSearch | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [historySidebarOpen, setHistorySidebarOpen] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [methodModalOpen, setMethodModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [archiveView, setArchiveView] = useState<'all' | 'topic' | 'verdict' | null>(null);
  const archiveDetailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    setSearchHistory(loadSearchHistory());
  }, []);

  function updateHistoryEntry(id: string, update: Partial<SearchHistoryEntry>) {
    setSearchHistory((currentHistory) => {
      const nextHistory = currentHistory.map((entry) => (
        entry.id === id ? { ...entry, ...update } : entry
      ));
      saveSearchHistory(nextHistory);
      return nextHistory;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedClaim = claim.trim();
    if (!submittedClaim || isSubmitting) return;

    setDemoMode(false);
    const id = createSearchId();
    const submittedAt = new Date().toISOString();
    const pendingEntry: SearchHistoryEntry = {
      id,
      claim: submittedClaim,
      submittedAt,
      paperCount: 0,
      pubmedCount: 0,
      europePmcCount: 0,
      status: 'Searching',
      sourceWarnings: [],
      results: [],
      assessment: null,
      assessmentError: '',
      assessmentStatus: '',
    };
    const nextHistory = [pendingEntry, ...searchHistory];

    setSearchHistory(nextHistory);
    saveSearchHistory(nextHistory);
    setActiveSearch({
      claim: submittedClaim,
      results: [],
      isLoading: true,
      error: '',
      sourceWarnings: [],
      assessment: null,
      assessmentLoading: false,
      assessmentError: '',
      assessmentStatus: '',
    });
    setIsSubmitting(true);
    setClaim('');
    window.setTimeout(() => document.getElementById('evidence-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);

    try {
      const outcome = await searchLiterature(submittedClaim);
      const status = outcome.results.length > 0 ? 'Complete' : 'No papers found';
      updateHistoryEntry(id, {
        status,
        paperCount: outcome.results.length,
        pubmedCount: outcome.pubmedCount,
        europePmcCount: outcome.europePmcCount,
        sourceWarnings: outcome.sourceErrors,
        results: outcome.results,
      });
      setActiveSearch({
        claim: submittedClaim,
        results: outcome.results,
        isLoading: false,
        error: '',
        sourceWarnings: outcome.sourceErrors,
        assessment: null,
        assessmentLoading: outcome.results.length > 0,
        assessmentError: '',
        assessmentStatus: '',
      });

      if (outcome.results.length > 0) {
        runAssessment(id, submittedClaim, outcome.results);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The literature search could not be completed.';
      updateHistoryEntry(id, { status: 'Failed', error: message, sourceWarnings: [] });
      setActiveSearch({
        claim: submittedClaim,
        results: [],
        isLoading: false,
        error: message,
        sourceWarnings: [],
        assessment: null,
        assessmentLoading: false,
        assessmentError: '',
        assessmentStatus: '',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function runAssessment(id: string, submittedClaim: string, papers: LiteratureArticle[]) {
    const result = await requestAssessment({ claim: submittedClaim, papers });

    if (result.ok) {
      const validated = validateCitations(result.assessment, papers);
      updateHistoryEntry(id, { assessment: validated, assessmentError: '', assessmentStatus: '' });
      setActiveSearch((current) => current
        ? { ...current, assessment: validated, assessmentLoading: false, assessmentError: '', assessmentStatus: '' }
        : current);
    } else {
      updateHistoryEntry(id, { assessment: null, assessmentError: result.error, assessmentStatus: result.status });
      setActiveSearch((current) => current
        ? { ...current, assessment: null, assessmentLoading: false, assessmentError: result.error, assessmentStatus: result.status }
        : current);
    }
  }

  function openHistoryEntry(entry: SearchHistoryEntry) {
    setDemoMode(false);
    setActiveSearch({
      claim: entry.claim,
      results: entry.results,
      isLoading: entry.status === 'Searching',
      error: entry.error ?? '',
      sourceWarnings: entry.sourceWarnings ?? [],
      assessment: entry.assessment ?? null,
      assessmentLoading: false,
      assessmentError: entry.assessmentError ?? '',
      assessmentStatus: entry.assessmentStatus ?? '',
    });
    window.setTimeout(() => document.getElementById('evidence-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  function handleOpenLog() {
    setHistorySidebarOpen(true);
    document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleOpenAllClaims() {
    if (archiveDetailsRef.current) {
      archiveDetailsRef.current.open = false;
    }
    setArchiveView('all');
    window.setTimeout(() => {
      document.getElementById('archive-all-claims')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  function handleOpenByTopic() {
    if (archiveDetailsRef.current) {
      archiveDetailsRef.current.open = false;
    }
    setArchiveView('topic');
    window.setTimeout(() => {
      document.getElementById('archive-by-topic')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  function handleOpenByVerdict() {
    if (archiveDetailsRef.current) {
      archiveDetailsRef.current.open = false;
    }
    setArchiveView('verdict');
    window.setTimeout(() => {
      document.getElementById('archive-by-verdict')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  function toggleDemoMode() {
    setDemoMode((current) => {
      const next = !current;
      if (next) setActiveSearch(null);
      return next;
    });
  }

  return (
    <div className="site-shell">
      <header className="site-header">
        <a className="wordmark" href="/" aria-label="BioCheck home">
          <span className="wordmark-mark"><Circle size={11} strokeWidth={1.5} /></span>
          <span>BioCheck</span>
        </a>

        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#archive" onClick={(e) => { e.preventDefault(); handleOpenLog(); }}>Log</a>
          <a href="#method">Method</a>
          <details className="archive-menu" ref={archiveDetailsRef}>
            <summary>Archive <ChevronDown size={12} /></summary>
            <div className="archive-dropdown" role="menu" aria-label="Archive categories">
              <button
                type="button"
                role="menuitem"
                onClick={handleOpenAllClaims}
              >
                All Claims
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={handleOpenByTopic}
              >
                By Topic
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={handleOpenByVerdict}
              >
                By Verdict
              </button>
            </div>
          </details>
        </nav>

        <div className="header-tools">
          <button className={`demo-toggle ${demoMode ? 'demo-toggle-active' : ''}`} type="button" onClick={toggleDemoMode} aria-pressed={demoMode}>
            {demoMode ? <><EyeOff size={14} strokeWidth={1.5} /> Exit Demo</> : <><Eye size={14} strokeWidth={1.5} /> Demo Report</>}
          </button>
          <button
            className="about-link"
            type="button"
            onClick={() => setAboutModalOpen(true)}
          >
            About
          </button>
          <button
            className="menu-button"
            type="button"
            aria-label="Open menu"
            onClick={() => setAboutModalOpen(true)}
          >
            <Menu size={20} strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <main>
        <section className="hero-section" id="examine">
          <div className="hero-aside">
            <span className="eyebrow">Independent evidence desk</span>
            <span className="issue-number">Issue 01 / 2026</span>
          </div>

          <div className="hero-content">
            <div className="hero-kicker"><Minus size={16} /> <span>Biotechnology claims, examined</span></div>
            <h1>Question biotech.<br /><em>Trust BioCheck.</em></h1>
            <p className="hero-intro">A scientific evidence checker for biotechnology claims.</p>

            <form className="claim-form" onSubmit={handleSubmit}>
              <label htmlFor="claim">Submit a claim</label>
              <div className="input-row">
                <input
                  id="claim"
                  type="text"
                  value={claim}
                  onChange={(event) => setClaim(event.target.value)}
                  placeholder="Enter a claim to examine..."
                  aria-required="true"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck="false"
                />
                <button type="submit" className="examine-button" disabled={isSubmitting || !claim.trim()}>
                  {isSubmitting ? 'Searching...' : 'Examine Evidence'} <ArrowUpRight size={17} strokeWidth={1.5} />
                </button>
              </div>
              <div className="search-date-row">
                <label htmlFor="search-date">Search date</label>
                <input id="search-date" type="date" value={getToday()} readOnly disabled aria-label="Current search date" />
              </div>
              <div className="form-note"><span>BI-001</span><span>Evidence-led / No shortcuts</span></div>
            </form>
          </div>
        </section>

        {activeSearch && (
          <>
            <EvidenceResults {...activeSearch} />
            {(activeSearch.assessment || activeSearch.assessmentLoading || activeSearch.assessmentError) && (
              <EvidenceReport
                claim={activeSearch.claim}
                assessment={activeSearch.assessment ?? emptyAssessment}
                isLoading={activeSearch.assessmentLoading}
                error={activeSearch.assessmentError}
                errorStatus={activeSearch.assessmentStatus}
                results={activeSearch.results}
                isDemo={false}
              />
            )}
          </>
        )}

        {demoMode && (
          <EvidenceReport
            claim=""
            assessment={emptyAssessment}
            isLoading={false}
            error=""
            errorStatus=""
            results={[]}
            isDemo
          />
        )}

        {archiveView === 'all' && (
          <ArchiveAllClaims
            entries={searchHistory}
            onSelect={openHistoryEntry}
            onClose={() => setArchiveView(null)}
          />
        )}

        {archiveView === 'topic' && (
          <ArchiveByTopic
            entries={searchHistory}
            onSelect={openHistoryEntry}
            onClose={() => setArchiveView(null)}
          />
        )}

        {archiveView === 'verdict' && (
          <ArchiveByVerdict
            entries={searchHistory}
            onSelect={openHistoryEntry}
            onClose={() => setArchiveView(null)}
          />
        )}

        <section className="context-section" id="method">
          <div className="section-heading">
            <span className="eyebrow">The desk</span>
            <h2>Signal over spectacle.</h2>
          </div>
          <div className="context-copy">
            <p>BioCheck helps you move from a compelling claim to the evidence behind it. We read closely, trace sources, and make room for what the literature does not yet know.</p>
            <button
              type="button"
              className="text-link"
              onClick={() => setMethodModalOpen(true)}
            >
              Read our approach <ArrowUpRight size={15} strokeWidth={1.5} />
            </button>
          </div>
          <div className="register-note">
            <span className="note-mark">B/C</span>
            <span>Evidence is a practice,<br />not a performance.</span>
          </div>
        </section>

        <section className="archive-section" id="archive" aria-labelledby="register-heading">
          <div className="archive-header">
            <div>
              <span className="eyebrow">Search history</span>
              <h2 id="register-heading">From the register</h2>
            </div>
            <div className="archive-header-tools">
              <span className="archive-count">{String(searchHistory.length).padStart(2, '0')} searches <ArrowUpRight size={15} strokeWidth={1.5} /></span>
              <button className="sidebar-toggle" type="button" onClick={() => setHistorySidebarOpen(!historySidebarOpen)} aria-label={historySidebarOpen ? 'Hide search history' : 'Show search history'} aria-expanded={historySidebarOpen}>
                {historySidebarOpen ? <PanelRightClose size={16} strokeWidth={1.5} /> : <PanelRightOpen size={16} strokeWidth={1.5} />}
              </button>
            </div>
          </div>
          {historySidebarOpen && <SearchHistory entries={searchHistory} onSelect={openHistoryEntry} />}
        </section>
      </main>

      <footer className="site-footer" id="about">
        <div className="footer-brand"><span className="wordmark-mark"><Circle size={11} strokeWidth={1.5} /></span> BioCheck</div>
        <p>Science deserves evidence.</p>
        <div className="footer-meta"><span>© 2026 BioCheck</span><span>Independent / Open inquiry</span></div>
      </footer>

      <MethodModal isOpen={methodModalOpen} onClose={() => setMethodModalOpen(false)} />
      <AboutModal
        isOpen={aboutModalOpen}
        onClose={() => setAboutModalOpen(false)}
        onOpenMethod={() => setMethodModalOpen(true)}
      />
    </div>
  );
}

const emptyAssessment: Assessment = {
  verdict: 'INSUFFICIENT EVIDENCE',
  claim_interpretation: '',
  executive_summary: '',
  supporting_evidence: [],
  contradicting_evidence: [],
  mixed_or_qualifying_findings: [],
  limitations: [],
  evidence_gaps: [],
  overall_assessment: '',
  evidenceQuality: {
    overallStrength: 'Insufficient information',
    strengthRationale: '',
    paperQuality: [],
  },
};

export default App;
