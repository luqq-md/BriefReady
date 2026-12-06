import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import {
  buildHallucinationComparison,
  testClaimAgainstRequest,
  type VerifierSandboxResult,
} from '../engine/hallucinationCompare';
import type { BriefAnalysis } from '../engine/types';

interface HallucinationProofTabProps {
  analysis: BriefAnalysis;
}

export function HallucinationProofTab({ analysis }: HallucinationProofTabProps) {
  const comparison = useMemo(() => buildHallucinationComparison(analysis), [analysis]);

  const [sandboxClaim, setSandboxClaim] = useState('');
  const [sandboxResult, setSandboxResult] = useState<VerifierSandboxResult | null>(null);

  useEffect(() => {
    setSandboxClaim('');
    setSandboxResult(null);
  }, [analysis.id]);

  const firstConfirmedQuote =
    analysis.briefFields.find((f) => f.status === 'confirmed' && f.sourceQuote)?.sourceQuote ??
    analysis.originalRequest.split(/\s+/).slice(0, 2).join(' ');

  const quickPresets = [
    {
      label: 'Try fake scope',
      text: '5 custom pages with Stripe checkout',
    },
    {
      label: 'Try fake budget',
      text: '$3,000 budget and 2-week launch',
    },
    {
      label: `Try exact quote (“${firstConfirmedQuote.slice(0, 20)}”)`,
      text: firstConfirmedQuote,
    },
  ];

  const handleTestClaim = (overrideText?: string) => {
    const query = overrideText ?? sandboxClaim;
    if (overrideText !== undefined) {
      setSandboxClaim(overrideText);
    }
    if (!query.trim()) {
      setSandboxResult(null);
      return;
    }
    setSandboxResult(testClaimAgainstRequest(analysis.originalRequest, query));
  };

  return (
    <div className="space-y-4">
      {/* Live Verifier Sandbox */}
      <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 p-5 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-[#172333] dark:text-[#F2F7FC]">
              Test any claim
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
              Type any guess or exact phrase to see if the client actually wrote it.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            0% guessed facts
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleTestClaim();
          }}
          className="mt-3.5 flex flex-col gap-2 sm:flex-row"
        >
          <label htmlFor="verifier-sandbox-input" className="sr-only">
            Test a claim against the client message
          </label>
          <input
            id="verifier-sandbox-input"
            type="text"
            value={sandboxClaim}
            onChange={(e) => setSandboxClaim(e.target.value)}
            placeholder='Try a guess (e.g. "5 pages and a $2,000 budget") or an exact word…'
            className="min-w-0 flex-1 rounded-xl border border-[#CBD9E8] bg-[#F1F6FC] px-3.5 py-2 text-sm text-[#172333] placeholder:text-[#7A8FA8] focus:border-[#4D698B] focus:bg-[#F8FBFE] focus:outline-none dark:border-[#344864] dark:bg-[#162030] dark:text-[#F2F7FC] dark:placeholder:text-[#7E96B2] dark:focus:border-[#7B97BA]"
          />
          <button
            type="submit"
            disabled={!sandboxClaim.trim()}
            className="rounded-xl bg-[#1D2F45] px-4 py-2 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.985] disabled:opacity-40 dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] whitespace-nowrap shrink-0"
          >
            Check
          </button>
        </form>

        {/* Quick 1-click test buttons */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#647992] dark:text-[#8BA2BE]">
          <span>Try quickly:</span>
          {quickPresets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleTestClaim(preset.text)}
              className="font-medium text-[#3A4D65] underline decoration-[#CBD9E8] underline-offset-4 transition-colors hover:text-[#172333] hover:decoration-[#172333] dark:text-[#D5E2F2] dark:decoration-[#3A5070] dark:hover:text-[#F6FAFF] dark:hover:decoration-[#F6FAFF]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Instant Sandbox Verdict */}
        {sandboxResult && (
          <div
            data-testid="verifier-sandbox-result"
            className={`mt-4 rounded-xl border px-4 py-3 text-xs ${
              sandboxResult.verified
                ? 'border-emerald-200/80 bg-emerald-50/75 text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-500/12 dark:text-emerald-200'
                : 'border-rose-200/80 bg-rose-50/75 text-rose-950 dark:border-rose-500/25 dark:bg-rose-500/12 dark:text-rose-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {sandboxResult.verified ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300"
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{sandboxResult.verdictTitle}</p>
                <p className="mt-1 leading-relaxed opacity-90">{sandboxResult.verdictDetail}</p>
                {sandboxResult.verified && sandboxResult.span && (
                  <p className="mt-1.5 font-mono text-[11px] text-emerald-800 dark:text-emerald-300">
                    Found in message: &ldquo;{sandboxResult.span.quote}&rdquo;
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Side-by-Side Comparison */}
      <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2ECF6] px-5 py-3.5 dark:border-[#2A3B52]">
          <h3 className="text-[13px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
            Normal AI vs. BriefReady
          </h3>
          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className="text-rose-700 dark:text-rose-300">
              {comparison.typicalAIFabricatedCount} guessed by normal AI
            </span>
            <span aria-hidden="true" className="text-[#CBD9E8] dark:text-[#3A5070]">
              ·
            </span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-300">
              {comparison.briefReadyBlockedCount} blocked here
            </span>
          </div>
        </div>

        <div className="divide-y divide-[#E2ECF6] dark:divide-[#2A3B52]">
          {comparison.claims.map((row) => {
            const wasFabricated = row.briefReadyStatus === 'to_be_confirmed';

            return (
              <div key={row.id} className="grid grid-cols-1 gap-3.5 px-5 py-3.5 md:grid-cols-2">
                {/* Left: Typical Single-Prompt AI */}
                <div>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-[#172333] dark:text-[#F2F7FC]">
                      {row.dimensionLabel}
                    </span>
                    <span aria-hidden="true" className="text-[#CBD9E8] dark:text-[#344864]">
                      ·
                    </span>
                    {wasFabricated ? (
                      <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-300">
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                        Normal AI guesses this
                      </span>
                    ) : (
                      <span className="text-[#647992] dark:text-[#8BA2BE]">Said by client</span>
                    )}
                  </div>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      wasFabricated
                        ? 'text-rose-800 line-through decoration-rose-400/80 dark:text-rose-200 dark:decoration-rose-400/60'
                        : 'text-[#3A4D65] dark:text-[#C8D8EA]'
                    }`}
                  >
                    {row.typicalAIClaim}
                  </p>
                  {wasFabricated && (
                    <p className="mt-1 text-[11px] leading-relaxed text-[#647992] dark:text-[#8BA2BE]">
                      Risk: {row.reworkRisk}
                    </p>
                  )}
                </div>

                {/* Right: BriefReady Gatekeeper */}
                <div className="md:border-l md:border-[#E2ECF6] md:pl-4 dark:md:border-[#2A3B52]">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-medium text-[#647992] dark:text-[#8BA2BE]">
                      BriefReady
                    </span>
                    <span aria-hidden="true" className="text-[#CBD9E8] dark:text-[#344864]">
                      ·
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      {wasFabricated ? 'Blocked & kept safe' : 'Confirmed fact'}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      wasFabricated
                        ? 'font-mono text-[#52657D] dark:text-[#A4B8D0]'
                        : 'font-medium text-[#172333] dark:text-[#F2F7FC]'
                    }`}
                  >
                    {row.briefReadyValue}
                  </p>
                  {!wasFabricated && row.verifiedSpan && (
                    <p className="mt-1 font-mono text-[11px] text-[#647992] dark:text-[#8BA2BE]">
                      Found in message: &ldquo;{row.verifiedSpan.quote}&rdquo;
                    </p>
                  )}
                  {wasFabricated && (
                    <p className="mt-1 text-[11px] text-[#647992] dark:text-[#8BA2BE]">
                      Not in client&apos;s message — turned into a question instead.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
