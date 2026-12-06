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
    <section className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 md:py-10">
      <div className="max-w-2xl">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#172333] sm:text-3xl dark:text-[#F2F7FC]">
          Check a client message
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
          Paste a WhatsApp, Slack, or email message below — or pick an example to try it right away.
        </p>
      </div>

      {/* 2-Column Intake Layout */}
      <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Main Form Surface */}
        <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 p-5 shadow-[0_1px_2px_rgba(23,35,51,0.03)] sm:p-6 lg:col-span-8 dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
          {/* Title + Project Type Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label
                htmlFor="brief-intake-title"
                className="block text-xs font-medium text-[#172333] dark:text-[#F2F7FC]"
              >
                Project name{' '}
                <span className="font-normal text-[#647992] dark:text-[#8BA2BE]">(optional)</span>
              </label>
              <input
                id="brief-intake-title"
                type="text"
                value={briefTitle}
                onChange={(e) => onBriefTitleChange(e.target.value)}
                placeholder="e.g., Candle shop website"
                maxLength={120}
                className="mt-1.5 w-full rounded-xl border border-[#CBD9E8] bg-[#F1F6FC]/80 px-3.5 py-2 text-sm text-[#172333] placeholder:text-[#7A8FA8] focus:border-[#4D698B] focus:bg-[#F8FBFE] focus:outline-none dark:border-[#344864] dark:bg-[#162030] dark:text-[#F2F7FC] dark:placeholder:text-[#7E96B2] dark:focus:border-[#7B97BA]"
              />
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="domain-lens-intake"
                className="block text-xs font-medium text-[#172333] dark:text-[#F2F7FC]"
              >
                Project type
              </label>
              <select
                id="domain-lens-intake"
                value={domainLens}
                onChange={(e) => onDomainLensChange(e.target.value as DomainLensOption)}
                className="mt-1.5 w-full rounded-xl border border-[#CBD9E8] bg-[#F1F6FC]/80 px-3 py-2 text-sm text-[#172333] focus:border-[#4D698B] focus:bg-[#F8FBFE] focus:outline-none dark:border-[#344864] dark:bg-[#162030] dark:text-[#F2F7FC] dark:focus:border-[#7B97BA]"
              >
                {DOMAIN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'Auto' && liveXRay
                      ? `Auto (${liveXRay.detectedDomain})`
                      : opt === 'Auto'
                        ? 'Auto-detect'
                        : opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Client Message Textarea */}
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="client-request-input"
                className="text-xs font-medium text-[#172333] dark:text-[#F2F7FC]"
              >
                Client message
              </label>
              {liveXRay && (
                <span className="text-xs text-[#647992] dark:text-[#8BA2BE]">
                  Type:{' '}
                  <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
                    {liveXRay.detectedDomain}
                  </strong>
                </span>
              )}
            </div>

            <textarea
              id="client-request-input"
              value={rawText}
              onChange={(e) => onRawTextChange(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isAnalyzing && !isEmpty && !isTooLong) {
                  e.preventDefault();
                  onAnalyze('hybrid');
                }
              }}
              placeholder='Paste the message here — e.g., "Build a modern website quickly" or "make it smooth and quick asf"'
              rows={4}
              maxLength={MAX_CHARS + 500}
              className="mt-1.5 w-full resize-y rounded-xl border border-[#CBD9E8] bg-[#F1F6FC]/85 px-3.5 py-2.5 text-sm leading-relaxed text-[#172333] placeholder:text-[#7A8FA8] focus:border-[#4D698B] focus:bg-[#F8FBFE] focus:outline-none dark:border-[#344864] dark:bg-[#162030] dark:text-[#F2F7FC] dark:placeholder:text-[#7E96B2] dark:focus:border-[#7B97BA]"
            />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#647992] dark:text-[#8BA2BE]">
              <div className="flex items-center gap-3">
                <span className="font-mono tabular-nums">
                  {wordCount} {wordCount === 1 ? 'word' : 'words'} ·{' '}
                  <span className={isTooLong ? 'font-semibold text-rose-700 dark:text-rose-300' : ''}>
                    {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
                  </span>
                </span>
                {rawText.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onRawTextChange('');
                      onBriefTitleChange('');
                    }}
                    className="font-medium text-[#52657D] underline decoration-[#CBD9E8] underline-offset-2 hover:text-[#172333] dark:text-[#A4B8D0] dark:decoration-[#344864] dark:hover:text-[#F2F7FC]"
                  >
                    Clear
                  </button>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-[#52657D] select-none dark:text-[#A4B8D0]">
                <input
                  type="checkbox"
                  checked={redactPiiEnabled}
                  onChange={(e) => onToggleRedactPii(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#CBD9E8] text-[#1D2F45] focus:ring-[#4D698B] dark:border-[#3A5070] dark:bg-[#162030]"
                />
                <span className="whitespace-nowrap">Hide emails &amp; phones</span>
              </label>
            </div>
          </div>

          {/* Real-Time Live Preview Strip (Inverted Calm Focal Tone) */}
          <AnimatePresence>
            {liveXRay && (
              <motion.div
                key="live-xray-bar"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                data-testid="live-xray-bar"
                className="mt-4 rounded-2xl border border-[#2A3B52] bg-[#192536] px-4 py-3.5 text-[#F2F7FC] dark:border-[#C5D8EC] dark:bg-[#F1F6FC] dark:text-[#172333]"
              >
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-xs">
                    <span className="text-[11px] font-medium text-[#9EB4CE] dark:text-[#52657D]">
                      Live preview
                    </span>
                    <span aria-hidden="true" className="text-sky-200/30 dark:text-[#C0D1E5]">
                      ·
                    </span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        liveXRay.grade.letter === 'A' || liveXRay.grade.letter === 'B'
                          ? 'text-emerald-300 dark:text-emerald-700'
                          : liveXRay.grade.letter === 'C'
                            ? 'text-amber-300 dark:text-amber-700'
                            : 'text-rose-300 dark:text-rose-700'
                      }`}
                    >
                      Grade {liveXRay.grade.letter} · {liveXRay.grade.score}% ready
                    </span>
                    <span aria-hidden="true" className="text-sky-200/30 dark:text-[#C0D1E5]">
                      ·
                    </span>
                    <span className="text-[#C8D8EA] dark:text-[#445870]">
                      <strong className="font-mono font-semibold text-[#F6FAFF] tabular-nums dark:text-[#172333]">
                        {liveXRay.confirmedCount}/{liveXRay.totalDimensions}
                      </strong>{' '}
                      details spotted
                    </span>
                  </div>

                  <span className="text-[11px] text-[#9EB4CE] dark:text-[#52657D]">
                    {liveXRay.grade.verdict}
                  </span>
                </div>

                {liveXRay.vagueTerms.length > 0 && (
                  <p className="mt-1.5 text-xs text-[#C8D8EA] dark:text-[#445870]">
                    Vague words ({liveXRay.vagueTerms.length}):{' '}
                    <span className="font-mono font-medium text-amber-300 dark:text-amber-700">
                      {liveXRay.vagueTerms.map((t) => `“${t}”`).join(', ')}
                    </span>
                  </p>
                )}

                {liveXRay.tensionCount > 0 && liveXRay.topTensionTitle && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-300 dark:text-rose-700">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Unrealistic scope: {liveXRay.topTensionTitle}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Live PII Detection Notice */}
          {piiPreview.redactionCount > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D5E2EE] bg-[#F1F6FC] px-3.5 py-2.5 text-xs text-[#3A4D65] dark:border-[#344864] dark:bg-[#192434] dark:text-[#C8D8EA]">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300"
                  aria-hidden="true"
                />
                <span>
                  Found{' '}
                  <strong className="font-mono tabular-nums">{piiPreview.redactionCount}</strong>{' '}
                  email or phone number{piiPreview.redactionCount === 1 ? '' : 's'}.{' '}
                  {redactPiiEnabled
                    ? 'Hidden locally before checking.'
                    : 'Hide contact info before sending.'}
                </span>
              </div>
              {!redactPiiEnabled && (
                <button
                  type="button"
                  onClick={() => onToggleRedactPii(true)}
                  className="font-medium text-[#172333] underline underline-offset-4 dark:text-[#F2F7FC] whitespace-nowrap"
                >
                  Hide them
                </button>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2ECF6] pt-5 dark:border-[#2A3B52]">
            <button
              type="button"
              disabled={isAnalyzing || isEmpty || isTooLong}
              onClick={() => onAnalyze('offline_ml')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] px-4 py-2.5 text-xs font-medium text-[#172333] transition-all hover:border-[#8BA3BE] hover:bg-[#EDF4FB] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#344864] dark:bg-[#223146] dark:text-[#EBF3FB] dark:hover:border-[#536D90] dark:hover:bg-[#2A3C55] whitespace-nowrap shrink-0"
            >
              <Zap className="h-3.5 w-3.5 text-[#647992] dark:text-[#8BA2BE]" aria-hidden="true" />
              Instant check
            </button>

            <div className="flex items-center gap-2.5">
              <span className="hidden font-mono text-[11px] text-[#647992] dark:text-[#8BA2BE] sm:inline">
                ⌘/Ctrl + Enter
              </span>
              <button
                type="button"
                disabled={isAnalyzing || isEmpty || isTooLong}
                onClick={() => onAnalyze('hybrid')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1D2F45] px-5 py-2.5 text-sm font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] whitespace-nowrap shrink-0"
              >
                {isAnalyzing ? analysisStageLabel : 'Check with AI'}
                {!isAnalyzing && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          {/* Honest Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-4 flex flex-col gap-3 rounded-xl border border-rose-200/80 bg-rose-50/80 px-4 py-3 text-xs text-rose-900 sm:flex-row sm:items-center sm:justify-between dark:border-rose-500/25 dark:bg-rose-500/12 dark:text-rose-200"
            >
              <div className="flex items-start gap-2">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
              {canFallbackOffline && (
                <button
                  type="button"
                  onClick={() => onAnalyze('offline_ml')}
                  className="rounded-lg border border-rose-300 bg-[#F8FBFE] px-3 py-1.5 text-xs font-medium text-rose-900 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-[#223146] dark:text-rose-200 dark:hover:bg-rose-500/20 whitespace-nowrap shrink-0"
                >
                  Run instant check instead
                </button>
              )}
            </div>
          )}

          {/* Clean 2-Column Sample Cards */}
          <div className="mt-6 border-t border-[#E2ECF6] pt-5 dark:border-[#2A3B52]">
            <h2 className="text-[13px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
              Or pick an example
            </h2>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                    className={`card-interactive group flex flex-col justify-between rounded-xl border p-3.5 text-left ${
                      isSelected
                        ? 'border-[#4D698B] bg-[#E8F1FA] dark:border-[#7B97BA] dark:bg-[#24344B]'
                        : 'border-[#DCE7F4] bg-[#F1F6FC]/75 hover:border-[#A8BDD6] hover:bg-[#F8FBFE] dark:border-[#2C3D55] dark:bg-[#192434]/80 dark:hover:border-[#4B6385] dark:hover:bg-[#223146]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#647992] dark:text-[#8BA2BE]">
                        {isSelected && (
                          <Check
                            className="h-3 w-3 text-[#172333] dark:text-[#F2F7FC]"
                            aria-hidden="true"
                          />
                        )}
                        {sample.channel}
                      </span>
                      <span
                        className={`font-medium ${
                          isGoodGrade
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-[#52657D] dark:text-[#A4B8D0]'
                        }`}
                      >
                        {sample.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-[#172333] group-hover:underline decoration-[#9EB4CE] underline-offset-2 dark:text-[#F2F7FC]">
                      {sample.label}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
                      &ldquo;{sample.text}&rdquo;
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Calm Right Reference Sidebar */}
        <aside
          aria-label="What we check"
          className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 p-5 shadow-[0_1px_2px_rgba(23,35,51,0.03)] sm:p-6 lg:col-span-4 dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95"
        >
          <h2 className="font-display text-lg font-semibold text-[#172333] dark:text-[#F2F7FC]">
            What we check
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
            Every message is checked for 6 essentials. Anything missing stays{' '}
            <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
              To be confirmed
            </strong>
            .
          </p>

          <ul className="mt-4 space-y-2.5 border-t border-[#E2ECF6] pt-4 dark:border-[#2A3B52]">
            {CORE_BRIEF_DIMENSIONS.map((dim, idx) => (
              <li key={dim.key} className="text-xs leading-relaxed">
                <span className="font-mono text-[#647992] dark:text-[#8BA2BE]">{idx + 1}.</span>{' '}
                <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
                  {dim.label}
                </strong>
                <span className="mt-0.5 block text-[11px] text-[#647992] dark:text-[#8BA2BE]">
                  {dim.description}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-[#E2ECF6] pt-4 text-xs leading-relaxed text-[#52657D] dark:border-[#2A3B52] dark:text-[#A4B8D0]">
            We also flag vague words like &ldquo;modern&rdquo;, &ldquo;smooth&rdquo;, or
            &ldquo;quick asf&rdquo;, and warn you when a big build clashes with a rushed deadline.
          </div>
        </aside>
      </div>
    </section>
  );
}
