import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  buildProblemSolutionModules,
  type ProblemSolutionCard,
} from '../engine/problemSolutions';
import type { AuditItem, BriefAnalysis, BriefDimensionKey } from '../engine/types';
import { copyToClipboard } from '../utils/storage';

export type AuditFilter = 'all' | 'problems' | 'confirmed';

interface AuditTabProps {
  analysis: BriefAnalysis;
  filter: AuditFilter;
  onFilterChange: (filter: AuditFilter) => void;
  activeAuditId: string | null;
  onSelectAuditItem: (item: AuditItem) => void;
  onQuickConfirmDimension: (
    key: BriefDimensionKey,
    value: string,
    questionAsked?: string,
  ) => void;
  onResolveVagueItem: (
    auditItemId: string,
    clarification: string,
    questionAsked?: string,
  ) => void;
  onResolveTension: (
    tensionId: string,
    dimensionKey: BriefDimensionKey | undefined,
    resolution: string,
    questionAsked?: string,
  ) => void;
  onResolveInBrief: (dimensionKey?: BriefDimensionKey) => void;
}

function formatCleanProblemTitle(card: ProblemSolutionCard): string {
  const { auditItem } = card;
  if (card.kind === 'vague') {
    return auditItem.category || 'Unclear term';
  }
  return auditItem.category || auditItem.title.replace(/\s+is missing$/i, '');
}

function formatCleanDetail(card: ProblemSolutionCard): string {
  const detail = card.auditItem.detail.trim();
  const cat = card.auditItem.category.trim();
  if (cat && detail.toLowerCase().startsWith(cat.toLowerCase())) {
    const rest = detail.slice(cat.length).replace(/^[\s—–:-]+/, '');
    if (rest.length > 0) {
      return rest.charAt(0).toUpperCase() + rest.slice(1);
    }
  }
  return detail;
}

export function AuditTab({
  analysis,
  filter,
  onFilterChange,
  activeAuditId,
  onSelectAuditItem,
  onQuickConfirmDimension,
  onResolveVagueItem,
  onResolveTension,
  onResolveInBrief,
}: AuditTabProps) {
  const modules = useMemo(() => buildProblemSolutionModules(analysis), [analysis]);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [solvingCardId, setSolvingCardId] = useState<string | null>(null);
  const [solveDraft, setSolveDraft] = useState('');
  const [solvingClashId, setSolvingClashId] = useState<string | null>(null);
  const [clashDraft, setClashDraft] = useState('');
  const [editingConfirmedId, setEditingConfirmedId] = useState<string | null>(null);
  const [confirmedEditDraft, setConfirmedEditDraft] = useState('');

  useEffect(() => {
    setSolvingCardId(null);
    setSolveDraft('');
    setSolvingClashId(null);
    setClashDraft('');
    setCopiedId(null);
    setEditingConfirmedId(null);
    setConfirmedEditDraft('');
  }, [analysis.id]);

  const handleCopyQuestion = async (id: string, question: string) => {
    const ok = await copyToClipboard(question);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    }
  };

  const commitInlineSolve = (card: ProblemSolutionCard) => {
    const trimmed = solveDraft.trim();
    if (!trimmed) return;
    if (card.kind === 'vague') {
      onResolveVagueItem(card.auditItem.id, trimmed, card.solutionQuestion);
    } else if (card.auditItem.dimensionKey) {
      onQuickConfirmDimension(card.auditItem.dimensionKey, trimmed, card.solutionQuestion);
    }
    setSolvingCardId(null);
    setSolveDraft('');
  };

  const commitConfirmedEdit = (item: AuditItem) => {
    const trimmed = confirmedEditDraft.trim();
    if (!trimmed) return;
    if (item.dimensionKey) {
      onQuickConfirmDimension(item.dimensionKey, trimmed, item.questionAsked);
    } else {
      onResolveVagueItem(item.id, trimmed, item.questionAsked);
    }
    setEditingConfirmedId(null);
    setConfirmedEditDraft('');
  };

  const showProblems = filter === 'all' || filter === 'problems';
  const showConfirmed = filter === 'all' || filter === 'confirmed';

  const filterLinks: Array<{ key: AuditFilter; label: string; count: number }> = [
    {
      key: 'all',
      label: 'All',
      count: modules.totalOpenProblems + modules.confirmedItems.length,
    },
    {
      key: 'problems',
      label: 'Open',
      count: modules.totalOpenProblems,
    },
    {
      key: 'confirmed',
      label: 'Solved & confirmed',
      count: modules.confirmedItems.length,
    },
  ];

  const renderProblemRow = (card: ProblemSolutionCard) => {
    const { auditItem } = card;
    const isSelected = activeAuditId === auditItem.id;
    const isSolving = solvingCardId === card.id;
    const cleanTitle = formatCleanProblemTitle(card);
    const cleanDetail = formatCleanDetail(card);
    const canSolve = card.kind === 'vague' || Boolean(card.canInlineSolve && auditItem.dimensionKey);

    return (
      <article
        key={card.id}
        id={`audit-card-${auditItem.id}`}
        data-testid={`audit-item-${auditItem.status}`}
        className={`px-4 py-3.5 transition-colors ${
          isSelected
            ? 'bg-[#E4EEF8] dark:bg-[#2B3C54] highlight-flash'
            : 'hover:bg-[#EEF4FB] dark:hover:bg-[#283850]'
        }`}
      >
        {/* Top Row: Clean, Non-Repetitive Problem Header */}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {auditItem.sourceQuote && auditItem.span && (
              <button
                type="button"
                onClick={() => onSelectAuditItem(auditItem)}
                className="rounded border border-amber-300/90 bg-amber-50 px-1.5 py-0.5 font-mono text-xs font-medium text-amber-950 transition-colors hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
              >
                &ldquo;{auditItem.sourceQuote}&rdquo;
              </button>
            )}
            <h4 className="text-[13px] font-semibold text-[#142030] dark:text-[#F0F5FC]">
              {cleanTitle}
            </h4>
          </div>

          {card.kind === 'missing' ? (
            <span className="font-mono text-[11px] text-[#556982] dark:text-[#9BB0CB]">
              To be confirmed · +12% when solved
            </span>
          ) : (
            <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300">
              Clarifying boosts %
            </span>
          )}
        </div>

        <p className="mt-1 text-xs leading-relaxed text-[#4B5E75] dark:text-[#A8BDD6]">
          {cleanDetail}
        </p>

        {/* Bottom Row: Paired Copy-Ready Question + Direct Inline Fix */}
        <div className="mt-2.5 flex flex-col gap-2 rounded-lg bg-[#E4EEF8] px-3 py-2.5 dark:bg-[#2A3A52] sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs leading-relaxed text-[#142030] dark:text-[#EAF2FB]">
              <span className="mr-1.5 text-[11px] font-medium text-[#556982] dark:text-[#9BB0CB]">
                Ask client
              </span>
              <span className="font-medium">&ldquo;{card.solutionQuestion}&rdquo;</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleCopyQuestion(card.id, card.solutionQuestion)}
              className="inline-flex items-center gap-1 rounded-md border border-[#C5D6E8] bg-[#F7FAFE] px-2.5 py-1 text-[11px] font-medium text-[#34475E] transition-all hover:border-[#1E2E45] hover:text-[#142030] active:scale-[0.98] whitespace-nowrap dark:border-[#3E5576] dark:bg-[#233146] dark:text-[#DCE7F5] dark:hover:border-[#6B86AA] dark:hover:text-[#F8FBFF]"
            >
              {copiedId === card.id ? (
                <>
                  <ClipboardCheck
                    className="h-3 w-3 text-emerald-700 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#556982] dark:text-[#9BB0CB]" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>

            {canSolve && !isSolving && (
              <button
                type="button"
                onClick={() => {
                  setSolvingCardId(card.id);
                  setSolveDraft('');
                }}
                className="inline-flex items-center gap-1 rounded-md bg-[#1B2B40] px-2.5 py-1 text-[11px] font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] whitespace-nowrap dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
              >
                Solve now
              </button>
            )}
          </div>
        </div>

        {/* Inline Solve Now Input */}
        <AnimatePresence>
          {isSolving && (
            <motion.form
              key={`inline-solve-form-${card.id}`}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={(e) => {
                e.preventDefault();
                commitInlineSolve(card);
              }}
              className="mt-2.5 space-y-1.5 rounded-lg border border-[#C5D6E8] bg-[#EEF4FB] p-2.5 dark:border-[#3A5070] dark:bg-[#1E2B3E]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[#34475E] dark:text-[#C8D7E9]">
                  Record client&apos;s answer to update brief
                </span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">
                  Raises readiness %
                </span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <label htmlFor={`inline-solve-${card.id}`} className="sr-only">
                  {card.kind === 'vague'
                    ? `Clarify ${auditItem.sourceQuote ?? auditItem.category}`
                    : `Confirm ${auditItem.category}`}
                </label>
                <input
                  id={`inline-solve-${card.id}`}
                  type="text"
                  value={solveDraft}
                  onChange={(e) => setSolveDraft(e.target.value)}
                  placeholder={
                    card.kind === 'vague'
                      ? `Define “${auditItem.sourceQuote ?? 'this term'}” concretely (e.g., loads < 1.5s, launch May 20)…`
                      : `Type confirmed ${auditItem.category.toLowerCase()}…`
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setSolvingCardId(null);
                      setSolveDraft('');
                    }
                  }}
                  autoFocus
                  className="min-w-0 flex-1 rounded-md border border-[#1E2E45] bg-[#F8FBFF] px-2.5 py-1.5 text-xs text-[#142030] placeholder:text-[#6D8199] focus:outline-none dark:border-[#89A5C7] dark:bg-[#182435] dark:text-[#F0F5FC] dark:placeholder:text-[#7D93B0]"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="submit"
                    disabled={!solveDraft.trim()}
                    className="inline-flex items-center gap-1 rounded-md bg-[#1B2B40] px-3 py-1.5 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] disabled:opacity-40 whitespace-nowrap dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Confirm &amp; update
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSolvingCardId(null);
                      setSolveDraft('');
                    }}
                    className="rounded-md border border-[#C5D6E8] bg-[#F7FAFE] px-2.5 py-1.5 text-xs font-medium text-[#4B5E75] transition-colors hover:bg-[#E4EEF8] dark:border-[#3E5576] dark:bg-[#233146] dark:text-[#A8BDD6] dark:hover:bg-[#2F415C]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </article>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Quiet Inline Filter Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div
          className="flex items-center gap-4"
          role="group"
          aria-label="Filter problems and confirmed facts"
        >
          {filterLinks.map((btn) => {
            const active = filter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => onFilterChange(btn.key)}
                className={`transition-colors whitespace-nowrap ${
                  active
                    ? 'font-semibold text-[#142030] dark:text-[#F8FBFF]'
                    : 'font-normal text-[#556982] hover:text-[#142030] dark:text-[#9BB0CB] dark:hover:text-[#F8FBFF]'
                }`}
              >
                {btn.label}{' '}
                <span className="font-mono text-[11px] opacity-75 tabular-nums">{btn.count}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#556982] dark:text-[#9BB0CB]">
          Click any quote to highlight it on the left
        </p>
      </div>

      {/* Zero Open Problems Banner */}
      {showProblems && modules.totalOpenProblems === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 dark:border-emerald-800/60 dark:bg-emerald-950/40">
          <div className="flex items-start gap-2">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-[13px] font-semibold text-emerald-950 dark:text-emerald-100">
                All essential details are clear
              </p>
              <p className="mt-0.5 text-xs text-emerald-900 dark:text-emerald-200/85">
                Ready to quote or export a Client Sign-Off Sheet.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onResolveInBrief()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B2B40] px-3 py-1.5 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] whitespace-nowrap shrink-0 dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
          >
            Open Brief &amp; Sign-Off
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* MODULE 1: Scope & Timeline Clashes */}
      {showProblems && modules.clashes.length > 0 && (
        <section
          aria-label="Scope and timeline clashes"
          data-testid="module-clashes"
          className="overflow-hidden rounded-xl border border-amber-300/90 bg-[#F7FAFE] shadow-[0_1px_3px_rgba(17,19,23,0.04)] dark:border-amber-500/40 dark:bg-[#233146]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50/75 px-4 py-2.5 dark:border-amber-500/30 dark:bg-amber-500/12">
            <div className="flex items-center gap-1.5">
              <AlertTriangle
                className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold text-amber-950 dark:text-amber-200">
                Scope &amp; Timeline Clashes
              </h3>
            </div>
            <span className="font-mono text-[11px] font-medium text-amber-900 dark:text-amber-300 tabular-nums">
              {modules.clashes.length === 1
                ? '1 critical · +15% when aligned'
                : `${modules.clashes.length} critical · Align all to restore +15%`}
            </span>
          </div>

          <div className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
            {modules.clashes.map((clash) => {
              const isSolvingClash = solvingClashId === clash.id;
              return (
                <div key={clash.id} className="px-4 py-3.5">
                  <h4 className="text-[13px] font-semibold text-[#142030] dark:text-[#F0F5FC]">
                    {clash.tension.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#4B5E75] dark:text-[#A8BDD6]">
                    {clash.tension.detail}
                  </p>

                  <div className="mt-2.5 flex flex-col gap-2 rounded-lg bg-[#E4EEF8] px-3 py-2.5 dark:bg-[#2A3A52] sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#142030] dark:text-[#EAF2FB]">
                      <span className="mr-1.5 text-[11px] font-medium text-[#556982] dark:text-[#9BB0CB]">
                        Ask client
                      </span>
                      <span className="font-medium">&ldquo;{clash.solutionQuestion}&rdquo;</span>
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyQuestion(clash.id, clash.solutionQuestion)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#C5D6E8] bg-[#F7FAFE] px-2.5 py-1 text-[11px] font-medium text-[#34475E] transition-all hover:border-[#1E2E45] hover:text-[#142030] active:scale-[0.98] whitespace-nowrap dark:border-[#3E5576] dark:bg-[#233146] dark:text-[#DCE7F5] dark:hover:border-[#6B86AA] dark:hover:text-[#F8FBFF]"
                      >
                        {copiedId === clash.id ? (
                          <>
                            <ClipboardCheck
                              className="h-3 w-3 text-emerald-700 dark:text-emerald-400"
                              aria-hidden="true"
                            />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy
                              className="h-3 w-3 text-[#556982] dark:text-[#9BB0CB]"
                              aria-hidden="true"
                            />
                            Copy
                          </>
                        )}
                      </button>
                      {!isSolvingClash && (
                        <button
                          type="button"
                          onClick={() => {
                            setSolvingClashId(clash.id);
                            setClashDraft('');
                          }}
                          className="rounded-md bg-[#1B2B40] px-2.5 py-1 text-[11px] font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] whitespace-nowrap dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
                        >
                          Solve clash
                        </button>
                      )}
                    </div>
                  </div>

                  <AnimatePresence>
                    {isSolvingClash && (
                      <motion.form
                        key={`clash-solve-form-${clash.id}`}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!clashDraft.trim()) return;
                          onResolveTension(
                            clash.tension.id,
                            clash.dimensionKey,
                            clashDraft.trim(),
                            clash.solutionQuestion,
                          );
                          setSolvingClashId(null);
                          setClashDraft('');
                        }}
                        className="mt-2.5 space-y-1.5 rounded-lg border border-[#C5D6E8] bg-[#EEF4FB] p-2.5 dark:border-[#3A5070] dark:bg-[#1E2B3E]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-[#34475E] dark:text-[#C8D7E9]">
                            Record agreed realistic timeline or phased MVP scope
                          </span>
                          <span className="font-mono text-emerald-700 dark:text-emerald-400">
                            Restores 15/15 Scope
                          </span>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <label htmlFor={`clash-solve-${clash.id}`} className="sr-only">
                            Resolve {clash.tension.title}
                          </label>
                          <input
                            id={`clash-solve-${clash.id}`}
                            type="text"
                            value={clashDraft}
                            onChange={(e) => setClashDraft(e.target.value)}
                            placeholder="e.g., Phase 1 MVP (login + dashboard) in 3 weeks, billing in Phase 2…"
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setSolvingClashId(null);
                                setClashDraft('');
                              }
                            }}
                            autoFocus
                            className="min-w-0 flex-1 rounded-md border border-[#1E2E45] bg-[#F8FBFF] px-2.5 py-1.5 text-xs text-[#142030] placeholder:text-[#6D8199] focus:outline-none dark:border-[#89A5C7] dark:bg-[#182435] dark:text-[#F0F5FC] dark:placeholder:text-[#7D93B0]"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="submit"
                              disabled={!clashDraft.trim()}
                              className="inline-flex items-center gap-1 rounded-md bg-[#1B2B40] px-3 py-1.5 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] disabled:opacity-40 whitespace-nowrap dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Align &amp; update
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSolvingClashId(null);
                                setClashDraft('');
                              }}
                              className="rounded-md border border-[#C5D6E8] bg-[#F7FAFE] px-2.5 py-1.5 text-xs font-medium text-[#4B5E75] transition-colors hover:bg-[#E4EEF8] dark:border-[#3E5576] dark:bg-[#233146] dark:text-[#A8BDD6] dark:hover:bg-[#2F415C]"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* MODULE 2: Vague Words to Clarify */}
      {showProblems && modules.vagueProblems.length > 0 && (
        <section
          aria-label="Vague wording problems and solutions"
          data-testid="module-vague"
          className="overflow-hidden rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] shadow-[0_1px_3px_rgba(17,19,23,0.04)] dark:border-[#344866] dark:bg-[#233146]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-2.5 dark:border-[#2F415B]">
            <h3 className="text-xs font-semibold text-[#142030] dark:text-[#F0F5FC]">
              Vague words to clarify
            </h3>
            <span className="font-mono text-[11px] font-medium text-amber-700 dark:text-amber-300 tabular-nums">
              {modules.vagueProblems.length}{' '}
              {modules.vagueProblems.length === 1 ? 'term' : 'terms'}
            </span>
          </div>
          <div className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
            {modules.vagueProblems.map(renderProblemRow)}
          </div>
        </section>
      )}

      {/* MODULE 3: Missing Details to Confirm */}
      {showProblems && modules.missingProblems.length > 0 && (
        <section
          aria-label="Missing detail problems and solutions"
          data-testid="module-missing"
          className="overflow-hidden rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] shadow-[0_1px_3px_rgba(17,19,23,0.04)] dark:border-[#344866] dark:bg-[#233146]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-2.5 dark:border-[#2F415B]">
            <h3 className="text-xs font-semibold text-[#142030] dark:text-[#F0F5FC]">
              Missing details to confirm
            </h3>
            <span className="font-mono text-[11px] font-medium text-red-700 dark:text-red-400 tabular-nums">
              {modules.missingProblems.length} open
            </span>
          </div>
          <div className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
            {modules.missingProblems.map(renderProblemRow)}
          </div>
        </section>
      )}

      {/* MODULE 4: Solved & Confirmed */}
      {showConfirmed && modules.confirmedItems.length > 0 && (
        <section
          aria-label="Solved and confirmed details"
          data-testid="module-confirmed"
          className="overflow-hidden rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] shadow-[0_1px_3px_rgba(17,19,23,0.04)] dark:border-[#344866] dark:bg-[#233146]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-2.5 dark:border-[#2F415B]">
            <h3 className="text-xs font-semibold text-[#142030] dark:text-[#F0F5FC]">
              Solved &amp; confirmed
            </h3>
            <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
              {modules.confirmedItems.length} clear
            </span>
          </div>

          <div className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
            {modules.confirmedItems.map((item) => {
              const isSelected = activeAuditId === item.id;
              const isEditingThis = editingConfirmedId === item.id;
              const canEdit =
                item.resolvedVia === 'manual' ||
                Boolean(item.resolvedAnswer) ||
                Boolean(item.dimensionKey);
              const displayAnswer =
                item.resolvedAnswer ||
                item.detail.replace(/^Agreed concrete definition:\s*/i, '').trim() ||
                item.detail;

              return (
                <article
                  key={item.id}
                  id={`audit-card-${item.id}`}
                  data-testid="audit-item-confirmed"
                  className={`px-4 py-3 transition-colors ${
                    isSelected
                      ? 'bg-[#E4EEF8] dark:bg-[#2B3C54] highlight-flash'
                      : 'hover:bg-[#EEF4FB] dark:hover:bg-[#283850]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        <h4 className="text-[13px] font-semibold text-[#142030] dark:text-[#F0F5FC]">
                          {item.resolvedVia === 'manual' && item.dimensionKey
                            ? item.category
                            : item.title}
                        </h4>
                        {item.resolvedVia === 'manual' && (
                          <span className="font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                            Solved
                          </span>
                        )}
                        {item.resolvedVia === 'client_reply' && (
                          <span className="font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                            From reply
                          </span>
                        )}
                      </div>

                      <p className="mt-1 pl-5.5 text-xs font-medium text-[#1F3147] dark:text-[#E2ECF8]">
                        {displayAnswer}
                      </p>

                      {item.questionAsked && (
                        <p className="mt-0.5 pl-5.5 text-[11px] text-[#556982] dark:text-[#9BB0CB]">
                          Answered: &ldquo;{item.questionAsked}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.sourceQuote && item.span && (
                        <button
                          type="button"
                          onClick={() => onSelectAuditItem(item)}
                          className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-emerald-900 transition-colors hover:bg-emerald-100 shrink-0 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
                        >
                          &ldquo;{item.sourceQuote}&rdquo;
                        </button>
                      )}
                      {canEdit && !isEditingThis && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingConfirmedId(item.id);
                            setConfirmedEditDraft(displayAnswer);
                          }}
                          className="rounded-md border border-[#C5D6E8] bg-[#F7FAFE] px-2 py-0.5 text-[11px] font-medium text-[#4B5E75] transition-colors hover:border-[#1E2E45] hover:text-[#142030] dark:border-[#3E5576] dark:bg-[#1E2B3E] dark:text-[#A8BDD6] dark:hover:text-[#F8FBFF]"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditingThis && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitConfirmedEdit(item);
                      }}
                      className="mt-2.5 flex flex-col gap-2 pl-5.5 sm:flex-row"
                    >
                      <input
                        type="text"
                        value={confirmedEditDraft}
                        onChange={(e) => setConfirmedEditDraft(e.target.value)}
                        autoFocus
                        className="min-w-0 flex-1 rounded-md border border-[#1E2E45] bg-[#F8FBFF] px-2.5 py-1.5 text-xs text-[#142030] focus:outline-none dark:border-[#89A5C7] dark:bg-[#182435] dark:text-[#F0F5FC]"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="submit"
                          disabled={!confirmedEditDraft.trim()}
                          className="rounded-md bg-[#1B2B40] px-2.5 py-1 text-xs font-medium text-[#F4F8FD] hover:bg-[#263B57] disabled:opacity-40 dark:bg-[#EAF2FB] dark:text-[#142030]"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingConfirmedId(null);
                            setConfirmedEditDraft('');
                          }}
                          className="rounded-md border border-[#C5D6E8] px-2.5 py-1 text-xs font-medium text-[#4B5E75] hover:bg-[#E4EEF8] dark:border-[#3E5576] dark:text-[#A8BDD6] dark:hover:bg-[#2F415C]"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
