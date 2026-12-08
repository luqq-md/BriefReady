import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search, Trash2, X } from 'lucide-react';
import {
  buildPreSeededSampleReviews,
  gradeBrief,
  type BriefLetterGrade,
  type PreSeededSampleReview,
} from '../engine/grader';
import type { BriefAnalysis } from '../engine/types';
import type { ScopeKitConfig } from '../utils/scopeKit';
import { HeroLiveScanner } from './HeroLiveScanner';
import { ModularWorkflowShowcase } from './ModularWorkflowShowcase';

type BriefGradeResult = ReturnType<typeof gradeBrief>;

interface ReviewsHomeViewProps {
  drafts: BriefAnalysis[];
  scopeKit: ScopeKitConfig;
  activeRulesCount: number;
  externalHeroPreset: { text: string; nonce: number } | null;
  onOpenCommandPalette: () => void;
  onOpenBulkCheck: () => void;
  onOpenScopeKit: () => void;
  onOpenApiPlayground: () => void;
  onOpenHowItWorks: () => void;
  onOpenSampleReview: (
    sampleAnalysis: BriefAnalysis,
    options?: { openReplyDrawer?: boolean; resetSample?: boolean; focusAuditId?: string },
  ) => void;
  onOpenDraft: (id: string) => void;
  onDeleteDraft: (id: string) => void;
  onClearAllData: () => void;
  onStartNewReview: (prefillSampleId?: string) => void;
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
    return 'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[var(--status-ok)]';
  }
  if (letter === 'C') {
    return 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn)]';
  }
  return 'border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] text-[var(--status-risk)]';
}

function getGradeTextColor(letter: BriefLetterGrade): string {
  if (letter === 'A' || letter === 'B') return 'text-[var(--status-ok)]';
  if (letter === 'C') return 'text-[var(--status-warn)]';
  return 'text-[var(--status-risk)]';
}

export function ReviewsHomeView({
  drafts,
  scopeKit,
  activeRulesCount,
  externalHeroPreset,
  onOpenCommandPalette,
  onOpenBulkCheck,
  onOpenScopeKit,
  onOpenApiPlayground,
  onOpenHowItWorks,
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
        ? 'All 6 locked'
        : unclearCount > 0
          ? `${openGaps} open · ${unclearCount} vague`
          : `${openGaps} open`;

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
            ? 'All 6 locked'
            : unclearCount > 0
              ? `${openGaps} open · ${unclearCount} vague`
              : `${openGaps} open`,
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
      { key: 'ready', label: `Quote-ready (${readyCount})` },
    );
    return tabs;
  }, [unifiedItems, drafts.length]);

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 md:py-11">
      {/* Zone 1: Asymmetric 5/7 Specification Hero */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col justify-center lg:col-span-5">
          <h1
            className="font-display text-3xl font-bold tracking-[-0.03em] text-[var(--ink-primary)] sm:text-[42px]"
            style={{ textWrap: 'balance', lineHeight: 1.08 }}
          >
            Turn messy client messages into quote-ready briefs.
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            Paste any WhatsApp thread or email. BriefReady separates verbatim facts from vague
            wishes, locks every open gap, and prepares crisp client questions before you price the
            work.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartNewReview()}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4.5 py-2.5 text-[13.5px] font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
            >
              Start a brief review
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-[13.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] whitespace-nowrap shrink-0"
            >
              Inspect sample desk
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-[var(--ink-muted)]">
            <button
              type="button"
              onClick={onOpenHowItWorks}
              className="font-medium transition-colors hover:text-[var(--ink-primary)]"
            >
              How it works
            </button>
            <span aria-hidden="true" className="text-[var(--border-strong)]">
              ·
            </span>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              data-testid="hero-quick-jump-btn"
              className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-[var(--ink-primary)]"
            >
              <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--ink-secondary)]">
                ⌘K
              </kbd>
              <span>Quick switcher</span>
            </button>
          </div>
        </div>

        {/* Right Focal Workbench: Live Scanner + 6-Slot Precision Scope Ruler */}
        <div className="lg:col-span-7">
          <HeroLiveScanner
            scopeKit={scopeKit}
            externalPresetTrigger={externalHeroPreset}
            onOpenFullReview={(analysis, focusAuditId) =>
              onOpenSampleReview(analysis, { resetSample: true, focusAuditId })
            }
          />
        </div>
      </section>

      {/* Zone 2: Studio Workflow Tools Ledger */}
      <ModularWorkflowShowcase
        activeRulesCount={activeRulesCount}
        onOpenBulkCheck={onOpenBulkCheck}
        onOpenScopeKit={onOpenScopeKit}
        onOpenApiPlayground={onOpenApiPlayground}
      />

      {/* Zone 3: Active Briefs Desk Ledger */}
      <section
        id="briefs-directory"
        aria-label="Briefs directory"
        className="mt-11 scroll-mt-20 border-t border-[var(--border-hairline)] pt-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Recent &amp; sample briefs
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              Pick up a saved brief or walk through a sample scoping scenario.
            </p>
          </div>

          {drafts.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClearAll ? (
                <div className="flex items-center gap-2 rounded-lg border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] px-2.5 py-1 text-xs">
                  <span className="font-medium text-[var(--status-risk)]">Clear saved?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClearAll(false);
                    }}
                    className="rounded bg-[var(--status-risk-solid)] px-2 py-0.5 font-semibold text-white"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--status-risk-border)] hover:text-[var(--status-risk)] whitespace-nowrap"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Clear saved
                </button>
              )}
            </div>
          )}
        </div>

        {/* Filter + Search Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] p-0.5"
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
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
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
              placeholder="Filter by title, domain, or quote…"
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pr-14 pl-8.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[var(--ink-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                title="Open quick switcher (Cmd/Ctrl + K)"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded border border-[var(--border-hairline)] bg-[var(--bg-inset)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                ⌘K
              </button>
            )}
          </div>
        </div>

        {/* Single-Elevation Brief Ledger */}
        <div
          data-testid="unified-briefs-list"
          className="mt-4 overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
        >
          {filteredItems.length === 0 ? (
            <div className="px-5 py-10 text-center text-xs text-[var(--ink-muted)]">
              {query.trim()
                ? `No briefs match “${query.trim()}”. Try clearing your search or switching filters.`
                : 'No briefs in this category yet. Switch filters or start a new brief review.'}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-hairline)]">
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
                    className="group flex flex-col gap-2.5 px-5 py-3.5 transition-colors hover:bg-[var(--bg-surface-hover)] sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <button
                      type="button"
                      onClick={openItem}
                      className="flex min-w-0 flex-1 items-start gap-3.5 text-left"
                    >
                      <div
                        className={`mt-0.5 flex h-9 w-10 shrink-0 flex-col items-center justify-center rounded-lg border font-mono ${getGradeBadgeClasses(item.grade.letter)}`}
                      >
                        <span className="text-xs font-bold leading-none">{item.grade.letter}</span>
                        <span className="mt-0.5 text-[9px] leading-none opacity-85 tabular-nums">
                          {item.grade.score}%
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent)]">
                            {item.analysis.title}
                          </span>
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            {item.metaLine}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--ink-secondary)]">
                          &ldquo;{item.analysis.originalRequest}&rdquo;
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center justify-between gap-3 pl-13 sm:justify-end sm:gap-4 sm:pl-0">
                      <div className="text-left sm:text-right">
                        <p
                          className={`text-xs font-medium whitespace-nowrap ${
                            item.isClear
                              ? 'text-[var(--status-ok)]'
                              : getGradeTextColor(item.grade.letter)
                          }`}
                        >
                          {item.grade.verdict}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--ink-muted)] whitespace-nowrap tabular-nums">
                          {item.analysis.readiness.confirmedCount}/6 locked · {item.gapSummary}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={openItem}
                          className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition-colors group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-ink)] hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] whitespace-nowrap"
                        >
                          Open
                          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                        </button>

                        {item.source === 'saved' && (
                          <button
                            type="button"
                            onClick={() => onDeleteDraft(item.analysis.id)}
                            aria-label={`Delete saved brief ${item.analysis.title}`}
                            className="rounded-lg p-1.5 text-[var(--ink-muted)] transition-colors hover:bg-[var(--status-risk-bg)] hover:text-[var(--status-risk)]"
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
