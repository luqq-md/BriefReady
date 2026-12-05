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
  onResolveInBrief: (dimensionKey?: BriefDimensionKey) => void;
}

/**
 * Removes verbose prefixes like "Vague Wording: \"modern\"" or "Pages / Scope is missing"
 * so titles stay crisp and never repeat the quote or section heading.
 */
function formatCleanProblemTitle(card: ProblemSolutionCard): string {
  const { auditItem } = card;
  if (card.kind === 'vague') {
    return auditItem.category || 'Unclear term';
  }
  return auditItem.category || auditItem.title.replace(/\s+is missing$/i, '');
}

/**
 * Strips redundant category prefix from detail strings like "Subjective aesthetic — no reference..."
 */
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

  const commitInlineSolve = (dimensionKey: BriefDimensionKey) => {
    const trimmed = solveDraft.trim();
    if (!trimmed) return;
    onQuickConfirmDimension(dimensionKey, trimmed);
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

    return (
      <article
        key={card.id}
        id={`audit-card-${auditItem.id}`}
        data-testid={`audit-item-${auditItem.status}`}
        className={`px-4 py-3.5 transition-colors ${
          isSelected ? 'bg-[#F5F2EA] highlight-flash' : 'hover:bg-[#FCFBF8]'
        }`}
      >
        {/* Top Row: Clean, Non-Repetitive Problem Header */}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {auditItem.sourceQuote && auditItem.span && (
              <button
                type="button"
                onClick={() => onSelectAuditItem(auditItem)}
                className="rounded border border-amber-300/80 bg-amber-50 px-1.5 py-0.5 font-mono text-xs font-medium text-amber-950 transition-colors hover:bg-amber-100"
              >
                &ldquo;{auditItem.sourceQuote}&rdquo;
              </button>
            )}
            <h4 className="text-[13px] font-semibold text-[#141413]">{cleanTitle}</h4>
          </div>

          {card.kind === 'missing' && (
            <span className="font-mono text-[11px] text-[#78746A]">To be confirmed</span>
          )}
        </div>

        <p className="mt-1 text-xs leading-relaxed text-[#57534A]">{cleanDetail}</p>

        {/* Bottom Row: Paired Copy-Ready Question + Direct Inline Fix (No green border box / lightbulb) */}
        <div className="mt-2.5 flex flex-col gap-2 rounded-lg bg-[#F6F5F0] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs leading-relaxed text-[#141413]">
              <span className="mr-1.5 text-[11px] font-medium text-[#78746A]">Ask client</span>
              <span className="font-medium">&ldquo;{card.solutionQuestion}&rdquo;</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleCopyQuestion(card.id, card.solutionQuestion)}
              className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CD] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3D3B35] transition-all hover:border-[#141413] hover:text-[#141413] active:scale-[0.98] whitespace-nowrap"
            >
              {copiedId === card.id ? (
                <>
                  <ClipboardCheck className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#78746A]" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>

            {card.canInlineSolve && auditItem.dimensionKey && !isSolving && (
              <button
                type="button"
                onClick={() => {
                  setSolvingCardId(card.id);
                  setSolveDraft('');
                }}
                className="inline-flex items-center gap-1 rounded-md bg-[#141413] px-2.5 py-1 text-[11px] font-medium text-white transition-all hover:bg-[#2C2B27] active:scale-[0.98] whitespace-nowrap"
              >
                Solve now
              </button>
            )}
          </div>
        </div>

        {/* Inline Solve Now Input */}
        <AnimatePresence>
          {isSolving && auditItem.dimensionKey && (
            <motion.form
              key={`inline-solve-form-${card.id}`}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={(e) => {
                e.preventDefault();
                commitInlineSolve(auditItem.dimensionKey!);
              }}
              className="mt-2.5 flex flex-col gap-2 sm:flex-row"
            >
              <label htmlFor={`inline-solve-${card.id}`} className="sr-only">
                Confirm {auditItem.category}
              </label>
              <input
                id={`inline-solve-${card.id}`}
                type="text"
                value={solveDraft}
                onChange={(e) => setSolveDraft(e.target.value)}
                placeholder={`Type confirmed ${auditItem.category.toLowerCase()}…`}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSolvingCardId(null);
                    setSolveDraft('');
                  }
                }}
                autoFocus
                className="min-w-0 flex-1 rounded-md border border-[#141413] bg-white px-2.5 py-1.5 text-xs text-[#141413] placeholder:text-[#9A9589] focus:outline-none"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  disabled={!solveDraft.trim()}
                  className="inline-flex items-center gap-1 rounded-md bg-[#141413] px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-[#2C2B27] active:scale-[0.98] disabled:opacity-40 whitespace-nowrap"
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
                  className="rounded-md border border-[#DCD8CD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#524F48] transition-colors hover:bg-[#F4F1E8]"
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
      {/* Quiet Inline Filter Line (Replaces redundant second pill bar) */}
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
                    ? 'font-semibold text-[#141413]'
                    : 'font-normal text-[#78746A] hover:text-[#141413]'
                }`}
              >
                {btn.label}{' '}
                <span className="font-mono text-[11px] opacity-75 tabular-nums">{btn.count}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#78746A]">Click any quote to highlight it on the left</p>
      </div>

      {/* Zero Open Problems Banner */}
      {showProblems && modules.totalOpenProblems === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
            <div>
              <p className="text-[13px] font-semibold text-emerald-950">
                All essential details are clear
              </p>
              <p className="mt-0.5 text-xs text-emerald-900">
                Ready to quote or export a Client Sign-Off Sheet.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onResolveInBrief()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2C2B27] whitespace-nowrap shrink-0"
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
          className="overflow-hidden rounded-xl border border-amber-300/90 bg-white shadow-[0_1px_3px_rgba(20,20,18,0.04)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50/70 px-4 py-2.5">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-800" aria-hidden="true" />
              <h3 className="text-xs font-semibold text-amber-950">Scope &amp; Timeline Clashes</h3>
            </div>
            <span className="font-mono text-[11px] font-medium text-amber-900 tabular-nums">
              {modules.clashes.length} critical
            </span>
          </div>

          <div className="divide-y divide-[#F0EDE6]">
            {modules.clashes.map((clash) => (
              <div key={clash.id} className="px-4 py-3.5">
                <h4 className="text-[13px] font-semibold text-[#141413]">{clash.tension.title}</h4>
                <p className="mt-1 text-xs leading-relaxed text-[#57534A]">{clash.tension.detail}</p>

                <div className="mt-2.5 flex flex-col gap-2 rounded-lg bg-[#F6F5F0] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#141413]">
                    <span className="mr-1.5 text-[11px] font-medium text-[#78746A]">Ask client</span>
                    <span className="font-medium">&ldquo;{clash.solutionQuestion}&rdquo;</span>
                  </p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyQuestion(clash.id, clash.solutionQuestion)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CD] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3D3B35] transition-all hover:border-[#141413] hover:text-[#141413] active:scale-[0.98] whitespace-nowrap"
                    >
                      {copiedId === clash.id ? (
                        <>
                          <ClipboardCheck className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 text-[#78746A]" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveInBrief(clash.dimensionKey)}
                      className="rounded-md bg-[#141413] px-2.5 py-1 text-[11px] font-medium text-white transition-all hover:bg-[#2C2B27] active:scale-[0.98] whitespace-nowrap"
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
          className="overflow-hidden rounded-xl border border-[#E5E2D9] bg-white shadow-[0_1px_3px_rgba(20,20,18,0.04)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#F0EDE6] px-4 py-2.5">
            <h3 className="text-xs font-semibold text-[#141413]">Vague words to clarify</h3>
            <span className="font-mono text-[11px] font-medium text-amber-800 tabular-nums">
              {modules.vagueProblems.length}{' '}
              {modules.vagueProblems.length === 1 ? 'term' : 'terms'}
            </span>
          </div>
          <div className="divide-y divide-[#F0EDE6]">
            {modules.vagueProblems.map(renderProblemRow)}
          </div>
        </section>
      )}

      {/* MODULE 3: Missing Details to Confirm */}
      {showProblems && modules.missingProblems.length > 0 && (
        <section
          aria-label="Missing detail problems and solutions"
          data-testid="module-missing"
          className="overflow-hidden rounded-xl border border-[#E5E2D9] bg-white shadow-[0_1px_3px_rgba(20,20,18,0.04)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#F0EDE6] px-4 py-2.5">
            <h3 className="text-xs font-semibold text-[#141413]">Missing details to confirm</h3>
            <span className="font-mono text-[11px] font-medium text-red-700 tabular-nums">
              {modules.missingProblems.length} open
            </span>
          </div>
          <div className="divide-y divide-[#F0EDE6]">
            {modules.missingProblems.map(renderProblemRow)}
          </div>
        </section>
      )}

      {/* MODULE 4: Confirmed Facts */}
      {showConfirmed && modules.confirmedItems.length > 0 && (
        <section
          aria-label="Confirmed facts from client message"
          data-testid="module-confirmed"
          className="overflow-hidden rounded-xl border border-[#E5E2D9] bg-white shadow-[0_1px_3px_rgba(20,20,18,0.04)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#F0EDE6] px-4 py-2.5">
            <h3 className="text-xs font-semibold text-[#141413]">Confirmed facts</h3>
            <span className="font-mono text-[11px] font-medium text-emerald-800 tabular-nums">
              {modules.confirmedItems.length} clear
            </span>
          </div>

          <div className="divide-y divide-[#F0EDE6]">
            {modules.confirmedItems.map((item) => {
              const isSelected = activeAuditId === item.id;
              return (
                <article
                  key={item.id}
                  id={`audit-card-${item.id}`}
                  data-testid="audit-item-confirmed"
                  className={`flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 transition-colors ${
                    isSelected ? 'bg-[#F5F2EA] highlight-flash' : 'hover:bg-[#FCFBF8]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                      <h4 className="text-[13px] font-semibold text-[#141413]">{item.title}</h4>
                    </div>
                    <p className="mt-0.5 pl-5.5 text-xs text-[#57534A]">{item.detail}</p>
                  </div>

                  {item.sourceQuote && item.span && (
                    <button
                      type="button"
                      onClick={() => onSelectAuditItem(item)}
                      className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] text-emerald-900 transition-colors hover:bg-emerald-100 shrink-0"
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
