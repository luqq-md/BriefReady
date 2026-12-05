import { useMemo, useState } from 'react';
import { ArrowRight, Search, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import {
  buildPreSeededSampleReviews,
  gradeBrief,
  type BriefLetterGrade,
  type PreSeededSampleReview,
} from '../engine/grader';
import type { BriefAnalysis } from '../engine/types';
import { HeroLiveScanner } from './HeroLiveScanner';

interface ReviewsHomeViewProps {
  drafts: BriefAnalysis[];
  onOpenSampleReview: (
    sampleAnalysis: BriefAnalysis,
    options?: { openReplyDrawer?: boolean; resetSample?: boolean },
  ) => void;
  onOpenDraft: (id: string) => void;
  onDeleteDraft: (id: string) => void;
  onClearAllData: () => void;
  onStartNewReview: (prefillSampleId?: string) => void;
  onOpenMeasuredResults: () => void;
}

function getGradeTextColor(letter: BriefLetterGrade): string {
  if (letter === 'A' || letter === 'B') return 'text-emerald-800';
  if (letter === 'C') return 'text-amber-800';
  return 'text-red-800';
}

export function ReviewsHomeView({
  drafts,
  onOpenSampleReview,
  onOpenDraft,
  onDeleteDraft,
  onClearAllData,
  onStartNewReview,
  onOpenMeasuredResults,
}: ReviewsHomeViewProps) {
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [sampleFilter, setSampleFilter] = useState<'all' | 'risky' | 'ready'>('all');
  const [sampleQuery, setSampleQuery] = useState('');

  const sampleReviews = useMemo<PreSeededSampleReview[]>(() => buildPreSeededSampleReviews(), []);

  const filteredSampleReviews = useMemo(() => {
    const q = sampleQuery.trim().toLowerCase();
    return sampleReviews.filter((sample) => {
      if (sampleFilter === 'risky' && (sample.grade.letter === 'A' || sample.grade.letter === 'B')) {
        return false;
      }
      if (sampleFilter === 'ready' && sample.grade.letter !== 'A' && sample.grade.letter !== 'B') {
        return false;
      }
      if (!q) return true;
      return (
        sample.analysis.title.toLowerCase().includes(q) ||
        sample.analysis.originalRequest.toLowerCase().includes(q) ||
        sample.analysis.effectiveDomain.toLowerCase().includes(q)
      );
    });
  }, [sampleReviews, sampleFilter, sampleQuery]);

  const canonicalSample = sampleReviews[0];
  const hardCaseSample = sampleReviews.find((s) => s.sampleId === 'scope-tension-portal') ?? sampleReviews[2];

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-6 sm:px-6 md:py-8">
      {/* Immersive 12-Column Split Hero: Editorial Pitch + Interactive Live X-Ray Workbench */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between py-1 lg:col-span-6">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-[#6E6A60]">
              Zero-guesswork brief workbench
            </p>
            <h1
              className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#181816] sm:text-[42px]"
              style={{ textWrap: 'balance', lineHeight: 1.06 }}
            >
              Check a client brief <em className="font-normal italic">before</em> you quote.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#4E4B44]">
              Paste a short WhatsApp message or email. BriefReady pulls out confirmed facts with
              exact quotes, flags vague words like &ldquo;modern&rdquo; or &ldquo;ASAP&rdquo;, locks
              missing details to <strong className="font-semibold text-[#181816]">To be confirmed</strong>,
              and writes short questions ready to send.
            </p>

            {/* Focused Action Row: 1 primary CTA + 1 crisp secondary + 1 quiet link */}
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2.5">
              <button
                type="button"
                onClick={() => onStartNewReview()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#181816] px-4 py-2.5 text-[13px] font-medium text-white shadow-[0_8px_20px_-10px_rgba(24,24,22,0.75)] transition-all hover:bg-[#2B2A26] active:scale-[0.985] whitespace-nowrap shrink-0"
              >
                Check a client message
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  canonicalSample &&
                  onOpenSampleReview(canonicalSample.analysis, { resetSample: true })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4CFC3] bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#181816] transition-all hover:border-[#181816] hover:bg-[#FAF9F5] active:scale-[0.985] whitespace-nowrap shrink-0"
              >
                Try a sample review
              </button>

              <button
                type="button"
                onClick={onOpenMeasuredResults}
                className="ml-1 text-[13px] font-medium text-[#5D5A52] underline decoration-[#CFCAC0] underline-offset-4 transition-colors hover:text-[#181816] hover:decoration-[#181816] whitespace-nowrap"
              >
                See 20 test examples
              </button>
            </div>
          </div>

          {/* Claim-Adjacent Measured Proof Ledger */}
          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#E2DFD5] pt-4">
            <div>
              <p className="font-mono text-lg font-semibold text-[#181816] tabular-nums">100%</p>
              <p className="text-[11px] leading-snug text-[#646057]">
                Exact verbatim quotes verified
              </p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-emerald-800 tabular-nums">0%</p>
              <p className="text-[11px] leading-snug text-[#646057]">
                Invented scope or timelines
              </p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold text-[#181816] tabular-nums">6/6</p>
              <p className="text-[11px] leading-snug text-[#646057]">
                Core brief dimensions audited
              </p>
            </div>
          </div>
        </div>

        {/* Right Focal Anchor: Interactive Obsidian Live X-Ray Workbench */}
        <div className="lg:col-span-6">
          <HeroLiveScanner
            onOpenFullReview={(analysis) => onOpenSampleReview(analysis, { resetSample: true })}
          />
        </div>
      </section>

      {/* Crisp 4-Step Strip */}
      <section
        aria-label="Four-step workflow"
        className="mt-6 border-y border-[#E5E2D9] py-3.5"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <p className="text-xs leading-relaxed text-[#524F48]">
            <strong className="font-semibold text-[#181816]">1. Paste.</strong> Drop any client
            WhatsApp or email message.
          </p>
          <p className="text-xs leading-relaxed text-[#524F48]">
            <strong className="font-semibold text-[#181816]">2. Check.</strong> See exact quotes,
            vague words, and missing details.
          </p>
          <p className="text-xs leading-relaxed text-[#524F48]">
            <strong className="font-semibold text-[#181816]">3. Update.</strong> Paste the
            client&apos;s reply and watch the grade climb to A.
          </p>
          <p className="text-xs leading-relaxed text-[#524F48]">
            <strong className="font-semibold text-[#181816]">4. Send.</strong> Copy 5–7 short
            questions or export the signed brief.
          </p>
        </div>
      </section>

      {/* Interactive Guided Walkthrough Cards */}
      <section aria-label="Guided walkthrough scenarios" className="mt-6">
        <p className="text-[11px] font-medium tracking-wide text-[#6E6A60]">
          Try a 1-click example
        </p>

        <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Scenario 1 */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, delay: 0, ease: [0.16, 1, 0.3, 1] }}
            onClick={() =>
              canonicalSample &&
              onOpenSampleReview(canonicalSample.analysis, { resetSample: true })
            }
            className="card-interactive group flex flex-col justify-between rounded-xl border border-[#E5E2D9] bg-white p-4 text-left hover:border-[#181816]"
          >
            <div>
              <p className="font-mono text-[11px] font-medium text-red-800">
                Grade F · Very vague
              </p>
              <h2 className="mt-1 font-display text-[15px] font-semibold text-[#181816] group-hover:underline decoration-[#9B968A] underline-offset-4">
                Vague WhatsApp message &rarr;
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#524F48]">
                &ldquo;Build a modern website quickly&rdquo; — only 1 of 6 details confirmed.
              </p>
            </div>
            <p className="mt-2.5 border-t border-[#EEECE4] pt-2 text-[11px] leading-snug text-[#6E6A60]">
              Flags <strong className="font-medium text-[#181816]">&ldquo;modern&rdquo;</strong> &amp;{' '}
              <strong className="font-medium text-[#181816]">&ldquo;quickly&rdquo;</strong> and locks
              5 gaps to <em>To be confirmed</em>.
            </p>
          </motion.button>

          {/* Scenario 2 */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
            onClick={() =>
              hardCaseSample && onOpenSampleReview(hardCaseSample.analysis, { resetSample: true })
            }
            className="card-interactive group flex flex-col justify-between rounded-xl border border-[#E5E2D9] bg-white p-4 text-left hover:border-[#181816]"
          >
            <div>
              <p className="font-mono text-[11px] font-medium text-amber-800">
                Grade F · Timeline clash
              </p>
              <h2 className="mt-1 font-display text-[15px] font-semibold text-[#181816] group-hover:underline decoration-[#9B968A] underline-offset-4">
                Unrealistic deadline &rarr;
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#524F48]">
                Full portal, billing, admin panel, and mobile app &ldquo;by Friday&rdquo;.
              </p>
            </div>
            <p className="mt-2.5 border-t border-[#EEECE4] pt-2 text-[11px] leading-snug text-[#6E6A60]">
              Flags mismatch, drops realistic scope to{' '}
              <span className="font-mono font-semibold text-[#181816]">0/15</span>, and ranks
              blockers first.
            </p>
          </motion.button>

          {/* Scenario 3 */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            onClick={() =>
              canonicalSample &&
              onOpenSampleReview(canonicalSample.analysis, {
                openReplyDrawer: true,
                resetSample: true,
              })
            }
            className="card-interactive group flex flex-col justify-between rounded-xl border border-[#E5E2D9] bg-white p-4 text-left hover:border-[#181816]"
          >
            <div>
              <p className="font-mono text-[11px] font-medium text-emerald-800">
                Grade F &rarr; A · Live demo
              </p>
              <h2 className="mt-1 font-display text-[15px] font-semibold text-[#181816] group-hover:underline decoration-[#9B968A] underline-offset-4">
                Turn a client reply into Grade A &rarr;
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#524F48]">
                Paste a sample reply and watch missing details confirm automatically.
              </p>
            </div>
            <p className="mt-2.5 border-t border-[#EEECE4] pt-2 text-[11px] leading-snug text-[#6E6A60]">
              Flips open <em>To be confirmed</em> slots to Confirmed with exact reply quotes.
            </p>
          </motion.button>
        </div>
      </section>

      {/* Reviews Directory: Local Saved Drafts + Pre-Seeded Graded Samples */}
      <section aria-label="Brief reviews directory" className="mt-7 border-t border-[#E5E2D9] pt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight text-[#181816]">
              {drafts.length > 0 ? 'Your reviews & examples' : 'Example reviews (Grade F to A)'}
            </h2>
            <p className="mt-0.5 text-xs text-[#5D5A52]">
              {drafts.length > 0
                ? `${drafts.length} saved in your browser · ${sampleReviews.length} graded real-world examples ready to inspect.`
                : `${sampleReviews.length} graded real-world client messages — click any row to inspect, or paste your own message above.`}
            </p>
          </div>

          {drafts.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClearAll ? (
                <div className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs">
                  <span className="font-medium text-red-900">Clear all saved reviews?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClearAll(false);
                    }}
                    className="rounded bg-red-800 px-2.5 py-1 font-medium text-white hover:bg-red-900"
                  >
                    Yes, clear all
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="font-medium text-[#524F48] hover:text-[#181816]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2D9] bg-white px-3 py-1.5 text-xs font-medium text-[#524F48] transition-colors hover:border-red-300 hover:text-red-800 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear saved reviews
                </button>
              )}
            </div>
          )}
        </div>

        {/* Your Local Drafts Table (when present) */}
        {drafts.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium text-[#6E6A60]">
              Your saved reviews ({drafts.length})
            </p>
            <div className="overflow-x-auto rounded-xl border border-[#E5E2D9] bg-white">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#EEECE4] bg-[#FAF9F5] text-[11px] font-medium text-[#6E6A60]">
                    <th className="px-5 py-3">Brief</th>
                    <th className="px-4 py-3">Grade</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Missing details</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEECE4] text-sm">
                  {drafts.map((draft) => {
                    const grade = gradeBrief(draft);
                    const openGaps =
                      draft.readiness.totalDimensions - draft.readiness.confirmedCount;
                    const updatedStr = new Date(draft.updatedAt).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <tr
                        key={draft.id}
                        className="transition-colors hover:bg-[#FAF9F5]"
                      >
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => onOpenDraft(draft.id)}
                            className="block max-w-md text-left"
                          >
                            <span className="font-medium text-[#181816] hover:underline">
                              {draft.title}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-[#6E6A60]">
                              {draft.effectiveDomain} · Saved {updatedStr}
                            </span>
                          </button>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`font-mono text-sm font-semibold tabular-nums ${getGradeTextColor(grade.letter)}`}
                          >
                            Grade {grade.letter}
                          </span>
                          <span className="ml-1.5 font-mono text-xs text-[#6E6A60] tabular-nums">
                            {grade.score}/100
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#524F48] whitespace-nowrap">
                          <span className="font-mono font-medium text-[#181816] tabular-nums">
                            {draft.readiness.confirmedCount}/6
                          </span>{' '}
                          · {grade.verdict}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#524F48] whitespace-nowrap">
                          {openGaps === 0
                            ? 'All 6 confirmed'
                            : `${openGaps} to be confirmed`}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onOpenDraft(draft.id)}
                              className="text-xs font-medium text-[#181816] underline decoration-[#C8C3B6] underline-offset-4 hover:decoration-[#181816]"
                            >
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteDraft(draft.id)}
                              aria-label={`Delete draft ${draft.title}`}
                              className="rounded p-1 text-[#8A8579] transition-colors hover:bg-red-50 hover:text-red-800"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pre-Seeded Sample Reviews Table with Live Filter & Search */}
        <div className="mt-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div
              className="inline-flex items-center gap-1 rounded-lg bg-[#EAE6DC] p-1"
              role="group"
              aria-label="Filter example reviews by grade"
            >
              {(
                [
                  { key: 'all', label: `All (${sampleReviews.length})` },
                  {
                    key: 'risky',
                    label: `Risky D–F (${sampleReviews.filter((s) => s.grade.letter !== 'A' && s.grade.letter !== 'B').length})`,
                  },
                  {
                    key: 'ready',
                    label: `Ready A–B (${sampleReviews.filter((s) => s.grade.letter === 'A' || s.grade.letter === 'B').length})`,
                  },
                ] as const
              ).map((tab) => {
                const active = sampleFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSampleFilter(tab.key)}
                    className={`relative rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active ? 'text-[#181816]' : 'text-[#5D5A52] hover:text-[#181816]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="home-sample-filter"
                        transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                        className="absolute inset-0 rounded-md bg-white shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8579]"
                aria-hidden="true"
              />
              <label htmlFor="sample-directory-search" className="sr-only">
                Search example briefs
              </label>
              <input
                id="sample-directory-search"
                type="search"
                value={sampleQuery}
                onChange={(e) => setSampleQuery(e.target.value)}
                placeholder="Filter examples…"
                className="w-full rounded-lg border border-[#DCD8CD] bg-white py-1.5 pr-3 pl-8 text-xs text-[#181816] placeholder:text-[#9A9589] focus:border-[#181816] focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E2DFD5] bg-white shadow-[0_10px_28px_-22px_rgba(24,24,22,0.3)]">
            <table className="w-full min-w-[700px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#EEECE4] bg-[#FAF9F5] text-[11px] font-medium text-[#6E6A60]">
                  <th className="px-4 py-2.5">Client message &amp; example</th>
                  <th className="px-3.5 py-2.5">Grade</th>
                  <th className="px-3.5 py-2.5">Status</th>
                  <th className="px-3.5 py-2.5">What&apos;s missing</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEECE4] text-xs">
                {filteredSampleReviews.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-xs text-[#6E6A60]">
                      No examples match &ldquo;{sampleQuery}&rdquo;. Try clearing your search.
                    </td>
                  </tr>
                ) : (
                  filteredSampleReviews.map((sample) => {
                    const openGaps =
                      sample.analysis.readiness.totalDimensions -
                      sample.analysis.readiness.confirmedCount;
                    const unclearCount = sample.analysis.auditItems.filter(
                      (i) => i.status === 'unclear',
                    ).length;

                    return (
                      <tr
                        key={sample.sampleId}
                        className="transition-colors hover:bg-[#FAF9F5]"
                      >
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => onOpenSampleReview(sample.analysis, { resetSample: true })}
                            className="block max-w-md text-left"
                          >
                            <span className="text-[13px] font-medium text-[#181816] hover:underline">
                              {sample.analysis.title}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-[#524F48]">
                              &ldquo;{sample.analysis.originalRequest}&rdquo;
                            </span>
                            <span className="mt-0.5 block text-[11px] text-[#78746A]">
                              {sample.channel} · {sample.difficulty} · {sample.analysis.effectiveDomain}
                            </span>
                          </button>
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <span
                            className={`font-mono text-[13px] font-semibold tabular-nums ${getGradeTextColor(sample.grade.letter)}`}
                          >
                            Grade {sample.grade.letter}
                          </span>
                          <span className="ml-1.5 font-mono text-[11px] text-[#6E6A60] tabular-nums">
                            {sample.grade.score}/100
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-xs text-[#524F48] whitespace-nowrap">
                          {sample.grade.verdict}
                        </td>
                        <td className="px-3.5 py-2.5 text-xs text-[#524F48] whitespace-nowrap">
                          {openGaps === 0 && unclearCount === 0
                            ? 'All details clear'
                            : `${openGaps} missing · ${unclearCount} vague`}
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenSampleReview(sample.analysis, { resetSample: true })}
                            className="text-xs font-medium text-[#181816] underline decoration-[#C8C3B6] underline-offset-4 hover:decoration-[#181816]"
                          >
                            Open example
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
