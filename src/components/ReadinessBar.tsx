import { ArrowUpRight, CheckCircle2, MessageSquarePlus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { gradeBrief, type BriefLetterGrade } from '../engine/grader';
import type { BriefAnalysis } from '../engine/types';

export interface SolveProgressEvent {
  id: string;
  draftId: string;
  label: string;
  answer: string;
  questionAsked?: string;
  beforeScore: number;
  afterScore: number;
  beforeLetter: BriefLetterGrade;
  afterLetter: BriefLetterGrade;
}

interface ReadinessBarProps {
  analysis: BriefAnalysis;
  onOpenReplyReconciler: () => void;
  lastProgress?: SolveProgressEvent | null;
  onDismissProgress?: () => void;
}

export function ReadinessBar({
  analysis,
  onOpenReplyReconciler,
  lastProgress,
  onDismissProgress,
}: ReadinessBarProps) {
  const { confirmedCount, totalDimensions } = analysis.readiness;
  const openCount = totalDimensions - confirmedCount;
  const grade = gradeBrief(analysis);

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - Math.max(0.06, grade.score / 100));

  const ringStrokeClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'stroke-emerald-600 dark:stroke-emerald-400'
      : grade.letter === 'C'
        ? 'stroke-amber-600 dark:stroke-amber-400'
        : 'stroke-red-600 dark:stroke-red-400';

  const barFillClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'bg-emerald-600 dark:bg-emerald-400'
      : grade.letter === 'C'
        ? 'bg-amber-500 dark:bg-amber-400'
        : 'bg-red-500 dark:bg-red-400';

  const gradeToneClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'text-emerald-700 dark:text-emerald-400'
      : grade.letter === 'C'
        ? 'text-amber-700 dark:text-amber-300'
        : 'text-red-700 dark:text-red-400';

  const activeProgress =
    lastProgress && lastProgress.draftId === analysis.id ? lastProgress : null;
  const scoreDelta = activeProgress ? activeProgress.afterScore - activeProgress.beforeScore : 0;

  return (
    <div
      data-testid="readiness-meter"
      className="overflow-hidden rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] shadow-[0_1px_3px_rgba(17,19,23,0.04)] dark:border-[#344866] dark:bg-[#233146]"
    >
      {/* Top Precision Grade Header */}
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          {/* Animated Circular SVG Grade Gauge */}
          <motion.div
            key={`${analysis.id}-${grade.letter}-${grade.score}`}
            initial={{ scale: 0.94, opacity: 0.85 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            data-testid="brief-grade-box"
            className="relative flex h-13 w-13 shrink-0 items-center justify-center"
          >
            <svg className="h-13 w-13 -rotate-90" viewBox="0 0 50 50" aria-hidden="true">
              <circle
                cx="25"
                cy="25"
                r={radius}
                fill="none"
                className="stroke-[#DCE7F4] dark:stroke-[#324663]"
                strokeWidth="3.5"
              />
              <motion.circle
                cx="25"
                cy="25"
                r={radius}
                fill="none"
                className={ringStrokeClass}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={false}
                animate={{ strokeDashoffset: strokeOffset }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-display text-base font-bold leading-none ${gradeToneClass}`}>
                {grade.letter}
              </span>
              <span className="mt-0.5 font-mono text-[9px] font-semibold text-[#556982] dark:text-[#A2B7D1] tabular-nums">
                {grade.score}%
              </span>
            </div>
          </motion.div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span
                data-testid="readiness-percentage"
                className={`font-mono text-base font-bold tabular-nums ${gradeToneClass}`}
              >
                {grade.score}% ready
              </span>
              {activeProgress && scoreDelta > 0 && (
                <motion.span
                  key={activeProgress.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  data-testid="readiness-delta"
                  className="inline-flex items-center gap-0.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />+{scoreDelta}%
                </motion.span>
              )}
              <span aria-hidden="true" className="hidden text-[#C5D6E8] dark:text-[#3E5576] sm:inline">
                ·
              </span>
              <span className="text-[13px] font-medium text-[#142030] dark:text-[#F0F5FC]">
                <strong className="font-mono font-semibold tabular-nums">
                  {confirmedCount}/{totalDimensions}
                </strong>{' '}
                essentials confirmed
              </span>
              <span aria-hidden="true" className="hidden text-[#C5D6E8] dark:text-[#3E5576] sm:inline">
                ·
              </span>
              <span className={`text-xs font-semibold ${gradeToneClass}`}>{grade.verdict}</span>
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#556982] dark:text-[#9BB0CB]">
              <span>
                Details{' '}
                <strong className="font-mono font-medium text-[#142030] dark:text-[#EAF2FB] tabular-nums">
                  {grade.breakdown.coveragePoints}/{grade.breakdown.coverageMax}
                </strong>
              </span>
              <span aria-hidden="true" className="hidden text-[#C5D6E8] dark:text-[#3E5576] sm:inline">
                ·
              </span>
              <span>
                Clarity{' '}
                <strong className="font-mono font-medium text-[#142030] dark:text-[#EAF2FB] tabular-nums">
                  {grade.breakdown.clarityPoints}/{grade.breakdown.clarityMax}
                </strong>
              </span>
              <span aria-hidden="true" className="hidden text-[#C5D6E8] dark:text-[#3E5576] sm:inline">
                ·
              </span>
              <span>
                Scope{' '}
                <strong className="font-mono font-medium text-[#142030] dark:text-[#EAF2FB] tabular-nums">
                  {grade.breakdown.alignmentPoints}/{grade.breakdown.alignmentMax}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {openCount > 0 && (
          <button
            type="button"
            onClick={onOpenReplyReconciler}
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg bg-[#1B2B40] px-3 py-1.5 text-xs font-medium text-[#F4F8FD] transition-all duration-150 hover:bg-[#263B57] active:scale-[0.98] whitespace-nowrap shrink-0 dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] sm:self-center no-print"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 opacity-85" aria-hidden="true" />
            Paste client reply
          </button>
        )}
      </div>

      {/* Live Solve Progress Strip (appears right when you solve a question or vague word) */}
      <AnimatePresence initial={false}>
        {activeProgress && (
          <motion.div
            key={activeProgress.id}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            data-testid="solve-progress-banner"
            className="flex items-start justify-between gap-2 border-t border-emerald-200/80 bg-emerald-50/85 px-4 py-2 text-xs text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-100 no-print"
          >
            <div className="flex min-w-0 flex-1 items-start gap-2">
              <CheckCircle2
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
              <p className="min-w-0 leading-relaxed">
                <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums">
                  {scoreDelta > 0
                    ? `${activeProgress.beforeScore}% → ${activeProgress.afterScore}% (+${scoreDelta}%)`
                    : `${activeProgress.afterScore}% ready`}
                </span>
                <span aria-hidden="true" className="mx-1.5 text-emerald-600/50">
                  ·
                </span>
                <span className="font-semibold">{activeProgress.label}:</span>{' '}
                <span>{activeProgress.answer}</span>
              </p>
            </div>
            {onDismissProgress && (
              <button
                type="button"
                onClick={onDismissProgress}
                aria-label="Dismiss solved update notice"
                className="rounded p-0.5 text-emerald-800 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overall Readiness Progress Bar + 6-Detail Animated Segments */}
      <div
        className="border-t border-[#DCE7F4] bg-[#EEF4FB] px-4 py-2.5 dark:border-[#2F415B] dark:bg-[#1E2B3E]"
        role="img"
        aria-label={`${grade.score}% brief readiness, ${confirmedCount} of ${totalDimensions} essential project details confirmed, Grade ${grade.letter}`}
      >
        {/* Continuous Overall Readiness Bar */}
        <div className="mb-2.5 flex items-center gap-2.5">
          <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#D8E5F3] dark:bg-[#2F415B]">
            <motion.div
              initial={false}
              animate={{ scaleX: Math.max(0.03, grade.score / 100) }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left center' }}
              className={`h-full w-full rounded-full ${barFillClass}`}
            />
          </div>
          <span className="font-mono text-[10px] font-semibold text-[#4B5E75] dark:text-[#A2B7D1] tabular-nums whitespace-nowrap">
            {grade.score}% / 100%
          </span>
        </div>

        {/* 6 Essential Detail Segments */}
        <div className="grid grid-cols-6 gap-2">
          {analysis.briefFields.map((field) => {
            const isConfirmed = field.status === 'confirmed';
            const shortLabels: Record<string, string> = {
              deliverable: 'Project',
              pages_scope: 'Pages',
              core_features: 'Features',
              content_owner: 'Content',
              target_deadline: 'Deadline',
              definition_of_done: 'Sign-off',
            };
            return (
              <div
                key={field.key}
                title={`${field.label}: ${isConfirmed ? field.value : 'To be confirmed'}`}
              >
                <div className="relative h-1 w-full overflow-hidden rounded-full bg-[#D8E5F3] dark:bg-[#324663]">
                  <motion.div
                    initial={false}
                    animate={{ scaleX: isConfirmed ? 1 : 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformOrigin: 'left center' }}
                    className="h-full w-full bg-emerald-600 dark:bg-emerald-400"
                  />
                </div>
                <p
                  className={`mt-1 truncate text-[10px] font-medium ${
                    isConfirmed
                      ? 'text-[#142030] dark:text-[#F0F5FC]'
                      : 'text-[#6D8199] dark:text-[#7D93B0]'
                  }`}
                >
                  {shortLabels[field.key] ?? field.label.split(' ')[0]}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
