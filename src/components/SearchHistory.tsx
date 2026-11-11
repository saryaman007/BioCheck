import { ArrowUpRight, Clock3 } from 'lucide-react';
import { SearchHistoryEntry } from '@/lib/history';

type SearchHistoryProps = {
  entries: SearchHistoryEntry[];
  onSelect: (entry: SearchHistoryEntry) => void;
};

function formatSearchDate(value: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

export function SearchHistory({ entries, onSelect }: SearchHistoryProps) {
  return (
    <div className="record-list">
      {entries.length === 0 && <div className="history-empty">No searches recorded in this browser yet.</div>}
      {entries.map((entry) => (
        <button className="history-row" type="button" key={entry.id} onClick={() => onSelect(entry)}>
          <span className="record-id">{entry.id}</span>
          <span className="history-claim">{entry.claim}</span>
          <span className="history-details">
            <span><Clock3 size={12} strokeWidth={1.5} /> {formatSearchDate(entry.submittedAt)}</span>
            <span>{entry.paperCount} papers</span>
            <span>{entry.pubmedCount} PubMed / {entry.europePmcCount} Europe PMC</span>
            <span className={`history-status history-status-${entry.status.toLowerCase().replaceAll(' ', '-')}`}>{entry.status}</span>
          </span>
          <span className="record-arrow"><ArrowUpRight size={16} strokeWidth={1.5} /></span>
        </button>
      ))}
    </div>
  );
}
