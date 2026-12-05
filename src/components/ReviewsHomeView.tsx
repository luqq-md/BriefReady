import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import {
  buildPreSeededSampleReviews,
  gradeBrief,
  type BriefLetterGrade,
  type PreSeededSampleReview,
} from '../engine/grader';
import type { BriefAnalysis } from '../engine/types';
import { HeroLiveScanner } from './HeroLiveScanner';

type BriefGradeResult = ReturnType<typeof gradeBrief>;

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

type DirectoryFilter = 'all' | 'saved' | 'risky' | 'ready';

interface UnifiedBriefItem {
  key: string;
  source: 'saved' | 'example';
  analysis: BriefAnalysis;
  grade: BriefGradeResult;
  metaLine: string;
  gapSummary: string;
  isClear: boolean;
}

function getGradeBadgeClasses(letter: BriefLetterGrade): string {
  if (letter === 'A' || letter === 'B') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-900';
  }
  if (letter === 'C') {
    return 'border-amber-200 bg-amber-50 text-amber-900';
  }
  return 'border-red-200 bg-red-50 text-red-900';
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
}: ReviewsHomeViewProps) {
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [activeFilter, setActiveFilter] = useState<DirectoryFilter>('all');
  const [query, setQuery] = useState('');

  const sampleReviews = useMemo<PreSeededSampleReview[]>(() => buildPreSeededSampleReviews(), []);
  const canonicalSample = sampleReviews[0];

  // Combine saved drafts + built-in examples into ONE deduplicated list
  const unifiedItems = useMemo<UnifiedBriefItem[]>(() => {
    const savedItems: UnifiedBriefItem[] = drafts.map((draft) => {
      const grade = gradeBrief(draft);
      const openGaps = draft.readiness.totalDimensions - draft.readiness.confirmedCount;
      const unclearCount = draft.auditItems.filter((i) => i.status === 'unclear').length;
      const updatedStr = new Date(draft.updatedAt).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      const isClear = openGaps === 0 && unclearCount === 0;
      const gapSummary = isClear
        ? 'All 6 clear'
        : unclearCount > 0
          ? `${openGaps} missing · ${unclearCount} vague`
          : `${openGaps} to confirm`;

      return {
        key: `saved-${draft.id}`,
        source: 'saved',
        analysis: draft,
        grade,
        metaLine: `Saved ${updatedStr} · ${draft.effectiveDomain}`,
        gapSummary,
        isClear,
      };
    });

    // Avoid duplicate rows when a user already opened/saved a built-in example
    const savedIds = new Set(drafts.map((d) => d.id));
    const savedTexts = new Set(drafts.map((d) => d.originalRequest.trim().toLowerCase()));

    const exampleItems: UnifiedBriefItem[] = sampleReviews
      .filter(
        (sample) =>
          !savedIds.has(sample.analysis.id) &&
          !savedTexts.has(sample.analysis.originalRequest.trim().toLowerCase()),
      )
      .map((sample) => {
        const openGaps =
          sample.analysis.readiness.totalDimensions - sample.analysis.readiness.confirmedCount;
        const unclearCount = sample.analysis.auditItems.filter(
          (i) => i.status === 'unclear',
        ).length;
        const isClear = openGaps === 0 && unclearCount === 0;

        return {
          key: `sample-${sample.sampleId}`,
          source: 'example',
          analysis: sample.analysis,
          grade: sample.grade,
          metaLine: `Example · ${sample.channel} · ${sample.analysis.effectiveDomain}`,
          gapSummary: isClear
            ? 'All 6 clear'
            : unclearCount > 0
              ? `${openGaps} missing · ${unclearCount} vague`
              : `${openGaps} missing`,
          isClear,
        };
      });

    return [...savedItems, ...exampleItems];
  }, [drafts, sampleReviews]);

  const effectiveFilter: DirectoryFilter =
    activeFilter === 'saved' && drafts.length === 0 ? 'all' : activeFilter;

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return unifiedItems.filter((item) => {
      if (effectiveFilter === 'saved' && item.source !== 'saved') return false;
      if (
        effectiveFilter === 'risky' &&
        (item.grade.letter === 'A' || item.grade.letter === 'B')
      ) {
        return false;
      }
      if (
        effectiveFilter === 'ready' &&
        item.grade.letter !== 'A' &&
        item.grade.letter !== 'B'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.analysis.title.toLowerCase().includes(q) ||
        item.analysis.originalRequest.toLowerCase().includes(q) ||
        item.analysis.effectiveDomain.toLowerCase().includes(q)
      );
    });
  }, [unifiedItems, effectiveFilter, query]);

  const filterTabs = useMemo(() => {
    const riskyCount = unifiedItems.filter(
      (i) => i.grade.letter !== 'A' && i.grade.letter !== 'B',
    ).length;
    const readyCount = unifiedItems.filter(
      (i) => i.grade.letter === 'A' || i.grade.letter === 'B',
    ).length;

    const tabs: { key: DirectoryFilter; label: string }[] = [
      { key: 'all', label: `All (${unifiedItems.length})` },
    ];
    if (drafts.length > 0) {
      tabs.push({ key: 'saved', label: `Saved (${drafts.length})` });
    }
    tabs.push(
      { key: 'risky', label: `Risky D–F (${riskyCount})` },
      { key: 'ready', label: `Ready A–B (${readyCount})` },
    );
    return tabs;
  }, [unifiedItems, drafts.length]);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-6 sm:px-6 md:py-7">
      {/* Zone 1: Immersive Split Hero (Editorial Pitch + Live X-Ray Workbench) */}
      <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between py-1 lg:col-span-6">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-[#6E6A60]">
              Zero-guesswork brief workbench
            </p>
            <h1
              className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-[#181816] sm:text-[40px]"
              style={{ textWrap: 'balance', lineHeight: 1.07 }}
            >
              Check a client brief <em className="font-normal italic">before</em> you quote.
            </h1>
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#4E4B44]">
              Paste any WhatsApp message or email. BriefReady highlights exact quotes, flags vague
              words, locks missing details to{' '}
              <strong className="font-semibold text-[#181816]">To be confirmed</strong>, and drafts
              short questions ready to send.
            </p>

            {/* Clean Action Row: 1 primary + 1 live F->A demo CTA */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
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
                  onOpenSampleReview(canonicalSample.analysis, {
                    resetSample: true,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4CFC3] bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#181816] transition-all hover:border-[#181816] hover:bg-[#FAF9F5] active:scale-[0.985] whitespace-nowrap shrink-0"
              >
                Try live demo
              </button>
            </div>
          </div>

          {/* Crisp 3-Metric Proof Ledger */}
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#E2DFD5] pt-3.5">
            <div>
              <p className="font-mono text-base font-semibold text-[#181816] tabular-nums sm:text-lg">
                100%
              </p>
              <p className="text-[11px] leading-snug text-[#646057]">Exact quotes verified</p>
            </div>
            <div>
              <p className="font-mono text-base font-semibold text-emerald-800 tabular-nums sm:text-lg">
                0%
              </p>
              <p className="text-[11px] leading-snug text-[#646057]">Invented scope</p>
            </div>
            <div>
              <p className="font-mono text-base font-semibold text-[#181816] tabular-nums sm:text-lg">
                6/6
              </p>
              <p className="text-[11px] leading-snug text-[#646057]">Brief details audited</p>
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

      {/* Zone 2: ONE Unified Briefs Directory (Saved + Examples combined, zero clipping) */}
      <section aria-label="Briefs directory" className="mt-7 border-t border-[#E2DFD5] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#181816]">
              Briefs &amp; Examples
            </h2>
            <span className="text-xs text-[#6E6A60]">
              Click any brief to inspect problems, solutions, and client questions
            </span>
          </div>

          {drafts.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClearAll ? (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs">
                  <span className="font-medium text-red-900">Clear saved?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClearAll(false);
                    }}
                    className="rounded bg-red-800 px-2 py-0.5 font-medium text-white hover:bg-red-900"
                  >
                    Yes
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
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2DFD5] bg-white px-2.5 py-1 text-xs font-medium text-[#524F48] transition-colors hover:border-red-300 hover:text-red-800 whitespace-nowrap"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Clear saved
                </button>
              )}
            </div>
          )}
        </div>

        {/* Unified Filter + Search Toolbar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#EAE6DC] p-1"
            role="group"
            aria-label="Filter briefs"
          >
            {filterTabs.map((tab) => {
              const active = effectiveFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveFilter(tab.key)}
                  className={`relative rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#181816]' : 'text-[#5D5A52] hover:text-[#181816]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-unified-filter"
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

          <div className="relative w-full sm:w-60">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8579]"
              aria-hidden="true"
            />
            <label htmlFor="brief-directory-search" className="sr-only">
              Search briefs
            </label>
            <input
              id="brief-directory-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search briefs…"
              className="w-full rounded-lg border border-[#DCD8CD] bg-white py-1.5 pr-3 pl-8 text-xs text-[#181816] placeholder:text-[#9A9589] focus:border-[#181816] focus:outline-none"
            />
          </div>
        </div>

        {/* Unified Fluid List Container (Zero Horizontal Clipping at Any Width) */}
        <div
          data-testid="unified-briefs-list"
          className="mt-3 overflow-hidden rounded-xl border border-[#E2DFD5] bg-white shadow-[0_10px_28px_-22px_rgba(24,24,22,0.3)]"
        >
          {filteredItems.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[#6E6A60]">
              No briefs match &ldquo;{query}&rdquo;. Try clearing your search or switching filters.
            </div>
          ) : (
            <ul className="divide-y divide-[#EEECE4]">
              {filteredItems.map((item) => {
                const openItem = () => {
                  if (item.source === 'saved') {
                    onOpenDraft(item.analysis.id);
                  } else {
                    onOpenSampleReview(item.analysis, { resetSample: true });
                  }
                };

                return (
                  <li
                    key={item.key}
                    className="group flex flex-col gap-2.5 px-4 py-3 transition-colors hover:bg-[#FAF9F5] sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    {/* Main Clickable Content (Fluid, Truncates Cleanly) */}
                    <button
                      type="button"
                      onClick={openItem}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      {/* Compact Framed Grade Indicator */}
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg border font-mono ${getGradeBadgeClasses(item.grade.letter)}`}
                      >
                        <span className="text-xs font-bold leading-none">{item.grade.letter}</span>
                        <span className="mt-0.5 text-[9px] leading-none opacity-80 tabular-nums">
                          {item.grade.score}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="truncate text-[13px] font-semibold text-[#181816] group-hover:underline decoration-[#9B968A] underline-offset-2">
                            {item.analysis.title}
                          </span>
                          <span className="text-[11px] font-medium text-[#78746A]">
                            {item.metaLine}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#524F48]">
                          &ldquo;{item.analysis.originalRequest}&rdquo;
                        </p>
                      </div>
                    </button>

                    {/* Right-Aligned Status + Action Controls (Compact, Never Clips) */}
                    <div className="flex shrink-0 items-center justify-between gap-3 pl-12 sm:justify-end sm:gap-4 sm:pl-0">
                      <div className="text-left sm:text-right">
                        <p
                          className={`text-xs font-medium whitespace-nowrap ${
                            item.isClear
                              ? 'text-emerald-800'
                              : getGradeTextColor(item.grade.letter)
                          }`}
                        >
                          {item.grade.verdict}
                        </p>
                        <p className="text-[11px] text-[#6E6A60] whitespace-nowrap tabular-nums">
                          {item.analysis.readiness.confirmedCount}/6 · {item.gapSummary}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={openItem}
                          className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CD] bg-white px-2.5 py-1 text-xs font-medium text-[#181816] transition-all hover:border-[#181816] hover:bg-[#181816] hover:text-white active:scale-[0.98] whitespace-nowrap"
                        >
                          Open
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </button>

                        {item.source === 'saved' && (
                          <button
                            type="button"
                            onClick={() => onDeleteDraft(item.analysis.id)}
                            aria-label={`Delete saved brief ${item.analysis.title}`}
                            className="rounded-md p-1.5 text-[#8A8579] transition-colors hover:bg-red-50 hover:text-red-800"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
