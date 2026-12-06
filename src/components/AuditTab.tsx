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
      label: 'To fix',
      count: modules.totalOpenProblems,
    },
    {
      key: 'confirmed',
      label: 'Clear',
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
        className={`px-5 py-4 transition-colors ${
          isSelected
            ? 'bg-[#E7F0F9] dark:bg-[#26364D] highlight-flash'
            : 'hover:bg-[#F1F6FC]/80 dark:hover:bg-[#24344A]/70'
        }`}
      >
        {/* Clean Problem Title */}
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {auditItem.sourceQuote && auditItem.span && (
            <button
              type="button"
              onClick={() => onSelectAuditItem(auditItem)}
              className="rounded-md border border-amber-300/75 bg-amber-50/90 px-2 py-0.5 font-mono text-xs font-medium text-amber-950 transition-colors hover:bg-amber-100 dark:border-amber-400/35 dark:bg-amber-400/12 dark:text-amber-200 dark:hover:bg-amber-400/20"
            >
              &ldquo;{auditItem.sourceQuote}&rdquo;
            </button>
          )}
          <h4 className="text-[13.5px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
            {cleanTitle}
          </h4>
        </div>

        <p className="mt-1 text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
          {cleanDetail}
        </p>

        {/* Lightweight Question + Action Row (no heavy nested box) */}
        <div className="mt-3 flex flex-col gap-2.5 border-t border-[#E5EEF7]/90 pt-2.5 dark:border-[#2A3B52]/80 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#1E3147] dark:text-[#E2ECF8]">
            <span className="mr-1.5 text-[11px] font-medium text-[#647992] dark:text-[#8BA2BE]">
              Ask client:
            </span>
            <span className="font-medium">&ldquo;{card.solutionQuestion}&rdquo;</span>
          </p>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleCopyQuestion(card.id, card.solutionQuestion)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD9E8] bg-[#F8FBFE] px-2.5 py-1.5 text-[11px] font-medium text-[#3C516B] transition-all hover:border-[#9EB5CF] hover:text-[#172333] active:scale-[0.98] whitespace-nowrap dark:border-[#3A4F6D] dark:bg-[#223146] dark:text-[#DCE7F5] dark:hover:border-[#5D779C] dark:hover:text-[#F8FBFF]"
            >
              {copiedId === card.id ? (
                <>
                  <ClipboardCheck
                    className="h-3 w-3 text-emerald-700 dark:text-emerald-300"
                    aria-hidden="true"
                  />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#647992] dark:text-[#8BA2BE]" aria-hidden="true" />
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
                className="inline-flex items-center gap-1 rounded-lg bg-[#1D2F45] px-3 py-1.5 text-[11px] font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] whitespace-nowrap dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
              >
                Add answer
              </button>
            )}
          </div>
        </div>

        {/* Inline Answer Form */}
        <AnimatePresence>
          {isSolving && (
            <motion.form
              key={`inline-solve-form-${card.id}`}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.13, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={(e) => {
                e.preventDefault();
                commitInlineSolve(card);
              }}
              className="mt-3 space-y-2 rounded-xl border border-[#CBD9E8] bg-[#EEF4FA]/90 p-3 dark:border-[#364B68] dark:bg-[#192536]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[#3C516B] dark:text-[#C5D5E8]">
                  Write what you and the client agreed on
                </span>
                <span className="font-mono text-emerald-700 dark:text-emerald-300">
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
                      ? `What does “${auditItem.sourceQuote ?? 'this'}” mean specifically? (e.g., loads under 1.5s, launch May 20)`
                      : `Type confirmed ${auditItem.category.toLowerCase()}…`
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setSolvingCardId(null);
                      setSolveDraft('');
                    }
                  }}
                  autoFocus
                  className="min-w-0 flex-1 rounded-lg border border-[#2B4C73] bg-[#F9FCFF] px-3 py-1.5 text-xs text-[#172333] placeholder:text-[#73879E] focus:outline-none dark:border-[#7EA4CE] dark:bg-[#152030] dark:text-[#EEF4FB] dark:placeholder:text-[#7F95B0]"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="submit"
                    disabled={!solveDraft.trim()}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1D2F45] px-3 py-1.5 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] disabled:opacity-40 whitespace-nowrap dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Save answer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSolvingCardId(null);
                      setSolveDraft('');
                    }}
                    className="rounded-lg border border-[#CBD9E8] bg-[#F8FBFE] px-2.5 py-1.5 text-xs font-medium text-[#52657D] transition-colors hover:bg-[#E7F0F9] dark:border-[#3A4F6D] dark:bg-[#223146] dark:text-[#A4B8D0] dark:hover:bg-[#2C3E58]"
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
    <div className="space-y-4">
      {/* Quiet Filter Line */}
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
                    ? 'font-semibold text-[#172333] dark:text-[#F6FAFF]'
                    : 'font-normal text-[#647992] hover:text-[#172333] dark:text-[#8BA2BE] dark:hover:text-[#F6FAFF]'
                }`}
              >
                {btn.label}{' '}
                <span className="font-mono text-[11px] opacity-75 tabular-nums">{btn.count}</span>
              </button>
            );
          })}
        </div>

        {modules.totalOpenProblems > 0 && (
          <span className="hidden text-[11px] text-[#647992] dark:text-[#8BA2BE] sm:inline">
            Click any quote to highlight it in the message
          </span>
        )}
      </div>

      {/* Zero Open Problems Banner */}
      {showProblems && modules.totalOpenProblems === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/75 px-5 py-4 dark:border-emerald-400/25 dark:bg-emerald-500/10">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300"
              aria-hidden="true"
            />
            <div>
              <p className="text-[13.5px] font-semibold text-emerald-950 dark:text-emerald-100">
                Everything is clear
              </p>
              <p className="mt-0.5 text-xs text-emerald-900/90 dark:text-emerald-200/85">
                You&apos;re ready to quote or open the Client Sign-Off Sheet.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onResolveInBrief()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D2F45] px-3.5 py-2 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] whitespace-nowrap shrink-0 dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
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
          className="overflow-hidden rounded-2xl border border-amber-300/75 bg-[#F8FBFE]/95 shadow-[0_1px_3px_rgba(23,35,51,0.03)] dark:border-amber-400/35 dark:bg-[#1E2B3E]/95"
        >
          <div className="flex items-center justify-between gap-2 border-b border-amber-200/75 bg-amber-50/70 px-5 py-3 dark:border-amber-400/25 dark:bg-amber-400/10">
            <div className="flex items-center gap-1.5">
              <AlertTriangle
                className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold text-amber-950 dark:text-amber-200">
                Unrealistic timeline or scope
              </h3>
            </div>
            <span className="font-mono text-[11px] font-medium text-amber-800 dark:text-amber-300 tabular-nums">
              {modules.clashes.length === 1
                ? '1 clash · +15% when aligned'
                : `${modules.clashes.length} clashes · +15% when aligned`}
            </span>
          </div>

          <div className="divide-y divide-[#E2ECF6] dark:divide-[#2A3B52]">
            {modules.clashes.map((clash) => {
              const isSolvingClash = solvingClashId === clash.id;
              return (
                <div key={clash.id} className="px-5 py-4">
                  <h4 className="text-[13.5px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
                    {clash.tension.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
                    {clash.tension.detail}
                  </p>

                  <div className="mt-3 flex flex-col gap-2.5 border-t border-[#E5EEF7]/90 pt-2.5 dark:border-[#2A3B52]/80 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#1E3147] dark:text-[#E2ECF8]">
                      <span className="mr-1.5 text-[11px] font-medium text-[#647992] dark:text-[#8BA2BE]">
                        Ask client:
                      </span>
                      <span className="font-medium">&ldquo;{clash.solutionQuestion}&rdquo;</span>
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyQuestion(clash.id, clash.solutionQuestion)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#CBD9E8] bg-[#F8FBFE] px-2.5 py-1.5 text-[11px] font-medium text-[#3C516B] transition-all hover:border-[#9EB5CF] hover:text-[#172333] active:scale-[0.98] whitespace-nowrap dark:border-[#3A4F6D] dark:bg-[#223146] dark:text-[#DCE7F5] dark:hover:border-[#5D779C] dark:hover:text-[#F8FBFF]"
                      >
                        {copiedId === clash.id ? (
                          <>
                            <ClipboardCheck
                              className="h-3 w-3 text-emerald-700 dark:text-emerald-300"
                              aria-hidden="true"
                            />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy
                              className="h-3 w-3 text-[#647992] dark:text-[#8BA2BE]"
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
                          className="rounded-lg bg-[#1D2F45] px-3 py-1.5 text-[11px] font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] whitespace-nowrap dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
                        >
                          Add plan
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
                        transition={{ duration: 0.13, ease: [0.22, 1, 0.36, 1] }}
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
                        className="mt-3 space-y-2 rounded-xl border border-[#CBD9E8] bg-[#EEF4FA]/90 p-3 dark:border-[#364B68] dark:bg-[#192536]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-[#3C516B] dark:text-[#C5D5E8]">
                            Write the realistic timeline or phased plan you agreed on
                          </span>
                          <span className="font-mono text-emerald-700 dark:text-emerald-300">
                            +15% readiness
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
                            placeholder="e.g., Phase 1 MVP in 3 weeks, billing in Phase 2…"
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setSolvingClashId(null);
                                setClashDraft('');
                              }
                            }}
                            autoFocus
                            className="min-w-0 flex-1 rounded-lg border border-[#2B4C73] bg-[#F9FCFF] px-3 py-1.5 text-xs text-[#172333] placeholder:text-[#73879E] focus:outline-none dark:border-[#7EA4CE] dark:bg-[#152030] dark:text-[#EEF4FB] dark:placeholder:text-[#7F95B0]"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="submit"
                              disabled={!clashDraft.trim()}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1D2F45] px-3 py-1.5 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] disabled:opacity-40 whitespace-nowrap dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Save plan
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSolvingClashId(null);
                                setClashDraft('');
                              }}
                              className="rounded-lg border border-[#CBD9E8] bg-[#F8FBFE] px-2.5 py-1.5 text-xs font-medium text-[#52657D] transition-colors hover:bg-[#E7F0F9] dark:border-[#3A4F6D] dark:bg-[#223146] dark:text-[#A4B8D0] dark:hover:bg-[#2C3E58]"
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
          className="overflow-hidden rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_3px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#E2ECF6]/90 px-5 py-3 dark:border-[#2A3B52]">
            <h3 className="text-xs font-semibold text-[#172333] dark:text-[#F2F7FC]">
              Vague words to clarify
            </h3>
            <span className="font-mono text-[11px] font-medium text-amber-700 dark:text-amber-300 tabular-nums">
              {modules.vagueProblems.length}{' '}
              {modules.vagueProblems.length === 1 ? 'word' : 'words'}
            </span>
          </div>
          <div className="divide-y divide-[#E2ECF6]/90 dark:divide-[#2A3B52]">
            {modules.vagueProblems.map(renderProblemRow)}
          </div>
        </section>
      )}

      {/* MODULE 3: Missing Details to Confirm */}
      {showProblems && modules.missingProblems.length > 0 && (
        <section
          aria-label="Missing detail problems and solutions"
          data-testid="module-missing"
          className="overflow-hidden rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_3px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#E2ECF6]/90 px-5 py-3 dark:border-[#2A3B52]">
            <h3 className="text-xs font-semibold text-[#172333] dark:text-[#F2F7FC]">
              Missing details to confirm
            </h3>
            <span className="font-mono text-[11px] font-medium text-rose-700 dark:text-rose-300 tabular-nums">
              {modules.missingProblems.length} left
            </span>
          </div>
          <div className="divide-y divide-[#E2ECF6]/90 dark:divide-[#2A3B52]">
            {modules.missingProblems.map(renderProblemRow)}
          </div>
        </section>
      )}

      {/* MODULE 4: Clear & Confirmed */}
      {showConfirmed && modules.confirmedItems.length > 0 && (
        <section
          aria-label="Solved and confirmed details"
          data-testid="module-confirmed"
          className="overflow-hidden rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_3px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#E2ECF6]/90 px-5 py-3 dark:border-[#2A3B52]">
            <h3 className="text-xs font-semibold text-[#172333] dark:text-[#F2F7FC]">
              Clear &amp; confirmed
            </h3>
            <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
              {modules.confirmedItems.length} clear
            </span>
          </div>

          <div className="divide-y divide-[#E2ECF6] dark:divide-[#2A3B52]">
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
                  className={`px-5 py-3.5 transition-colors ${
                    isSelected
                      ? 'bg-[#E7F0F9] dark:bg-[#26364D] highlight-flash'
                      : 'hover:bg-[#F1F6FC]/80 dark:hover:bg-[#24344A]/70'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300"
                          aria-hidden="true"
                        />
                        <h4 className="text-[13px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
                          {item.resolvedVia === 'manual' && item.dimensionKey
                            ? item.category
                            : item.title}
                        </h4>
                        {item.resolvedVia === 'manual' && (
                          <span className="text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300">
                            Added
                          </span>
                        )}
                        {item.resolvedVia === 'client_reply' && (
                          <span className="text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300">
                            From reply
                          </span>
                        )}
                      </div>

                      <p className="mt-1 pl-5.5 text-xs font-medium text-[#22354B] dark:text-[#E2ECF8]">
                        {displayAnswer}
                      </p>

                      {item.questionAsked && (
                        <p className="mt-0.5 pl-5.5 text-[11px] text-[#647992] dark:text-[#8BA2BE]">
                          Answered: &ldquo;{item.questionAsked}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.sourceQuote && item.span && (
                        <button
                          type="button"
                          onClick={() => onSelectAuditItem(item)}
                          className="rounded-md border border-emerald-200/80 bg-emerald-50/85 px-2 py-0.5 font-mono text-[11px] text-emerald-900 transition-colors hover:bg-emerald-100 shrink-0 dark:border-emerald-400/30 dark:bg-emerald-400/12 dark:text-emerald-200 dark:hover:bg-emerald-400/20"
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
                          className="rounded-lg border border-[#CBD9E8] bg-[#F8FBFE] px-2.5 py-1 text-[11px] font-medium text-[#52657D] transition-colors hover:border-[#9EB5CF] hover:text-[#172333] dark:border-[#3A4F6D] dark:bg-[#1B283A] dark:text-[#A4B8D0] dark:hover:text-[#F8FBFF]"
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
                        className="min-w-0 flex-1 rounded-lg border border-[#2B4C73] bg-[#F9FCFF] px-3 py-1.5 text-xs text-[#172333] focus:outline-none dark:border-[#7EA4CE] dark:bg-[#152030] dark:text-[#EEF4FB]"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="submit"
                          disabled={!confirmedEditDraft.trim()}
                          className="rounded-lg bg-[#1D2F45] px-3 py-1.5 text-xs font-medium text-[#F5F9FD] hover:bg-[#28405D] disabled:opacity-40 dark:bg-[#E7F0FA] dark:text-[#172333]"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingConfirmedId(null);
                            setConfirmedEditDraft('');
                          }}
                          className="rounded-lg border border-[#CBD9E8] px-2.5 py-1.5 text-xs font-medium text-[#52657D] hover:bg-[#E7F0F9] dark:border-[#3A4F6D] dark:text-[#A4B8D0] dark:hover:bg-[#2C3E58]"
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
