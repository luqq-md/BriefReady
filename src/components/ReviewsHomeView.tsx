import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search, Trash2, X } from 'lucide-react';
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
    return 'border-emerald-200/80 bg-emerald-50/80 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300';
  }
  if (letter === 'C') {
    return 'border-amber-200/80 bg-amber-50/80 text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300';
  }
  return 'border-rose-200/80 bg-rose-50/80 text-rose-800 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300';
}

function getGradeTextColor(letter: BriefLetterGrade): string {
  if (letter === 'A' || letter === 'B') return 'text-emerald-700 dark:text-emerald-300';
  if (letter === 'C') return 'text-amber-700 dark:text-amber-300';
  return 'text-rose-700 dark:text-rose-300';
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
          metaLine: `${sample.channel} · ${sample.analysis.effectiveDomain}`,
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
      { key: 'risky', label: `Needs clarity (${riskyCount})` },
      { key: 'ready', label: `Ready (${readyCount})` },
    );
    return tabs;
  }, [unifiedItems, drafts.length]);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-4 py-10 sm:px-6 md:py-14">
      {/* Zone 1: Calm Split Hero */}
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col justify-center lg:col-span-6">
          <h1
            className="font-display text-3xl font-semibold tracking-tight text-[#172333] sm:text-[46px] dark:text-[#F2F7FC]"
            style={{ textWrap: 'balance', lineHeight: 1.07 }}
          >
            Check a client brief <em className="font-normal italic">before</em> you quote.
          </h1>
          <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
            Paste any client message. See what&apos;s clear, spot vague words, and get short
            questions to confirm the rest.
          </p>

          {/* Primary + Secondary CTA Row */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartNewReview()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D2F45] px-5 py-2.5 text-[13.5px] font-medium text-[#F5F9FD] shadow-xs transition-all hover:bg-[#28405D] active:scale-[0.985] dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] whitespace-nowrap shrink-0"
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9E8] bg-[#F8FBFE]/90 px-4 py-2.5 text-[13.5px] font-medium text-[#24364B] transition-all hover:border-[#9EB5CF] hover:bg-[#E7F0F9] active:scale-[0.985] dark:border-[#344864] dark:bg-[#202E42] dark:text-[#EAF2FB] dark:hover:border-[#536D8F] dark:hover:bg-[#293A52] whitespace-nowrap shrink-0"
            >
              Try live demo
            </button>
          </div>
        </div>

        {/* Right Focal Anchor: Interactive Live Preview */}
        <div className="lg:col-span-6">
          <HeroLiveScanner
            onOpenFullReview={(analysis) => onOpenSampleReview(analysis, { resetSample: true })}
          />
        </div>
      </section>

      {/* Zone 2: Briefs Directory */}
      <section
        aria-label="Briefs directory"
        className="mt-12 border-t border-[#D5E2EE]/75 pt-9 dark:border-[#2A3B52]/80"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold tracking-tight text-[#172333] dark:text-[#F2F7FC]">
            Recent &amp; examples
          </h2>

          {drafts.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClearAll ? (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs dark:border-rose-400/30 dark:bg-rose-500/12">
                  <span className="font-medium text-rose-900 dark:text-rose-200">Clear saved?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClearAll(false);
                    }}
                    className="rounded bg-rose-700 px-2 py-0.5 font-medium text-white hover:bg-rose-800 dark:bg-rose-500 dark:hover:bg-rose-600"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="font-medium text-[#546880] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D5E2EE] bg-[#F8FBFE] px-2.5 py-1 text-xs font-medium text-[#546880] transition-colors hover:border-rose-300 hover:text-rose-700 dark:border-[#324560] dark:bg-[#202E42] dark:text-[#96ACC7] dark:hover:border-rose-400/40 dark:hover:text-rose-300 whitespace-nowrap"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Clear saved
                </button>
              )}
            </div>
          )}
        </div>

        {/* Filter + Search Toolbar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#DFEAF5]/90 p-1 dark:bg-[#243349]"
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
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#172333] dark:text-[#F2F7FC]'
                      : 'text-[#52657D] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-unified-filter"
                      transition={{ type: 'spring', stiffness: 540, damping: 40 }}
                      className="absolute inset-0 rounded-lg bg-[#F8FBFE] shadow-xs dark:bg-[#314460]"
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
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#647992] dark:text-[#8BA2BE]"
              aria-hidden="true"
            />
            <label htmlFor="brief-directory-search" className="sr-only">
              Search briefs
            </label>
            <input
              id="brief-directory-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search briefs…"
              className="w-full rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] py-2 pr-8 pl-8.5 text-xs text-[#172333] placeholder:text-[#73879E] focus:border-[#2B4C73] focus:outline-none dark:border-[#344864] dark:bg-[#202E42] dark:text-[#EEF4FB] dark:placeholder:text-[#7F95B0] dark:focus:border-[#7EA4CE]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#647992] hover:bg-[#DFEAF5] hover:text-[#172333] dark:text-[#8BA2BE] dark:hover:bg-[#314460] dark:hover:text-[#F6FAFF]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Calm List Container */}
        <div
          data-testid="unified-briefs-list"
          className="mt-4 overflow-hidden rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_3px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95"
        >
          {filteredItems.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-[#647992] dark:text-[#8BA2BE]">
              No briefs match &ldquo;{query}&rdquo;. Try clearing your search or switching filters.
            </div>
          ) : (
            <ul className="divide-y divide-[#E2ECF6] dark:divide-[#2A3B52]">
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
                    className="group flex flex-col gap-2.5 px-5 py-3.5 transition-colors hover:bg-[#EDF4FB]/90 sm:flex-row sm:items-center sm:justify-between sm:gap-4 dark:hover:bg-[#26364D]"
                  >
                    <button
                      type="button"
                      onClick={openItem}
                      className="flex min-w-0 flex-1 items-start gap-3.5 text-left"
                    >
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl border font-mono ${getGradeBadgeClasses(item.grade.letter)}`}
                      >
                        <span className="text-xs font-bold leading-none">{item.grade.letter}</span>
                        <span className="mt-0.5 text-[9px] leading-none opacity-80 tabular-nums">
                          {item.grade.score}%
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="truncate text-[13.5px] font-semibold text-[#172333] group-hover:underline decoration-[#95ADC7] underline-offset-2 dark:text-[#F2F7FC]">
                            {item.analysis.title}
                          </span>
                          <span className="text-[11px] font-medium text-[#647992] dark:text-[#8BA2BE]">
                            {item.metaLine}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#52657D] dark:text-[#A4B8D0]">
                          &ldquo;{item.analysis.originalRequest}&rdquo;
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center justify-between gap-3 pl-12 sm:justify-end sm:gap-4 sm:pl-0">
                      <div className="text-left sm:text-right">
                        <p
                          className={`text-xs font-medium whitespace-nowrap ${
                            item.isClear
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : getGradeTextColor(item.grade.letter)
                          }`}
                        >
                          {item.grade.verdict}
                        </p>
                        <p className="text-[11px] text-[#647992] whitespace-nowrap tabular-nums dark:text-[#8BA2BE]">
                          {item.analysis.readiness.confirmedCount}/6 clear · {item.gapSummary}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={openItem}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#445A75] transition-all group-hover:bg-[#1D2F45] group-hover:text-[#F5F9FD] hover:bg-[#1D2F45] hover:text-[#F5F9FD] active:scale-[0.98] dark:text-[#A4B8D0] dark:group-hover:bg-[#E7F0FA] dark:group-hover:text-[#172333] dark:hover:bg-[#E7F0FA] dark:hover:text-[#172333] whitespace-nowrap"
                        >
                          Open
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </button>

                        {item.source === 'saved' && (
                          <button
                            type="button"
                            onClick={() => onDeleteDraft(item.analysis.id)}
                            aria-label={`Delete saved brief ${item.analysis.title}`}
                            className="rounded-lg p-1.5 text-[#647992] transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-[#8BA2BE] dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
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
