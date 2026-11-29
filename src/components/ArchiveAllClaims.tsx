import { useState, useMemo } from 'react';
import { ArrowUpRight, Clock3, Search, ArrowUpDown, X, FileText } from 'lucide-react';
import { SearchHistoryEntry } from '@/lib/history';

type ArchiveAllClaimsProps = {
  entries: SearchHistoryEntry[];
  onSelect: (entry: SearchHistoryEntry) => void;
  onClose: () => void;
};

type SortOrder = 'newest' | 'oldest';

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
  if (!verdict) return 'Unassessed';
  if (verdict === 'MIXED EVIDENCE') return 'Mixed';
  if (verdict === 'INSUFFICIENT EVIDENCE') return 'Insufficient';
  return verdict.charAt(0) + verdict.slice(1).toLowerCase();
}

export function ArchiveAllClaims({ entries, onSelect, onClose }: ArchiveAllClaimsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const filteredAndSortedEntries = useMemo(() => {
    let result = [...entries];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (entry) =>
          (entry.claim && entry.claim.toLowerCase().includes(q)) ||
          (entry.id && entry.id.toLowerCase().includes(q))
      );
    }

    result.sort((a, b) => {
      const timeA = new Date(a.submittedAt).getTime() || 0;
      const timeB = new Date(b.submittedAt).getTime() || 0;
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });

    return result;
  }, [entries, searchQuery, sortOrder]);

  return (
    <section className="archive-view-section" id="archive-all-claims" aria-labelledby="archive-view-heading">
      <div className="archive-view-header">
        <div>
          <span className="eyebrow">Archive / Repository</span>
          <h2 id="archive-view-heading">All Claims</h2>
          <p className="archive-view-subhead">
            Permanent register of all biotechnology inquiries examined by BioCheck.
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
            placeholder="Filter claims by keyword..."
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
            {filteredAndSortedEntries.length} of {entries.length} {entries.length === 1 ? 'record' : 'records'}
          </span>

          <div className="archive-sort-buttons" role="group" aria-label="Sort order">
            <span className="archive-sort-label">
              <ArrowUpDown size={12} strokeWidth={1.5} /> Sort:
            </span>
            <button
              type="button"
              className={`archive-sort-btn ${sortOrder === 'newest' ? 'archive-sort-btn-active' : ''}`}
              onClick={() => setSortOrder('newest')}
            >
              Newest
            </button>
            <button
              type="button"
              className={`archive-sort-btn ${sortOrder === 'oldest' ? 'archive-sort-btn-active' : ''}`}
              onClick={() => setSortOrder('oldest')}
            >
              Oldest
            </button>
          </div>
        </div>
      </div>

      <div className="record-list">
        {filteredAndSortedEntries.length === 0 && (
          <div className="archive-empty-state">
            <FileText size={28} strokeWidth={1.2} className="archive-empty-icon" />
            <p className="archive-empty-title">
              {entries.length === 0 ? 'No archived claims found' : 'No claims match your filter'}
            </p>
            <p className="archive-empty-desc">
              {entries.length === 0
                ? 'Claims examined through BioCheck will be recorded in this permanent archive.'
                : `No records contain "${searchQuery}". Clear your search query to view all entries.`}
            </p>
          </div>
        )}

        {filteredAndSortedEntries.map((entry) => {
          const verdict = entry.assessment?.verdict;
          const verdictClass = verdict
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
                <span className={verdictClass}>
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
    </section>
  );
}
