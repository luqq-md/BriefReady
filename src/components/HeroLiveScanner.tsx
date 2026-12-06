import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, ScanSearch, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { runOfflineBriefEngine } from '../engine/offlineEngine';
import { gradeBrief } from '../engine/grader';
import type { BriefAnalysis } from '../engine/types';

interface HeroLiveScannerProps {
  onOpenFullReview: (analysis: BriefAnalysis) => void;
}

interface HeroPreset {
  id: string;
  label: string;
  text: string;
  title: string;
}

const HERO_PRESETS: HeroPreset[] = [
  {
    id: 'vague',
    label: 'Vague chat',
    title: 'Vague WhatsApp: Modern website',
    text: 'Build a modern website quickly',
  },
  {
    id: 'clash',
    label: 'Rushed deadline',
    title: 'Unrealistic Request: Custom portal by Friday',
    text: 'Build a full custom client portal with roles, billing, admin panel, and mobile app — keep it simple, need it by Friday.',
  },
  {
    id: 'clear',
    label: 'Clear brief',
    title: 'Good Example: Complete 5-page website brief',
    text: 'Build a 5 pages company website with a contact form and blog. We will provide all copy and photos. Launch by June 15, 2026 and deployed to Vercel with 2 rounds of revisions.',
  },
];

interface SpanChunk {
  text: string;
  kind: 'plain' | 'confirmed' | 'vague';
}

function buildInlineChunks(analysis: BriefAnalysis): SpanChunk[] {
  const text = analysis.originalRequest;
  const spanned = analysis.auditItems
    .filter(
      (i): i is typeof i & { span: { quote: string; start: number; end: number } } =>
        Boolean(i.span) && (i.status === 'confirmed' || i.status === 'unclear'),
    )
    .sort((a, b) => {
      if (a.span.start !== b.span.start) return a.span.start - b.span.start;
      return a.status === 'unclear' ? -1 : 1;
    });

  const chunks: SpanChunk[] = [];
  let cursor = 0;

  for (const item of spanned) {
    if (
      item.span.start < cursor ||
      item.span.end > text.length ||
      item.span.end <= item.span.start
    ) {
      continue;
    }
    if (item.span.start > cursor) {
      chunks.push({ text: text.slice(cursor, item.span.start), kind: 'plain' });
    }
    chunks.push({
      text: text.slice(item.span.start, item.span.end),
      kind: item.status === 'confirmed' ? 'confirmed' : 'vague',
    });
    cursor = item.span.end;
  }

  if (cursor < text.length) {
    chunks.push({ text: text.slice(cursor), kind: 'plain' });
  }

  return chunks.length > 0 ? chunks : [{ text, kind: 'plain' }];
}

/**
 * Calm inverted focal preview:
 * - On Bright page -> calm deep twilight slate
 * - On Dark page -> soft frosted glacier mist
 */
export function HeroLiveScanner({ onOpenFullReview }: HeroLiveScannerProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('vague');
  const [inputText, setInputText] = useState<string>(HERO_PRESETS[0].text);
  const [scanPulseKey, setScanPulseKey] = useState(0);

  const liveAnalysis = useMemo(() => {
    const safeText = inputText.trim().length >= 3 ? inputText.trim() : HERO_PRESETS[0].text;
    const matchedPreset = HERO_PRESETS.find((p) => p.text.trim() === safeText);
    const result = runOfflineBriefEngine({ rawRequest: safeText, domainLens: 'Auto' });
    return {
      ...result,
      title: matchedPreset ? matchedPreset.title : result.title,
    };
  }, [inputText]);

  const grade = useMemo(() => gradeBrief(liveAnalysis), [liveAnalysis]);
  const chunks = useMemo(() => buildInlineChunks(liveAnalysis), [liveAnalysis]);

  const vagueItems = liveAnalysis.auditItems.filter((i) => i.status === 'unclear');
  const missingItems = liveAnalysis.auditItems.filter((i) => i.status === 'missing');
  const confirmedCount = liveAnalysis.readiness.confirmedCount;

  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - Math.max(0.06, grade.score / 100));

  const ringStrokeClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'stroke-emerald-400 dark:stroke-emerald-600'
      : grade.letter === 'C'
        ? 'stroke-amber-300 dark:stroke-amber-600'
        : 'stroke-rose-300 dark:stroke-rose-600';

  const gradeTextTone =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'text-emerald-300 dark:text-emerald-700'
      : grade.letter === 'C'
        ? 'text-amber-300 dark:text-amber-700'
        : 'text-rose-300 dark:text-rose-700';

  const handleSelectPreset = (preset: HeroPreset) => {
    setSelectedPresetId(preset.id);
    setInputText(preset.text);
    setScanPulseKey((k) => k + 1);
  };

  return (
    <div
      data-testid="hero-live-scanner"
      className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#2D3F58] bg-[#1A2636] p-5 text-[#EEF4FB] shadow-[0_20px_48px_-24px_rgba(20,32,48,0.34)] transition-colors duration-150 sm:p-6 dark:border-[#C9DAEC] dark:bg-[#F3F8FD] dark:text-[#172333] dark:shadow-[0_22px_50px_-24px_rgba(8,15,28,0.48)]"
    >
      {/* Subtle optical sweep on preset switch */}
      <motion.div
        key={scanPulseKey}
        initial={{ x: '-100%', opacity: 0.35 }}
        animate={{ x: '220%', opacity: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-sky-300/14 to-transparent dark:via-sky-500/12"
      />

      {/* Top Preset Switcher */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 border-b border-sky-200/12 pb-3.5 dark:border-[#D7E4F2]">
        <div className="flex items-center gap-2 text-xs">
          <ScanSearch
            className="h-3.5 w-3.5 text-emerald-300 dark:text-emerald-700"
            aria-hidden="true"
          />
          <span className="font-semibold text-[#F2F7FC] dark:text-[#172333]">Try it live</span>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-lg bg-[#24344A] p-0.5 dark:bg-[#E1ECF7]"
          role="group"
          aria-label="Try live hero examples"
        >
          {HERO_PRESETS.map((preset) => {
            const active = selectedPresetId === preset.id && inputText.trim() === preset.text;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#172333] dark:text-[#F5F9FD]'
                    : 'text-[#A8BDD6] hover:text-[#F8FBFF] dark:text-[#4B607A] dark:hover:text-[#172333]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="hero-preset-thumb"
                    transition={{ type: 'spring', stiffness: 540, damping: 40 }}
                    className="absolute inset-0 rounded-md bg-[#EEF5FC] shadow-xs dark:bg-[#1D2F45]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Highlighted Readout + Editable Input */}
      <div className="relative z-10 mt-4 space-y-2.5">
        <div className="rounded-xl border border-sky-200/10 bg-[#223146] px-4 py-3.5 dark:border-[#D7E4F2] dark:bg-[#E8F1FA]/80">
          <div className="mb-2 flex items-center gap-3 text-[10.5px] text-[#9EB5CF] dark:text-[#5B7089]">
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 dark:bg-emerald-600" />
              Clear fact
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300 dark:bg-amber-500" />
              Vague word
            </span>
          </div>
          <p className="text-[14px] leading-relaxed text-[#EFF5FC] dark:text-[#172333]">
            {chunks.map((chunk, idx) => {
              if (chunk.kind === 'confirmed') {
                return (
                  <span
                    key={idx}
                    className="rounded border-b border-emerald-400/75 bg-emerald-500/18 px-1 py-0.5 font-medium text-emerald-200 dark:border-emerald-600/75 dark:bg-emerald-100/90 dark:text-emerald-950"
                  >
                    {chunk.text}
                  </span>
                );
              }
              if (chunk.kind === 'vague') {
                return (
                  <span
                    key={idx}
                    className="rounded border-b border-amber-300/75 bg-amber-400/18 px-1 py-0.5 font-medium text-amber-200 dark:border-amber-600/75 dark:bg-amber-100/90 dark:text-amber-950"
                  >
                    {chunk.text}
                  </span>
                );
              }
              return <span key={idx}>{chunk.text}</span>;
            })}
          </p>
        </div>

        <div>
          <label htmlFor="hero-live-input" className="sr-only">
            Edit or paste any client message to test live
          </label>
          <input
            id="hero-live-input"
            type="text"
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              setSelectedPresetId('custom');
            }}
            placeholder="Type any client message to check it live…"
            className="w-full rounded-xl border border-sky-200/14 bg-[#14202F] px-3.5 py-2 text-xs text-[#EEF4FB] placeholder:text-[#849BB6] transition-colors focus:border-sky-300/65 focus:outline-none dark:border-[#C9DAEC] dark:bg-[#F9FCFF] dark:text-[#172333] dark:placeholder:text-[#73879E] dark:focus:border-[#2B4C73]"
          />
        </div>
      </div>

      {/* Animated Circular Readiness Ring + 6-Detail Bars */}
      <div className="relative z-10 mt-4 flex items-center gap-4 rounded-xl border border-sky-200/10 bg-[#223146] px-4 py-3.5 dark:border-[#D7E4F2] dark:bg-[#E8F1FA]/80">
        <div className="relative flex h-13 w-13 shrink-0 items-center justify-center">
          <svg className="h-13 w-13 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
            <circle
              cx="30"
              cy="30"
              r={radius}
              fill="none"
              className="stroke-sky-100/14 dark:stroke-[#D6E3F2]"
              strokeWidth="4"
            />
            <motion.circle
              cx="30"
              cy="30"
              r={radius}
              fill="none"
              className={ringStrokeClass}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={false}
              animate={{ strokeDashoffset: strokeOffset }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`font-display text-base font-bold leading-none ${gradeTextTone}`}>
              {grade.letter}
            </span>
            <span className="mt-0.5 font-mono text-[9px] text-[#A2B7D1] tabular-nums dark:text-[#5B7089]">
              {grade.score}%
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-xs font-semibold text-[#F6FAFF] tabular-nums dark:text-[#172333]">
                {confirmedCount}/6 clear
              </span>
              <span aria-hidden="true" className="text-sky-200/30 dark:text-[#C0D1E5]">
                ·
              </span>
              <span className={`text-xs font-medium ${gradeTextTone}`}>{grade.verdict}</span>
            </div>
            <span className="font-mono text-[11px] text-[#9EB5CF] tabular-nums dark:text-[#5B7089]">
              {vagueItems.length} vague · {missingItems.length} missing
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-6 gap-1.5">
            {liveAnalysis.briefFields.map((field) => {
              const confirmed = field.status === 'confirmed';
              const shortNames: Record<string, string> = {
                deliverable: 'Project',
                pages_scope: 'Pages',
                core_features: 'Features',
                content_owner: 'Content',
                target_deadline: 'Date',
                definition_of_done: 'Done',
              };
              return (
                <div key={field.key}>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-sky-100/14 dark:bg-[#D5E3F2]">
                    <motion.div
                      initial={false}
                      animate={{ scaleX: confirmed ? 1 : 0 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      style={{ transformOrigin: 'left center' }}
                      className="h-full w-full bg-emerald-400 dark:bg-emerald-600"
                    />
                  </div>
                  <p className="mt-1 truncate text-[9.5px] text-[#9EB5CF] dark:text-[#5B7089]">
                    {shortNames[field.key] ?? field.label.slice(0, 4)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Status + Launch */}
      <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
        <div className="min-w-0 flex-1 text-[11.5px]">
          {liveAnalysis.tensions.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-300 dark:text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{liveAnalysis.tensions[0].title}</span>
            </span>
          ) : missingItems.length === 0 && vagueItems.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300 dark:text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              All details clear — ready to quote
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#C5D5E8] dark:text-[#4B607A]">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-emerald-300 dark:text-emerald-700"
                aria-hidden="true"
              />
              {missingItems.length} missing details safely marked &ldquo;To be confirmed&rdquo;
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenFullReview(liveAnalysis)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#EEF5FC] px-3.5 py-2 text-xs font-semibold text-[#172333] transition-all hover:bg-[#F9FCFF] active:scale-[0.98] dark:bg-[#1D2F45] dark:text-[#F5F9FD] dark:hover:bg-[#28405D] whitespace-nowrap shrink-0"
        >
          Open review
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
