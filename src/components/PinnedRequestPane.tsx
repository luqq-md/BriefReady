import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Edit3,
  FileText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { buildLiveRequestSummary } from '../engine/liveBriefSummary';
import type { AuditItem, BriefAnalysis, DomainLensOption } from '../engine/types';
import { copyToClipboard } from '../utils/storage';

interface PinnedRequestPaneProps {
  analysis: BriefAnalysis;
  activeAuditId: string | null;
  onSelectSpanFromRequest: (auditId: string) => void;
  onChangeDomainLens: (lens: DomainLensOption) => void;
  onReanalyzeRequest: (
    updatedText: string,
    lens: DomainLensOption,
    forceMode?: 'hybrid' | 'offline_ml',
  ) => void;
  isReanalyzing: boolean;
}

interface TextSegment {
  text: string;
  start: number;
  end: number;
  linkedItem?: AuditItem;
}

const DOMAIN_LENSES: DomainLensOption[] = ['Auto', 'General', 'Website', 'Web/Mobile App', 'Design'];

function buildHighlightedSegments(text: string, items: AuditItem[]): TextSegment[] {
  const spannedItems = items
    .filter(
      (i): i is AuditItem & { span: { quote: string; start: number; end: number } } =>
        Boolean(i.span) && (i.status === 'confirmed' || i.status === 'unclear'),
    )
    .sort((a, b) => {
      if (a.span.start !== b.span.start) return a.span.start - b.span.start;
      if (a.status !== b.status) return a.status === 'unclear' ? -1 : 1;
      return b.span.end - b.span.start - (a.span.end - a.span.start);
    });

  const nonOverlapping: Array<AuditItem & { span: { quote: string; start: number; end: number } }> = [];
  let cursor = 0;
  for (const item of spannedItems) {
    if (item.span.start >= cursor && item.span.end <= text.length && item.span.end > item.span.start) {
      nonOverlapping.push(item);
      cursor = item.span.end;
    }
  }

  const segments: TextSegment[] = [];
  let pos = 0;
  for (const item of nonOverlapping) {
    if (item.span.start > pos) {
      segments.push({
        text: text.slice(pos, item.span.start),
        start: pos,
        end: item.span.start,
      });
    }
    segments.push({
      text: text.slice(item.span.start, item.span.end),
      start: item.span.start,
      end: item.span.end,
      linkedItem: item,
    });
    pos = item.span.end;
  }

  if (pos < text.length) {
    segments.push({
      text: text.slice(pos),
      start: pos,
      end: text.length,
    });
  }

  return segments;
}

export function PinnedRequestPane({
  analysis,
  activeAuditId,
  onSelectSpanFromRequest,
  onChangeDomainLens,
  onReanalyzeRequest,
  isReanalyzing,
}: PinnedRequestPaneProps) {
  const [isEditingOriginal, setIsEditingOriginal] = useState(false);
  const [draftRequestText, setDraftRequestText] = useState(analysis.originalRequest);
  const [showQuoteDetails, setShowQuoteDetails] = useState(false);
  const [copiedUpdatedBrief, setCopiedUpdatedBrief] = useState(false);
  const [showAssembledRequest, setShowAssembledRequest] = useState(false);

  useEffect(() => {
    setIsEditingOriginal(false);
    setDraftRequestText(analysis.originalRequest);
    setShowQuoteDetails(false);
    setCopiedUpdatedBrief(false);
    setShowAssembledRequest(false);
  }, [analysis.id, analysis.originalRequest]);

  const segments = useMemo(
    () => buildHighlightedSegments(analysis.originalRequest, analysis.auditItems),
    [analysis.originalRequest, analysis.auditItems],
  );
  const liveSummary = useMemo(() => buildLiveRequestSummary(analysis), [analysis]);

  // Automatically reveal the assembled request preview once the user solves at least 1 item
  useEffect(() => {
    if (liveSummary.userSolvedCount > 0) {
      setShowAssembledRequest(true);
    }
  }, [liveSummary.userSolvedCount]);

  const handleCopyUpdatedBrief = async () => {
    const ok = await copyToClipboard(liveSummary.assembledRequestText);
    if (ok) {
      setCopiedUpdatedBrief(true);
      window.setTimeout(() => setCopiedUpdatedBrief(false), 1800);
    }
  };

  const confirmedCount = analysis.auditItems.filter((i) => i.status === 'confirmed').length;
  const unclearCount = analysis.auditItems.filter((i) => i.status === 'unclear').length;
  const vaguenessPct = Math.round(analysis.mlSummary.overallAmbiguityScore * 100);
  const isOfflineOnly = analysis.grounding.engineUsed === 'offline_ml';

  return (
    <aside aria-label="Client original message and live updated brief" className="space-y-3.5">
      <div className="overflow-hidden rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_3px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
        {/* Calm Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#E2ECF6]/90 px-4 py-3 dark:border-[#2A3B52]">
          <h2 className="text-xs font-semibold tracking-tight text-[#172333] dark:text-[#F2F7FC]">
            Client&apos;s message
          </h2>

          <div className="flex items-center gap-1">
            {!isEditingOriginal && isOfflineOnly && (
              <button
                type="button"
                disabled={isReanalyzing}
                onClick={() =>
                  onReanalyzeRequest(analysis.originalRequest, analysis.selectedDomain, 'hybrid')
                }
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-50 whitespace-nowrap shrink-0 dark:text-emerald-300 dark:hover:bg-emerald-500/15"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {isReanalyzing ? 'Checking…' : 'AI check'}
              </button>
            )}

            {!isEditingOriginal ? (
              <button
                type="button"
                onClick={() => {
                  setDraftRequestText(analysis.originalRequest);
                  setIsEditingOriginal(true);
                }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[#546880] transition-colors hover:bg-[#E7F0F9] hover:text-[#172333] whitespace-nowrap shrink-0 dark:text-[#96ACC7] dark:hover:bg-[#2C3E58] dark:hover:text-[#F6FAFF]"
              >
                <Edit3 className="h-3 w-3" aria-hidden="true" />
                Edit
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingOriginal(false)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[#546880] hover:bg-[#E7F0F9] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:bg-[#2C3E58] dark:hover:text-[#F6FAFF]"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Message Body */}
        <div className="px-4 py-4">
          {isEditingOriginal ? (
            <div className="space-y-2.5">
              <label htmlFor="edit-original-request" className="sr-only">
                Edit client message
              </label>
              <textarea
                id="edit-original-request"
                value={draftRequestText}
                onChange={(e) => setDraftRequestText(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-[#CBD9E8] bg-[#EEF4FA] px-3 py-2.5 text-xs leading-relaxed text-[#172333] focus:border-[#2B4C73] focus:bg-[#F9FCFF] focus:outline-none dark:border-[#3A4F6D] dark:bg-[#172233] dark:text-[#EEF4FB] dark:focus:border-[#7EA4CE]"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingOriginal(false)}
                  className="rounded-lg border border-[#CBD9E8] px-2.5 py-1 text-xs font-medium text-[#52657D] hover:bg-[#E7F0F9] dark:border-[#3A4F6D] dark:text-[#A4B8D0] dark:hover:bg-[#2C3E58]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isReanalyzing || draftRequestText.trim().length < 3}
                  onClick={() => {
                    setIsEditingOriginal(false);
                    onReanalyzeRequest(draftRequestText, analysis.selectedDomain, 'hybrid');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D2F45] px-3 py-1 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] disabled:opacity-50 dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  {isReanalyzing ? 'Checking…' : 'Check again'}
                </button>
              </div>
            </div>
          ) : (
            <div
              data-testid="pinned-request-body"
              className="max-h-56 overflow-y-auto text-[14px] leading-7 text-[#172333] whitespace-pre-wrap break-words dark:text-[#EEF4FB] pane-scroll"
            >
              {segments.map((seg, idx) => {
                if (!seg.linkedItem) {
                  return <span key={`${seg.start}-${idx}`}>{seg.text}</span>;
                }
                const item = seg.linkedItem;
                const isSelected = activeAuditId === item.id;
                const isConfirmed = item.status === 'confirmed';

                return (
                  <button
                    key={`${item.id}-${seg.start}`}
                    id={`request-span-${item.id}`}
                    type="button"
                    onClick={() => onSelectSpanFromRequest(item.id)}
                    aria-label={`${isConfirmed ? 'Confirmed' : 'Vague'} quote: ${seg.text}. Jump to review note.`}
                    className={`inline rounded-sm px-1 py-0.5 text-left font-medium transition-colors ${
                      isConfirmed
                        ? 'border-b-2 border-emerald-500/80 bg-emerald-50 text-emerald-950 hover:bg-emerald-100/80 dark:border-emerald-400/80 dark:bg-emerald-400/15 dark:text-emerald-200 dark:hover:bg-emerald-400/25'
                        : 'border-b-2 border-amber-500/80 bg-amber-50 text-amber-950 hover:bg-amber-100/80 dark:border-amber-400/80 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25'
                    } ${isSelected ? 'ring-2 ring-[#2B4C73] ring-offset-1 dark:ring-[#93C5FD] dark:ring-offset-[#1E2B3E] highlight-flash' : ''}`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact Legend + Project Type */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2ECF6] pt-3 text-[11px] text-[#647992] dark:border-[#2A3B52] dark:text-[#8BA2BE]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
                <span>
                  Clear{' '}
                  <span className="font-mono text-[#172333] dark:text-[#EEF4FB] tabular-nums">
                    {confirmedCount}
                  </span>
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
                <span>
                  Vague{' '}
                  <span className="font-mono text-[#172333] dark:text-[#EEF4FB] tabular-nums">
                    {unclearCount}
                  </span>
                </span>
              </span>
            </div>

            <div>
              <label htmlFor="domain-lens-select" className="sr-only">
                Project type
              </label>
              <select
                id="domain-lens-select"
                aria-label="Project type"
                value={analysis.selectedDomain}
                disabled={isReanalyzing}
                onChange={(e) => onChangeDomainLens(e.target.value as DomainLensOption)}
                className="rounded-lg border border-[#CBD9E8] bg-[#EEF4FA] px-2 py-1 text-[11px] font-medium text-[#172333] focus:border-[#2B4C73] focus:outline-none dark:border-[#3A4F6D] dark:bg-[#26364D] dark:text-[#EEF4FB] dark:focus:border-[#7EA4CE]"
              >
                {DOMAIN_LENSES.map((lens) => (
                  <option key={lens} value={lens}>
                    {lens === 'Auto' ? `Auto (${analysis.detectedDomain})` : lens}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {analysis.piiRedacted && analysis.piiRedactionCount > 0 && (
            <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              <span className="font-mono tabular-nums">{analysis.piiRedactionCount}</span> contact{' '}
              {analysis.piiRedactionCount === 1 ? 'detail' : 'details'} hidden
            </p>
          )}

          {analysis.replyHistory.length > 0 && (
            <div className="mt-3.5 border-t border-[#E2ECF6] pt-3 dark:border-[#2A3B52]">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#172333] dark:text-[#EEF4FB]">Client reply</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-300 tabular-nums">
                  +{analysis.replyHistory[0].resolvedDimensions.length} confirmed
                </span>
              </div>
              <p className="mt-1 max-h-24 overflow-y-auto text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0] pane-scroll">
                &ldquo;{analysis.replyHistory[0].replyText}&rdquo;
              </p>
            </div>
          )}
        </div>

        {/* Quiet Quote Verification Footer */}
        <div className="border-t border-[#E2ECF6]/90 bg-[#F1F6FC]/75 px-4 py-2.5 dark:border-[#2A3B52] dark:bg-[#1A2637]/80">
          <button
            type="button"
            onClick={() => setShowQuoteDetails((prev) => !prev)}
            aria-expanded={showQuoteDetails}
            className="flex w-full items-center justify-between gap-2 text-left text-[11px]"
          >
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">{analysis.grounding.groundingAccuracyPct}%</span>{' '}
              exact quotes
            </span>

            <span className="inline-flex items-center gap-1 font-medium text-[#647992] hover:text-[#172333] whitespace-nowrap dark:text-[#8BA2BE] dark:hover:text-[#F6FAFF]">
              {showQuoteDetails ? 'Hide' : 'Details'}
              {showQuoteDetails ? (
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
              )}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {showQuoteDetails && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.13, ease: [0.22, 1, 0.36, 1] }}
                className="mt-2.5 border-t border-[#DCE7F4] pt-2.5 dark:border-[#2A3B52]"
              >
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <p className="text-[#647992] dark:text-[#8BA2BE]">Vagueness</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#172333] dark:text-[#EEF4FB] tabular-nums">
                      {vaguenessPct}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[#647992] dark:text-[#8BA2BE]">Verified</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#172333] dark:text-[#EEF4FB] tabular-nums">
                      {analysis.grounding.verifiedCount}/{analysis.grounding.totalClaimsChecked}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#647992] dark:text-[#8BA2BE]">Blocked</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#172333] dark:text-[#EEF4FB] tabular-nums">
                      {analysis.grounding.blockedCount}
                    </p>
                  </div>
                </div>

                {analysis.mlSummary.sentences.length > 0 && (
                  <div className="mt-2 divide-y divide-[#DCE7F4] border-t border-[#DCE7F4] dark:divide-[#2A3B52] dark:border-[#2A3B52]">
                    {analysis.mlSummary.sentences.map((sent, idx) => (
                      <div
                        key={`${sent.start}-${idx}`}
                        className="flex items-start justify-between gap-2 py-1.5 text-[11px]"
                      >
                        <p className="line-clamp-2 text-[#52657D] dark:text-[#A4B8D0]">
                          &ldquo;{sent.text}&rdquo;
                        </p>
                        <span
                          className={`shrink-0 font-mono font-medium whitespace-nowrap tabular-nums ${
                            sent.label === 'Subjective/Vague'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {Math.round(sent.ambiguityScore * 100)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Live Updated Brief & Solved Items Card */}
      <section
        aria-label="Updated brief and solved items"
        data-testid="live-updated-brief"
        className="overflow-hidden rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_3px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#E2ECF6]/90 px-4 py-3 dark:border-[#2A3B52]">
          <div className="flex min-w-0 items-center gap-1.5">
            <FileText
              className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300"
              aria-hidden="true"
            />
            <h2 className="truncate text-xs font-semibold tracking-tight text-[#172333] dark:text-[#F2F7FC]">
              Your updated brief
            </h2>
            <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums whitespace-nowrap">
              {liveSummary.readinessPct}%
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyUpdatedBrief}
            className="inline-flex items-center gap-1 rounded-lg border border-[#CBD9E8] bg-[#EEF4FA] px-2.5 py-1 text-[11px] font-medium text-[#34475E] transition-colors hover:border-[#9EB5CF] hover:text-[#172333] whitespace-nowrap shrink-0 dark:border-[#3A4F6D] dark:bg-[#1B283A] dark:text-[#DCE7F5] dark:hover:text-[#F8FBFF]"
          >
            {copiedUpdatedBrief ? (
              <>
                <ClipboardCheck
                  className="h-3 w-3 text-emerald-700 dark:text-emerald-300"
                  aria-hidden="true"
                />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>

        {/* Solved & Confirmed Entries List */}
        <div className="px-4 py-3.5">
          {liveSummary.solvedEntries.length === 0 ? (
            <p className="text-xs leading-relaxed text-[#5B7089] dark:text-[#96ACC7]">
              As you add answers on the right, every solved detail appears here and updates your
              brief live.
            </p>
          ) : (
            <ul className="space-y-3" data-testid="live-solved-list">
              {liveSummary.solvedEntries.map((entry) => (
                <li
                  key={entry.id}
                  className="border-b border-[#E2ECF6] pb-2.5 last:border-b-0 last:pb-0 dark:border-[#2A3B52]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-[11.5px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
                      <CheckCircle2
                        className="h-3 w-3 shrink-0 text-emerald-700 dark:text-emerald-300"
                        aria-hidden="true"
                      />
                      <span className="truncate">{entry.label}</span>
                    </span>
                    <span className="text-[10.5px] text-[#647992] dark:text-[#8BA2BE] whitespace-nowrap shrink-0">
                      {entry.resolvedVia === 'manual'
                        ? 'Added'
                        : entry.resolvedVia === 'client_reply'
                          ? 'Client reply'
                          : 'From message'}
                    </span>
                  </div>
                  <p className="mt-1 pl-4.5 text-xs leading-relaxed text-[#2A3F57] dark:text-[#DCE7F5]">
                    {entry.answer}
                  </p>
                  {entry.questionAsked && (
                    <p className="mt-0.5 pl-4.5 text-[10.5px] leading-snug text-[#647992] dark:text-[#8BA2BE]">
                      Asked: &ldquo;{entry.questionAsked}&rdquo;
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Live Assembled Request Preview */}
        <div className="border-t border-[#E2ECF6]/90 bg-[#F1F6FC]/75 px-4 py-2.5 dark:border-[#2A3B52] dark:bg-[#1A2637]/80">
          <button
            type="button"
            onClick={() => setShowAssembledRequest((prev) => !prev)}
            aria-expanded={showAssembledRequest}
            className="flex w-full items-center justify-between gap-2 text-left text-[11px]"
          >
            <span className="font-semibold text-[#172333] dark:text-[#F2F7FC]">
              How your request reads now
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#647992] dark:text-[#8BA2BE]">
              {showAssembledRequest ? 'Hide' : 'Preview'}
              {showAssembledRequest ? (
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
              )}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {showAssembledRequest && (
              <motion.pre
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                data-testid="live-assembled-request"
                className="mt-2.5 max-h-44 overflow-y-auto rounded-xl border border-[#DCE7F4] bg-[#F8FBFE] p-3 font-sans text-[11.5px] leading-relaxed text-[#22354B] whitespace-pre-wrap break-words dark:border-[#2F415B] dark:bg-[#162131] dark:text-[#DCE7F5] pane-scroll"
              >
                {liveSummary.assembledRequestText}
              </motion.pre>
            )}
          </AnimatePresence>
        </div>
      </section>
    </aside>
  );
}
