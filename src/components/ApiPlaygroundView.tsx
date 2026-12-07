import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, Play } from 'lucide-react';
import { copyToClipboard } from '../utils/storage';

type EndpointKey = 'analyze' | 'reconcile' | 'health';
type SnippetLang = 'curl' | 'js';

interface ApiCallLog {
  id: string;
  timestamp: string;
  endpoint: string;
  mode: string;
  status: number;
  latencyMs: number;
  summary: string;
}

export function ApiPlaygroundView() {
  const [endpoint, setEndpoint] = useState<EndpointKey>('analyze');
  const [snippetLang, setSnippetLang] = useState<SnippetLang>('curl');
  const [mode, setMode] = useState<'offline_ml' | 'hybrid'>('hybrid');
  const [domainLens, setDomainLens] = useState('Auto');
  const [rawRequest, setRawRequest] = useState(
    'Build a modern website quickly with a clean homepage and contact form.',
  );
  const [replyText, setReplyText] = useState(
    'We need 5 pages (Home, About, Services, Pricing, Contact). We will write all copy and launch by July 15, 2026.',
  );

  const [isRunning, setIsRunning] = useState(false);
  const [lastStatus, setLastStatus] = useState<number | null>(null);
  const [lastLatency, setLastLatency] = useState<number | null>(null);
  const [responseJson, setResponseJson] = useState<string | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [copiedResponse, setCopiedResponse] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [callLogs, setCallLogs] = useState<ApiCallLog[]>([]);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-app.run.app';
  const method = endpoint === 'health' ? 'GET' : 'POST';
  const path =
    endpoint === 'analyze'
      ? '/api/analyze'
      : endpoint === 'reconcile'
        ? '/api/reconcile-reply'
        : '/api/health';

  const payloadObject =
    endpoint === 'analyze'
      ? { rawRequest, domainLens, mode }
      : endpoint === 'reconcile'
        ? {
            originalRequest: rawRequest,
            replyText,
            openDimensions: ['pages_scope', 'content_owner', 'target_deadline'],
            mode,
          }
        : null;

  const snippet =
    snippetLang === 'curl'
      ? payloadObject
        ? `curl -X POST ${origin}${path} \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(payloadObject).replace(/'/g, "'\\''")}'`
        : `curl ${origin}${path}`
      : payloadObject
        ? `const res = await fetch("${origin}${path}", {\n  method: "POST",\n  headers: { "Content-Type": "application/json" },\n  body: JSON.stringify(${JSON.stringify(payloadObject, null, 2)}),\n});\nconst data = await res.json();`
        : `const res = await fetch("${origin}${path}");\nconst data = await res.json();`;

  const handleRunRequest = async () => {
    setIsRunning(true);
    const start = performance.now();
    try {
      const res = await fetch(
        path,
        payloadObject
          ? {
              method: 'POST',
              credentials: 'same-origin',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify(payloadObject),
            }
          : {
              method: 'GET',
              credentials: 'same-origin',
              headers: { Accept: 'application/json' },
            },
      );
      const elapsed = Math.round(performance.now() - start);
      const rawText = await res.text();
      let data: Record<string, any> = {};
      try {
        data = rawText.trim() ? (JSON.parse(rawText) as Record<string, any>) : {};
      } catch {
        data = { error: `Unexpected non-JSON response (HTTP ${res.status})` };
      }

      setLastStatus(res.status);
      setLastLatency(elapsed);
      setResponseJson(JSON.stringify(data, null, 2));

      const summary =
        endpoint === 'analyze' && res.ok
          ? `${data?.readiness?.confirmedCount ?? 0}/6 locked · ${data?.grounding?.engineUsed ?? 'verified'} · ${data?.grounding?.groundingAccuracyPct ?? 100}% grounded`
          : endpoint === 'reconcile' && res.ok
            ? `${data?.resolutions?.length ?? 0} fields resolved`
            : endpoint === 'health' && res.ok
              ? `Provider: ${data?.activeProvider ?? data?.provider ?? 'online'}${data?.groqModel ? ` (${data.groqModel})` : ''}`
              : data?.error || `HTTP ${res.status}`;

      setCallLogs((prev) => [
        {
          id: `call-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          endpoint: `${method} ${path}`,
          mode:
            endpoint === 'health' ? 'Health' : mode === 'hybrid' ? 'AI + Verifier' : 'Instant',
          status: res.status,
          latencyMs: elapsed,
          summary,
        },
        ...prev.slice(0, 9),
      ]);
    } catch {
      const elapsed = Math.round(performance.now() - start);
      setLastStatus(500);
      setLastLatency(elapsed);
      setResponseJson(JSON.stringify({ error: 'Network error calling endpoint' }, null, 2));
    } finally {
      setIsRunning(false);
    }
  };

  const handleCopySnippet = async () => {
    const ok = await copyToClipboard(snippet);
    if (ok) {
      setCopiedSnippet(true);
      window.setTimeout(() => setCopiedSnippet(false), 1800);
    }
  };

  const handleCopyResponse = async () => {
    if (!responseJson) return;
    const ok = await copyToClipboard(responseJson);
    if (ok) {
      setCopiedResponse(true);
      window.setTimeout(() => setCopiedResponse(false), 1800);
    }
  };

  const endpoints: Array<{ key: EndpointKey; method: string; path: string; note: string }> = [
    {
      key: 'analyze',
      method: 'POST',
      path: '/api/analyze',
      note: 'Audit a raw brief and verify verbatim quotes',
    },
    {
      key: 'reconcile',
      method: 'POST',
      path: '/api/reconcile-reply',
      note: 'Match a client reply to open scope gaps',
    },
    {
      key: 'health',
      method: 'GET',
      path: '/api/health',
      note: 'Check live server & AI model status',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 md:py-10">
      {/* Header */}
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-3xl">
          Connect API Workbench
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Call BriefReady from intake forms, Zapier, or Slack bots and inspect live verified JSON
          responses directly below.
        </p>
      </div>

      {/* Hairline-Divided Endpoint Selector Strip */}
      <div
        className="mt-6 grid grid-cols-1 divide-y divide-[var(--border-hairline)] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] md:grid-cols-3 md:divide-x md:divide-y-0"
        role="tablist"
        aria-label="Select endpoint"
      >
        {endpoints.map((ep) => {
          const active = endpoint === ep.key;
          return (
            <button
              key={ep.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setEndpoint(ep.key)}
              className={`relative px-4 py-3.5 text-left transition-colors ${
                active
                  ? 'bg-[var(--accent-soft)]'
                  : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] bg-[var(--accent)]"
                />
              )}
              <div className="flex items-center gap-2 font-mono text-xs">
                <span
                  className={`font-bold ${
                    ep.method === 'GET' ? 'text-[var(--status-ok)]' : 'text-[var(--accent)]'
                  }`}
                >
                  {ep.method}
                </span>
                <span className="font-semibold text-[var(--ink-primary)]">{ep.path}</span>
              </div>
              <p className="mt-1 text-[11.5px] text-[var(--ink-secondary)]">{ep.note}</p>
            </button>
          );
        })}
      </div>

      {/* 2-Pane Split Workbench */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Request Composer + Code Snippet */}
        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
              Request payload
            </h2>

            {endpoint === 'health' ? (
              <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                No request body required. Click &ldquo;Send GET /api/health&rdquo; to inspect active
                server health and model availability.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="api-mode"
                      className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                    >
                      Mode
                    </label>
                    <select
                      id="api-mode"
                      value={mode}
                      onChange={(e) => setMode(e.target.value as 'offline_ml' | 'hybrid')}
                      className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-2.5 py-2 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      <option value="offline_ml">Instant (offline_ml)</option>
                      <option value="hybrid">AI + Verifier (hybrid)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="api-lens"
                      className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                    >
                      Project lens
                    </label>
                    <select
                      id="api-lens"
                      value={domainLens}
                      disabled={endpoint === 'reconcile'}
                      onChange={(e) => setDomainLens(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-2.5 py-2 text-xs font-medium text-[var(--ink-primary)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-45"
                    >
                      <option value="Auto">Auto</option>
                      <option value="Website">Website</option>
                      <option value="Web/Mobile App">Web/Mobile App</option>
                      <option value="Design">Design</option>
                      <option value="General">General</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="api-raw-request"
                    className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                  >
                    {endpoint === 'analyze' ? 'rawRequest' : 'originalRequest'}
                  </label>
                  <textarea
                    id="api-raw-request"
                    value={rawRequest}
                    onChange={(e) => setRawRequest(e.target.value)}
                    rows={3}
                    className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
                  />
                </div>

                {endpoint === 'reconcile' && (
                  <div>
                    <label
                      htmlFor="api-reply-text"
                      className="block text-[11px] font-medium text-[var(--ink-secondary)]"
                    >
                      replyText
                    </label>
                    <textarea
                      id="api-reply-text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      rows={2}
                      className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-[var(--ink-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={
                isRunning ||
                (endpoint !== 'health' && rawRequest.trim().length < 3) ||
                (endpoint === 'reconcile' && replyText.trim().length < 2)
              }
              onClick={handleRunRequest}
              data-testid="api-run-btn"
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-45"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {isRunning ? 'Calling server…' : `Send ${method} ${path}`}
            </button>
          </section>

          {/* Code Snippet Terminal */}
          <section className="overflow-hidden rounded-xl border border-[var(--border-code)] bg-[var(--bg-code)] text-[var(--ink-code)]">
            <div className="flex items-center justify-between border-b border-[var(--border-code)] px-4 py-2.5">
              <div className="flex items-center gap-1">
                {(['curl', 'js'] as SnippetLang[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSnippetLang(lang)}
                    className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                      snippetLang === lang
                        ? 'bg-[var(--bg-code-hover)] text-[var(--ink-code)]'
                        : 'text-[var(--ink-code-muted)] hover:text-[var(--ink-code)]'
                    }`}
                  >
                    {lang === 'curl' ? 'cURL' : 'fetch (JS)'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopySnippet}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--ink-code-muted)] hover:bg-[var(--bg-code-hover)] hover:text-[var(--ink-code)]"
              >
                {copiedSnippet ? (
                  <>
                    <Check className="h-3 w-3 text-sky-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-[var(--ink-code)] opacity-90 pane-scroll">
              {snippet}
            </pre>
          </section>
        </div>

        {/* Right: Live JSON Response Console + Collapsible History */}
        <div className="space-y-4 lg:col-span-7">
          <section className="overflow-hidden rounded-xl border border-[var(--border-code)] bg-[var(--bg-code)] text-[var(--ink-code)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-code)] px-5 py-3">
              <div className="flex items-center gap-3">
                <span className="font-display text-sm font-bold">Live response</span>
                {lastStatus !== null && lastLatency !== null && (
                  <span className="font-mono text-xs tabular-nums">
                    <span className={lastStatus < 300 ? 'text-emerald-400' : 'text-rose-400'}>
                      HTTP {lastStatus}
                    </span>
                    <span className="ml-2 text-[var(--ink-code-muted)]">{lastLatency} ms</span>
                  </span>
                )}
              </div>

              {responseJson && (
                <button
                  type="button"
                  onClick={handleCopyResponse}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--ink-code-muted)] hover:bg-[var(--bg-code-hover)] hover:text-[var(--ink-code)]"
                >
                  {copiedResponse ? (
                    <>
                      <Check className="h-3 w-3 text-sky-400" />
                      Copied JSON
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy JSON
                    </>
                  )}
                </button>
              )}
            </div>

            {responseJson ? (
              <pre
                data-testid="api-response-output"
                className="max-h-[460px] overflow-auto p-5 font-mono text-[11.5px] leading-relaxed text-[var(--ink-code)] opacity-90 pane-scroll"
              >
                {responseJson}
              </pre>
            ) : (
              <div className="flex min-h-[340px] flex-col items-center justify-center px-6 py-12 text-center">
                <p className="font-mono text-xs text-[var(--ink-code-muted)]">
                  Ready to call{' '}
                  <span className="font-semibold text-sky-400">
                    {method} {path}
                  </span>
                </p>
                <p className="mt-1.5 max-w-sm text-xs text-[var(--ink-code-muted)] opacity-80">
                  Send a request on the left to inspect the exact verified JSON contract returned by
                  your server.
                </p>
              </div>
            )}
          </section>

          {/* Collapsible Session History */}
          {callLogs.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                aria-expanded={showHistory}
                className="flex w-full items-center justify-between px-5 py-3 text-xs font-semibold text-[var(--ink-primary)]"
              >
                <span>Session call log ({callLogs.length})</span>
                {showHistory ? (
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                )}
              </button>

              {showHistory && (
                <ul className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] text-xs">
                  {callLogs.map((log) => (
                    <li
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                          {log.timestamp}
                        </span>
                        <span className="font-mono font-semibold text-[var(--ink-primary)]">
                          {log.endpoint}
                        </span>
                        <span className="text-[var(--ink-secondary)]">{log.summary}</span>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                        {log.latencyMs} ms
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
