import { useMemo } from 'react';
import { AlertCircle, AlertTriangle, ArrowRight, Check, ShieldCheck, Zap } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { computeLiveXRayPreview } from '../engine/hallucinationCompare';
import { redactPii } from '../engine/piiRedactor';
import { BUILT_IN_SAMPLES } from '../engine/samples';
import { CORE_BRIEF_DIMENSIONS, type DomainLensOption } from '../engine/types';

interface IntakePanelProps {
  briefTitle: string;
  onBriefTitleChange: (value: string) => void;
  rawText: string;
  onRawTextChange: (value: string) => void;
  domainLens: DomainLensOption;
  onDomainLensChange: (lens: DomainLensOption) => void;
  redactPiiEnabled: boolean;
  onToggleRedactPii: (enabled: boolean) => void;
  isAnalyzing: boolean;
  analysisStageLabel: string;
  errorMessage: string | null;
  canFallbackOffline: boolean;
  onAnalyze: (mode: 'hybrid' | 'offline_ml') => void;
}

const DOMAIN_OPTIONS: DomainLensOption[] = [
  'Auto',
  'Website',
  'Web/Mobile App',
  'Design',
  'General',
];
const MAX_CHARS = 8000;

export function IntakePanel({
  briefTitle,
  onBriefTitleChange,
  rawText,
  onRawTextChange,
  domainLens,
  onDomainLensChange,
  redactPiiEnabled,
  onToggleRedactPii,
  isAnalyzing,
  analysisStageLabel,
  errorMessage,
  canFallbackOffline,
  onAnalyze,
}: IntakePanelProps) {
  const piiPreview = useMemo(() => redactPii(rawText), [rawText]);
  const liveXRay = useMemo(
    () => computeLiveXRayPreview(rawText, domainLens),
    [rawText, domainLens],
  );

  const charCount = rawText.length;
  const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;
  const isTooLong = charCount > MAX_CHARS;
  const isEmpty = rawText.trim().length < 3;

  return (
    <section className="mx-auto w-full max-w-[1140px] px-4 py-6 sm:px-6 md:py-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#111317] sm:text-3xl dark:text-[#F3F4F6]">
          Check a client message
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
          Paste a client&apos;s WhatsApp, Slack, or email message below — or pick one of the
          real-world examples to try it right away.
        </p>
      </div>

      {/* 2-Column Intake Layout */}
      <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Main Form Surface */}
        <div className="rounded-xl border border-[#E4E6EC] bg-white p-5 lg:col-span-8 dark:border-[#262A34] dark:bg-[#15171C]">
          {/* Title + Project Type Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label
                htmlFor="brief-intake-title"
                className="block text-xs font-medium text-[#111317] dark:text-[#F3F4F6]"
              >
                Project name{' '}
                <span className="font-normal text-[#6E7482] dark:text-[#8E96A8]">(optional)</span>
              </label>
              <input
                id="brief-intake-title"
                type="text"
                value={briefTitle}
                onChange={(e) => onBriefTitleChange(e.target.value)}
                placeholder="e.g., Candle shop website"
                maxLength={120}
                className="mt-1.5 w-full rounded-lg border border-[#D4D8E2] bg-white px-3.5 py-2 text-sm text-[#111317] placeholder:text-[#8E96A8] focus:border-[#111317] focus:outline-none dark:border-[#2A2E3A] dark:bg-[#0E1015] dark:text-[#F3F4F6] dark:placeholder:text-[#6E7482] dark:focus:border-[#9CA3AF]"
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="domain-lens-intake"
                className="block text-xs font-medium text-[#111317] dark:text-[#F3F4F6]"
              >
                Project type
              </label>
              <select
                id="domain-lens-intake"
                value={domainLens}
                onChange={(e) => onDomainLensChange(e.target.value as DomainLensOption)}
                className="mt-1.5 w-full rounded-lg border border-[#D4D8E2] bg-white px-3 py-2 text-sm text-[#111317] focus:border-[#111317] focus:outline-none dark:border-[#2A2E3A] dark:bg-[#0E1015] dark:text-[#F3F4F6] dark:focus:border-[#9CA3AF]"
              >
                {DOMAIN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'Auto' && liveXRay
                      ? `Auto (${liveXRay.detectedDomain})`
                      : opt === 'Auto'
                        ? 'Auto-detect type'
                        : opt}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
                Checks details specific to this kind of project.
              </p>
            </div>
          </div>

          {/* Client Message Textarea */}
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="client-request-input"
                className="text-xs font-medium text-[#111317] dark:text-[#F3F4F6]"
              >
                Client message
              </label>
              {liveXRay && (
                <span className="text-xs text-[#6E7482] dark:text-[#8E96A8]">
                  Detected:{' '}
                  <strong className="font-medium text-[#111317] dark:text-[#F3F4F6]">
                    {liveXRay.detectedDomain}
                  </strong>
                </span>
              )}
            </div>

            <textarea
              id="client-request-input"
              value={rawText}
              onChange={(e) => onRawTextChange(e.target.value)}
              placeholder='Paste the client message here — e.g., "Build a modern website quickly" or "make it smooth and quick asf"'
              rows={4}
              maxLength={MAX_CHARS + 500}
              className="mt-1.5 w-full resize-y rounded-lg border border-[#D4D8E2] bg-[#F8F9FB] px-3.5 py-2.5 text-sm leading-relaxed text-[#111317] placeholder:text-[#8E96A8] focus:border-[#111317] focus:bg-white focus:outline-none dark:border-[#2A2E3A] dark:bg-[#0E1015] dark:text-[#F3F4F6] dark:placeholder:text-[#6E7482] dark:focus:border-[#9CA3AF] dark:focus:bg-[#111318]"
            />

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E7482] dark:text-[#8E96A8]">
              <div className="flex items-center gap-3">
                <span className="font-mono tabular-nums">
                  {wordCount} {wordCount === 1 ? 'word' : 'words'} ·{' '}
                  <span className={isTooLong ? 'font-semibold text-red-700 dark:text-red-400' : ''}>
                    {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
                  </span>
                </span>
                {rawText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onRawTextChange('');
                      onBriefTitleChange('');
                    }}
                    className="font-medium text-[#525763] underline decoration-[#C5CAD6] underline-offset-2 hover:text-[#111317] dark:text-[#A1A7B5] dark:decoration-[#353A47] dark:hover:text-[#F3F4F6]"
                  >
                    Clear
                  </button>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-[#525763] select-none dark:text-[#A1A7B5]">
                <input
                  type="checkbox"
                  checked={redactPiiEnabled}
                  onChange={(e) => onToggleRedactPii(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#C5CAD6] text-[#111317] focus:ring-[#111317] dark:border-[#353A47] dark:bg-[#0E1015]"
                />
                <span className="whitespace-nowrap">Hide emails &amp; phone numbers</span>
              </label>
            </div>
          </div>

          {/* Real-Time Live X-Ray Preview Strip */}
          <AnimatePresence>
            {liveXRay && (
              <motion.div
                key="live-xray-bar"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                data-testid="live-xray-bar"
                className="mt-4 rounded-xl border border-[#D4D8E2] bg-[#F3F4F8] px-4 py-3 text-[#111317] dark:border-[#2A2E3A] dark:bg-[#1B1E26] dark:text-[#F3F4F6]"
              >
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-xs">
                    <span className="text-[11px] font-medium text-[#6E7482] dark:text-[#8E96A8]">
                      Live preview
                    </span>
                    <span aria-hidden="true" className="text-[#C5CAD6] dark:text-[#353A47]">
                      ·
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        liveXRay.grade.letter === 'A' || liveXRay.grade.letter === 'B'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : liveXRay.grade.letter === 'C'
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-red-700 dark:text-red-300'
                      }`}
                    >
                      Grade {liveXRay.grade.letter} ({liveXRay.grade.score}/100)
                    </span>
                    <span aria-hidden="true" className="text-[#C5CAD6] dark:text-[#353A47]">
                      ·
                    </span>
                    <span className="text-[#525763] dark:text-[#D1D5DB]">
                      <strong className="font-mono font-semibold text-[#111317] tabular-nums dark:text-white">
                        {liveXRay.confirmedCount}/{liveXRay.totalDimensions}
                      </strong>{' '}
                      essentials spotted
                    </span>
                  </div>

                  <span className="text-[11px] text-[#6E7482] dark:text-[#9CA3AF]">
                    {liveXRay.grade.verdict}
                  </span>
                </div>

                {liveXRay.vagueTerms.length > 0 && (
                  <p className="mt-1.5 text-xs text-[#525763] dark:text-[#A1A7B5]">
                    Vague words spotted ({liveXRay.vagueTerms.length}):{' '}
                    <span className="font-mono font-medium text-amber-800 dark:text-amber-300">
                      {liveXRay.vagueTerms.map((t) => `“${t}”`).join(', ')}
                    </span>
                  </p>
                )}

                {liveXRay.tensionCount > 0 && liveXRay.topTensionTitle && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-300">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Scope clash detected: {liveXRay.topTensionTitle}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Live PII Detection Notice */}
          {piiPreview.redactionCount > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E6EC] bg-[#F8F9FB] px-3.5 py-2.5 text-xs text-[#3D424D] dark:border-[#262A34] dark:bg-[#1B1E26] dark:text-[#D1D5DB]">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>
                  Found{' '}
                  <strong className="font-mono tabular-nums">{piiPreview.redactionCount}</strong>{' '}
                  email or phone number{piiPreview.redactionCount === 1 ? '' : 's'}.{' '}
                  {redactPiiEnabled
                    ? 'Will be hidden in your browser before checking.'
                    : 'Turn on hiding to remove contact info before sending.'}
                </span>
              </div>
              {!redactPiiEnabled && (
                <button
                  type="button"
                  onClick={() => onToggleRedactPii(true)}
                  className="font-medium text-[#111317] underline underline-offset-4 dark:text-[#F3F4F6] whitespace-nowrap"
                >
                  Hide them
                </button>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEEF4] pt-5 dark:border-[#23262F]">
            <button
              type="button"
              disabled={isAnalyzing || isEmpty || isTooLong}
              onClick={() => onAnalyze('offline_ml')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D8E2] bg-white px-4 py-2.5 text-xs font-medium text-[#111317] transition-all hover:border-[#111317] hover:bg-[#F3F4F8] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#2A2E3A] dark:bg-[#1B1E26] dark:text-[#F3F4F6] dark:hover:border-[#6E7482] whitespace-nowrap shrink-0"
            >
              <Zap className="h-3.5 w-3.5 text-[#525763] dark:text-[#9CA3AF]" aria-hidden="true" />
              Quick check (Instant)
            </button>

            <button
              type="button"
              disabled={isAnalyzing || isEmpty || isTooLong}
              onClick={() => onAnalyze('hybrid')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#111317] px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#262A34] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#F3F4F6] dark:text-[#111317] dark:hover:bg-white whitespace-nowrap shrink-0"
            >
              {isAnalyzing ? analysisStageLabel : 'Check brief'}
              {!isAnalyzing && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>

          {/* Honest Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 sm:flex-row sm:items-center sm:justify-between dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-200"
            >
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
              {canFallbackOffline && (
                <button
                  type="button"
                  onClick={() => onAnalyze('offline_ml')}
                  className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-900 hover:bg-red-100 dark:border-red-500/40 dark:bg-[#1B1E26] dark:text-red-200 dark:hover:bg-red-500/20 whitespace-nowrap shrink-0"
                >
                  Run quick check instead
                </button>
              )}
            </div>
          )}

          {/* Visual 2-Column Sample Cards */}
          <div className="mt-5 border-t border-[#ECEEF4] pt-4 dark:border-[#23262F]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-[13px] font-semibold text-[#111317] dark:text-[#F3F4F6]">
                Or try a ready-made example
              </h2>
              <span className="text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
                Click any card to fill the box above
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {BUILT_IN_SAMPLES.map((sample) => {
                const isSelected = rawText.trim() === sample.text.trim();
                const isGoodGrade =
                  sample.tag.includes('Grade A') || sample.tag.includes('Grade B');

                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      onRawTextChange(sample.text);
                      onBriefTitleChange(sample.label);
                      if (sample.id === 'landing-redesign') {
                        onToggleRedactPii(true);
                      }
                    }}
                    className={`card-interactive group flex flex-col justify-between rounded-lg border p-3 text-left ${
                      isSelected
                        ? 'border-[#111317] bg-[#F3F4F8] dark:border-[#9CA3AF] dark:bg-[#1B1E26]'
                        : 'border-[#E4E6EC] bg-[#F8F9FB] hover:border-[#B8BECB] hover:bg-white dark:border-[#262A34] dark:bg-[#111318] dark:hover:border-[#3A4050] dark:hover:bg-[#1B1E26]'
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#6E7482] dark:text-[#8E96A8]">
                          {isSelected && (
                            <Check
                              className="h-3 w-3 text-[#111317] dark:text-[#F3F4F6]"
                              aria-hidden="true"
                            />
                          )}
                          {sample.channel}
                        </span>
                        <span
                          className={`font-medium ${
                            isGoodGrade
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-[#525763] dark:text-[#A1A7B5]'
                          }`}
                        >
                          {sample.tag}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#111317] group-hover:underline decoration-[#9CA3AF] underline-offset-2 dark:text-[#F3F4F6]">
                        {sample.label}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] italic leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
                        &ldquo;{sample.text}&rdquo;
                      </p>
                    </div>
                    <p className="mt-1.5 border-t border-[#ECEEF4] pt-1.5 text-[11px] leading-snug text-[#6E7482] dark:border-[#23262F] dark:text-[#8E96A8]">
                      {sample.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Reference Sidebar */}
        <aside
          aria-label="How grading works"
          className="rounded-xl border border-[#E4E6EC] bg-white p-5 lg:col-span-4 dark:border-[#262A34] dark:bg-[#15171C]"
        >
          <h2 className="font-display text-lg font-semibold text-[#111317] dark:text-[#F3F4F6]">
            How grading works
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
            Every message is scored out of 100 based on 6 essential project details. Anything the
            client did not clearly state stays locked to{' '}
            <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
              To be confirmed
            </strong>
            .
          </p>

          <div className="mt-5 border-t border-[#ECEEF4] pt-4 dark:border-[#23262F]">
            <p className="text-[11px] font-medium tracking-wide text-[#6E7482] dark:text-[#8E96A8]">
              6 essential details (60 pts)
            </p>
            <ul className="mt-2.5 space-y-2.5">
              {CORE_BRIEF_DIMENSIONS.map((dim, idx) => (
                <li
                  key={dim.key}
                  className="text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]"
                >
                  <span className="font-mono text-[#6E7482] dark:text-[#8E96A8]">{idx + 1}.</span>{' '}
                  <strong className="font-medium text-[#111317] dark:text-[#F3F4F6]">
                    {dim.label}
                  </strong>
                  <span className="block text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
                    {dim.description}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 border-t border-[#ECEEF4] pt-4 dark:border-[#23262F]">
            <p className="text-[11px] font-medium tracking-wide text-[#6E7482] dark:text-[#8E96A8]">
              Clarity &amp; realistic scope (40 pts)
            </p>
            <div className="mt-2 space-y-2 text-xs text-[#525763] dark:text-[#A1A7B5]">
              <p>
                <strong className="font-medium text-[#111317] dark:text-[#F3F4F6]">
                  Clear wording (25 pts):
                </strong>{' '}
                Deducts points for vague words like &ldquo;modern&rdquo;, &ldquo;smooth&rdquo;,
                &ldquo;quick asf&rdquo;, or &ldquo;ASAP&rdquo;.
              </p>
              <p>
                <strong className="font-medium text-[#111317] dark:text-[#F3F4F6]">
                  Realistic scope (15 pts):
                </strong>{' '}
                Drops to 0 when big requests clash with rushed deadlines or tiny budgets.
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-[#ECEEF4] pt-4 text-[11px] leading-relaxed text-[#6E7482] dark:border-[#23262F] dark:text-[#8E96A8]">
            <strong className="font-medium text-[#111317] dark:text-[#F3F4F6]">Grades:</strong> A
            (85–100 · Ready to quote) · B (70–84 · Almost ready) · C (50–69 · Needs answers) · D
            (30–49 · Risky) · F (0–29 · Do not quote yet).
          </div>
        </aside>
      </div>
    </section>
  );
}
