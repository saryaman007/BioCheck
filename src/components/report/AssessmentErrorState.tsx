import { AlertTriangle } from 'lucide-react';

type AssessmentErrorStateProps = {
  error: string;
  errorStatus: 'missing-credentials' | 'api-error' | 'invalid-response' | '';
};

export function AssessmentErrorState({ error, errorStatus }: AssessmentErrorStateProps) {
  const isCredentials = errorStatus === 'missing-credentials';
  const isQuota = error.toLowerCase().includes('quota') || error.toLowerCase().includes('rate limit') || error.toLowerCase().includes('429');
  const title = isCredentials
    ? 'AI analysis is not configured'
    : isQuota
      ? 'AI assessment unavailable due to API quota limits'
      : 'Assessment could not be completed';

  return (
    <div className="report-error" role="alert">
      <AlertTriangle size={16} strokeWidth={1.5} />
      <div>
        <p className="report-error-title">{title}</p>
        <p className="report-error-body">{error}</p>
        {isCredentials && <p className="report-error-body">Set the <code>OPENAI_API_KEY</code> secret on the Supabase project to enable AI evidence assessments.</p>}
        {isQuota && <p className="report-error-body">Retrieved papers are shown below without verdict or categorization. The assessment will be available when the API quota is restored.</p>}
      </div>
    </div>
  );
}
