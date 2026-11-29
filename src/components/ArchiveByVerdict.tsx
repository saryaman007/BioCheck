import { useState, useMemo } from 'react';
import { ArrowUpRight, Clock3, Search, X, FileText, ChevronDown, ChevronRight, CheckCircle2, AlertTriangle, HelpCircle, XCircle } from 'lucide-react';
import { SearchHistoryEntry } from '@/lib/history';
import { Verdict } from '@/lib/assessment';

type ArchiveByVerdictProps = {
  entries: SearchHistoryEntry[];
  onSelect: (entry: SearchHistoryEntry) => void;
  onClose: () => void;
};

const ORDERED_VERDICTS: Verdict[] = [
  'SUPPORTED',
  'CONTRADICTED',
  'MIXED EVIDENCE',
  'INSUFFICIENT EVIDENCE',
];

const UNCLASSIFIED_GROUP = 'Unclassified';

function formatSearchDate(value: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  } catch {
    return value || 'Unknown date';
  }
}

function verdictShortLabel(verdict?: string | null): string {
  if (!verdict) return 'Unclassified';
  if (verdict === 'MIXED EVIDENCE') return 'Mixed Evidence';
  if (verdict === 'INSUFFICIENT EVIDENCE') return 'Insufficient Evidence';
  return verdict.charAt(0) + verdict.slice(1).toLowerCase();
}

function getVerdictIcon(verdict: string) {
  switch (verdict) {
    case 'SUPPORTED':
      return <CheckCircle2 size={14} strokeWidth={1.8} className="verdict-icon-supported" />;
    case 'CONTRADICTED':
      return <XCircle size={14} strokeWidth={1.8} className="verdict-icon-contradicted" />;
    case 'MIXED EVIDENCE':
      return <AlertTriangle size={14} strokeWidth={1.8} className="verdict-icon-mixed" />;
    case 'INSUFFICIENT EVIDENCE':
    case 'Unclassified':
    default:
      return <HelpCircle size={14} strokeWidth={1.8} className="verdict-icon-insufficient" />;
  }
}

export function ArchiveByVerdict({ entries, onSelect, onClose }: ArchiveByVerdictProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedVerdicts, setCollapsedVerdicts] = useState<Record<string, boolean>>({});

  // Group entries by verdict, filtering by search query and sorting newest first
  const { groupedVerdicts, totalMatches } = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    // 1. Filter entries if search query exists
    const matched = entries.filter((entry) => {
      if (!q) return true;
      const verdict = entry.assessment?.verdict || UNCLASSIFIED_GROUP;
      return (
        (entry.claim && entry.claim.toLowerCase().includes(q)) ||
        (entry.id && entry.id.toLowerCase().includes(q)) ||
        verdict.toLowerCase().includes(q)
      );
    });

    // 2. Group into predefined buckets
    const groups: Record<string, SearchHistoryEntry[]> = {};

    for (const entry of matched) {
      const v = entry.assessment?.verdict;
      const key = v && ORDERED_VERDICTS.includes(v) ? v : UNCLASSIFIED_GROUP;
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(entry);
    }

    // 3. Sort claims within each verdict group by newest first (descending timestamp)
    for (const key in groups) {
      groups[key].sort((a, b) => {
        const timeA = new Date(a.submittedAt).getTime() || 0;
        const timeB = new Date(b.submittedAt).getTime() || 0;
        return timeB - timeA;
      });
    }

    // 4. Order groups: Supported -> Contradicted -> Mixed Evidence -> Insufficient Evidence -> Unclassified
    const orderedKeys: string[] = [];
    for (const v of ORDERED_VERDICTS) {
      if (groups[v] && groups[v].length > 0) {
        orderedKeys.push(v);
      }
    }
    if (groups[UNCLASSIFIED_GROUP] && groups[UNCLASSIFIED_GROUP].length > 0) {
      orderedKeys.push(UNCLASSIFIED_GROUP);
    }

    const orderedGroups = orderedKeys.map((verdictKey) => ({
      name: verdictKey,
      entries: groups[verdictKey],
    }));

    return {
      groupedVerdicts: orderedGroups,
      totalMatches: matched.length,
    };
  }, [entries, searchQuery]);

  function toggleVerdictCollapse(verdictName: string) {
    setCollapsedVerdicts((prev) => ({
      ...prev,
      [verdictName]: !prev[verdictName],
    }));
  }

  return (
    <section className="archive-view-section" id="archive-by-verdict" aria-labelledby="archive-verdict-heading">
      <div className="archive-view-header">
        <div>
          <span className="eyebrow">Archive / Repository</span>
          <h2 id="archive-verdict-heading">By Verdict</h2>
          <p className="archive-view-subhead">
            Biotechnology claims grouped by evidence conclusions and scientific validity.
          </p>
        </div>

        <button
          type="button"
          className="archive-view-close-btn"
          onClick={onClose}
          aria-label="Return to active inquiry"
        >
          <X size={15} strokeWidth={1.5} /> Close Archive
        </button>
      </div>

      <div className="archive-controls">
        <div className="archive-search-bar">
          <Search size={14} strokeWidth={1.5} className="archive-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search claims or verdicts..."
            aria-label="Filter archived claims by text"
          />
          {searchQuery && (
            <button
              type="button"
              className="archive-search-clear"
              onClick={() => setSearchQuery('')}
              aria-label="Clear filter"
            >
              <X size={12} strokeWidth={1.5} />
            </button>
          )}
        </div>

        <div className="archive-filter-tools">
          <span className="archive-record-counter">
            {totalMatches} of {entries.length} {entries.length === 1 ? 'record' : 'records'} · {groupedVerdicts.length} {groupedVerdicts.length === 1 ? 'verdict group' : 'verdict groups'}
          </span>
        </div>
      </div>

      {groupedVerdicts.length === 0 && (
        <div className="archive-empty-state">
          <FileText size={28} strokeWidth={1.2} className="archive-empty-icon" />
          <p className="archive-empty-title">
            {entries.length === 0 ? 'No archived claims found' : 'No claims match your filter'}
          </p>
          <p className="archive-empty-desc">
            {entries.length === 0
              ? 'Claims examined through BioCheck will automatically appear grouped by verdict in this repository.'
              : `No claims match "${searchQuery}". Clear your search query to view all entries.`}
          </p>
        </div>
      )}

      <div className="archive-verdict-groups">
        {groupedVerdicts.map((group) => {
          const isCollapsed = Boolean(collapsedVerdicts[group.name]);
          const verdictClass = group.name !== UNCLASSIFIED_GROUP
            ? `history-verdict history-verdict-${group.name.toLowerCase().replaceAll(' ', '-')}`
            : 'history-verdict-unassessed';

          return (
            <div key={group.name} className="archive-topic-group archive-verdict-group">
              <button
                type="button"
                className="archive-topic-header"
                onClick={() => toggleVerdictCollapse(group.name)}
                aria-expanded={!isCollapsed}
              >
                <div className="archive-topic-header-title">
                  <span className="archive-verdict-icon">
                    {getVerdictIcon(group.name)}
                  </span>
                  <span className={`archive-topic-name ${verdictClass}`}>
                    {verdictShortLabel(group.name)}
                  </span>
                  <span className="archive-topic-count">
                    ({group.entries.length})
                  </span>
                </div>
                <div className="archive-topic-chevron">
                  {isCollapsed ? <ChevronRight size={16} strokeWidth={1.5} /> : <ChevronDown size={16} strokeWidth={1.5} />}
                </div>
              </button>

              {!isCollapsed && (
                <div className="record-list archive-topic-record-list">
                  {group.entries.map((entry) => {
                    const verdict = entry.assessment?.verdict;
                    const itemVerdictClass = verdict
                      ? `history-verdict history-verdict-${verdict.toLowerCase().replaceAll(' ', '-')}`
                      : 'history-verdict-unassessed';

                    const paperCount = typeof entry.paperCount === 'number' ? entry.paperCount : entry.results?.length ?? 0;

                    return (
                      <button
                        className="history-row archive-record-row"
                        type="button"
                        key={entry.id}
                        onClick={() => onSelect(entry)}
                      >
                        <span className="record-id">{entry.id || 'BC-REC'}</span>
                        <span className="history-claim">{entry.claim || 'Untitled Claim'}</span>
                        <span className="history-details">
                          <span>
                            <Clock3 size={12} strokeWidth={1.5} /> {formatSearchDate(entry.submittedAt)}
                          </span>
                          <span>
                            {paperCount} {paperCount === 1 ? 'paper' : 'papers'}
                          </span>
                          <span className={itemVerdictClass}>
                            {verdictShortLabel(verdict)}
                          </span>
                        </span>
                        <span className="record-arrow">
                          <ArrowUpRight size={16} strokeWidth={1.5} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
