import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Lightbulb,
  MinusCircle,
  Quote,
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

  const filterButtons: Array<{ key: AuditFilter; label: string; count: number }> = [
    {
      key: 'all',
      label: 'All',
      count: modules.totalOpenProblems + modules.confirmedItems.length,
    },
    {
      key: 'problems',
      label: 'Problems & Solutions',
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
    const isVague = card.kind === 'vague';

    return (
      <article
        key={card.id}
        id={`audit-card-${auditItem.id}`}
        data-testid={`audit-item-${auditItem.status}`}
        className={`px-4 py-3 transition-colors ${
          isSelected ? 'bg-[#F4F1E8] highlight-flash' : 'hover:bg-[#FCFBF8]'
        }`}
      >
        {/* Top: Problem */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {isVague ? (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Vague wording
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-semibold text-red-800">
                  <MinusCircle className="h-3 w-3" aria-hidden="true" />
                  Missing detail
                </span>
              )}
              <span aria-hidden="true" className="text-[#D6D2C6]">
                ·
              </span>
              <span className="font-medium text-[#524F48]">{auditItem.category}</span>
              {auditItem.sourceQuote && auditItem.span && (
                <>
                  <span aria-hidden="true" className="text-[#D6D2C6]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectAuditItem(auditItem)}
                    className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50/80 px-1.5 py-0.5 font-mono text-[11px] text-amber-900 transition-colors hover:bg-amber-100"
                  >
                    <Quote className="h-2.5 w-2.5 shrink-0 opacity-70" aria-hidden="true" />
                    <span>&ldquo;{auditItem.sourceQuote}&rdquo;</span>
                  </button>
                </>
              )}
            </div>

            <h4 className="mt-1 text-[13px] font-semibold text-[#181816]">{auditItem.title}</h4>
            <p className="mt-0.5 text-xs leading-snug text-[#524F48]">{auditItem.detail}</p>
          </div>
        </div>

        {/* Bottom: Paired Actionable Solution */}
        <div className="mt-2 rounded-lg border border-emerald-900/10 bg-[#F4F7F4] px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-900">
              <Lightbulb className="h-3 w-3 text-emerald-700" aria-hidden="true" />
              Solution · {card.solutionLabel}
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCopyQuestion(card.id, card.solutionQuestion)}
                className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#3D3B35] transition-all hover:border-[#181816] hover:text-[#181816] active:scale-[0.98] whitespace-nowrap"
              >
                {copiedId === card.id ? (
                  <>
                    <ClipboardCheck className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-[#6E6A60]" aria-hidden="true" />
                    Copy question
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
                  className="inline-flex items-center gap-1 rounded-md bg-[#181816] px-2 py-0.5 text-[11px] font-medium text-white transition-all hover:bg-[#2F2E2A] active:scale-[0.98] whitespace-nowrap"
                >
                  Solve now
                </button>
              )}
            </div>
          </div>

          <p className="mt-1 text-xs leading-snug text-[#524F48]">{card.solutionTip}</p>
          <p className="mt-1 text-xs leading-snug text-[#181816]">
            <span className="font-medium text-[#6E6A60]">Ask client:</span>{' '}
            <span className="font-medium">&ldquo;{card.solutionQuestion}&rdquo;</span>
          </p>

          {/* Inline Solve Now Form */}
          <AnimatePresence>
            {isSolving && auditItem.dimensionKey && (
              <motion.form
                key={`inline-solve-form-${card.id}`}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                onSubmit={(e) => {
                  e.preventDefault();
                  commitInlineSolve(auditItem.dimensionKey!);
                }}
                className="mt-2.5 flex flex-col gap-2 border-t border-[#E5E2D9] pt-2.5 sm:flex-row"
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
                  className="min-w-0 flex-1 rounded-md border border-[#181816] bg-white px-2.5 py-1.5 text-xs text-[#181816] placeholder:text-[#9A9589] focus:outline-none"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="submit"
                    disabled={!solveDraft.trim()}
                    className="inline-flex items-center gap-1 rounded-md bg-[#181816] px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-[#2F2E2A] active:scale-[0.98] disabled:opacity-40 whitespace-nowrap"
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
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#EDEAE1] p-1"
          role="group"
          aria-label="Filter problems and confirmed facts"
        >
          {filterButtons.map((btn) => {
            const active = filter === btn.key;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => onFilterChange(btn.key)}
                className={`relative rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#181816]' : 'text-[#5D5A52] hover:text-[#181816]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="audit-filter-thumb"
                    transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                    className="absolute inset-0 rounded-md bg-white shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">
                  {btn.label}{' '}
                  <span className="ml-1 font-mono text-[11px] text-[#78746A] tabular-nums">
                    {btn.count}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#6E6A60]">
          Click any quote to highlight it on the left
        </p>
      </div>

      {/* Zero Open Problems Banner */}
      {showProblems && modules.totalOpenProblems === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
            <div>
              <p className="text-[13px] font-semibold text-emerald-950">
                0 open problems — every essential detail is clear
              </p>
              <p className="mt-0.5 text-xs text-emerald-900">
                Ready to send a safe quote or export a Client Sign-Off Sheet.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onResolveInBrief()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#181816] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2F2E2A] whitespace-nowrap shrink-0"
          >
            Open Brief &amp; Sign-Off
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* MODULE 1: Scope & Timeline Clashes (Critical Problems + Solutions) */}
      {showProblems && modules.clashes.length > 0 && (
        <section
          aria-label="Scope and timeline clashes"
          data-testid="module-clashes"
          className="rounded-xl border border-amber-300 bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/70 px-4 py-2.5 rounded-t-xl">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-800" aria-hidden="true" />
              <h3 className="text-[13px] font-semibold text-amber-950">
                Scope &amp; Timeline Clashes
              </h3>
            </div>
            <span className="font-mono text-[11px] font-medium text-amber-900 tabular-nums">
              {modules.clashes.length} critical
            </span>
          </div>

          <div className="divide-y divide-[#EEECE4]">
            {modules.clashes.map((clash) => (
              <div key={clash.id} className="px-4 py-3">
                <h4 className="text-[13px] font-semibold text-[#181816]">{clash.tension.title}</h4>
                <p className="mt-0.5 text-xs leading-snug text-[#524F48]">{clash.tension.detail}</p>

                <div className="mt-2 rounded-lg border border-[#EAE7DE] bg-[#FAF9F5] px-3 py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-900">
                      <Lightbulb className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                      Solution · Align before quoting
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyQuestion(clash.id, clash.solutionQuestion)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#DCD8CD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#3D3B35] transition-all hover:border-[#181816] hover:text-[#181816] active:scale-[0.98] whitespace-nowrap"
                      >
                        {copiedId === clash.id ? (
                          <>
                            <ClipboardCheck className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3 text-[#6E6A60]" aria-hidden="true" />
                            Copy question
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveInBrief(clash.dimensionKey)}
                        className="rounded-md bg-[#181816] px-2 py-0.5 text-[11px] font-medium text-white transition-all hover:bg-[#2F2E2A] active:scale-[0.98] whitespace-nowrap"
                      >
                        Set realistic date
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-xs leading-snug text-[#524F48]">
                    {clash.solutionTip}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-[#181816]">
                    <span className="font-medium text-[#6E6A60]">Ask client:</span>{' '}
                    <span className="font-medium">&ldquo;{clash.solutionQuestion}&rdquo;</span>
                  </p>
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
          className="rounded-xl border border-[#E5E2D9] bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE4] px-4 py-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <h3 className="text-[13px] font-semibold text-[#181816]">Vague Words to Clarify</h3>
              <span className="text-[11px] text-[#6E6A60]">
                Subjective terms needing concrete examples or dates
              </span>
            </div>
            <span className="font-mono text-[11px] font-medium text-amber-800 tabular-nums">
              {modules.vagueProblems.length} {modules.vagueProblems.length === 1 ? 'word' : 'words'}
            </span>
          </div>
          <div className="divide-y divide-[#EEECE4]">
            {modules.vagueProblems.map(renderProblemRow)}
          </div>
        </section>
      )}

      {/* MODULE 3: Missing Details to Lock Down */}
      {showProblems && modules.missingProblems.length > 0 && (
        <section
          aria-label="Missing detail problems and solutions"
          data-testid="module-missing"
          className="rounded-xl border border-[#E5E2D9] bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE4] px-4 py-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <h3 className="text-[13px] font-semibold text-[#181816]">Missing Details to Confirm</h3>
              <span className="text-[11px] text-[#6E6A60]">
                Locked to <strong className="font-medium text-[#181816]">To be confirmed</strong> until agreed
              </span>
            </div>
            <span className="font-mono text-[11px] font-medium text-red-800 tabular-nums">
              {modules.missingProblems.length} open
            </span>
          </div>
          <div className="divide-y divide-[#EEECE4]">
            {modules.missingProblems.map(renderProblemRow)}
          </div>
        </section>
      )}

      {/* MODULE 4: Confirmed Facts (Already Clear) */}
      {showConfirmed && modules.confirmedItems.length > 0 && (
        <section
          aria-label="Confirmed facts from client message"
          data-testid="module-confirmed"
          className="rounded-xl border border-[#E5E2D9] bg-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE4] px-4 py-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <h3 className="text-[13px] font-semibold text-[#181816]">Confirmed Facts</h3>
              <span className="text-[11px] text-[#6E6A60]">Verified verbatim from message</span>
            </div>
            <span className="font-mono text-[11px] font-medium text-emerald-800 tabular-nums">
              {modules.confirmedItems.length} clear
            </span>
          </div>

          <div className="divide-y divide-[#EEECE4]">
            {modules.confirmedItems.map((item) => {
              const isSelected = activeAuditId === item.id;
              return (
                <article
                  key={item.id}
                  id={`audit-card-${item.id}`}
                  data-testid="audit-item-confirmed"
                  className={`flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 transition-colors ${
                    isSelected ? 'bg-[#F4F1E8] highlight-flash' : 'hover:bg-[#FCFBF8]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Confirmed
                      </span>
                      <span aria-hidden="true" className="text-[#D6D2C6]">
                        ·
                      </span>
                      <span className="text-[#524F48]">{item.category}</span>
                    </div>
                    <h4 className="mt-0.5 text-[13px] font-semibold text-[#181816]">{item.title}</h4>
                    <p className="text-xs text-[#524F48]">{item.detail}</p>
                  </div>

                  {item.sourceQuote && item.span && (
                    <button
                      type="button"
                      onClick={() => onSelectAuditItem(item)}
                      className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 font-mono text-[11px] text-emerald-900 transition-colors hover:bg-emerald-100 shrink-0"
                    >
                      <Quote className="h-2.5 w-2.5 shrink-0 opacity-70" aria-hidden="true" />
                      <span>&ldquo;{item.sourceQuote}&rdquo;</span>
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
