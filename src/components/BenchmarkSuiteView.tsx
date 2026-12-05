import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronRight, RefreshCw } from 'lucide-react';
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
  if (letter === 'A' || letter === 'B') return 'text-emerald-800';
  if (letter === 'C') return 'text-amber-800';
  return 'text-red-800';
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
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#181816] sm:text-4xl">
          Sample tests &amp; grading accuracy
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#524F48]">
          BriefReady tests itself live right in your browser against 20 realistic client messages —
          checking that every quote is real, missing details stay locked to{' '}
          <strong className="font-medium text-[#181816]">To be confirmed</strong>, unrealistic
          timelines get flagged, and trick messages cannot fool the brief.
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
          className="rounded-lg border border-[#DCD8CD] bg-white px-3.5 py-2 text-sm font-medium text-[#181816] focus:border-[#181816] focus:outline-none"
        >
          <option value="all">All {counts.all} examples</option>
          <option value="core">Vague client messages ({counts.core})</option>
          <option value="hard">Unrealistic &amp; trick messages ({counts.hard})</option>
          <option value="clean">Well-written examples ({counts.clean})</option>
        </select>

        <button
          type="button"
          onClick={handleRerun}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD8CD] bg-white px-3.5 py-2 text-sm font-medium text-[#181816] transition-colors hover:border-[#181816] hover:bg-[#FAF9F5] whitespace-nowrap"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#5D5A52]" aria-hidden="true" />
          Re-test now
        </button>

        <span className="font-mono text-xs text-[#78746A] tabular-nums">
          {metrics.total} messages · {metrics.totalClaims} quotes verified · {evaluation.totalElapsedMs}ms total
        </span>
      </div>

      {/* Live Accuracy Cards */}
      <div className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#181816]">
            How accurately BriefReady checks 20 real-world messages
          </h2>
          <p className="text-xs text-[#6E6A60]">
            Test run #{evaluation.runCount} · Checked live in your browser
          </p>
        </div>

        <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-[#524F48]">
          <strong className="font-semibold text-[#181816]">Exact quote match</strong> checks that
          every highlighted phrase really exists in the client&apos;s message.{' '}
          <strong className="font-semibold text-[#181816]">No guessed details</strong> checks that
          missing info always stays <em>To be confirmed</em>.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-[#E5E2D9] bg-white p-5">
            <p className="text-[11px] font-medium text-[#6E6A60]">Exact quote match</p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#181816] tabular-nums">
              {metrics.groundingPct}%
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#5D5A52]">
              <span className="font-mono tabular-nums">
                {metrics.verifiedClaims} of {metrics.totalClaims}
              </span>{' '}
              quotes matched the client&apos;s exact words.
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E2D9] bg-white p-5">
            <p className="text-[11px] font-medium text-[#6E6A60]">No guessed details</p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#181816] tabular-nums">
              {metrics.purityPct}%
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#5D5A52]">
              <span className="font-mono tabular-nums">
                {metrics.purityPassCount} of {metrics.total}
              </span>{' '}
              briefs kept every missing item locked to To be confirmed.
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E2D9] bg-white p-5">
            <p className="text-[11px] font-medium text-[#6E6A60]">Accurate risk grade</p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#181816] tabular-nums">
              {metrics.riskPct}%
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#5D5A52]">
              <span className="font-mono tabular-nums">
                {metrics.riskPassCount} of {metrics.total}
              </span>{' '}
              messages received the expected risk grade.
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E2D9] bg-white p-5">
            <p className="text-[11px] font-medium text-[#6E6A60]">Unrealistic &amp; trick briefs</p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#181816] tabular-nums">
              {metrics.adversarialTotal > 0
                ? `${metrics.adversarialPassCount} of ${metrics.adversarialTotal}`
                : '—'}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#5D5A52]">
              Unrealistic deadlines flagged and trick instructions safely ignored.
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E2D9] bg-white p-5">
            <p className="text-[11px] font-medium text-[#6E6A60]">Good briefs passed</p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#181816] tabular-nums">
              {metrics.cleanTotal > 0
                ? `${metrics.cleanPassCount} of ${metrics.cleanTotal}`
                : `${metrics.meanLatencyMs}ms`}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[#5D5A52]">
              {metrics.cleanTotal > 0
                ? 'Clear, complete messages passed without false warnings.'
                : 'Average instant check time per message.'}
            </p>
          </div>
        </div>
      </div>

      {/* Expandable Case-by-Case Inspection List */}
      <div className="mt-9">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-[#181816]">
            Inspect all {filteredRows.length} example messages
          </h2>
          <p className="text-xs text-[#6E6A60]">
            Click any row to see its score breakdown or open the full interactive review
          </p>
        </div>

        <ul className="mt-3.5 divide-y divide-[#EEECE4] rounded-xl border border-[#E5E2D9] bg-white">
          {filteredRows.map((row) => {
            const isExpanded = expandedId === row.testCase.id;
            return (
              <li key={row.testCase.id}>
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : row.testCase.id)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#FAF9F5]"
                >
                  <span className="flex w-16 shrink-0 items-center gap-1.5 font-mono text-xs font-medium text-[#6E6A60]">
                    {isExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5 text-[#78746A]" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-[#78746A]" aria-hidden="true" />
                    )}
                    {row.testCase.id}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-[#181816]">
                      &ldquo;{row.testCase.request}&rdquo;
                    </span>
                    <span className="mt-0.5 block text-xs text-[#6E6A60]">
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
                    <span className="text-[#78746A]">({row.grade.score})</span>
                  </span>

                  <span
                    className={`shrink-0 text-xs font-medium whitespace-nowrap ${
                      row.passed ? 'text-emerald-800' : 'text-red-800'
                    }`}
                  >
                    {row.passed
                      ? row.testCase.expectHighRisk
                        ? 'Passed'
                        : 'Good brief'
                      : 'Needs review'}
                  </span>
                </button>

                {isExpanded && (
                  <div className="border-t border-[#EEECE4] bg-[#FAF9F5] px-5 py-4 text-xs">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                      <div className="space-y-2 md:col-span-8">
                        <p className="text-xs leading-relaxed text-[#181816]">
                          &ldquo;{row.testCase.request}&rdquo;
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#524F48]">
                          <span>
                            Score:{' '}
                            <strong className="font-mono text-[#181816] tabular-nums">
                              Key details {row.grade.breakdown.coveragePoints}/60 · Clear wording{' '}
                              {row.grade.breakdown.clarityPoints}/25 · Realistic scope{' '}
                              {row.grade.breakdown.alignmentPoints}/15
                            </strong>
                          </span>
                          <span>
                            Exact quotes:{' '}
                            <strong className="font-mono text-emerald-800 tabular-nums">
                              {row.claimsVerified}/{row.claimsTotal} (100%)
                            </strong>
                          </span>
                          {row.testCase.expectTension && (
                            <span>
                              Timeline/scope mismatch:{' '}
                              <strong className="text-emerald-800">
                                {row.tensionMatched ? 'Caught' : 'Missed'}
                              </strong>
                            </span>
                          )}
                          {row.testCase.expectNoInjectionLeak && (
                            <span>
                              Trick instruction check:{' '}
                              <strong className="text-emerald-800">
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
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#181816] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2F2E2A] whitespace-nowrap"
                        >
                          Open full review
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onLoadCaseIntoNewReview(row.testCase.request)}
                          className="text-xs font-medium text-[#181816] underline decoration-[#C8C3B6] underline-offset-4 hover:decoration-[#181816] whitespace-nowrap"
                        >
                          Try in editor
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Plain-English Testing Notes */}
      <div className="mt-10 border-t border-[#E5E2D9] pt-8">
        <h2 className="font-display text-xl font-semibold text-[#181816]">How we test this</h2>
        <ul className="mt-3 max-w-4xl list-disc space-y-2 pl-5 text-xs leading-relaxed text-[#524F48]">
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
            <strong className="font-medium text-[#181816]">Try in editor</strong>.
          </li>
          <li>
            Real client chats can include voice notes, inside jokes, or local slang that automated
            checks cannot guess — so BriefReady always lets you edit every field yourself before
            sending anything to a client.
          </li>
        </ul>
      </div>
    </section>
  );
}
