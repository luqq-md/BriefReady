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
  if (letter === 'A' || letter === 'B') return 'text-emerald-700 dark:text-emerald-300';
  if (letter === 'C') return 'text-amber-700 dark:text-amber-300';
  return 'text-rose-700 dark:text-rose-300';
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
    <section className="mx-auto w-full max-w-[1120px] px-4 py-8 sm:px-6 md:py-11">
      {/* Page Header */}
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#172333] sm:text-4xl dark:text-[#F2F7FC]">
          Tested examples
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
          20 realistic client messages checked live in your browser for exact quotes, locked{' '}
          <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">To be confirmed</strong>{' '}
          gaps, and unrealistic deadlines.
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
          className="rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] px-3.5 py-2 text-sm font-medium text-[#172333] focus:border-[#4D698B] focus:outline-none dark:border-[#344864] dark:bg-[#1E2B3E] dark:text-[#F2F7FC] dark:focus:border-[#7B97BA]"
        >
          <option value="all">All {counts.all} examples</option>
          <option value="core">Vague messages ({counts.core})</option>
          <option value="hard">Unrealistic &amp; tricky ({counts.hard})</option>
          <option value="clean">Clear briefs ({counts.clean})</option>
        </select>

        <button
          type="button"
          onClick={handleRerun}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] px-3.5 py-2 text-sm font-medium text-[#172333] transition-all hover:border-[#8BA3BE] hover:bg-[#EDF4FB] active:scale-[0.98] dark:border-[#344864] dark:bg-[#1E2B3E] dark:text-[#F2F7FC] dark:hover:border-[#536D90] dark:hover:bg-[#26364D] whitespace-nowrap"
        >
          {justRetested ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
              Re-tested ({evaluation.totalElapsedMs}ms)
            </>
          ) : (
            <>
              <RefreshCw className="h-3.5 w-3.5 text-[#647992] dark:text-[#8BA2BE]" aria-hidden="true" />
              Re-test now
            </>
          )}
        </button>

        <span className="font-mono text-xs text-[#647992] tabular-nums dark:text-[#8BA2BE]">
          {metrics.total} messages · {metrics.totalClaims} quotes verified ·{' '}
          {evaluation.totalElapsedMs}ms
        </span>
      </div>

      {/* Live Accuracy Cards */}
      <div className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#172333] dark:text-[#F2F7FC]">
            Live results
          </h2>
          <p className="font-mono text-xs text-[#647992] tabular-nums dark:text-[#8BA2BE]">
            Run #{evaluation.runCount} · {evaluation.totalElapsedMs}ms
          </p>
        </div>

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
                  quotes matched exact client words.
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
                  kept every missing item locked.
                </>
              ),
            },
            {
              label: 'Accurate grade',
              value: `${metrics.riskPct}%`,
              desc: (
                <>
                  <span className="font-mono tabular-nums">
                    {metrics.riskPassCount} of {metrics.total}
                  </span>{' '}
                  scored in the expected range.
                </>
              ),
            },
            {
              label: 'Tricky briefs caught',
              value:
                metrics.adversarialTotal > 0
                  ? `${metrics.adversarialPassCount} of ${metrics.adversarialTotal}`
                  : '—',
              desc: 'Unrealistic deadlines caught and trick instructions ignored.',
            },
            {
              label: 'Clear briefs passed',
              value:
                metrics.cleanTotal > 0
                  ? `${metrics.cleanPassCount} of ${metrics.cleanTotal}`
                  : `${metrics.meanLatencyMs}ms`,
              desc:
                metrics.cleanTotal > 0
                  ? 'Clear messages passed without false alarms.'
                  : 'Average check time per message.',
            },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 p-4 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95"
            >
              <p className="text-[11px] font-medium text-[#647992] dark:text-[#8BA2BE]">
                {card.label}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-[#172333] tabular-nums dark:text-[#F2F7FC]">
                {card.value}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
                {card.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Expandable Case-by-Case Inspection List */}
      <div className="mt-10">
        <h2 className="font-display text-xl font-semibold text-[#172333] dark:text-[#F2F7FC]">
          All {filteredRows.length} messages
        </h2>

        <ul className="mt-3.5 divide-y divide-[#E2ECF6] overflow-hidden rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:divide-[#2A3B52] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
          {filteredRows.map((row) => {
            const isExpanded = expandedId === row.testCase.id;
            return (
              <li key={row.testCase.id}>
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : row.testCase.id)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#F1F6FC] dark:hover:bg-[#24344B]"
                >
                  <span className="flex w-14 shrink-0 items-center gap-1.5 font-mono text-xs font-medium text-[#647992] dark:text-[#8BA2BE]">
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {row.testCase.id}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-[#172333] dark:text-[#F2F7FC]">
                      &ldquo;{row.testCase.request}&rdquo;
                    </span>
                    <span className="mt-0.5 block text-xs text-[#647992] dark:text-[#8BA2BE]">
                      {row.testCase.category} · {row.analysis.effectiveDomain} ·{' '}
                      <span className="font-mono tabular-nums">
                        {row.analysis.readiness.confirmedCount}/6 clear
                      </span>
                    </span>
                  </span>

                  <span className="hidden shrink-0 font-mono text-xs tabular-nums sm:inline">
                    <span className={`font-semibold ${getGradeColorClass(row.grade.letter)}`}>
                      Grade {row.grade.letter}
                    </span>{' '}
                    <span className="text-[#647992] dark:text-[#8BA2BE]">({row.grade.score}%)</span>
                  </span>

                  <span
                    className={`shrink-0 text-xs font-medium whitespace-nowrap ${
                      row.passed
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {row.passed
                      ? row.testCase.expectHighRisk
                        ? 'Passed'
                        : 'Clear brief'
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
                      transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                      className="border-t border-[#E2ECF6] bg-[#F1F6FC]/85 px-5 py-4 text-xs dark:border-[#2A3B52] dark:bg-[#192434]/85"
                    >
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                        <div className="space-y-2 md:col-span-8">
                          <p className="text-xs leading-relaxed text-[#172333] dark:text-[#F2F7FC]">
                            &ldquo;{row.testCase.request}&rdquo;
                          </p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#52657D] dark:text-[#A4B8D0]">
                            <span>
                              Readiness:{' '}
                              <strong className="font-mono text-[#172333] tabular-nums dark:text-[#F2F7FC]">
                                {row.grade.score}%
                              </strong>{' '}
                              ({row.analysis.readiness.confirmedCount}/6 clear)
                            </span>
                            <span>
                              Exact quotes:{' '}
                              <strong className="font-mono text-emerald-700 tabular-nums dark:text-emerald-300">
                                {row.claimsVerified}/{row.claimsTotal}
                              </strong>
                            </span>
                            {row.testCase.expectTension && (
                              <span>
                                Scope clash:{' '}
                                <strong className="text-emerald-700 dark:text-emerald-300">
                                  {row.tensionMatched ? 'Caught' : 'Missed'}
                                </strong>
                              </span>
                            )}
                            {row.testCase.expectNoInjectionLeak && (
                              <span>
                                Trick prompt:{' '}
                                <strong className="text-emerald-700 dark:text-emerald-300">
                                  {row.injectionSafe ? 'Ignored safely' : 'Leaked'}
                                </strong>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 md:col-span-4 md:justify-end">
                          <button
                            type="button"
                            onClick={() => onOpenEvaluatedReview(row.analysis)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D2F45] px-3.5 py-2 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] whitespace-nowrap"
                          >
                            Open review
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadCaseIntoNewReview(row.testCase.request)}
                            className="text-xs font-medium text-[#172333] underline decoration-[#CBD9E8] underline-offset-4 hover:decoration-[#172333] dark:text-[#F2F7FC] dark:decoration-[#4A6284] dark:hover:decoration-[#F2F7FC] whitespace-nowrap"
                          >
                            Edit message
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
      <div className="mt-10 border-t border-[#D5E2EE]/80 pt-8 dark:border-[#2A3B52]">
        <h2 className="font-display text-xl font-semibold text-[#172333] dark:text-[#F2F7FC]">
          How these tests run
        </h2>
        <ul className="mt-3 max-w-3xl list-disc space-y-2 pl-5 text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
          <li>
            All 20 examples run live in your browser: 9 vague messages, 7 unrealistic or tricky
            messages, and 4 clear briefs.
          </li>
          <li>
            Every grade is scored out of 100 based on clear details, plain wording, and realistic
            scope.
          </li>
          <li>
            Expand any row above and click{' '}
            <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">Edit message</strong>{' '}
            to test it with the full AI checker.
          </li>
        </ul>
      </div>
    </section>
  );
}
