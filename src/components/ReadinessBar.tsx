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

  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - Math.max(0.06, grade.score / 100));

  const ringStroke =
    grade.letter === 'A' || grade.letter === 'B'
      ? '#34D399'
      : grade.letter === 'C'
        ? '#FBBF24'
        : '#F87171';

  const verdictTextClass =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'text-emerald-300'
      : grade.letter === 'C'
        ? 'text-amber-300'
        : 'text-red-300';

  return (
    <div
      data-testid="readiness-meter"
      className="overflow-hidden rounded-xl border border-[#2C2B26] bg-white shadow-[0_14px_32px_-22px_rgba(24,24,22,0.45)]"
    >
      {/* Top Obsidian Studio Instrument Strip */}
      <div className="studio-obsidian flex flex-col gap-2.5 bg-[#161614] px-4 py-3 text-[#F4F2EC] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Animated Circular SVG Grade Gauge */}
          <motion.div
            key={`${analysis.id}-${grade.letter}-${grade.score}`}
            initial={{ scale: 0.94, opacity: 0.85 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            data-testid="brief-grade-box"
            className="relative flex h-12 w-12 shrink-0 items-center justify-center"
          >
            <svg className="h-12 w-12 -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
              <circle
                cx="26"
                cy="26"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="3.5"
              />
              <motion.circle
                cx="26"
                cy="26"
                r={radius}
                fill="none"
                stroke={ringStroke}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={false}
                animate={{ strokeDashoffset: strokeOffset }}
                transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-display text-base font-bold leading-none ${verdictTextClass}`}>
                {grade.letter}
              </span>
              <span className="mt-0.5 font-mono text-[9px] text-[#C8C3B8] tabular-nums">
                {grade.score}
              </span>
            </div>
          </motion.div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-mono text-sm font-bold text-white tabular-nums">
                {confirmedCount}/{totalDimensions}
              </span>
              <span className="text-[13px] font-semibold text-[#F4F2EC]">Essentials Confirmed</span>
              <span aria-hidden="true" className="hidden text-white/25 sm:inline">
                ·
              </span>
              <span className={`text-xs font-semibold transition-colors duration-200 ${verdictTextClass}`}>
                {grade.verdict}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#B5B0A4] sm:mt-0.5 sm:gap-x-2.5">
              <span>
                Key details{' '}
                <strong className="font-mono font-semibold text-white tabular-nums">
                  {grade.breakdown.coveragePoints}/{grade.breakdown.coverageMax}
                </strong>
              </span>
              <span aria-hidden="true" className="hidden text-white/20 sm:inline">
                ·
              </span>
              <span>
                Clear wording{' '}
                <strong className="font-mono font-semibold text-white tabular-nums">
                  {grade.breakdown.clarityPoints}/{grade.breakdown.clarityMax}
                </strong>
              </span>
              <span aria-hidden="true" className="hidden text-white/20 sm:inline">
                ·
              </span>
              <span>
                Realistic scope{' '}
                <strong className="font-mono font-semibold text-white tabular-nums">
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
            className="inline-flex items-center justify-center gap-1.5 self-start rounded-lg bg-[#F4F2EC] px-3 py-1.5 text-xs font-semibold text-[#161614] transition-all duration-150 hover:bg-white active:scale-[0.98] whitespace-nowrap shrink-0 sm:self-center no-print"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-[#161614]" aria-hidden="true" />
            Paste client reply
          </button>
        )}
      </div>

      {/* Clean Lower 6-Detail Animated Progress Strip */}
      <div
        className="grid grid-cols-6 gap-1.5 bg-white px-4 py-2.5"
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
              <div className="relative h-1.5 w-full overflow-hidden rounded-xs bg-[#EAE6DC]">
                <motion.div
                  initial={false}
                  animate={{ scaleX: isConfirmed ? 1 : 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  style={{ transformOrigin: 'left center' }}
                  className="h-full w-full bg-emerald-600"
                />
              </div>
              <p
                className={`mt-1 truncate text-[10px] font-medium ${
                  isConfirmed ? 'text-emerald-900' : 'text-[#78746A]'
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
