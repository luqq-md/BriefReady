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
  onQuickConfirmDimension: (key: BriefDimensionKey, value: string) => void;
  onResolveVagueItem: (auditItemId: string, clarification: string) => void;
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
  onResolveInBrief,
}: AuditTabProps) {
  const modules = useMemo(() => buildProblemSolutionModules(analysis), [analysis]);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [solvingCardId, setSolvingCardId] = useState<string | null>(null);
  const [solveDraft, setSolveDraft] = useState('');

  useEffect(() => {
    setSolvingCardId(null);
    setSolveDraft('');
    setCopiedId(null);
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
      onResolveVagueItem(card.auditItem.id, trimmed);
    } else if (card.auditItem.dimensionKey) {
      onQuickConfirmDimension(card.auditItem.dimensionKey, trimmed);
    }
    setSolvingCardId(null);
    setSolveDraft('');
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
      label: 'Confirmed',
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
            ? 'bg-[#EEF1F7] dark:bg-[#1E2330] highlight-flash'
            : 'hover:bg-[#EEF4FB] dark:hover:bg-[#1A1D24]'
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
            <h4 className="text-[13px] font-semibold text-[#111317] dark:text-[#F3F4F6]">
              {cleanTitle}
            </h4>
          </div>

          {card.kind === 'missing' && (
            <span className="font-mono text-[11px] text-[#707685] dark:text-[#8E96A8]">
              To be confirmed
            </span>
          )}
        </div>

        <p className="mt-1 text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
          {cleanDetail}
        </p>

        {/* Bottom Row: Paired Copy-Ready Question + Direct Inline Fix */}
        <div className="mt-2.5 flex flex-col gap-2 rounded-lg bg-[#E4EEF8] px-3 py-2.5 dark:bg-[#2A3A52] sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs leading-relaxed text-[#111317] dark:text-[#E5E7EB]">
              <span className="mr-1.5 text-[11px] font-medium text-[#707685] dark:text-[#8E96A8]">
                Ask client
              </span>
              <span className="font-medium">&ldquo;{card.solutionQuestion}&rdquo;</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleCopyQuestion(card.id, card.solutionQuestion)}
              className="inline-flex items-center gap-1 rounded-md border border-[#C9D9EA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#343844] transition-all hover:border-[#111317] hover:text-[#111317] active:scale-[0.98] whitespace-nowrap dark:border-[#3E5576] dark:bg-[#233146] dark:text-[#D1D5DB] dark:hover:border-[#525A6E] dark:hover:text-white"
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
                  <Copy className="h-3 w-3 text-[#707685] dark:text-[#8E96A8]" aria-hidden="true" />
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
                className="inline-flex items-center gap-1 rounded-md bg-[#111317] px-2.5 py-1 text-[11px] font-medium text-white transition-all hover:bg-[#272A33] active:scale-[0.98] whitespace-nowrap dark:bg-[#F3F4F6] dark:text-[#111317] dark:hover:bg-white"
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
              className="mt-2.5 flex flex-col gap-2 sm:flex-row"
            >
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
                className="min-w-0 flex-1 rounded-md border border-[#111317] bg-white px-2.5 py-1.5 text-xs text-[#111317] placeholder:text-[#8B91A0] focus:outline-none dark:border-[#9CA3AF] dark:bg-[#1E2B3E] dark:text-[#F3F4F6] dark:placeholder:text-[#6B7280]"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  disabled={!solveDraft.trim()}
                  className="inline-flex items-center gap-1 rounded-md bg-[#111317] px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-[#272A33] active:scale-[0.98] disabled:opacity-40 whitespace-nowrap dark:bg-[#F3F4F6] dark:text-[#111317] dark:hover:bg-white"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSolvingCardId(null);
                    setSolveDraft('');
                  }}
                  className="rounded-md border border-[#C9D9EA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#525763] transition-colors hover:bg-[#E4EEF8] dark:border-[#3E5576] dark:bg-[#233146] dark:text-[#A1A7B5] dark:hover:bg-[#2F415C]"
                >
                  Cancel
                </button>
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
                    ? 'font-semibold text-[#111317] dark:text-white'
                    : 'font-normal text-[#707685] hover:text-[#111317] dark:text-[#8E96A8] dark:hover:text-white'
                }`}
              >
                {btn.label}{' '}
                <span className="font-mono text-[11px] opacity-75 tabular-nums">{btn.count}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#707685] dark:text-[#8E96A8]">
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#111317] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#272A33] whitespace-nowrap shrink-0 dark:bg-[#F3F4F6] dark:text-[#111317] dark:hover:bg-white"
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
          className="overflow-hidden rounded-xl border border-amber-300/90 bg-white shadow-[0_1px_3px_rgba(17,19,23,0.04)] dark:border-amber-500/40 dark:bg-[#233146]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50/70 px-4 py-2.5 dark:border-amber-500/30 dark:bg-amber-500/10">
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
              {modules.clashes.length} critical
            </span>
          </div>

          <div className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
            {modules.clashes.map((clash) => (
              <div key={clash.id} className="px-4 py-3.5">
                <h4 className="text-[13px] font-semibold text-[#111317] dark:text-[#F3F4F6]">
                  {clash.tension.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
                  {clash.tension.detail}
                </p>

                <div className="mt-2.5 flex flex-col gap-2 rounded-lg bg-[#E4EEF8] px-3 py-2.5 dark:bg-[#2A3A52] sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#111317] dark:text-[#E5E7EB]">
                    <span className="mr-1.5 text-[11px] font-medium text-[#707685] dark:text-[#8E96A8]">
                      Ask client
                    </span>
                    <span className="font-medium">&ldquo;{clash.solutionQuestion}&rdquo;</span>
                  </p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyQuestion(clash.id, clash.solutionQuestion)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#C9D9EA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#343844] transition-all hover:border-[#111317] hover:text-[#111317] active:scale-[0.98] whitespace-nowrap dark:border-[#3E5576] dark:bg-[#233146] dark:text-[#D1D5DB] dark:hover:border-[#525A6E] dark:hover:text-white"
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
                            className="h-3 w-3 text-[#707685] dark:text-[#8E96A8]"
                            aria-hidden="true"
                          />
                          Copy
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveInBrief(clash.dimensionKey)}
                      className="rounded-md bg-[#111317] px-2.5 py-1 text-[11px] font-medium text-white transition-all hover:bg-[#272A33] active:scale-[0.98] whitespace-nowrap dark:bg-[#F3F4F6] dark:text-[#111317] dark:hover:bg-white"
                    >
                      Set date
                    </button>
                  </div>
                </div>
              </div>
            ))}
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
            <h3 className="text-xs font-semibold text-[#111317] dark:text-[#F3F4F6]">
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
            <h3 className="text-xs font-semibold text-[#111317] dark:text-[#F3F4F6]">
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

      {/* MODULE 4: Confirmed Facts */}
      {showConfirmed && modules.confirmedItems.length > 0 && (
        <section
          aria-label="Confirmed facts from client message"
          data-testid="module-confirmed"
          className="overflow-hidden rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] shadow-[0_1px_3px_rgba(17,19,23,0.04)] dark:border-[#344866] dark:bg-[#233146]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-2.5 dark:border-[#2F415B]">
            <h3 className="text-xs font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Confirmed facts
            </h3>
            <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
              {modules.confirmedItems.length} clear
            </span>
          </div>

          <div className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
            {modules.confirmedItems.map((item) => {
              const isSelected = activeAuditId === item.id;
              return (
                <article
                  key={item.id}
                  id={`audit-card-${item.id}`}
                  data-testid="audit-item-confirmed"
                  className={`flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 transition-colors ${
                    isSelected
                      ? 'bg-[#EEF1F7] dark:bg-[#1E2330] highlight-flash'
                      : 'hover:bg-[#EEF4FB] dark:hover:bg-[#1A1D24]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <h4 className="text-[13px] font-semibold text-[#111317] dark:text-[#F3F4F6]">
                        {item.title}
                      </h4>
                    </div>
                    <p className="mt-0.5 pl-5.5 text-xs text-[#525763] dark:text-[#A1A7B5]">
                      {item.detail}
                    </p>
                  </div>

                  {item.sourceQuote && item.span && (
                    <button
                      type="button"
                      onClick={() => onSelectAuditItem(item)}
                      className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-emerald-900 transition-colors hover:bg-emerald-100 shrink-0 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
                    >
                      &ldquo;{item.sourceQuote}&rdquo;
                    </button>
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
