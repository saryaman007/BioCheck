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

function verdictShortLabel(verdict: string): string {
  if (verdict === 'MIXED EVIDENCE') return 'Mixed';
  return verdict.charAt(0) + verdict.slice(1).toLowerCase();
}

export function SearchHistory({ entries, onSelect }: SearchHistoryProps) {
  return (
    <div className="record-list">
      {entries.length === 0 && <div className="history-empty">No searches recorded in this browser yet.</div>}
      {entries.map((entry) => {
        const verdictClass = entry.assessment
          ? `history-verdict history-verdict-${entry.assessment.verdict.toLowerCase().replaceAll(' ', '-')}`
          : '';
        return (
          <button className="history-row" type="button" key={entry.id} onClick={() => onSelect(entry)}>
            <span className="record-id">{entry.id}</span>
            <span className="history-claim">{entry.claim}</span>
            <span className="history-details">
              <span><Clock3 size={12} strokeWidth={1.5} /> {formatSearchDate(entry.submittedAt)}</span>
              <span>{entry.paperCount} papers</span>
              <span>{entry.pubmedCount} PubMed / {entry.europePmcCount} Europe PMC</span>
              {entry.assessment && <span className={verdictClass}>{verdictShortLabel(entry.assessment.verdict)}</span>}
              <span className={`history-status history-status-${entry.status.toLowerCase().replaceAll(' ', '-')}`}>{entry.status}</span>
            </span>
            <span className="record-arrow"><ArrowUpRight size={16} strokeWidth={1.5} /></span>
          </button>
        );
      })}
    </div>
  );
}
