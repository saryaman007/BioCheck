import { AlertTriangle, ExternalLink, Copy } from 'lucide-react';
import { useState } from 'react';

type AssessmentErrorStateProps = {
  error: string;
  errorStatus: 'missing-credentials' | 'api-error' | 'invalid-response' | '';
};

export function AssessmentErrorState({ error, errorStatus }: AssessmentErrorStateProps) {
  const [copied, setCopied] = useState(false);
  const debugToken = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN || 'b01825d4-310a-429f-bccc-90f0192deeda';
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'biocheck-7209b';

  const isCredentials = errorStatus === 'missing-credentials';
  const isQuota = error.toLowerCase().includes('quota') || error.toLowerCase().includes('rate limit') || error.toLowerCase().includes('429');
  const isAppCheck = error.toLowerCase().includes('app check') || error.toLowerCase().includes('permission-denied') || error.toLowerCase().includes('401');
  const title = isCredentials
    ? 'AI analysis is not configured'
    : isAppCheck
      ? 'Firebase App Check: Localhost Debug Token Registration Required'
      : isQuota
        ? 'AI assessment unavailable due to API quota limits'
        : 'Assessment could not be completed';

  function handleCopyToken() {
    navigator.clipboard.writeText(debugToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="report-error" role="alert">
      <AlertTriangle size={18} strokeWidth={1.5} className="flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <p className="report-error-title font-mono text-sm tracking-wide">{title}</p>
        <p className="report-error-body text-xs opacity-90">{error}</p>

        {isAppCheck && (
          <div className="mt-3 p-3 bg-black/40 border border-[#655078]/40 rounded text-xs space-y-2 font-mono">
            <p className="text-[#e5dfd7]">
              Firebase requires registering your local debug token to authorize API requests from <code>localhost</code>:
            </p>
            <div className="flex items-center gap-2">
              <span className="text-[#a99ab9]">Debug Token:</span>
              <code className="bg-black/60 px-2 py-1 rounded text-[#9eb09b] select-all">
                {debugToken}
              </code>
              <button
                type="button"
                onClick={handleCopyToken}
                className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-2 py-1 border border-[#a99ab9] hover:bg-[#a99ab9]/20 text-[#e5dfd7] transition"
              >
                <Copy size={12} /> {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <p className="text-[#918b95] text-[11px] pt-1">
              1. Open{' '}
              <a
                href={`https://console.firebase.google.com/project/${projectId}/appcheck/apps`}
                target="_blank"
                rel="noreferrer"
                className="underline text-[#a99ab9] inline-flex items-center gap-1 hover:text-[#e5dfd7]"
              >
                Firebase Console &gt; App Check &gt; Apps <ExternalLink size={11} />
              </a>
              <br />
              2. Click the 3-dots (<code>⋮</code>) next to your Web App &gt; <strong>Manage debug tokens</strong>
              <br />
              3. Click <strong>Add debug token</strong>, paste the token above, name it <code>localhost</code>, and click Save.
              <br />
              4. Refresh this page to generate the verdict!
            </p>
          </div>
        )}

        {isCredentials && (
          <p className="report-error-body">
            Add your Firebase project configuration to <code>.env</code> (specifically <code>VITE_FIREBASE_API_KEY</code> and <code>VITE_FIREBASE_PROJECT_ID</code>).
          </p>
        )}

        {isQuota && (
          <p className="report-error-body">
            Retrieved papers are shown below without verdict or categorization. The assessment will be available when the API quota is restored.
          </p>
        )}
      </div>
    </div>
  );
}
