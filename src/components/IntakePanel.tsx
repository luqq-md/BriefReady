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
    <section className="mx-auto w-full max-w-[1160px] px-4 py-8 sm:px-6 md:py-10">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:text-3xl">
          Check a client message
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Paste a WhatsApp, Slack, or email message below — or pick an example to scan immediately.
        </p>
      </div>

      {/* 2-Column Intake Layout */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Main Form Surface */}
        <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:col-span-8">
          <div className="p-5 sm:p-6">
            {/* Title + Project Type Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <label
                  htmlFor="brief-intake-title"
                  className="block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Project name{' '}
                  <span className="font-normal text-[var(--ink-muted)]">(optional)</span>
                </label>
                <input
                  id="brief-intake-title"
                  type="text"
                  value={briefTitle}
                  onChange={(e) => onBriefTitleChange(e.target.value)}
                  placeholder="e.g., Candle shop website"
                  maxLength={120}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="domain-lens-intake"
                  className="block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Project type
                </label>
                <select
                  id="domain-lens-intake"
                  value={domainLens}
                  onChange={(e) => onDomainLensChange(e.target.value as DomainLensOption)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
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
                  className="text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Client message
                </label>
                {liveXRay && (
                  <span className="text-xs text-[var(--ink-muted)]">
                    Type:{' '}
                    <strong className="font-medium text-[var(--ink-primary)]">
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
                  if (
                    (e.metaKey || e.ctrlKey) &&
                    e.key === 'Enter' &&
                    !isAnalyzing &&
                    !isEmpty &&
                    !isTooLong
                  ) {
                    e.preventDefault();
                    onAnalyze('hybrid');
                  }
                }}
                placeholder='Paste the message here — e.g., "Build a modern website quickly" or "make it smooth and quick asf"'
                rows={5}
                maxLength={MAX_CHARS + 500}
                className="mt-1.5 w-full resize-y rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:outline-none"
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <div className="flex items-center gap-3">
                  <span className="font-mono tabular-nums">
                    {wordCount} {wordCount === 1 ? 'word' : 'words'} ·{' '}
                    <span className={isTooLong ? 'font-semibold text-[var(--status-risk)]' : ''}>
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
                      className="font-medium text-[var(--ink-secondary)] underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--ink-primary)]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 text-[var(--ink-secondary)] select-none">
                  <input
                    type="checkbox"
                    checked={redactPiiEnabled}
                    onChange={(e) => onToggleRedactPii(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[var(--border-strong)] accent-[var(--accent)]"
                  />
                  <span className="whitespace-nowrap">Hide emails &amp; phones</span>
                </label>
              </div>
            </div>

            {/* Real-Time Live Preview Strip */}
            <AnimatePresence>
              {liveXRay && (
                <motion.div
                  key="live-xray-bar"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  data-testid="live-xray-bar"
                  className="mt-4 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-inset)] px-4 py-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <span className="font-medium text-[var(--ink-muted)]">Live preview</span>
                      <span aria-hidden="true" className="text-[var(--border-strong)]">
                        ·
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          liveXRay.grade.letter === 'A' || liveXRay.grade.letter === 'B'
                            ? 'text-[var(--status-ok)]'
                            : liveXRay.grade.letter === 'C'
                              ? 'text-[var(--status-warn)]'
                              : 'text-[var(--status-risk)]'
                        }`}
                      >
                        Grade {liveXRay.grade.letter} · {liveXRay.grade.score}% ready
                      </span>
                      <span aria-hidden="true" className="text-[var(--border-strong)]">
                        ·
                      </span>
                      <span className="text-[var(--ink-secondary)]">
                        <strong className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                          {liveXRay.confirmedCount}/{liveXRay.totalDimensions}
                        </strong>{' '}
                        details spotted
                      </span>
                    </div>

                    <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                      {liveXRay.grade.verdict}
                    </span>
                  </div>

                  {liveXRay.vagueTerms.length > 0 && (
                    <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                      Vague words ({liveXRay.vagueTerms.length}):{' '}
                      <span className="font-mono font-medium text-[var(--status-warn)]">
                        {liveXRay.vagueTerms.map((t) => `“${t}”`).join(', ')}
                      </span>
                    </p>
                  )}

                  {liveXRay.tensionCount > 0 && liveXRay.topTensionTitle && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--status-risk)]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Unrealistic scope: {liveXRay.topTensionTitle}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Live PII Detection Notice */}
            {piiPreview.redactionCount > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] px-3.5 py-2.5 text-xs text-[var(--ink-primary)]">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 text-[var(--status-ok)]"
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
                    className="font-semibold text-[var(--accent)] underline underline-offset-4 whitespace-nowrap"
                  >
                    Hide them
                  </button>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-5">
              <button
                type="button"
                disabled={isAnalyzing || isEmpty || isTooLong}
                onClick={() => onAnalyze('offline_ml')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <Zap className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                Instant check
              </button>

              <div className="flex items-center gap-2.5">
                <span className="hidden font-mono text-[11px] text-[var(--ink-muted)] sm:inline">
                  ⌘/Ctrl + Enter
                </span>
                <button
                  type="button"
                  disabled={isAnalyzing || isEmpty || isTooLong}
                  onClick={() => onAnalyze('hybrid')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4.5 py-2 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  {isAnalyzing ? analysisStageLabel : 'Check with AI'}
                  {!isAnalyzing && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {/* Honest Error Banner */}
            {errorMessage && (
              <div
                role="alert"
                className="mt-4 flex flex-col gap-3 rounded-lg border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] px-4 py-3 text-xs text-[var(--status-risk)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
                {canFallbackOffline && (
                  <button
                    type="button"
                    onClick={() => onAnalyze('offline_ml')}
                    className="rounded-lg border border-[var(--status-risk-border)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--status-risk)] hover:bg-[var(--bg-surface-hover)] whitespace-nowrap shrink-0"
                  >
                    Run instant check instead
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Hairline-Divided Sample Selector */}
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-inset)] px-5 py-4 sm:px-6">
            <h2 className="text-xs font-semibold text-[var(--ink-primary)]">Or pick an example</h2>

            <div className="mt-3 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--border-hairline)] sm:grid-cols-2">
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
                    className={`group flex flex-col justify-between p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-[var(--accent-soft)]'
                        : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-muted)]">
                        {isSelected && (
                          <Check className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                        )}
                        {sample.channel}
                      </span>
                      <span
                        className={`font-mono text-[10.5px] font-medium ${
                          isGoodGrade ? 'text-[var(--status-ok)]' : 'text-[var(--ink-secondary)]'
                        }`}
                      >
                        {sample.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                      {sample.label}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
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
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 lg:col-span-4"
        >
          <h2 className="font-display text-base font-bold text-[var(--ink-primary)]">
            What we check
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Every message is checked for 6 essentials. Anything missing stays{' '}
            <strong className="font-semibold text-[var(--ink-primary)]">To be confirmed</strong>.
          </p>

          <ul className="mt-4 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
            {CORE_BRIEF_DIMENSIONS.map((dim, idx) => (
              <li key={dim.key} className="py-2.5 text-xs leading-relaxed">
                <span className="font-mono text-[var(--ink-muted)]">0{idx + 1}</span>{' '}
                <strong className="font-semibold text-[var(--ink-primary)]">{dim.label}</strong>
                <span className="mt-0.5 block text-[11px] text-[var(--ink-muted)]">
                  {dim.description}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-3 border-t border-[var(--border-hairline)] pt-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            We also flag vague words like &ldquo;modern&rdquo;, &ldquo;smooth&rdquo;, or
            &ldquo;quick asf&rdquo;, and warn you when a big build clashes with a rushed deadline.
          </div>
        </aside>
      </div>
    </section>
  );
}
