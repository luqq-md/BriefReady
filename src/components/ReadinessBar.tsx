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
  const unclearCount = analysis.auditItems.filter((i) => i.status === 'unclear').length;
  const grade = gradeBrief(analysis);

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - Math.max(0.06, grade.score / 100));

  const ringStrokeClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'stroke-emerald-600 dark:stroke-emerald-400'
      : grade.letter === 'C'
        ? 'stroke-amber-500 dark:stroke-amber-400'
        : 'stroke-rose-500 dark:stroke-rose-400';

  const gradeToneClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'text-emerald-700 dark:text-emerald-300'
      : grade.letter === 'C'
        ? 'text-amber-700 dark:text-amber-300'
        : 'text-rose-700 dark:text-rose-300';

  const activeProgress =
    lastProgress && lastProgress.draftId === analysis.id ? lastProgress : null;
  const scoreDelta = activeProgress ? activeProgress.afterScore - activeProgress.beforeScore : 0;

  const calmGuidance =
    openCount === 0 && unclearCount === 0 && analysis.tensions.length === 0
      ? 'Everything is confirmed — ready to quote or share the sign-off sheet.'
      : 'Add answers below or paste the client’s reply to raise your readiness score.';

  return (
    <div
      data-testid="readiness-meter"
      className="overflow-hidden rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_3px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95"
    >
      {/* Calm Readiness Summary Header */}
      <div className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          {/* Circular Readiness Gauge */}
          <motion.div
            key={`${analysis.id}-${grade.letter}-${grade.score}`}
            initial={{ scale: 0.96, opacity: 0.88 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            data-testid="brief-grade-box"
            className="relative flex h-12 w-12 shrink-0 items-center justify-center"
          >
            <svg className="h-12 w-12 -rotate-90" viewBox="0 0 50 50" aria-hidden="true">
              <circle
                cx="25"
                cy="25"
                r={radius}
                fill="none"
                className="stroke-[#E1ECF7] dark:stroke-[#2E405B]"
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
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-display text-[15px] font-bold leading-none ${gradeToneClass}`}>
                {grade.letter}
              </span>
              <span className="mt-0.5 font-mono text-[9px] font-medium text-[#647992] dark:text-[#96ACC7] tabular-nums">
                {grade.score}%
              </span>
            </div>
          </motion.div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span
                data-testid="readiness-percentage"
                className={`font-mono text-[15px] font-bold tabular-nums ${gradeToneClass}`}
              >
                {grade.score}% ready
              </span>
              {activeProgress && scoreDelta > 0 && (
                <motion.span
                  key={activeProgress.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  data-testid="readiness-delta"
                  className="inline-flex items-center gap-0.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />+{scoreDelta}%
                </motion.span>
              )}
              <span aria-hidden="true" className="hidden text-[#C8D8E9] dark:text-[#3A4F6D] sm:inline">
                ·
              </span>
              <span className="text-xs font-medium text-[#172333] dark:text-[#EEF4FB]">
                <strong className="font-mono font-semibold tabular-nums">
                  {confirmedCount} of {totalDimensions}
                </strong>{' '}
                details clear
              </span>
              <span aria-hidden="true" className="hidden text-[#C8D8E9] dark:text-[#3A4F6D] sm:inline">
                ·
              </span>
              <span className={`text-xs font-medium ${gradeToneClass}`}>{grade.verdict}</span>
            </div>

            <p className="mt-0.5 text-xs text-[#5B7089] dark:text-[#96ACC7]">{calmGuidance}</p>
          </div>
        </div>

        {openCount > 0 && (
          <button
            type="button"
            onClick={onOpenReplyReconciler}
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl bg-[#1D2F45] px-3.5 py-2 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] whitespace-nowrap shrink-0 dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] sm:self-center no-print"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 opacity-85" aria-hidden="true" />
            Paste client reply
          </button>
        )}
      </div>

      {/* Live Solve Progress Strip */}
      <AnimatePresence initial={false}>
        {activeProgress && (
          <motion.div
            key={activeProgress.id}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            data-testid="solve-progress-banner"
            className="flex items-start justify-between gap-2 border-t border-emerald-200/75 bg-emerald-50/75 px-5 py-2.5 text-xs text-emerald-950 dark:border-emerald-400/25 dark:bg-emerald-500/10 dark:text-emerald-100 no-print"
          >
            <div className="flex min-w-0 flex-1 items-start gap-2">
              <CheckCircle2
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300"
                aria-hidden="true"
              />
              <p className="min-w-0 leading-relaxed">
                <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums">
                  {scoreDelta > 0
                    ? `${activeProgress.beforeScore}% → ${activeProgress.afterScore}% (+${scoreDelta}%)`
                    : `${activeProgress.afterScore}% ready`}
                </span>
                <span aria-hidden="true" className="mx-1.5 text-emerald-600/45">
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
                className="rounded-md p-0.5 text-emerald-800 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean 6-Detail Progress Strip */}
      <div
        className="border-t border-[#E2ECF6]/90 bg-[#F1F6FC]/75 px-5 py-2.5 dark:border-[#2A3B52] dark:bg-[#1A2637]/80"
        role="img"
        aria-label={`${grade.score}% brief readiness, ${confirmedCount} of ${totalDimensions} essential project details confirmed, Grade ${grade.letter}`}
      >
        <div className="grid grid-cols-6 gap-3">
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
                <div className="relative h-1 w-full overflow-hidden rounded-full bg-[#DCE7F4] dark:bg-[#2F415B]">
                  <motion.div
                    initial={false}
                    animate={{ scaleX: isConfirmed ? 1 : 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: 'left center' }}
                    className="h-full w-full bg-emerald-600 dark:bg-emerald-400"
                  />
                </div>
                <p
                  className={`mt-1 truncate text-[10.5px] font-medium ${
                    isConfirmed
                      ? 'text-[#172333] dark:text-[#EEF4FB]'
                      : 'text-[#6D8199] dark:text-[#7D93AE]'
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
