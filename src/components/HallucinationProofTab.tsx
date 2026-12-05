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

  // Reset sandbox when switching to another review
  useEffect(() => {
    setSandboxClaim('');
    setSandboxResult(null);
  }, [analysis.id]);

  // Suggest 1 real verbatim quote + 2 common AI hallucinations for 1-click testing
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
      {/* Live Verifier Sandbox ("Try to trick BriefReady") */}
      <div className="rounded-xl border border-[#E5E2D9] bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3 sm:flex-nowrap">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-[#181816]">
              Live Quote Gatekeeper — Try to trick BriefReady
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5D5A52]">
              Type any invented assumption or exact phrase below. BriefReady runs its deterministic
              substring check directly against the client&apos;s original message.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-800 whitespace-nowrap">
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
            className="min-w-0 flex-1 rounded-lg border border-[#DCD8CD] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#181816] placeholder:text-[#9A9589] focus:border-[#181816] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!sandboxClaim.trim()}
            className="rounded-lg bg-[#181816] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2F2E2A] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            Test claim
          </button>
        </form>

        {/* Quick 1-click test buttons */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#6E6A60]">
          <span>Quick tests:</span>
          {quickPresets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleTestClaim(preset.text)}
              className="font-medium text-[#3D3B35] underline decoration-[#D6D2C6] underline-offset-4 transition-colors hover:text-[#181816] hover:decoration-[#181816]"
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
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                : 'border-red-200 bg-red-50/70 text-red-950'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {sandboxResult.verified ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-800" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{sandboxResult.verdictTitle}</p>
                <p className="mt-1 leading-relaxed opacity-90">{sandboxResult.verdictDetail}</p>
                {sandboxResult.verified && sandboxResult.span && (
                  <p className="mt-1.5 font-mono text-[11px] text-emerald-900 tabular-nums">
                    Verified span: [{sandboxResult.span.start}..{sandboxResult.span.end}] → &ldquo;
                    {sandboxResult.span.quote}&rdquo;
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Side-by-Side Comparison: Typical AI Chatbot vs. BriefReady */}
      <div className="rounded-xl border border-[#E5E2D9] bg-white">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EEECE4] px-4 py-3">
          <div>
            <h3 className="text-[13px] font-semibold text-[#181816]">
              Typical AI Chatbot vs. BriefReady (on this message)
            </h3>
            <p className="mt-0.5 text-[11px] text-[#6E6A60]">
              Generic chatbots fill blanks with plausible guesses. BriefReady verifies every claim
              against the client&apos;s exact words and locks missing items.
            </p>
          </div>
          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className="text-red-800">
              {comparison.typicalAIFabricatedCount} invented by typical AI
            </span>
            <span aria-hidden="true" className="text-[#D6D2C6]">
              ·
            </span>
            <span className="font-semibold text-emerald-800">
              {comparison.briefReadyBlockedCount} blocked by BriefReady
            </span>
          </div>
        </div>

        <div className="divide-y divide-[#EEECE4]">
          {comparison.claims.map((row) => {
            const wasFabricated = row.briefReadyStatus === 'to_be_confirmed';

            return (
              <div key={row.id} className="grid grid-cols-1 gap-3 px-4 py-3 md:grid-cols-2">
                {/* Left: Typical Single-Prompt AI */}
                <div>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-[#181816]">{row.dimensionLabel}</span>
                    <span aria-hidden="true" className="text-[#D6D2C6]">
                      ·
                    </span>
                    {wasFabricated ? (
                      <span className="inline-flex items-center gap-1 font-medium text-red-800">
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                        Typical AI invents this
                      </span>
                    ) : (
                      <span className="text-[#6E6A60]">Stated in message</span>
                    )}
                  </div>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      wasFabricated ? 'text-red-900 line-through decoration-red-400' : 'text-[#3D3B35]'
                    }`}
                  >
                    {row.typicalAIClaim}
                  </p>
                  {wasFabricated && (
                    <p className="mt-1 text-[11px] leading-relaxed text-[#6E6A60]">
                      Risk: {row.reworkRisk}
                    </p>
                  )}
                </div>

                {/* Right: BriefReady Gatekeeper */}
                <div className="md:border-l md:border-[#EEECE4] md:pl-4">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="font-medium text-[#6E6A60]">BriefReady</span>
                    <span aria-hidden="true" className="text-[#D6D2C6]">
                      ·
                    </span>
                    {wasFabricated ? (
                      <span className="font-semibold text-emerald-800">
                        Blocked → Locked safely
                      </span>
                    ) : (
                      <span className="font-semibold text-emerald-800">Verified fact</span>
                    )}
                  </div>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      wasFabricated
                        ? 'font-mono text-[#524F48]'
                        : 'font-medium text-[#181816]'
                    }`}
                  >
                    {row.briefReadyValue}
                  </p>
                  {!wasFabricated && row.verifiedSpan && (
                    <p className="mt-1 font-mono text-[11px] text-[#6E6A60] tabular-nums">
                      Quote [{row.verifiedSpan.start}..{row.verifiedSpan.end}]: &ldquo;
                      {row.verifiedSpan.quote}&rdquo;
                    </p>
                  )}
                  {wasFabricated && (
                    <p className="mt-1 text-[11px] text-[#6E6A60]">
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
