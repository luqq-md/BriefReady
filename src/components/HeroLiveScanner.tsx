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

  const ringStrokeClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'stroke-emerald-600 dark:stroke-emerald-400'
      : grade.letter === 'C'
        ? 'stroke-amber-600 dark:stroke-amber-400'
        : 'stroke-red-600 dark:stroke-red-400';

  const gradeTextTone =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'text-emerald-700 dark:text-emerald-300'
      : grade.letter === 'C'
        ? 'text-amber-700 dark:text-amber-300'
        : 'text-red-700 dark:text-red-300';

  const handleSelectPreset = (preset: HeroPreset) => {
    setSelectedPresetId(preset.id);
    setInputText(preset.text);
    setScanPulseKey((k) => k + 1);
  };

  return (
    <div
      data-testid="hero-live-scanner"
      className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#E4E6EC] bg-white p-4 text-[#111317] shadow-[0_18px_42px_-24px_rgba(17,19,23,0.16)] sm:p-5 dark:border-[#262A34] dark:bg-[#15171C] dark:text-[#F3F4F6] dark:shadow-[0_22px_50px_-24px_rgba(0,0,0,0.7)]"
    >
      {/* Subtle optical scan sweep on preset switch */}
      <motion.div
        key={scanPulseKey}
        initial={{ x: '-100%', opacity: 0.45 }}
        animate={{ x: '220%', opacity: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-500/12 to-transparent"
      />

      {/* Top Interactive Preset Switcher */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEEF4] pb-3 dark:border-[#23262F]">
        <div className="flex items-center gap-2 text-xs">
          <ScanSearch
            className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
            aria-hidden="true"
          />
          <span className="font-medium text-[#111317] dark:text-[#F3F4F6]">
            Live X-Ray Workbench
          </span>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-lg bg-[#ECEEF4] p-0.5 dark:bg-[#1B1E26]"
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
                    ? 'text-[#111317] dark:text-[#111317]'
                    : 'text-[#525763] hover:text-[#111317] dark:text-[#9CA3AF] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="hero-preset-thumb"
                    transition={{ type: 'spring', stiffness: 580, damping: 40 }}
                    className="absolute inset-0 rounded-md bg-white shadow-xs dark:bg-[#F3F4F6]"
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
        <div className="rounded-xl border border-[#E4E6EC] bg-[#F8F9FB] px-3.5 py-2.5 dark:border-[#262A34] dark:bg-[#1B1E26]">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
            <span>Highlighted verbatim quotes</span>
            <span className="font-mono font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
              {liveAnalysis.grounding.groundingAccuracyPct}% exact
            </span>
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#111317] dark:text-[#E5E7EB]">
            {chunks.map((chunk, idx) => {
              if (chunk.kind === 'confirmed') {
                return (
                  <span
                    key={idx}
                    className="rounded border-b border-emerald-500/80 bg-emerald-100 px-1 py-0.5 font-medium text-emerald-950 dark:border-emerald-400/80 dark:bg-emerald-500/20 dark:text-emerald-200"
                  >
                    {chunk.text}
                  </span>
                );
              }
              if (chunk.kind === 'vague') {
                return (
                  <span
                    key={idx}
                    className="rounded border-b border-amber-500/80 bg-amber-100 px-1 py-0.5 font-medium text-amber-950 dark:border-amber-400/80 dark:bg-amber-500/20 dark:text-amber-200"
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
            className="w-full rounded-lg border border-[#D4D8E2] bg-white px-3 py-2 text-xs text-[#111317] placeholder:text-[#8E96A8] transition-colors focus:border-[#111317] focus:outline-none dark:border-[#2A2E3A] dark:bg-[#0E1015] dark:text-[#F3F4F6] dark:placeholder:text-[#6E7482] dark:focus:border-emerald-400/70"
          />
        </div>
      </div>

      {/* Animated Circular Grade Ring + Live 6-Dimension Bars */}
      <div className="relative z-10 mt-3.5 flex items-center gap-3.5 rounded-xl border border-[#E4E6EC] bg-[#F8F9FB] px-3.5 py-3 dark:border-[#262A34] dark:bg-[#1B1E26]">
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
          <svg className="h-14 w-14 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
            <circle
              cx="30"
              cy="30"
              r={radius}
              fill="none"
              className="stroke-[#E4E6EC] dark:stroke-[#2A2E3A]"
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
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`font-display text-lg font-bold leading-none ${gradeTextTone}`}>
              {grade.letter}
            </span>
            <span className="mt-0.5 font-mono text-[9px] text-[#6E7482] tabular-nums dark:text-[#9CA3AF]">
              {grade.score}
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-xs font-semibold text-[#111317] tabular-nums dark:text-white">
                {confirmedCount}/6
              </span>
              <span className="text-xs font-medium text-[#525763] dark:text-[#D1D5DB]">
                confirmed
              </span>
              <span aria-hidden="true" className="text-[#D4D8E2] dark:text-[#353A47]">
                ·
              </span>
              <span className={`text-xs font-semibold ${gradeTextTone}`}>{grade.verdict}</span>
            </div>
            <span className="font-mono text-[11px] text-[#6E7482] tabular-nums dark:text-[#8E96A8]">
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
                  <div className="h-1 w-full overflow-hidden rounded-xs bg-[#E4E6EC] dark:bg-[#2A2E3A]">
                    <motion.div
                      initial={false}
                      animate={{ scaleX: confirmed ? 1 : 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'left center' }}
                      className="h-full w-full bg-emerald-600 dark:bg-emerald-400"
                    />
                  </div>
                  <p className="mt-1 truncate text-[9px] text-[#6E7482] dark:text-[#8E96A8]">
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
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{liveAnalysis.tensions[0].title}</span>
            </span>
          ) : missingItems.length === 0 && vagueItems.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Zero missing details — safe to quote immediately
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#525763] dark:text-[#A1A7B5]">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              {missingItems.length} gaps locked to &ldquo;To be confirmed&rdquo; · 0 guesses
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenFullReview(liveAnalysis)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#111317] px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-[#262A34] active:scale-[0.98] dark:bg-[#F3F4F6] dark:text-[#111317] dark:hover:bg-white whitespace-nowrap shrink-0"
        >
          Inspect full review
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
