import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Lock,
  MessageSquarePlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatClientQuestionsMessage } from '../engine/exportFormatter';
import { gradeBrief, type BriefLetterGrade } from '../engine/grader';
import type {
  AuditItem,
  BriefAnalysis,
  BriefDimensionKey,
  DomainLensOption,
} from '../engine/types';
import { copyToClipboard } from '../utils/storage';
import { BriefChecklistTab } from './BriefChecklistTab';
import { CompactFindingsRail } from './CompactFindingsRail';
import { HallucinationProofTab } from './HallucinationProofTab';
import { PinnedRequestPane } from './PinnedRequestPane';
import { QuestionsTab } from './QuestionsTab';
import type { SolveProgressEvent } from './ReadinessBar';

export type ReviewTab = 'audit' | 'brief' | 'questions' | 'proof';

export interface GradeJumpState {
  draftId: string;
  beforeLetter: BriefLetterGrade;
  beforeScore: number;
  afterLetter: BriefLetterGrade;
  afterScore: number;
  resolvedCount: number;
}

interface ReviewWorkspaceProps {
  activeDraft: BriefAnalysis;
  activeTab: ReviewTab;
  onTabChange: (tab: ReviewTab) => void;
  activeAuditId: string | null;
  focusedDimension: BriefDimensionKey | null;
  isAnalyzing: boolean;
  errorMessage: string | null;
  canFallbackOffline: boolean;
  redactPiiEnabled: boolean;
  showReplyDrawer: boolean;
  onToggleReplyDrawer: (show: boolean) => void;
  isReconcilingReply: boolean;
  replyError: string | null;
  replyNotice: string | null;
  gradeJump: GradeJumpState | null;
  onDismissGradeJump: () => void;
  solveProgress: SolveProgressEvent | null;
  onDismissSolveProgress: () => void;
  onBackToReviews: () => void;
  onExecuteAnalysis: (
    inputText: string,
    lens: DomainLensOption,
    mode: 'hybrid' | 'offline_ml',
    applyPiiMask: boolean,
    customTitle?: string,
    replaceDraftId?: string,
  ) => void;
  onSelectSpanFromRequest: (auditId: string) => void;
  onSelectAuditItem: (item: AuditItem) => void;
  onUpdateBriefField: (
    key: BriefDimensionKey,
    value: string,
    status: 'confirmed' | 'to_be_confirmed',
    questionAsked?: string,
  ) => void;
  onResolveVagueItem: (auditItemId: string, clarification: string, questionAsked?: string) => void;
  onResolveTension: (
    tensionId: string,
    dimensionKey: BriefDimensionKey | undefined,
    resolution: string,
    questionAsked?: string,
  ) => void;
  onReconcileReply: (replyText: string, mode: 'hybrid' | 'offline_ml') => Promise<boolean>;
  onMutateDraft: (updater: (current: BriefAnalysis) => BriefAnalysis) => void;
}

const SHORT_DIM_NAMES: Record<BriefDimensionKey, string> = {
  deliverable: 'Project',
  pages_scope: 'Pages',
  core_features: 'Features',
  content_owner: 'Content',
  target_deadline: 'Deadline',
  definition_of_done: 'Handover',
};

export function ReviewWorkspace({
  activeDraft,
  activeTab,
  onTabChange,
  activeAuditId,
  focusedDimension,
  isAnalyzing,
  errorMessage,
  canFallbackOffline,
  redactPiiEnabled,
  showReplyDrawer,
  onToggleReplyDrawer,
  isReconcilingReply,
  replyError,
  replyNotice,
  gradeJump,
  onDismissGradeJump,
  solveProgress,
  onDismissSolveProgress,
  onBackToReviews,
  onExecuteAnalysis,
  onSelectSpanFromRequest,
  onSelectAuditItem,
  onUpdateBriefField,
  onResolveVagueItem,
  onResolveTension,
  onReconcileReply,
  onMutateDraft,
}: ReviewWorkspaceProps) {
  const [copiedQs, setCopiedQs] = useState(false);
  const [jumpRequest, setJumpRequest] = useState<{ auditId: string; nonce: number } | null>(() =>
    activeAuditId ? { auditId: activeAuditId, nonce: Date.now() } : null,
  );

  const grade = gradeBrief(activeDraft);
  const openCount =
    activeDraft.tensions.length +
    activeDraft.auditItems.filter((i) => i.status !== 'confirmed').length;
  const activeQuestionsCount = activeDraft.questions.filter((q) => q.included).length;

  const railMode: 'resolve' | 'questions' | 'proof' =
    activeTab === 'questions' ? 'questions' : activeTab === 'proof' ? 'proof' : 'resolve';

  const handleJumpToAuditItem = (auditId: string) => {
    onTabChange('audit');
    onSelectSpanFromRequest(auditId);
    setJumpRequest({ auditId, nonce: Date.now() });
  };

  const handleCopyQuestions = async () => {
    const msg = formatClientQuestionsMessage(activeDraft, 'whatsapp');
    const ok = await copyToClipboard(msg);
    if (ok) {
      setCopiedQs(true);
      window.setTimeout(() => setCopiedQs(false), 1800);
    }
  };

  const handleOpenReplySection = () => {
    onToggleReplyDrawer(true);
    window.setTimeout(() => {
      document
        .getElementById('workspace-brief-checklist')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleJumpToDimension = (dimKey: BriefDimensionKey) => {
    const missingItem = activeDraft.auditItems.find(
      (i) => i.dimensionKey === dimKey && i.status === 'missing',
    );
    if (missingItem) {
      handleJumpToAuditItem(missingItem.id);
      return;
    }
    const anyItem = activeDraft.auditItems.find((i) => i.dimensionKey === dimKey);
    if (anyItem) {
      handleJumpToAuditItem(anyItem.id);
    }
  };

  const gradeBadgeStyle =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[var(--status-ok)]'
      : grade.letter === 'C'
        ? 'border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] text-[var(--status-warn)]'
        : 'border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] text-[var(--status-risk)]';

  const verdictTone =
    grade.letter === 'A' || grade.letter === 'B'
      ? 'text-[var(--status-ok)]'
      : grade.letter === 'C'
        ? 'text-[var(--status-warn)]'
        : 'text-[var(--status-risk)]';

  return (
    <motion.div
      key={`page-review-${activeDraft.id}`}
      initial={{ opacity: 0, y: 3 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      className="mx-auto w-full max-w-[1280px] px-4 pt-5 pb-14 sm:px-6"
    >
      {/* Top Command Ribbon */}
      <div className="flex flex-col gap-3.5 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 no-print">
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-3.5">
          {/* Tabular Grade & Readiness Readout */}
          <div
            data-testid="workspace-grade-readout"
            className={`flex h-11 min-w-[3.25rem] shrink-0 flex-col items-center justify-center rounded-lg border px-2 font-mono ${gradeBadgeStyle}`}
          >
            <span className="text-sm font-bold leading-none">{grade.letter}</span>
            <span className="mt-1 text-[10px] leading-none tabular-nums opacity-90">
              {grade.score}%
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--ink-muted)]">
              <button
                type="button"
                onClick={onBackToReviews}
                className="inline-flex items-center gap-1 font-medium transition-colors hover:text-[var(--ink-primary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Desk
              </button>
              <span aria-hidden="true">/</span>
              <span>{activeDraft.effectiveDomain}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${verdictTone}`}>{grade.verdict}</span>
            </div>

            <h1 className="mt-0.5 line-clamp-2 font-display text-lg font-bold tracking-[-0.02em] text-[var(--ink-primary)] sm:truncate sm:text-2xl">
              {activeDraft.title}
            </h1>
          </div>
        </div>

        {/* Right Primary Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={activeDraft.readiness.confirmedCount >= activeDraft.readiness.totalDimensions}
            onClick={handleOpenReplySection}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
            {activeDraft.readiness.confirmedCount >= activeDraft.readiness.totalDimensions
              ? 'All 6 locked'
              : 'Paste reply'}
          </button>

          {activeQuestionsCount > 0 ? (
            <button
              type="button"
              onClick={handleCopyQuestions}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
            >
              {copiedQs ? (
                <>
                  <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied {activeQuestionsCount} Qs
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy {activeQuestionsCount} Qs
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('workspace-brief-checklist')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--status-ok-solid)] px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
            >
              Sign-off sheet
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Signature Interactive 6-Slot Precision Scope Ruler */}
      <div
        aria-label="Six core scope essentials"
        data-testid="workspace-scope-ruler"
        className="mt-4 grid grid-cols-2 divide-x divide-y divide-[var(--border-hairline)] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] sm:grid-cols-6 sm:divide-y-0 no-print"
      >
        {activeDraft.briefFields.map((field) => {
          const isConfirmed = field.status === 'confirmed';
          return (
            <button
              key={field.key}
              type="button"
              onClick={() => handleJumpToDimension(field.key)}
              className={`group flex flex-col justify-between px-3.5 py-2.5 text-left transition-colors ${
                isConfirmed
                  ? 'bg-[var(--status-ok-bg)] hover:bg-[var(--status-ok-bg)]'
                  : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)]'
              }`}
            >
              <div
                className={`h-[3px] w-full rounded-[1px] ${
                  isConfirmed ? 'bg-[var(--status-ok)]' : 'bg-[var(--border-hairline)]'
                }`}
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                    {SHORT_DIM_NAMES[field.key]}
                  </p>
                  <p
                    className={`truncate font-mono text-[10px] uppercase tracking-wider ${
                      isConfirmed ? 'text-[var(--status-ok)]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {isConfirmed ? 'Locked' : 'Open'}
                  </p>
                </div>
                {isConfirmed ? (
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[var(--status-ok)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Lock
                    className="h-3 w-3 shrink-0 text-[var(--ink-muted)] opacity-60 transition-opacity group-hover:opacity-100"
                    aria-hidden="true"
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Solve Delta / Client Reply Notification */}
      <AnimatePresence>
        {solveProgress && solveProgress.draftId === activeDraft.id && (
          <motion.div
            key={solveProgress.id}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            data-testid="solve-progress-banner"
            className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] px-4 py-2.5 text-xs text-[var(--ink-primary)] no-print"
          >
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-ok)]" />
              <span className="font-semibold">{solveProgress.label} locked:</span>
              <span className="max-w-md truncate text-[var(--ink-secondary)]">
                {solveProgress.answer}
              </span>
              <span className="font-mono font-semibold text-[var(--status-ok)] tabular-nums">
                {solveProgress.beforeScore}% → {solveProgress.afterScore}%
                {solveProgress.afterScore > solveProgress.beforeScore
                  ? ` (+${solveProgress.afterScore - solveProgress.beforeScore}%)`
                  : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={onDismissSolveProgress}
              aria-label="Dismiss progress update"
              className="rounded p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}

        {gradeJump && gradeJump.draftId === activeDraft.id && (
          <motion.div
            key="grade-jump-banner"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            data-testid="grade-jump-banner"
            className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] px-4 py-2.5 text-xs text-[var(--ink-primary)] no-print"
          >
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-ok)]" />
              <span className="font-semibold">Client reply synced:</span>
              <span className="inline-flex items-center gap-1 font-mono font-semibold text-[var(--status-ok)] tabular-nums">
                Grade {gradeJump.beforeLetter} ({gradeJump.beforeScore}%)
                <ArrowRight className="h-3 w-3" />
                Grade {gradeJump.afterLetter} ({gradeJump.afterScore}%)
              </span>
              <span className="text-[var(--ink-secondary)]">
                · {gradeJump.resolvedCount}{' '}
                {gradeJump.resolvedCount === 1 ? 'field' : 'fields'} verified verbatim
              </span>
            </div>
            <button
              type="button"
              onClick={onDismissGradeJump}
              aria-label="Dismiss grade jump notice"
              className="rounded p-1 text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Re-analysis error notice */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--status-risk-border)] bg-[var(--status-risk-bg)] px-4 py-2.5 text-xs text-[var(--status-risk)] no-print"
        >
          <span>{errorMessage}</span>
          {canFallbackOffline && (
            <button
              type="button"
              onClick={() =>
                onExecuteAnalysis(
                  activeDraft.originalRequest,
                  activeDraft.selectedDomain,
                  'offline_ml',
                  false,
                  activeDraft.title,
                  activeDraft.id,
                )
              }
              className="rounded-lg border border-[var(--status-risk-border)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--status-risk)] hover:bg-[var(--bg-surface-hover)]"
            >
              Run instant check
            </button>
          )}
        </div>
      )}

      {/* ASYMMETRIC 60 / 40 ARCHITECTURAL SPLIT DESK */}
      <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* SPACIOUS ~60% LEFT COLUMN: Transcript + Live 2×3 Spec Sheet + Sign-Off */}
        <div data-testid="left-message-pane" className="min-w-0 space-y-6 lg:col-span-7">
          <PinnedRequestPane
            analysis={activeDraft}
            activeAuditId={activeAuditId}
            onSelectSpanFromRequest={handleJumpToAuditItem}
            isReanalyzing={isAnalyzing}
            onChangeDomainLens={(newLens) => {
              onExecuteAnalysis(
                activeDraft.originalRequest,
                newLens,
                activeDraft.grounding.engineUsed === 'offline_ml' ? 'offline_ml' : 'hybrid',
                false,
                activeDraft.title,
                activeDraft.id,
              );
            }}
            onReanalyzeRequest={(updatedText, lens, forceMode) => {
              onExecuteAnalysis(
                updatedText,
                lens,
                forceMode ??
                  (activeDraft.grounding.engineUsed === 'offline_ml' ? 'offline_ml' : 'hybrid'),
                redactPiiEnabled,
                activeDraft.title,
                activeDraft.id,
              );
            }}
          />

          <section id="workspace-brief-checklist" className="scroll-mt-20">
            <BriefChecklistTab
              analysis={activeDraft}
              focusedDimension={focusedDimension}
              showReplyDrawer={showReplyDrawer}
              onToggleReplyDrawer={onToggleReplyDrawer}
              isReconcilingReply={isReconcilingReply}
              replyError={replyError}
              replyNotice={replyNotice}
              onReconcileReply={onReconcileReply}
              onUpdateBriefTitle={(title) => onMutateDraft((curr) => ({ ...curr, title }))}
              onUpdateBriefField={onUpdateBriefField}
              onToggleDeliverable={(id) =>
                onMutateDraft((curr) => ({
                  ...curr,
                  deliverables: curr.deliverables.map((d) =>
                    d.id === id ? { ...d, completed: !d.completed } : d,
                  ),
                }))
              }
              onUpdateDeliverableText={(id, text) =>
                onMutateDraft((curr) => ({
                  ...curr,
                  deliverables: curr.deliverables.map((d) => (d.id === id ? { ...d, text } : d)),
                }))
              }
              onAddDeliverable={(text, status) =>
                onMutateDraft((curr) => ({
                  ...curr,
                  deliverables: [
                    ...curr.deliverables,
                    {
                      id: `del-custom-${Date.now()}`,
                      text,
                      status,
                      completed: false,
                    },
                  ],
                }))
              }
              onDeleteDeliverable={(id) =>
                onMutateDraft((curr) => ({
                  ...curr,
                  deliverables: curr.deliverables.filter((d) => d.id !== id),
                }))
              }
            />
          </section>
        </div>

        {/* COMPACT STICKY ~40% RIGHT COLUMN: Action Workbench */}
        <aside
          data-testid="right-scroll-pane"
          aria-label="Action workbench"
          className="min-w-0 lg:sticky lg:top-[72px] lg:col-span-5 lg:max-h-[calc(100vh-88px)] lg:overflow-y-auto lg:pr-1 pane-scroll no-print"
        >
          {/* Crisp Underline Workbench Tab Bar */}
          <div
            role="tablist"
            aria-label="Workbench mode"
            className="mb-4 flex items-center gap-1 border-b border-[var(--border-hairline)]"
          >
            {(
              [
                { id: 'audit' as ReviewTab, label: 'Resolve', count: openCount },
                { id: 'questions' as ReviewTab, label: 'Client Qs', count: activeQuestionsCount },
                { id: 'proof' as ReviewTab, label: 'Audit Proof' },
              ]
            ).map((tab) => {
              const selected =
                (tab.id === 'audit' && railMode === 'resolve') ||
                (tab.id === 'questions' && railMode === 'questions') ||
                (tab.id === 'proof' && railMode === 'proof');
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onTabChange(tab.id)}
                  className={`relative -mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'border-[var(--accent)] text-[var(--ink-primary)]'
                      : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        selected ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {railMode === 'resolve' && (
            <CompactFindingsRail
              analysis={activeDraft}
              jumpRequest={jumpRequest}
              onSelectAuditItem={onSelectAuditItem}
              onQuickConfirmDimension={(key, value, questionAsked) =>
                onUpdateBriefField(key, value, 'confirmed', questionAsked)
              }
              onResolveVagueItem={onResolveVagueItem}
              onResolveTension={onResolveTension}
            />
          )}

          {railMode === 'questions' && (
            <QuestionsTab
              analysis={activeDraft}
              onToggleQuestion={(id) =>
                onMutateDraft((curr) => ({
                  ...curr,
                  questions: curr.questions.map((q) =>
                    q.id === id ? { ...q, included: !q.included } : q,
                  ),
                }))
              }
              onSetAllQuestionsIncluded={(included) =>
                onMutateDraft((curr) => ({
                  ...curr,
                  questions: curr.questions.map((q) => ({ ...q, included })),
                }))
              }
              onUpdateQuestionText={(id, question) =>
                onMutateDraft((curr) => ({
                  ...curr,
                  questions: curr.questions.map((q) => (q.id === id ? { ...q, question } : q)),
                }))
              }
              onAddQuestion={(question, priority) =>
                onMutateDraft((curr) => ({
                  ...curr,
                  questions: [
                    ...curr.questions,
                    {
                      id: `q-custom-${Date.now()}`,
                      priority,
                      question,
                      rationale: 'Added manually during brief review.',
                      included: true,
                    },
                  ],
                }))
              }
              onDeleteQuestion={(id) =>
                onMutateDraft((curr) => ({
                  ...curr,
                  questions: curr.questions.filter((q) => q.id !== id),
                }))
              }
            />
          )}

          {railMode === 'proof' && <HallucinationProofTab analysis={activeDraft} />}
        </aside>
      </div>
    </motion.div>
  );
}
