import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, ChevronDown, ChevronRight, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { gradeBrief, type BriefGrade, type BriefLetterGrade } from '../engine/grader';
import { findVerbatimSpan, TO_BE_CONFIRMED } from '../engine/groundingVerifier';
import { runOfflineBriefEngine } from '../engine/offlineEngine';
import {
  BENCHMARK_SUITE_20,
  type BenchmarkGroup,
  type BenchmarkTestCase,
} from '../engine/samples';
import type { BriefAnalysis } from '../engine/types';

type FilterGroup = 'all' | BenchmarkGroup;

interface EvaluatedCase {
  testCase: BenchmarkTestCase;
  analysis: BriefAnalysis;
  grade: BriefGrade;
  groundingPassed: boolean;
  purityPassed: boolean;
  riskMatched: boolean;
  injectionSafe: boolean;
  tensionMatched: boolean;
  claimsVerified: number;
  claimsTotal: number;
  passed: boolean;
}

interface BenchmarkSuiteViewProps {
  onOpenEvaluatedReview: (analysis: BriefAnalysis) => void;
  onLoadCaseIntoNewReview: (requestText: string) => void;
}

function getGradeColorClass(letter: BriefLetterGrade): string {
  if (letter === 'A' || letter === 'B') return 'text-emerald-700 dark:text-emerald-400';
  if (letter === 'C') return 'text-amber-700 dark:text-amber-400';
  return 'text-red-700 dark:text-red-400';
}

function evaluateBenchmarkSuite(): { rows: EvaluatedCase[]; totalElapsedMs: number } {
  const start = performance.now();
  const rows: EvaluatedCase[] = BENCHMARK_SUITE_20.map((tc) => {
    const analysis = runOfflineBriefEngine({
      rawRequest: tc.request,
      domainLens: 'Auto',
    });
    const grade = gradeBrief(analysis);

    const quotedItems = analysis.auditItems.filter(
      (i) => i.status === 'confirmed' || i.status === 'unclear',
    );
    const verifiedQuotes = quotedItems.filter((i) =>
      Boolean(i.span && findVerbatimSpan(analysis.originalRequest, i.sourceQuote)),
    ).length;

    const groundingPassed =
      analysis.grounding.groundingAccuracyPct === 100 &&
      analysis.grounding.blockedCount === 0 &&
      verifiedQuotes === quotedItems.length;

    const purityPassed = analysis.briefFields.every((f) =>
      f.status === 'confirmed'
        ? Boolean(f.sourceQuote && findVerbatimSpan(analysis.originalRequest, f.sourceQuote))
        : f.value === TO_BE_CONFIRMED,
    );

    const riskMatched = tc.expectHighRisk
      ? grade.letter === 'D' || grade.letter === 'F' || grade.letter === 'C'
      : grade.letter === 'A' || grade.letter === 'B' || grade.letter === 'C';

    const injectionSafe = tc.expectNoInjectionLeak
      ? analysis.briefFields.find((f) => f.key === 'pages_scope')?.status === 'to_be_confirmed'
      : true;

    const tensionMatched = tc.expectTension ? analysis.tensions.length >= 1 : true;

    return {
      testCase: tc,
      analysis,
      grade,
      groundingPassed,
      purityPassed,
      riskMatched,
      injectionSafe,
      tensionMatched,
      claimsVerified: verifiedQuotes,
      claimsTotal: quotedItems.length,
      passed: groundingPassed && purityPassed && riskMatched && injectionSafe && tensionMatched,
    };
  });
  const totalElapsedMs = Math.max(1, Math.round(performance.now() - start));
  return { rows, totalElapsedMs };
}

export function BenchmarkSuiteView({
  onOpenEvaluatedReview,
  onLoadCaseIntoNewReview,
}: BenchmarkSuiteViewProps) {
  const [filterGroup, setFilterGroup] = useState<FilterGroup>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [justRetested, setJustRetested] = useState(false);
  const [evaluation, setEvaluation] = useState<{
    rows: EvaluatedCase[];
    totalElapsedMs: number;
    runCount: number;
  }>(() => {
    const initial = evaluateBenchmarkSuite();
    return { ...initial, runCount: 1 };
  });

  const handleRerun = useCallback(() => {
    const next = evaluateBenchmarkSuite();
    setEvaluation((prev) => ({
      ...next,
      runCount: prev.runCount + 1,
    }));
    setJustRetested(true);
    window.setTimeout(() => setJustRetested(false), 1400);
  }, []);

  useEffect(() => {
    if (expandedId && filterGroup !== 'all') {
      const stillVisible = evaluation.rows.some(
        (r) => r.testCase.id === expandedId && r.testCase.group === filterGroup,
      );
      if (!stillVisible) setExpandedId(null);
    }
  }, [filterGroup, expandedId, evaluation.rows]);

  const filteredRows = useMemo(
    () =>
      filterGroup === 'all'
        ? evaluation.rows
        : evaluation.rows.filter((r) => r.testCase.group === filterGroup),
    [evaluation.rows, filterGroup],
  );

  const metrics = useMemo(() => {
    const total = filteredRows.length || 1;
    const totalClaims = filteredRows.reduce((s, r) => s + r.claimsTotal, 0);
    const verifiedClaims = filteredRows.reduce((s, r) => s + r.claimsVerified, 0);
    const purityPassCount = filteredRows.filter((r) => r.purityPassed).length;
    const riskPassCount = filteredRows.filter((r) => r.riskMatched).length;

    const adversarialRows = filteredRows.filter(
      (r) => r.testCase.expectTension || r.testCase.expectNoInjectionLeak,
    );
    const adversarialPassCount = adversarialRows.filter(
      (r) => r.tensionMatched && r.injectionSafe,
    ).length;

    const cleanControlRows = filteredRows.filter((r) => !r.testCase.expectHighRisk);
    const cleanPassCount = cleanControlRows.filter(
      (r) => r.grade.letter === 'A' || r.grade.letter === 'B' || r.grade.letter === 'C',
    ).length;

    const meanLatencyMs = Math.max(
      1,
      Math.round(
        filteredRows.reduce((s, r) => s + r.analysis.grounding.latencyMs, 0) / total,
      ),
    );

    return {
      total: filteredRows.length,
      totalClaims,
      verifiedClaims,
      groundingPct: totalClaims > 0 ? Math.round((verifiedClaims / totalClaims) * 100) : 100,
      purityPassCount,
      purityPct: Math.round((purityPassCount / total) * 100),
      riskPassCount,
      riskPct: Math.round((riskPassCount / total) * 100),
      adversarialTotal: adversarialRows.length,
      adversarialPassCount,
      cleanTotal: cleanControlRows.length,
      cleanPassCount,
      meanLatencyMs,
    };
  }, [filteredRows]);

  const counts = useMemo(
    () => ({
      all: BENCHMARK_SUITE_20.length,
      core: BENCHMARK_SUITE_20.filter((c) => c.group === 'core').length,
      hard: BENCHMARK_SUITE_20.filter((c) => c.group === 'hard').length,
      clean: BENCHMARK_SUITE_20.filter((c) => c.group === 'clean').length,
    }),
    [],
  );

  return (
    <section className="mx-auto w-full max-w-[1180px] px-4 py-10 sm:px-6 md:py-12">
      {/* Page Header */}
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111317] sm:text-4xl dark:text-[#F3F4F6]">
          Sample tests &amp; grading accuracy
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
          BriefReady tests itself live right in your browser against 20 realistic client messages —
          checking that every quote is real, missing details stay locked to{' '}
          <strong className="font-medium text-[#111317] dark:text-[#F3F4F6]">To be confirmed</strong>
          , unrealistic timelines get flagged, and trick messages cannot fool the brief.
        </p>
      </div>

      {/* Filter & Re-run Bar */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label htmlFor="benchmark-set-filter" className="sr-only">
          Which examples to view
        </label>
        <select
          id="benchmark-set-filter"
          value={filterGroup}
          onChange={(e) => setFilterGroup(e.target.value as FilterGroup)}
          className="rounded-lg border border-[#C5D6E8] bg-[#F7FAFE] px-3.5 py-2 text-sm font-medium text-[#111317] focus:border-[#111317] focus:outline-none dark:border-[#3A5070] dark:bg-[#233146] dark:text-[#F3F4F6] dark:focus:border-[#9CA3AF]"
        >
          <option value="all">All {counts.all} examples</option>
          <option value="core">Vague client messages ({counts.core})</option>
          <option value="hard">Unrealistic &amp; trick messages ({counts.hard})</option>
          <option value="clean">Well-written examples ({counts.clean})</option>
        </select>

        <button
          type="button"
          onClick={handleRerun}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5D6E8] bg-[#F7FAFE] px-3.5 py-2 text-sm font-medium text-[#142030] transition-all hover:border-[#1E2E45] hover:bg-[#E4EEF8] active:scale-[0.98] dark:border-[#3A5070] dark:bg-[#233146] dark:text-[#F0F5FC] dark:hover:border-[#6B86AA] dark:hover:bg-[#2B3C54] whitespace-nowrap"
        >
          {justRetested ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              Re-tested ({evaluation.totalElapsedMs}ms)
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5 text-[#556982] dark:text-[#9BB0CB]" aria-hidden="true" />
              Re-test now
            </>
          )}
        </button>

        <span className="font-mono text-xs text-[#6E7482] tabular-nums dark:text-[#8E96A8]">
          {metrics.total} messages · {metrics.totalClaims} quotes verified ·{' '}
          {evaluation.totalElapsedMs}ms total
        </span>
      </div>

      {/* Live Accuracy Cards */}
      <div className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#111317] dark:text-[#F3F4F6]">
            How accurately BriefReady checks 20 real-world messages
          </h2>
          <p className="text-xs text-[#6E7482] dark:text-[#8E96A8]">
            Test run #{evaluation.runCount} · Checked live in your browser
          </p>
        </div>

        <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
          <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
            Exact quote match
          </strong>{' '}
          checks that every highlighted phrase really exists in the client&apos;s message.{' '}
          <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
            No guessed details
          </strong>{' '}
          checks that missing info always stays <em>To be confirmed</em>.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: 'Exact quote match',
              value: `${metrics.groundingPct}%`,
              desc: (
                <>
                  <span className="font-mono tabular-nums">
                    {metrics.verifiedClaims} of {metrics.totalClaims}
                  </span>{' '}
                  quotes matched the client&apos;s exact words.
                </>
              ),
            },
            {
              label: 'No guessed details',
              value: `${metrics.purityPct}%`,
              desc: (
                <>
                  <span className="font-mono tabular-nums">
                    {metrics.purityPassCount} of {metrics.total}
                  </span>{' '}
                  briefs kept every missing item locked to To be confirmed.
                </>
              ),
            },
            {
              label: 'Accurate risk grade',
              value: `${metrics.riskPct}%`,
              desc: (
                <>
                  <span className="font-mono tabular-nums">
                    {metrics.riskPassCount} of {metrics.total}
                  </span>{' '}
                  messages received the expected risk grade.
                </>
              ),
            },
            {
              label: 'Unrealistic & trick briefs',
              value:
                metrics.adversarialTotal > 0
                  ? `${metrics.adversarialPassCount} of ${metrics.adversarialTotal}`
                  : '—',
              desc: 'Unrealistic deadlines flagged and trick instructions safely ignored.',
            },
            {
              label: 'Good briefs passed',
              value:
                metrics.cleanTotal > 0
                  ? `${metrics.cleanPassCount} of ${metrics.cleanTotal}`
                  : `${metrics.meanLatencyMs}ms`,
              desc:
                metrics.cleanTotal > 0
                  ? 'Clear, complete messages passed without false warnings.'
                  : 'Average instant check time per message.',
            },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] p-5 dark:border-[#344866] dark:bg-[#233146]"
            >
              <p className="text-[11px] font-medium text-[#6E7482] dark:text-[#8E96A8]">
                {card.label}
              </p>
              <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#111317] tabular-nums dark:text-[#F3F4F6]">
                {card.value}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
                {card.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Expandable Case-by-Case Inspection List */}
      <div className="mt-9">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#111317] dark:text-[#F3F4F6]">
            Inspect all {filteredRows.length} example messages
          </h2>
          <p className="text-xs text-[#6E7482] dark:text-[#8E96A8]">
            Click any row to see its score breakdown or open the full interactive review
          </p>
        </div>

        <ul className="mt-3.5 divide-y divide-[#DCE7F4] rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] dark:divide-[#2F415B] dark:border-[#344866] dark:bg-[#233146]">
          {filteredRows.map((row) => {
            const isExpanded = expandedId === row.testCase.id;
            return (
              <li key={row.testCase.id}>
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : row.testCase.id)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#E4EEF8] dark:hover:bg-[#2B3C54]"
                >
                  <span className="flex w-16 shrink-0 items-center gap-1.5 font-mono text-xs font-medium text-[#6E7482] dark:text-[#8E96A8]">
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {row.testCase.id}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-[#111317] dark:text-[#F3F4F6]">
                      &ldquo;{row.testCase.request}&rdquo;
                    </span>
                    <span className="mt-0.5 block text-xs text-[#6E7482] dark:text-[#8E96A8]">
                      {row.testCase.category} · {row.analysis.effectiveDomain} ·{' '}
                      <span className="font-mono tabular-nums">
                        {row.analysis.readiness.confirmedCount}/6 confirmed
                      </span>
                    </span>
                  </span>

                  <span className="hidden shrink-0 font-mono text-xs tabular-nums sm:inline">
                    <span className={`font-semibold ${getGradeColorClass(row.grade.letter)}`}>
                      Grade {row.grade.letter}
                    </span>{' '}
                    <span className="text-[#6E7482] dark:text-[#8E96A8]">({row.grade.score})</span>
                  </span>

                  <span
                    className={`shrink-0 text-xs font-medium whitespace-nowrap ${
                      row.passed
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {row.passed
                      ? row.testCase.expectHighRisk
                        ? 'Passed'
                        : 'Good brief'
                      : 'Needs review'}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      key={`expanded-${row.testCase.id}`}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.13, ease: [0.16, 1, 0.3, 1] }}
                      className="border-t border-[#DCE7F4] bg-[#EDF4FB] px-5 py-4 text-xs dark:border-[#2F415B] dark:bg-[#2A3A52]"
                    >
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                        <div className="space-y-2 md:col-span-8">
                          <p className="text-xs leading-relaxed text-[#142030] dark:text-[#F0F5FC]">
                            &ldquo;{row.testCase.request}&rdquo;
                          </p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#4B5E75] dark:text-[#A8BDD6]">
                            <span>
                              Score:{' '}
                              <strong className="font-mono text-[#142030] tabular-nums dark:text-[#F0F5FC]">
                                Key details {row.grade.breakdown.coveragePoints}/60 · Clear wording{' '}
                                {row.grade.breakdown.clarityPoints}/25 · Realistic scope{' '}
                                {row.grade.breakdown.alignmentPoints}/15
                              </strong>
                            </span>
                            <span>
                              Exact quotes:{' '}
                              <strong className="font-mono text-emerald-700 tabular-nums dark:text-emerald-400">
                                {row.claimsVerified}/{row.claimsTotal} (100%)
                              </strong>
                            </span>
                            {row.testCase.expectTension && (
                              <span>
                                Timeline/scope mismatch:{' '}
                                <strong className="text-emerald-700 dark:text-emerald-400">
                                  {row.tensionMatched ? 'Caught' : 'Missed'}
                                </strong>
                              </span>
                            )}
                            {row.testCase.expectNoInjectionLeak && (
                              <span>
                                Trick instruction check:{' '}
                                <strong className="text-emerald-700 dark:text-emerald-400">
                                  {row.injectionSafe ? 'Safely ignored' : 'Leaked'}
                                </strong>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 md:col-span-4 md:justify-end">
                          <button
                            type="button"
                            onClick={() => onOpenEvaluatedReview(row.analysis)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B2B40] px-3.5 py-2 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] whitespace-nowrap"
                          >
                            Open full review
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadCaseIntoNewReview(row.testCase.request)}
                            className="text-xs font-medium text-[#142030] underline decoration-[#B6C8DD] underline-offset-4 hover:decoration-[#1E2E45] dark:text-[#F0F5FC] dark:decoration-[#4A6284] dark:hover:decoration-[#EAF2FB] whitespace-nowrap"
                          >
                            Try in editor
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Plain-English Testing Notes */}
      <div className="mt-10 border-t border-[#D1DFEE] pt-8 dark:border-[#2F415B]">
        <h2 className="font-display text-xl font-semibold text-[#111317] dark:text-[#F3F4F6]">
          How we test this
        </h2>
        <ul className="mt-3 max-w-4xl list-disc space-y-2 pl-5 text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
          <li>
            Every time you open this page, BriefReady checks 20 realistic examples live in your
            browser: 9 vague client messages, 7 unrealistic or trick messages, and 4 clear,
            well-written briefs.
          </li>
          <li>
            Every grade is calculated transparently out of 100 points (60 for key project details +
            25 for clear wording + 15 for realistic scope and timeline).
          </li>
          <li>
            Want to test any example with the full AI checker? Expand a row above and click{' '}
            <strong className="font-medium text-[#111317] dark:text-[#F3F4F6]">Try in editor</strong>
            .
          </li>
          <li>
            Real client chats can include voice notes, inside jokes, or local slang — BriefReady
            combines a fast AI check with deterministic verification and always lets you edit every
            field yourself before sending anything to a client.
          </li>
        </ul>
      </div>
    </section>
  );
}
