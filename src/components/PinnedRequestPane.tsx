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
    <aside aria-label="Client original message and live updated brief" className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] shadow-[0_1px_3px_rgba(17,19,23,0.04)] dark:border-[#344866] dark:bg-[#233146]">
        {/* Quiet Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-2.5 dark:border-[#2F415B]">
          <h2 className="text-xs font-semibold tracking-tight text-[#111317] dark:text-[#F3F4F6]">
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
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-50 whitespace-nowrap shrink-0 dark:text-emerald-400 dark:hover:bg-emerald-500/15"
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
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[#5C6170] transition-colors hover:bg-[#E4EEF8] hover:text-[#111317] whitespace-nowrap shrink-0 dark:text-[#98A0B0] dark:hover:bg-[#2F415C] dark:hover:text-white"
              >
                <Edit3 className="h-3 w-3" aria-hidden="true" />
                Edit
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingOriginal(false)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[#5C6170] hover:bg-[#E4EEF8] hover:text-[#111317] dark:text-[#98A0B0] dark:hover:bg-[#2F415C] dark:hover:text-white"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Message Body */}
        <div className="px-4 py-3.5">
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
                className="w-full rounded-lg border border-[#C5D6E8] bg-[#EEF4FB] px-3 py-2 text-xs leading-relaxed text-[#142030] focus:border-[#1E2E45] focus:bg-[#F8FBFF] focus:outline-none dark:border-[#3E5576] dark:bg-[#182435] dark:text-[#F0F5FC] dark:focus:border-[#89A5C7]"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingOriginal(false)}
                  className="rounded-md border border-[#C5D6E8] px-2.5 py-1 text-xs font-medium text-[#4B5E75] hover:bg-[#E4EEF8] dark:border-[#3E5576] dark:text-[#A8BDD6] dark:hover:bg-[#2F415C]"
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
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1B2B40] px-3 py-1 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] disabled:opacity-50 dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  {isReanalyzing ? 'Checking…' : 'Check again'}
                </button>
              </div>
            </div>
          ) : (
            <div
              data-testid="pinned-request-body"
              className="max-h-56 overflow-y-auto text-[14px] leading-7 text-[#111317] whitespace-pre-wrap break-words dark:text-[#F3F4F6] pane-scroll"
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
                        ? 'border-b-2 border-emerald-600 bg-emerald-50 text-emerald-950 hover:bg-emerald-100 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30'
                        : 'border-b-2 border-amber-500 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-200 dark:hover:bg-amber-500/30'
                    } ${isSelected ? 'ring-2 ring-[#1E2E45] ring-offset-1 dark:ring-[#DCEAF9] dark:ring-offset-[#233146] highlight-flash' : ''}`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact Legend + Project Type Row */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE7F4] pt-2.5 text-[11px] text-[#6E7482] dark:border-[#2F415B] dark:text-[#8E96A8]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-xs bg-emerald-500" />
                <span>
                  Clear{' '}
                  <span className="font-mono text-[#111317] dark:text-[#F3F4F6] tabular-nums">
                    {confirmedCount}
                  </span>
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-xs bg-amber-500" />
                <span>
                  Vague{' '}
                  <span className="font-mono text-[#111317] dark:text-[#F3F4F6] tabular-nums">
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
                className="rounded-md border border-[#C9D9EA] bg-[#EEF4FB] px-2 py-0.5 text-[11px] font-medium text-[#111317] focus:border-[#111317] focus:outline-none dark:border-[#3E5576] dark:bg-[#2A3A52] dark:text-[#F3F4F6] dark:focus:border-[#9CA3AF]"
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
            <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              <span className="font-mono tabular-nums">{analysis.piiRedactionCount}</span> contact{' '}
              {analysis.piiRedactionCount === 1 ? 'detail' : 'details'} hidden
            </p>
          )}

          {/* Latest Client Follow-Up Reply (when present) */}
          {analysis.replyHistory.length > 0 && (
            <div className="mt-3 border-t border-[#DCE7F4] pt-2.5 dark:border-[#2F415B]">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#111317] dark:text-[#F3F4F6]">Client reply</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                  +{analysis.replyHistory[0].resolvedDimensions.length} confirmed
                </span>
              </div>
              <p className="mt-1 max-h-24 overflow-y-auto text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5] pane-scroll">
                &ldquo;{analysis.replyHistory[0].replyText}&rdquo;
              </p>
            </div>
          )}
        </div>

        {/* Integrated Collapsible Verification Footer */}
        <div className="border-t border-[#DCE7F4] bg-[#EEF4FB] px-4 py-2.5 dark:border-[#2F415B] dark:bg-[#1E2B3E]">
          <button
            type="button"
            onClick={() => setShowQuoteDetails((prev) => !prev)}
            aria-expanded={showQuoteDetails}
            className="flex w-full items-center justify-between gap-2 text-left text-[11px]"
          >
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">{analysis.grounding.groundingAccuracyPct}%</span>{' '}
              verbatim quotes
            </span>

            <span className="inline-flex items-center gap-1 font-medium text-[#6E7482] hover:text-[#111317] whitespace-nowrap dark:text-[#8E96A8] dark:hover:text-white">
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
                transition={{ duration: 0.13, ease: [0.16, 1, 0.3, 1] }}
                className="mt-2.5 border-t border-[#D1DFEE] pt-2.5 dark:border-[#2F415B]"
              >
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <p className="text-[#707685] dark:text-[#8E96A8]">Vagueness</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#111317] dark:text-[#F3F4F6] tabular-nums">
                      {vaguenessPct}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[#707685] dark:text-[#8E96A8]">Verified</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#111317] dark:text-[#F3F4F6] tabular-nums">
                      {analysis.grounding.verifiedCount}/{analysis.grounding.totalClaimsChecked}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#707685] dark:text-[#8E96A8]">Blocked</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#111317] dark:text-[#F3F4F6] tabular-nums">
                      {analysis.grounding.blockedCount}
                    </p>
                  </div>
                </div>

                {analysis.mlSummary.sentences.length > 0 && (
                  <div className="mt-2 divide-y divide-[#D1DFEE] border-t border-[#D1DFEE] dark:divide-[#2F415B] dark:border-[#2F415B]">
                    {analysis.mlSummary.sentences.map((sent, idx) => (
                      <div
                        key={`${sent.start}-${idx}`}
                        className="flex items-start justify-between gap-2 py-1.5 text-[11px]"
                      >
                        <p className="line-clamp-2 text-[#525763] dark:text-[#A1A7B5]">
                          &ldquo;{sent.text}&rdquo;
                        </p>
                        <span
                          className={`shrink-0 font-mono font-medium whitespace-nowrap tabular-nums ${
                            sent.label === 'Subjective/Vague'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-emerald-700 dark:text-emerald-400'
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
        className="overflow-hidden rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] shadow-[0_1px_3px_rgba(17,19,23,0.04)] dark:border-[#344866] dark:bg-[#233146]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-2.5 dark:border-[#2F415B]">
          <div className="flex min-w-0 items-center gap-1.5">
            <FileText
              className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <h2 className="truncate text-xs font-semibold tracking-tight text-[#142030] dark:text-[#F0F5FC]">
              Updated brief
            </h2>
            <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
              {liveSummary.readinessPct}%
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyUpdatedBrief}
            className="inline-flex items-center gap-1 rounded-md border border-[#C5D6E8] bg-[#EEF4FB] px-2 py-0.5 text-[11px] font-medium text-[#34475E] transition-colors hover:border-[#1E2E45] hover:text-[#142030] whitespace-nowrap shrink-0 dark:border-[#3E5576] dark:bg-[#1E2B3E] dark:text-[#DCE7F5] dark:hover:text-[#F8FBFF]"
          >
            {copiedUpdatedBrief ? (
              <>
                <ClipboardCheck
                  className="h-3 w-3 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                Copy brief
              </>
            )}
          </button>
        </div>

        {/* Solved & Confirmed Entries List */}
        <div className="px-4 py-3">
          {liveSummary.solvedEntries.length === 0 ? (
            <p className="text-xs leading-relaxed text-[#556982] dark:text-[#9BB0CB]">
              Answer questions on the right to see every solved detail and your updated request
              build up here in real time.
            </p>
          ) : (
            <ul className="space-y-2.5" data-testid="live-solved-list">
              {liveSummary.solvedEntries.map((entry) => (
                <li
                  key={entry.id}
                  className="border-b border-[#DCE7F4] pb-2 last:border-b-0 last:pb-0 dark:border-[#2F415B]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-[#142030] dark:text-[#F0F5FC]">
                      <CheckCircle2
                        className="h-3 w-3 shrink-0 text-emerald-700 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <span className="truncate">{entry.label}</span>
                    </span>
                    <span className="font-mono text-[10px] text-[#556982] dark:text-[#9BB0CB] whitespace-nowrap shrink-0">
                      {entry.resolvedVia === 'manual'
                        ? 'Solved'
                        : entry.resolvedVia === 'client_reply'
                          ? 'Client reply'
                          : 'From message'}
                    </span>
                  </div>
                  <p className="mt-0.5 pl-4.5 text-xs leading-snug text-[#273B53] dark:text-[#DCE7F5]">
                    {entry.answer}
                  </p>
                  {entry.questionAsked && (
                    <p className="mt-0.5 pl-4.5 text-[10px] leading-snug text-[#60758E] dark:text-[#8FA5C2]">
                      Asked: &ldquo;{entry.questionAsked}&rdquo;
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Live Assembled Request Preview */}
        <div className="border-t border-[#DCE7F4] bg-[#EEF4FB] px-4 py-2.5 dark:border-[#2F415B] dark:bg-[#1E2B3E]">
          <button
            type="button"
            onClick={() => setShowAssembledRequest((prev) => !prev)}
            aria-expanded={showAssembledRequest}
            className="flex w-full items-center justify-between gap-2 text-left text-[11px]"
          >
            <span className="font-semibold text-[#142030] dark:text-[#F0F5FC]">
              How your request reads now
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#556982] dark:text-[#9BB0CB]">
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
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                data-testid="live-assembled-request"
                className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-[#D1DFEE] bg-[#F7FAFE] p-2.5 font-sans text-[11px] leading-relaxed text-[#1F3147] whitespace-pre-wrap break-words dark:border-[#344866] dark:bg-[#182435] dark:text-[#DCE7F5] pane-scroll"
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
