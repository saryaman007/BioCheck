import { useState, useMemo } from 'react';
import { ArrowUpRight, Clock3, Search, X, FileText, ChevronDown, ChevronRight, Tag } from 'lucide-react';
import { SearchHistoryEntry } from '@/lib/history';
import { deriveTopic, OTHER_TOPIC } from '@/lib/topics';

type ArchiveByTopicProps = {
  entries: SearchHistoryEntry[];
  onSelect: (entry: SearchHistoryEntry) => void;
  onClose: () => void;
};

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

export function ArchiveByTopic({ entries, onSelect, onClose }: ArchiveByTopicProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedTopics, setCollapsedTopics] = useState<Record<string, boolean>>({});

  // Group entries by topic, filtering by search query and sorting by newest first
  const { groupedTopics, totalMatches } = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    // 1. Filter entries if search query exists
    const matched = entries.filter((entry) => {
      if (!q) return true;
      const topic = deriveTopic(entry);
      return (
        (entry.claim && entry.claim.toLowerCase().includes(q)) ||
        (entry.id && entry.id.toLowerCase().includes(q)) ||
        topic.toLowerCase().includes(q)
      );
    });

    // 2. Group into topics
    const groups: Record<string, SearchHistoryEntry[]> = {};

    for (const entry of matched) {
      const topic = deriveTopic(entry);
      if (!groups[topic]) {
        groups[topic] = [];
      }
      groups[topic].push(entry);
    }

    // 3. Sort claims within each topic by newest first (descending timestamp)
    for (const topic in groups) {
      groups[topic].sort((a, b) => {
        const timeA = new Date(a.submittedAt).getTime() || 0;
        const timeB = new Date(b.submittedAt).getTime() || 0;
        return timeB - timeA;
      });
    }

    // 4. Order topic keys so defined topics come first alphabetically, and "Other / Unclassified" comes last
    const sortedTopicNames = Object.keys(groups).sort((a, b) => {
      if (a === OTHER_TOPIC) return 1;
      if (b === OTHER_TOPIC) return -1;
      return a.localeCompare(b);
    });

    const orderedGroups = sortedTopicNames.map((topicName) => ({
      name: topicName,
      entries: groups[topicName],
    }));

    return {
      groupedTopics: orderedGroups,
      totalMatches: matched.length,
    };
  }, [entries, searchQuery]);

  function toggleTopicCollapse(topicName: string) {
    setCollapsedTopics((prev) => ({
      ...prev,
      [topicName]: !prev[topicName],
    }));
  }

  return (
    <section className="archive-view-section" id="archive-by-topic" aria-labelledby="archive-topic-heading">
      <div className="archive-view-header">
        <div>
          <span className="eyebrow">Archive / Repository</span>
          <h2 id="archive-topic-heading">By Topic</h2>
          <p className="archive-view-subhead">
            Biotechnology claims categorized by scientific domain and therapeutic focus.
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
            placeholder="Search claims or topics..."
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
            {totalMatches} of {entries.length} {entries.length === 1 ? 'record' : 'records'} · {groupedTopics.length} {groupedTopics.length === 1 ? 'topic' : 'topics'}
          </span>
        </div>
      </div>

      {groupedTopics.length === 0 && (
        <div className="archive-empty-state">
          <FileText size={28} strokeWidth={1.2} className="archive-empty-icon" />
          <p className="archive-empty-title">
            {entries.length === 0 ? 'No archived claims found' : 'No claims match your filter'}
          </p>
          <p className="archive-empty-desc">
            {entries.length === 0
              ? 'Claims examined through BioCheck will automatically appear grouped by topic in this repository.'
              : `No claims or topics match "${searchQuery}". Clear your search query to view all entries.`}
          </p>
        </div>
      )}

      <div className="archive-topic-groups">
        {groupedTopics.map((group) => {
          const isCollapsed = Boolean(collapsedTopics[group.name]);

          return (
            <div key={group.name} className="archive-topic-group">
              <button
                type="button"
                className="archive-topic-header"
                onClick={() => toggleTopicCollapse(group.name)}
                aria-expanded={!isCollapsed}
              >
                <div className="archive-topic-header-title">
                  <span className="archive-topic-icon">
                    <Tag size={13} strokeWidth={1.5} />
                  </span>
                  <span className="archive-topic-name">{group.name}</span>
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
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
