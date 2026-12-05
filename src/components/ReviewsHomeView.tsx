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
    return 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-300';
  }
  if (letter === 'C') {
    return 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/12 dark:text-amber-300';
  }
  return 'border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/12 dark:text-red-300';
}

function getGradeTextColor(letter: BriefLetterGrade): string {
  if (letter === 'A' || letter === 'B') return 'text-emerald-700 dark:text-emerald-400';
  if (letter === 'C') return 'text-amber-700 dark:text-amber-400';
  return 'text-red-700 dark:text-red-400';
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
      {/* Zone 1: Split Hero */}
      <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between py-1 lg:col-span-6">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-[#6E7482] dark:text-[#8E96A8]">
              Zero-guesswork brief workbench
            </p>
            <h1
              className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-[#111317] sm:text-[40px] dark:text-[#F3F4F6]"
              style={{ textWrap: 'balance', lineHeight: 1.07 }}
            >
              Check a client brief <em className="font-normal italic">before</em> you quote.
            </h1>
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
              Paste any WhatsApp message or email. BriefReady highlights exact quotes, catches every
              vague word, locks missing details to{' '}
              <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
                To be confirmed
              </strong>
              , and drafts short questions ready to send.
            </p>

            {/* Primary + Secondary CTA Row */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onStartNewReview()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1B2B40] px-4 py-2.5 text-[13px] font-medium text-[#F4F8FD] shadow-xs transition-all hover:bg-[#263B57] active:scale-[0.985] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] whitespace-nowrap shrink-0"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5D6E8] bg-[#F7FAFE] px-3.5 py-2.5 text-[13px] font-medium text-[#142030] transition-all hover:border-[#1E2E45] hover:bg-[#E4EEF8] active:scale-[0.985] dark:border-[#3A5070] dark:bg-[#233146] dark:text-[#F0F5FC] dark:hover:border-[#6B86AA] dark:hover:bg-[#2B3C54] whitespace-nowrap shrink-0"
              >
                Try live demo
              </button>
            </div>
          </div>

          {/* Crisp 3-Metric Proof Ledger */}
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[#D1DFEE] pt-3.5 dark:border-[#2F415B]">
            <div>
              <p className="font-mono text-base font-semibold text-[#111317] tabular-nums sm:text-lg dark:text-[#F3F4F6]">
                100%
              </p>
              <p className="text-[11px] leading-snug text-[#6E7482] dark:text-[#8E96A8]">
                Exact quotes verified
              </p>
            </div>
            <div>
              <p className="font-mono text-base font-semibold text-emerald-700 tabular-nums sm:text-lg dark:text-emerald-400">
                0%
              </p>
              <p className="text-[11px] leading-snug text-[#6E7482] dark:text-[#8E96A8]">
                Invented scope
              </p>
            </div>
            <div>
              <p className="font-mono text-base font-semibold text-[#111317] tabular-nums sm:text-lg dark:text-[#F3F4F6]">
                6/6
              </p>
              <p className="text-[11px] leading-snug text-[#6E7482] dark:text-[#8E96A8]">
                Brief details audited
              </p>
            </div>
          </div>
        </div>

        {/* Right Focal Anchor: Interactive Live X-Ray Workbench */}
        <div className="lg:col-span-6">
          <HeroLiveScanner
            onOpenFullReview={(analysis) => onOpenSampleReview(analysis, { resetSample: true })}
          />
        </div>
      </section>

      {/* Zone 2: Unified Briefs Directory */}
      <section
        aria-label="Briefs directory"
        className="mt-7 border-t border-[#D1DFEE] pt-5 dark:border-[#2F415B]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 className="font-display text-lg font-semibold tracking-tight text-[#111317] dark:text-[#F3F4F6]">
              Briefs &amp; Examples
            </h2>
            <span className="text-xs text-[#6E7482] dark:text-[#8E96A8]">
              Click any brief to inspect problems, solutions, and client questions
            </span>
          </div>

          {drafts.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClearAll ? (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs dark:border-red-500/30 dark:bg-red-500/12">
                  <span className="font-medium text-red-900 dark:text-red-300">Clear saved?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClearAll(false);
                    }}
                    className="rounded bg-red-700 px-2 py-0.5 font-medium text-white hover:bg-red-800 dark:bg-red-500 dark:hover:bg-red-600"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="font-medium text-[#525763] hover:text-[#111317] dark:text-[#A1A7B5] dark:hover:text-[#F3F4F6]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D1DFEE] bg-[#F7FAFE] px-2.5 py-1 text-xs font-medium text-[#525763] transition-colors hover:border-red-300 hover:text-red-700 dark:border-[#344866] dark:bg-[#233146] dark:text-[#A1A7B5] dark:hover:border-red-500/40 dark:hover:text-red-400 whitespace-nowrap"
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
            className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#DCE7F4] p-1 dark:bg-[#2A3A52]"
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
                    active
                      ? 'text-[#142030] dark:text-[#F0F5FC]'
                      : 'text-[#4B5E75] hover:text-[#142030] dark:text-[#9BB0CB] dark:hover:text-[#F8FBFF]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-unified-filter"
                      transition={{ type: 'spring', stiffness: 580, damping: 40 }}
                      className="absolute inset-0 rounded-md bg-[#F7FAFE] shadow-xs dark:bg-[#324663]"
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
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#556982] dark:text-[#9BB0CB]"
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
              className="w-full rounded-lg border border-[#C5D6E8] bg-[#F7FAFE] py-1.5 pr-7 pl-8 text-xs text-[#142030] placeholder:text-[#6D8199] focus:border-[#1E2E45] focus:outline-none dark:border-[#3A5070] dark:bg-[#233146] dark:text-[#F0F5FC] dark:placeholder:text-[#7D93B0] dark:focus:border-[#89A5C7]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[#556982] hover:bg-[#DCE7F4] hover:text-[#142030] dark:text-[#9BB0CB] dark:hover:bg-[#324663] dark:hover:text-[#F8FBFF]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Unified Fluid List Container */}
        <div
          data-testid="unified-briefs-list"
          className="mt-3 overflow-hidden rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] shadow-xs dark:border-[#344866] dark:bg-[#233146]"
        >
          {filteredItems.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-[#6E7482] dark:text-[#8E96A8]">
              No briefs match &ldquo;{query}&rdquo;. Try clearing your search or switching filters.
            </div>
          ) : (
            <ul className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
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
                    className="group flex flex-col gap-2.5 px-4 py-3 transition-colors hover:bg-[#E4EEF8] sm:flex-row sm:items-center sm:justify-between sm:gap-4 dark:hover:bg-[#2B3C54]"
                  >
                    <button
                      type="button"
                      onClick={openItem}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg border font-mono ${getGradeBadgeClasses(item.grade.letter)}`}
                      >
                        <span className="text-xs font-bold leading-none">{item.grade.letter}</span>
                        <span className="mt-0.5 text-[9px] leading-none opacity-80 tabular-nums">
                          {item.grade.score}%
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="truncate text-[13px] font-semibold text-[#142030] group-hover:underline decoration-[#8FA5C2] underline-offset-2 dark:text-[#F0F5FC]">
                            {item.analysis.title}
                          </span>
                          <span className="text-[11px] font-medium text-[#556982] dark:text-[#9BB0CB]">
                            {item.metaLine}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#4B5E75] dark:text-[#A8BDD6]">
                          &ldquo;{item.analysis.originalRequest}&rdquo;
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center justify-between gap-3 pl-12 sm:justify-end sm:gap-4 sm:pl-0">
                      <div className="text-left sm:text-right">
                        <p
                          className={`text-xs font-medium whitespace-nowrap ${
                            item.isClear
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : getGradeTextColor(item.grade.letter)
                          }`}
                        >
                          {item.grade.verdict}
                        </p>
                        <p className="text-[11px] text-[#556982] whitespace-nowrap tabular-nums dark:text-[#9BB0CB]">
                          {item.analysis.readiness.confirmedCount}/6 · {item.gapSummary}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={openItem}
                          className="inline-flex items-center gap-1 rounded-md border border-[#C5D6E8] bg-[#F7FAFE] px-2.5 py-1 text-xs font-medium text-[#142030] transition-all hover:border-[#1B2B40] hover:bg-[#1B2B40] hover:text-[#F4F8FD] active:scale-[0.98] dark:border-[#3A5070] dark:bg-[#2A3A52] dark:text-[#F0F5FC] dark:hover:border-[#EAF2FB] dark:hover:bg-[#EAF2FB] dark:hover:text-[#142030] whitespace-nowrap"
                        >
                          Open
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </button>

                        {item.source === 'saved' && (
                          <button
                            type="button"
                            onClick={() => onDeleteDraft(item.analysis.id)}
                            aria-label={`Delete saved brief ${item.analysis.title}`}
                            className="rounded-md p-1.5 text-[#6E7482] transition-colors hover:bg-red-50 hover:text-red-700 dark:text-[#8E96A8] dark:hover:bg-red-500/15 dark:hover:text-red-400"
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
