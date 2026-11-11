import { FormEvent, useEffect, useState } from 'react';
import { ArrowUpRight, ChevronDown, Circle, Menu, Minus } from 'lucide-react';
import { EvidenceResults } from '@/components/EvidenceResults';
import { SearchHistory } from '@/components/SearchHistory';
import { createSearchId, loadSearchHistory, saveSearchHistory, SearchHistoryEntry } from '@/lib/history';
import { LiteratureArticle } from '@/lib/pubmed';
import { searchLiterature } from '@/lib/literature';

type ActiveSearch = {
  claim: string;
  results: LiteratureArticle[];
  isLoading: boolean;
  error: string;
  sourceWarnings: string[];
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
    };
    const nextHistory = [pendingEntry, ...searchHistory];

    setSearchHistory(nextHistory);
    saveSearchHistory(nextHistory);
    setActiveSearch({ claim: submittedClaim, results: [], isLoading: true, error: '', sourceWarnings: [] });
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
      setActiveSearch({ claim: submittedClaim, results: outcome.results, isLoading: false, error: '', sourceWarnings: outcome.sourceErrors });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The PubMed search could not be completed.';
      updateHistoryEntry(id, { status: 'Failed', error: message, sourceWarnings: [] });
      setActiveSearch({ claim: submittedClaim, results: [], isLoading: false, error: message, sourceWarnings: [] });
    } finally {
      setIsSubmitting(false);
    }
  }

  function openHistoryEntry(entry: SearchHistoryEntry) {
    setActiveSearch({
      claim: entry.claim,
      results: entry.results,
      isLoading: entry.status === 'Searching',
      error: entry.error ?? '',
      sourceWarnings: entry.sourceWarnings ?? [],
    });
    window.setTimeout(() => document.getElementById('evidence-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  return (
    <div className="site-shell">
      <header className="site-header">
        <a className="wordmark" href="/" aria-label="BioCheck home">
          <span className="wordmark-mark"><Circle size={11} strokeWidth={1.5} /></span>
          <span>BioCheck</span>
        </a>

        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#archive">Log</a>
          <a href="#method">Method</a>
          <details className="archive-menu">
            <summary>Archive <ChevronDown size={12} /></summary>
            <div className="archive-dropdown" role="menu" aria-label="Archive categories">
              <button type="button" role="menuitem">All Claims</button>
              <button type="button" role="menuitem">By Topic</button>
              <button type="button" role="menuitem">By Verdict</button>
            </div>
          </details>
        </nav>

        <div className="header-tools">
          <a className="about-link" href="#about">About</a>
          <button className="menu-button" type="button" aria-label="Open menu">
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

        {activeSearch && <EvidenceResults {...activeSearch} />}

        <section className="context-section" id="method">
          <div className="section-heading">
            <span className="eyebrow">The desk</span>
            <h2>Signal over spectacle.</h2>
          </div>
          <div className="context-copy">
            <p>BioCheck helps you move from a compelling claim to the evidence behind it. We read closely, trace sources, and make room for what the literature does not yet know.</p>
            <a className="text-link" href="#about">Read our approach <ArrowUpRight size={15} strokeWidth={1.5} /></a>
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
            <span className="archive-count">{String(searchHistory.length).padStart(2, '0')} searches <ArrowUpRight size={15} strokeWidth={1.5} /></span>
          </div>
          <SearchHistory entries={searchHistory} onSelect={openHistoryEntry} />
        </section>
      </main>

      <footer className="site-footer" id="about">
        <div className="footer-brand"><span className="wordmark-mark"><Circle size={11} strokeWidth={1.5} /></span> BioCheck</div>
        <p>Science deserves evidence.</p>
        <div className="footer-meta"><span>© 2026 BioCheck</span><span>Independent / Open inquiry</span></div>
      </footer>
    </div>
  );
}

export default App;
