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
      <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] p-4 dark:border-[#344866] dark:bg-[#233146]">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Live Quote Gatekeeper — Try to trick BriefReady
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
              Type any invented assumption or exact phrase below. BriefReady runs its deterministic
              substring check directly against the client&apos;s original message.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            0% unverified claims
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
            placeholder='Type a fake detail (e.g. "5 pages and a $2,000 budget") or an exact word from the message…'
            className="min-w-0 flex-1 rounded-lg border border-[#C5D6E8] bg-[#EDF4FB] px-3.5 py-2 text-sm text-[#142030] placeholder:text-[#6D8199] focus:border-[#1E2E45] focus:bg-[#F8FBFF] focus:outline-none dark:border-[#3A5070] dark:bg-[#182435] dark:text-[#F0F5FC] dark:placeholder:text-[#7D93B0] dark:focus:border-[#89A5C7]"
          />
          <button
            type="submit"
            disabled={!sandboxClaim.trim()}
            className="rounded-lg bg-[#1B2B40] px-4 py-2 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.985] disabled:opacity-40 dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] whitespace-nowrap shrink-0"
          >
            Test claim
          </button>
        </form>

        {/* Quick 1-click test buttons */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#6E7482] dark:text-[#8E96A8]">
          <span>Quick tests:</span>
          {quickPresets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleTestClaim(preset.text)}
              className="font-medium text-[#3D424D] underline decoration-[#C5CAD6] underline-offset-4 transition-colors hover:text-[#111317] hover:decoration-[#111317] dark:text-[#D1D5DB] dark:decoration-[#353A47] dark:hover:text-white dark:hover:decoration-white"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Instant Sandbox Verdict */}
        {sandboxResult && (
          <div
            data-testid="verifier-sandbox-result"
            className={`mt-4 rounded-lg border px-4 py-3 text-xs ${
              sandboxResult.verified
                ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-200'
                : 'border-red-200 bg-red-50/80 text-red-950 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {sandboxResult.verified ? (
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{sandboxResult.verdictTitle}</p>
                <p className="mt-1 leading-relaxed opacity-90">{sandboxResult.verdictDetail}</p>
                {sandboxResult.verified && sandboxResult.span && (
                  <p className="mt-1.5 font-mono text-[11px] text-emerald-800 tabular-nums dark:text-emerald-300">
                    Verified span: [{sandboxResult.span.start}..{sandboxResult.span.end}] → &ldquo;
                    {sandboxResult.span.quote}&rdquo;
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Side-by-Side Comparison */}
      <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] dark:border-[#344866] dark:bg-[#233146]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#DCE7F4] px-4 py-3 dark:border-[#2F415B]">
          <div>
            <h3 className="text-[13px] font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Typical AI Chatbot vs. BriefReady (on this message)
            </h3>
            <p className="mt-0.5 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
              Generic chatbots fill blanks with plausible guesses. BriefReady verifies every claim
              against the client&apos;s exact words and locks missing items.
            </p>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className="text-red-700 dark:text-red-400">
              {comparison.typicalAIFabricatedCount} invented by typical AI
            </span>
            <span aria-hidden="true" className="text-[#D4D8E2] dark:text-[#353A47]">
              ·
            </span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {comparison.briefReadyBlockedCount} blocked by BriefReady
            </span>
          </div>
        </div>

        <div className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
          {comparison.claims.map((row) => {
            const wasFabricated = row.briefReadyStatus === 'to_be_confirmed';

            return (
              <div key={row.id} className="grid grid-cols-1 gap-3 px-4 py-3 md:grid-cols-2">
                {/* Left: Typical Single-Prompt AI */}
                <div>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
                      {row.dimensionLabel}
                    </span>
                    <span aria-hidden="true" className="text-[#D4D8E2] dark:text-[#353A47]">
                      ·
                    </span>
                    {wasFabricated ? (
                      <span className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                        Typical AI invents this
                      </span>
                    ) : (
                      <span className="text-[#6E7482] dark:text-[#8E96A8]">Stated in message</span>
                    )}
                  </div>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      wasFabricated
                        ? 'text-red-800 line-through decoration-red-400 dark:text-red-300 dark:decoration-red-500/70'
                        : 'text-[#3D424D] dark:text-[#D1D5DB]'
                    }`}
                  >
                    {row.typicalAIClaim}
                  </p>
                  {wasFabricated && (
                    <p className="mt-1 text-[11px] leading-relaxed text-[#6E7482] dark:text-[#8E96A8]">
                      Risk: {row.reworkRisk}
                    </p>
                  )}
                </div>

                {/* Right: BriefReady Gatekeeper */}
                <div className="md:border-l md:border-[#DCE7F4] md:pl-4 dark:md:border-[#2F415B]">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-medium text-[#6E7482] dark:text-[#8E96A8]">
                      BriefReady
                    </span>
                    <span aria-hidden="true" className="text-[#D4D8E2] dark:text-[#353A47]">
                      ·
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {wasFabricated ? 'Blocked → Locked safely' : 'Verified fact'}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      wasFabricated
                        ? 'font-mono text-[#525763] dark:text-[#A1A7B5]'
                        : 'font-medium text-[#111317] dark:text-[#F3F4F6]'
                    }`}
                  >
                    {row.briefReadyValue}
                  </p>
                  {!wasFabricated && row.verifiedSpan && (
                    <p className="mt-1 font-mono text-[11px] text-[#6E7482] tabular-nums dark:text-[#8E96A8]">
                      Quote [{row.verifiedSpan.start}..{row.verifiedSpan.end}]: &ldquo;
                      {row.verifiedSpan.quote}&rdquo;
                    </p>
                  )}
                  {wasFabricated && (
                    <p className="mt-1 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
                      0 matching quotes in client message — moved to client questions instead.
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
