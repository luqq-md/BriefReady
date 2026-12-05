import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { AuditItem, BriefAnalysis, DomainLensOption } from '../engine/types';

interface PinnedRequestPaneProps {
  analysis: BriefAnalysis;
  activeAuditId: string | null;
  onSelectSpanFromRequest: (auditId: string) => void;
  onChangeDomainLens: (lens: DomainLensOption) => void;
  onReanalyzeRequest: (updatedText: string, lens: DomainLensOption) => void;
  isReanalyzing: boolean;
}

interface TextSegment {
  text: string;
  start: number;
  end: number;
  linkedItem?: AuditItem;
}

const DOMAIN_LENSES: DomainLensOption[] = ['Auto', 'General', 'Website', 'Web/Mobile App', 'Design'];

/**
 * Splits originalRequest into non-overlapping interactive highlight segments
 * strictly based on verified verbatim character offsets.
 */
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

  useEffect(() => {
    setIsEditingOriginal(false);
    setDraftRequestText(analysis.originalRequest);
    setShowQuoteDetails(false);
  }, [analysis.id, analysis.originalRequest]);

  const segments = useMemo(
    () => buildHighlightedSegments(analysis.originalRequest, analysis.auditItems),
    [analysis.originalRequest, analysis.auditItems],
  );

  const confirmedCount = analysis.auditItems.filter((i) => i.status === 'confirmed').length;
  const unclearCount = analysis.auditItems.filter((i) => i.status === 'unclear').length;
  const missingCount = analysis.auditItems.filter((i) => i.status === 'missing').length;
  const clashCount = analysis.tensions.length;
  const vaguenessPct = Math.round(analysis.mlSummary.overallAmbiguityScore * 100);

  return (
    <aside
      aria-label="Client original message"
      className="flex flex-col gap-2.5"
    >
      {/* Compact Pinned Original Message Card with Studio Obsidian Header */}
      <div className="overflow-hidden rounded-xl border border-[#D8D4C9] bg-white shadow-[0_12px_28px_-22px_rgba(24,24,22,0.35)]">
        <div className="flex items-center justify-between gap-2 bg-[#161614] px-3.5 py-2.5 text-[#F4F2EC]">
          <div className="min-w-0">
            <h2 className="text-xs font-semibold tracking-tight text-white">
              Client&apos;s Message
            </h2>
          </div>

          {!isEditingOriginal ? (
            <button
              type="button"
              onClick={() => {
                setDraftRequestText(analysis.originalRequest);
                setIsEditingOriginal(true);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/8 px-2 py-0.5 text-[11px] font-medium text-[#F4F2EC] transition-colors hover:border-white/40 hover:bg-white/15 whitespace-nowrap shrink-0"
            >
              <Edit3 className="h-3 w-3 text-[#C8C3B8]" aria-hidden="true" />
              Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditingOriginal(false)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-[#C8C3B8] hover:bg-white/10 hover:text-white"
            >
              <X className="h-3 w-3" aria-hidden="true" />
              Cancel
            </button>
          )}
        </div>

        <div className="p-3">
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
                className="w-full rounded-lg border border-[#DCD8CD] bg-white px-3 py-2 text-xs leading-relaxed text-[#181816] focus:border-[#181816] focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingOriginal(false)}
                  className="rounded-md border border-[#E5E2D9] px-2.5 py-1 text-xs font-medium text-[#524F48] hover:bg-[#FAF9F5]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isReanalyzing || draftRequestText.trim().length < 3}
                  onClick={() => {
                    setIsEditingOriginal(false);
                    onReanalyzeRequest(draftRequestText, analysis.selectedDomain);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#181816] px-3 py-1 text-xs font-medium text-white hover:bg-[#2F2E2A] disabled:opacity-50"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  {isReanalyzing ? 'Checking…' : 'Check again'}
                </button>
              </div>
            </div>
          ) : (
            <div
              data-testid="pinned-request-body"
              className="max-h-44 overflow-y-auto rounded-lg border border-[#EEECE4] bg-[#FAF9F5] p-2.5 text-[13px] leading-6 text-[#181816] whitespace-pre-wrap break-words pane-scroll"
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
                    className={`inline rounded px-1 py-0.5 text-left font-medium transition-colors ${
                      isConfirmed
                        ? 'border-b-2 border-emerald-700 bg-emerald-100/80 text-emerald-950 hover:bg-emerald-200/80'
                        : 'border-b-2 border-amber-700 bg-amber-100/90 text-amber-950 hover:bg-amber-200/90'
                    } ${isSelected ? 'ring-2 ring-[#181816] ring-offset-1 highlight-flash' : ''}`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact Combined Legend + Project Type Row */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEECE4] pt-2 text-[11px] text-[#5D5A52]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-xs border-b-2 border-emerald-700 bg-emerald-200" />
                <span>
                  Clear (<span className="font-mono tabular-nums">{confirmedCount}</span>)
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-xs border-b-2 border-amber-700 bg-amber-200" />
                <span>
                  Vague (<span className="font-mono tabular-nums">{unclearCount}</span>)
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <label htmlFor="domain-lens-select" className="sr-only">
                Project type
              </label>
              <select
                id="domain-lens-select"
                aria-label="Project type"
                value={analysis.selectedDomain}
                disabled={isReanalyzing}
                onChange={(e) => onChangeDomainLens(e.target.value as DomainLensOption)}
                className="rounded-md border border-[#DCD8CD] bg-white px-2 py-0.5 text-[11px] font-medium text-[#181816] focus:border-[#181816] focus:outline-none"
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
            <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-emerald-800">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              <span className="font-mono tabular-nums">{analysis.piiRedactionCount}</span> contact{' '}
              {analysis.piiRedactionCount === 1 ? 'detail' : 'details'} hidden
            </p>
          )}

          {/* Compact Latest Client Follow-Up Reply (when present) */}
          {analysis.replyHistory.length > 0 && (
            <div className="mt-3 border-t border-[#EEECE4] pt-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#181816]">Client Reply</span>
                <span className="font-mono text-emerald-800 tabular-nums">
                  +{analysis.replyHistory[0].resolvedDimensions.length} confirmed
                </span>
              </div>
              <p className="mt-1 max-h-24 overflow-y-auto rounded-md border border-emerald-200/80 bg-emerald-50/40 px-2.5 py-1.5 text-xs leading-relaxed text-[#181816] pane-scroll">
                &ldquo;{analysis.replyHistory[0].replyText}&rdquo;
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Compact Collapsible Quote & Clarity Check Bar */}
      <div className="rounded-xl border border-[#E5E2D9] bg-white px-3.5 py-2">
        <button
          type="button"
          onClick={() => setShowQuoteDetails((prev) => !prev)}
          aria-expanded={showQuoteDetails}
          className="flex w-full items-center justify-between gap-2 text-left text-xs"
        >
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800 whitespace-nowrap">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="font-mono tabular-nums">{analysis.grounding.groundingAccuracyPct}%</span>{' '}
            exact quotes
          </span>

          <span className="inline-flex items-center gap-2 text-[11px] text-[#6E6A60] whitespace-nowrap">
            <span className="font-mono tabular-nums">{vaguenessPct}% vague</span>
            <span className="inline-flex items-center gap-0.5 font-medium text-[#524F48]">
              {showQuoteDetails ? 'Hide' : 'Details'}
              {showQuoteDetails ? (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </span>
          </span>
        </button>

        <AnimatePresence initial={false}>
          {showQuoteDetails && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2.5 border-t border-[#EEECE4] pt-2.5"
            >
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <p className="text-[#6E6A60]">Vagueness</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#181816] tabular-nums">
                    {vaguenessPct}%
                  </p>
                </div>
                <div>
                  <p className="text-[#6E6A60]">Quotes</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#181816] tabular-nums">
                    {analysis.grounding.verifiedCount}/{analysis.grounding.totalClaimsChecked}
                  </p>
                </div>
                <div>
                  <p className="text-[#6E6A60]">Blocked</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#181816] tabular-nums">
                    {analysis.grounding.blockedCount}
                  </p>
                </div>
              </div>

              {analysis.mlSummary.sentences.length > 0 && (
                <div className="mt-2.5 divide-y divide-[#EEECE4] border-t border-[#EEECE4]">
                  {analysis.mlSummary.sentences.map((sent, idx) => (
                    <div
                      key={`${sent.start}-${idx}`}
                      className="flex items-start justify-between gap-2 py-1.5 text-[11px]"
                    >
                      <p className="line-clamp-2 text-[#3D3B35]">&ldquo;{sent.text}&rdquo;</p>
                      <span
                        className={`shrink-0 font-medium whitespace-nowrap ${
                          sent.label === 'Subjective/Vague' ? 'text-amber-800' : 'text-emerald-800'
                        }`}
                      >
                        {Math.round(sent.ambiguityScore * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <p className="mt-2 border-t border-[#EEECE4] pt-2 text-[11px] text-[#6E6A60]">
                {analysis.grounding.engineUsed === 'hybrid_gemini'
                  ? 'AI + Quote Checker'
                  : 'Instant Offline Check'}{' '}
                · <span className="font-mono tabular-nums">{analysis.grounding.latencyMs}ms</span>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Compact Brief Health Snapshot Matrix (fills left co-pilot rail purposefully) */}
      <div className="grid grid-cols-4 divide-x divide-[#EEECE4] rounded-xl border border-[#E2DFD5] bg-white text-center">
        <div className="px-2 py-2.5">
          <p
            className={`font-mono text-sm font-semibold tabular-nums ${
              clashCount > 0 ? 'text-red-800' : 'text-[#181816]'
            }`}
          >
            {clashCount}
          </p>
          <p className="mt-0.5 text-[10px] text-[#6E6A60]">Clashes</p>
        </div>
        <div className="px-2 py-2.5">
          <p
            className={`font-mono text-sm font-semibold tabular-nums ${
              unclearCount > 0 ? 'text-amber-800' : 'text-[#181816]'
            }`}
          >
            {unclearCount}
          </p>
          <p className="mt-0.5 text-[10px] text-[#6E6A60]">Vague</p>
        </div>
        <div className="px-2 py-2.5">
          <p
            className={`font-mono text-sm font-semibold tabular-nums ${
              missingCount > 0 ? 'text-red-800' : 'text-[#181816]'
            }`}
          >
            {missingCount}
          </p>
          <p className="mt-0.5 text-[10px] text-[#6E6A60]">Missing</p>
        </div>
        <div className="px-2 py-2.5">
          <p className="font-mono text-sm font-semibold text-emerald-800 tabular-nums">
            {confirmedCount}
          </p>
          <p className="mt-0.5 text-[10px] text-[#6E6A60]">Clear</p>
        </div>
      </div>
    </aside>
  );
}
