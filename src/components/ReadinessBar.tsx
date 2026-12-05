import { MessageSquarePlus } from 'lucide-react';
import { motion } from 'motion/react';
import { gradeBrief } from '../engine/grader';
import type { BriefAnalysis } from '../engine/types';

interface ReadinessBarProps {
  analysis: BriefAnalysis;
  onOpenReplyReconciler: () => void;
}

export function ReadinessBar({ analysis, onOpenReplyReconciler }: ReadinessBarProps) {
  const { confirmedCount, totalDimensions } = analysis.readiness;
  const openCount = totalDimensions - confirmedCount;
  const grade = gradeBrief(analysis);

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - Math.max(0.06, grade.score / 100));

  const ringStroke =
    grade.letter === 'A' || grade.letter === 'B'
      ? '#15803D'
      : grade.letter === 'C'
        ? '#B45309'
        : '#B91C1C';

  const gradeToneClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'text-emerald-800'
      : grade.letter === 'C'
        ? 'text-amber-800'
        : 'text-red-700';

  return (
    <div
      data-testid="readiness-meter"
      className="overflow-hidden rounded-xl border border-[#E5E2D9] bg-white shadow-[0_1px_3px_rgba(20,20,18,0.04)]"
    >
      {/* Top Precision Grade Header */}
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          {/* Animated Circular SVG Grade Gauge */}
          <motion.div
            key={`${analysis.id}-${grade.letter}-${grade.score}`}
            initial={{ scale: 0.94, opacity: 0.85 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            data-testid="brief-grade-box"
            className="relative flex h-12 w-12 shrink-0 items-center justify-center"
          >
            <svg className="h-12 w-12 -rotate-90" viewBox="0 0 50 50" aria-hidden="true">
              <circle
                cx="25"
                cy="25"
                r={radius}
                fill="none"
                stroke="#EFECE4"
                strokeWidth="3.5"
              />
              <motion.circle
                cx="25"
                cy="25"
                r={radius}
                fill="none"
                stroke={ringStroke}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={false}
                animate={{ strokeDashoffset: strokeOffset }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-display text-base font-bold leading-none ${gradeToneClass}`}>
                {grade.letter}
              </span>
              <span className="mt-0.5 font-mono text-[9px] text-[#78746A] tabular-nums">
                {grade.score}
              </span>
            </div>
          </motion.div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-mono text-sm font-semibold text-[#141413] tabular-nums">
                {confirmedCount}/{totalDimensions}
              </span>
              <span className="text-[13px] font-semibold text-[#141413]">essentials confirmed</span>
              <span aria-hidden="true" className="hidden text-[#D6D2C6] sm:inline">
                ·
              </span>
              <span className={`text-xs font-semibold ${gradeToneClass}`}>{grade.verdict}</span>
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#6E6A60]">
              <span>
                Details{' '}
                <strong className="font-mono font-medium text-[#141413] tabular-nums">
                  {grade.breakdown.coveragePoints}/{grade.breakdown.coverageMax}
                </strong>
              </span>
              <span aria-hidden="true" className="hidden text-[#DDD9CE] sm:inline">
                ·
              </span>
              <span>
                Clarity{' '}
                <strong className="font-mono font-medium text-[#141413] tabular-nums">
                  {grade.breakdown.clarityPoints}/{grade.breakdown.clarityMax}
                </strong>
              </span>
              <span aria-hidden="true" className="hidden text-[#DDD9CE] sm:inline">
                ·
              </span>
              <span>
                Scope{' '}
                <strong className="font-mono font-medium text-[#141413] tabular-nums">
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
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg bg-[#141413] px-3 py-1.5 text-xs font-medium text-white transition-all duration-150 hover:bg-[#2C2B27] active:scale-[0.98] whitespace-nowrap shrink-0 sm:self-center no-print"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-white/85" aria-hidden="true" />
            Paste client reply
          </button>
        )}
      </div>

      {/* Integrated 6-Detail Animated Progress Strip */}
      <div
        className="grid grid-cols-6 gap-2 border-t border-[#F0EDE6] bg-[#FCFBF8] px-4 py-2.5"
        role="img"
        aria-label={`${confirmedCount} of ${totalDimensions} essential project details confirmed, Grade ${grade.letter}`}
      >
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
              title={`${field.label}: ${isConfirmed ? 'Confirmed' : 'To be confirmed'}`}
            >
              <div className="relative h-1 w-full overflow-hidden rounded-full bg-[#E8E4DA]">
                <motion.div
                  initial={false}
                  animate={{ scaleX: isConfirmed ? 1 : 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: 'left center' }}
                  className="h-full w-full bg-emerald-700"
                />
              </div>
              <p
                className={`mt-1 truncate text-[10px] font-medium ${
                  isConfirmed ? 'text-[#141413]' : 'text-[#8C877C]'
                }`}
              >
                {shortLabels[field.key] ?? field.label.split(' ')[0]}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
