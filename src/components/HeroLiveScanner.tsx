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
    label: 'Vague WhatsApp',
    title: 'Vague WhatsApp: Modern website',
    text: 'Build a modern website quickly',
  },
  {
    id: 'clash',
    label: 'Unrealistic Friday',
    title: 'Unrealistic Request: Custom portal by Friday',
    text: 'Build a full custom client portal with roles, billing, admin panel, and mobile app — keep it simple, need it by Friday.',
  },
  {
    id: 'clear',
    label: 'Grade A Brief',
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
 * Inverted focal workbench:
 * - On Bright (white) page -> crisp obsidian dark console
 * - On Dark (obsidian) page -> crisp pure-white bright console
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

  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - Math.max(0.06, grade.score / 100));

  // Inverted strokes: luminous in dark card (Bright page), rich deep tone in white card (Dark page)
  const ringStrokeClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'stroke-emerald-400 dark:stroke-emerald-600'
      : grade.letter === 'C'
        ? 'stroke-amber-400 dark:stroke-amber-600'
        : 'stroke-red-400 dark:stroke-red-600';

  const gradeTextTone =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'text-emerald-300 dark:text-emerald-700'
      : grade.letter === 'C'
        ? 'text-amber-300 dark:text-amber-700'
        : 'text-red-300 dark:text-red-700';

  const handleSelectPreset = (preset: HeroPreset) => {
    setSelectedPresetId(preset.id);
    setInputText(preset.text);
    setScanPulseKey((k) => k + 1);
  };

  return (
    <div
      data-testid="hero-live-scanner"
      className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#314561] bg-[#1E2B3D] p-4 text-[#F0F5FC] shadow-[0_22px_50px_-24px_rgba(20,32,48,0.42)] transition-colors duration-150 sm:p-5 dark:border-[#C5D6EA] dark:bg-[#EAF2FB] dark:text-[#142030] dark:shadow-[0_24px_54px_-22px_rgba(9,16,28,0.55)]"
    >
      {/* Subtle optical scan sweep on preset switch */}
      <motion.div
        key={scanPulseKey}
        initial={{ x: '-100%', opacity: 0.45 }}
        animate={{ x: '220%', opacity: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-sky-400/18 to-transparent dark:via-sky-600/14"
      />

      {/* Top Interactive Preset Switcher */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/15 pb-3 dark:border-[#CFDDF0]">
        <div className="flex items-center gap-2 text-xs">
          <ScanSearch
            className="h-3.5 w-3.5 text-emerald-300 dark:text-emerald-700"
            aria-hidden="true"
          />
          <span className="font-medium text-[#F0F5FC] dark:text-[#142030]">
            Live X-Ray Workbench
          </span>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-lg bg-[#273850] p-0.5 dark:bg-[#DCE7F5]"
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
                className={`relative rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#142030] dark:text-[#F4F8FD]'
                    : 'text-[#A8BDD6] hover:text-[#F8FBFF] dark:text-[#445870] dark:hover:text-[#142030]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="hero-preset-thumb"
                    transition={{ type: 'spring', stiffness: 580, damping: 40 }}
                    className="absolute inset-0 rounded-md bg-[#EEF5FC] shadow-xs dark:bg-[#1E2E45]"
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
      <div className="relative z-10 mt-3.5 space-y-2.5">
        <div className="rounded-xl border border-sky-200/14 bg-[#26364D] px-3.5 py-2.5 dark:border-[#CFDEEE] dark:bg-[#F5F9FE]">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#A2B7D1] dark:text-[#556982]">
            <span>Highlighted verbatim quotes</span>
            <span className="font-mono font-medium text-emerald-300 tabular-nums dark:text-emerald-700">
              {liveAnalysis.grounding.groundingAccuracyPct}% exact
            </span>
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#EDF3FA] dark:text-[#142030]">
            {chunks.map((chunk, idx) => {
              if (chunk.kind === 'confirmed') {
                return (
                  <span
                    key={idx}
                    className="rounded border-b border-emerald-400/80 bg-emerald-500/20 px-1 py-0.5 font-medium text-emerald-200 dark:border-emerald-600/80 dark:bg-emerald-100 dark:text-emerald-950"
                  >
                    {chunk.text}
                  </span>
                );
              }
              if (chunk.kind === 'vague') {
                return (
                  <span
                    key={idx}
                    className="rounded border-b border-amber-400/80 bg-amber-500/20 px-1 py-0.5 font-medium text-amber-200 dark:border-amber-600/80 dark:bg-amber-100 dark:text-amber-950"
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
            placeholder="Type any client message here to watch BriefReady score it live…"
            className="w-full rounded-lg border border-sky-200/18 bg-[#182435] px-3 py-2 text-xs text-[#F0F5FC] placeholder:text-[#869DB8] transition-colors focus:border-sky-300/70 focus:outline-none dark:border-[#C5D6EA] dark:bg-[#F8FBFF] dark:text-[#142030] dark:placeholder:text-[#6D8199] dark:focus:border-[#1E2E45]"
          />
        </div>
      </div>

      {/* Animated Circular Grade Ring + Live 6-Dimension Bars */}
      <div className="relative z-10 mt-3.5 flex items-center gap-3.5 rounded-xl border border-sky-200/14 bg-[#26364D] px-3.5 py-3 dark:border-[#CFDEEE] dark:bg-[#F5F9FE]">
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
          <svg className="h-14 w-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
            <circle
              cx="30"
              cy="30"
              r={radius}
              fill="none"
              className="stroke-sky-100/15 dark:stroke-[#D6E3F2]"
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
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`font-display text-lg font-bold leading-none ${gradeTextTone}`}>
              {grade.letter}
            </span>
            <span className="mt-0.5 font-mono text-[9px] text-[#A2B7D1] tabular-nums dark:text-[#556982]">
              {grade.score}%
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-xs font-semibold text-[#F8FBFF] tabular-nums dark:text-[#142030]">
                {confirmedCount}/6
              </span>
              <span className="text-xs font-medium text-[#C8D7E9] dark:text-[#445870]">
                confirmed
              </span>
              <span aria-hidden="true" className="text-sky-200/30 dark:text-[#C0D1E5]">
                ·
              </span>
              <span className={`text-xs font-semibold ${gradeTextTone}`}>{grade.verdict}</span>
            </div>
            <span className="font-mono text-[11px] text-[#A2B7D1] tabular-nums dark:text-[#556982]">
              {vagueItems.length} vague · {missingItems.length} locked
            </span>
          </div>

          <div className="mt-2 grid grid-cols-6 gap-1">
            {liveAnalysis.briefFields.map((field) => {
              const confirmed = field.status === 'confirmed';
              const shortNames: Record<string, string> = {
                deliverable: 'Proj',
                pages_scope: 'Pages',
                core_features: 'Feat',
                content_owner: 'Copy',
                target_deadline: 'Date',
                definition_of_done: 'Done',
              };
              return (
                <div key={field.key}>
                  <div className="h-1 w-full overflow-hidden rounded-xs bg-sky-100/15 dark:bg-[#D6E3F2]">
                    <motion.div
                      initial={false}
                      animate={{ scaleX: confirmed ? 1 : 0 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'left center' }}
                      className="h-full w-full bg-emerald-400 dark:bg-emerald-600"
                    />
                  </div>
                  <p className="mt-1 truncate text-[9px] text-[#A2B7D1] dark:text-[#556982]">
                    {shortNames[field.key] ?? field.label.slice(0, 4)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Findings Feed + 1-Click Launch */}
      <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="min-w-0 flex-1 text-[11px]">
          {liveAnalysis.tensions.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-300 dark:text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{liveAnalysis.tensions[0].title}</span>
            </span>
          ) : missingItems.length === 0 && vagueItems.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300 dark:text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Zero missing details — safe to quote immediately
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#C8D7E9] dark:text-[#445870]">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-emerald-300 dark:text-emerald-700"
                aria-hidden="true"
              />
              {missingItems.length} gaps locked to &ldquo;To be confirmed&rdquo; · 0 guesses
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenFullReview(liveAnalysis)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#EEF5FC] px-3 py-1.5 text-xs font-semibold text-[#142030] transition-all hover:bg-[#F8FBFF] active:scale-[0.98] dark:bg-[#1B2B40] dark:text-[#F4F8FD] dark:hover:bg-[#263B57] whitespace-nowrap shrink-0"
        >
          Inspect full review
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
