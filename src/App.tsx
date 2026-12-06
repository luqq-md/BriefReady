import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Moon, Sun, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AuditTab, type AuditFilter } from './components/AuditTab';
import { BenchmarkSuiteView } from './components/BenchmarkSuiteView';
import { BriefChecklistTab } from './components/BriefChecklistTab';
import { HallucinationProofTab } from './components/HallucinationProofTab';
import { HowItWorksView } from './components/HowItWorksView';
import { IntakePanel } from './components/IntakePanel';
import { PinnedRequestPane } from './components/PinnedRequestPane';
import { QuestionsTab } from './components/QuestionsTab';
import { ReadinessBar, type SolveProgressEvent } from './components/ReadinessBar';
import { ReviewsHomeView } from './components/ReviewsHomeView';
import { buildPreSeededSampleReviews, gradeBrief, type BriefLetterGrade } from './engine/grader';
import { computeReadiness, TO_BE_CONFIRMED } from './engine/groundingVerifier';
import { redactPii } from './engine/piiRedactor';
import { BUILT_IN_SAMPLES } from './engine/samples';
import {
  CORE_BRIEF_DIMENSIONS,
  type AuditItem,
  type BriefAnalysis,
  type BriefDimensionKey,
  type DomainLensOption,
  type ReplyReconciliationResult,
} from './engine/types';
import {
  clearWorkspaceStorage,
  loadTheme,
  loadWorkspace,
  saveTheme,
  saveWorkspace,
  type AppTheme,
} from './utils/storage';

type AppPage = 'reviews' | 'new' | 'review' | 'results' | 'how';
type ReviewTab = 'audit' | 'brief' | 'questions' | 'proof';

interface GradeJumpState {
  draftId: string;
  beforeLetter: BriefLetterGrade;
  beforeScore: number;
  afterLetter: BriefLetterGrade;
  afterScore: number;
  resolvedCount: number;
}

const STAGE_LABELS = [
  'Checking message clarity…',
  'Pulling out confirmed facts…',
  'Verifying every exact quote…',
];

export default function App() {
  const initialPersisted = useMemo(() => loadWorkspace(), []);
  const shouldAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [drafts, setDrafts] = useState<BriefAnalysis[]>(() => {
    if (shouldAutostart && initialPersisted.drafts.length === 0) {
      const sample = buildPreSeededSampleReviews()[0];
      return sample ? [sample.analysis] : [];
    }
    return initialPersisted.drafts;
  });

  const [activeDraftId, setActiveDraftId] = useState<string | null>(() => {
    if (shouldAutostart) {
      if (initialPersisted.activeDraftId) return initialPersisted.activeDraftId;
      if (initialPersisted.drafts[0]) return initialPersisted.drafts[0].id;
      const sample = buildPreSeededSampleReviews()[0];
      return sample ? sample.analysis.id : null;
    }
    return initialPersisted.activeDraftId;
  });

  const [theme, setTheme] = useState<AppTheme>(() => loadTheme());
  const [page, setPage] = useState<AppPage>(() => (shouldAutostart ? 'review' : 'reviews'));

  // Intake controls
  const [briefTitle, setBriefTitle] = useState('');
  const [rawText, setRawText] = useState('');
  const [domainLens, setDomainLens] = useState<DomainLensOption>('Auto');
  const [redactPiiEnabled, setRedactPiiEnabled] = useState(false);

  // Async pipeline state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canFallbackOffline, setCanFallbackOffline] = useState(false);

  // Review workspace UI state
  const [activeTab, setActiveTab] = useState<ReviewTab>('audit');
  const [auditFilter, setAuditFilter] = useState<AuditFilter>('all');
  const [activeAuditId, setActiveAuditId] = useState<string | null>(null);
  const [focusedDimension, setFocusedDimension] = useState<BriefDimensionKey | null>(null);

  // Client reply reconciliation state
  const [showReplyDrawer, setShowReplyDrawer] = useState(false);
  const [isReconcilingReply, setIsReconcilingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replyNotice, setReplyNotice] = useState<string | null>(null);
  const [gradeJump, setGradeJump] = useState<GradeJumpState | null>(null);
  const [solveProgress, setSolveProgress] = useState<SolveProgressEvent | null>(null);

  const activeDraft = useMemo(
    () => drafts.find((d) => d.id === activeDraftId) ?? null,
    [drafts, activeDraftId],
  );

  // Sync theme class on <html> and persist preference
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'bright' : 'dark'));
  }, []);

  // Persist workspace to browser localStorage automatically
  useEffect(() => {
    saveWorkspace({ drafts, activeDraftId });
  }, [drafts, activeDraftId]);

  // Cycle stage copy while analyzing
  useEffect(() => {
    if (!isAnalyzing) {
      setStageIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setStageIdx((prev) => (prev + 1) % STAGE_LABELS.length);
    }, 900);
    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

  const mutateActiveDraft = useCallback(
    (updater: (current: BriefAnalysis) => BriefAnalysis) => {
      if (!activeDraftId) return;
      setDrafts((prev) =>
        prev.map((d) => {
          if (d.id !== activeDraftId) return d;
          const next = updater(d);
          const unclearCount = next.auditItems.filter((i) => i.status === 'unclear').length;
          return {
            ...next,
            updatedAt: new Date().toISOString(),
            readiness: computeReadiness(
              next.briefFields,
              next.mlSummary.overallAmbiguityScore,
              unclearCount,
            ),
          };
        }),
      );
    },
    [activeDraftId],
  );

  const openSampleOrEvaluatedAnalysis = useCallback(
    (analysis: BriefAnalysis, options?: { openReplyDrawer?: boolean; resetSample?: boolean }) => {
      setDrafts((prev) => {
        const exists = prev.some((d) => d.id === analysis.id);
        if (exists) {
          return options?.resetSample
            ? prev.map((d) => (d.id === analysis.id ? analysis : d))
            : prev;
        }
        return [analysis, ...prev.slice(0, 24)];
      });
      setActiveDraftId(analysis.id);
      setErrorMessage(null);
      setReplyError(null);
      setReplyNotice(null);
      setGradeJump(null);
      setSolveProgress(null);
      setAuditFilter('all');
      setActiveAuditId(null);
      setFocusedDimension(null);

      if (options?.openReplyDrawer) {
        setActiveTab('brief');
        setShowReplyDrawer(true);
      } else {
        setActiveTab('audit');
        setShowReplyDrawer(false);
      }
      setPage('review');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const executeAnalysis = useCallback(
    async (
      inputText: string,
      lens: DomainLensOption,
      mode: 'hybrid' | 'offline_ml',
      applyPiiMask: boolean,
      customTitle?: string,
      replaceDraftId?: string,
    ) => {
      const trimmed = inputText.trim();
      if (trimmed.length < 3) {
        setErrorMessage('Please paste a client project request before running a review.');
        setCanFallbackOffline(false);
        return;
      }

      setIsAnalyzing(true);
      setErrorMessage(null);
      setCanFallbackOffline(false);
      setReplyNotice(null);
      setReplyError(null);

      let payloadText = trimmed;
      let piiRedactionCount = 0;
      if (applyPiiMask) {
        const redacted = redactPii(trimmed);
        payloadText = redacted.redactedText;
        piiRedactionCount = redacted.redactionCount;
      }

      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rawRequest: payloadText,
            domainLens: lens,
            mode,
            piiRedacted: applyPiiMask && piiRedactionCount > 0,
            piiRedactionCount,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          setErrorMessage(data?.error || 'Could not analyze request. Please try again.');
          setCanFallbackOffline(Boolean(data?.canFallbackOffline));
          return;
        }

        const analysis = data as BriefAnalysis;
        const finalAnalysis: BriefAnalysis = {
          ...analysis,
          id: replaceDraftId ?? analysis.id,
          title: customTitle?.trim() ? customTitle.trim() : analysis.title,
        };

        setDrafts((prev) => {
          if (replaceDraftId && prev.some((d) => d.id === replaceDraftId)) {
            return prev.map((d) => (d.id === replaceDraftId ? finalAnalysis : d));
          }
          return [finalAnalysis, ...prev.slice(0, 24)];
        });
        setActiveDraftId(finalAnalysis.id);
        setActiveTab('audit');
        setAuditFilter('all');
        setActiveAuditId(null);
        setFocusedDimension(null);
        setShowReplyDrawer(false);
        setPage('review');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        setErrorMessage(
          'Could not reach the server. You can retry or run the instant offline check.',
        );
        setCanFallbackOffline(true);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [],
  );

  // Bi-directional highlight sync: Left Pinned Request -> Right Audit Card
  const handleSelectSpanFromRequest = useCallback((auditId: string) => {
    setActiveAuditId(auditId);
    setActiveTab('audit');
    setAuditFilter('all');
    window.setTimeout(() => {
      const el = document.getElementById(`audit-card-${auditId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }, []);

  // Bi-directional highlight sync: Right Audit Quote -> Left Pinned Request Span
  const handleSelectAuditItem = useCallback((item: AuditItem) => {
    setActiveAuditId(item.id);
    window.setTimeout(() => {
      const el = document.getElementById(`request-span-${item.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
    }, 30);
  }, []);

  const handleResolveInBrief = useCallback((dimensionKey?: BriefDimensionKey) => {
    setActiveTab('brief');
    if (dimensionKey) {
      setFocusedDimension(null);
      window.setTimeout(() => setFocusedDimension(dimensionKey), 30);
    }
  }, []);

  const handleUpdateBriefField = useCallback(
    (
      key: BriefDimensionKey,
      value: string,
      status: 'confirmed' | 'to_be_confirmed',
      questionAsked?: string,
    ) => {
      if (!activeDraft) return;
      const beforeGrade = gradeBrief(activeDraft);
      const dimMeta = CORE_BRIEF_DIMENSIONS.find((d) => d.key === key);

      const buildUpdatedDraft = (curr: BriefAnalysis): BriefAnalysis => {
        let updatedAudit = curr.auditItems;
        if (status === 'confirmed') {
          updatedAudit = curr.auditItems.filter(
            (a) => !(a.status === 'missing' && a.dimensionKey === key),
          );
          const existingConfirmedIdx = updatedAudit.findIndex(
            (a) => a.status === 'confirmed' && a.dimensionKey === key,
          );
          const confirmedItem: AuditItem = {
            id:
              existingConfirmedIdx >= 0
                ? updatedAudit[existingConfirmedIdx].id
                : `audit-confirmed-${key}`,
            status: 'confirmed',
            dimensionKey: key,
            category: dimMeta?.label ?? key,
            title: dimMeta?.label ?? key,
            detail: value,
            resolvedAnswer: value,
            questionAsked:
              questionAsked ??
              (existingConfirmedIdx >= 0
                ? updatedAudit[existingConfirmedIdx].questionAsked
                : undefined),
            resolvedVia: 'manual',
            verified: true,
          };
          if (existingConfirmedIdx >= 0) {
            updatedAudit = updatedAudit.map((item, idx) =>
              idx === existingConfirmedIdx ? { ...item, ...confirmedItem } : item,
            );
          } else {
            updatedAudit = [confirmedItem, ...updatedAudit];
          }
        } else {
          updatedAudit = curr.auditItems.filter(
            (a) => !(a.status === 'confirmed' && a.dimensionKey === key && a.resolvedVia === 'manual'),
          );
          const hasMissing = updatedAudit.some(
            (a) => a.status === 'missing' && a.dimensionKey === key,
          );
          if (!hasMissing && dimMeta) {
            updatedAudit = [
              ...updatedAudit,
              {
                id: `audit-missing-${key}-${Date.now()}`,
                status: 'missing',
                dimensionKey: key,
                category: dimMeta.label,
                title: `${dimMeta.label} is missing`,
                detail: dimMeta.description,
                verified: true,
              },
            ];
          }
        }

        const updatedFields = curr.briefFields.map((f) =>
          f.key === key
            ? {
                ...f,
                value: status === 'to_be_confirmed' ? TO_BE_CONFIRMED : value,
                status,
                sourceQuote: status === 'to_be_confirmed' ? undefined : f.sourceQuote,
                resolvedVia: status === 'to_be_confirmed' ? undefined : ('manual' as const),
              }
            : f,
        );

        const unclearCount = updatedAudit.filter((i) => i.status === 'unclear').length;

        return {
          ...curr,
          auditItems: updatedAudit,
          briefFields: updatedFields,
          readiness: computeReadiness(
            updatedFields,
            curr.mlSummary.overallAmbiguityScore,
            unclearCount,
          ),
          questions: curr.questions.map((q) =>
            q.dimensionKey === key ? { ...q, included: status === 'to_be_confirmed' } : q,
          ),
        };
      };

      const previewNext = buildUpdatedDraft(activeDraft);
      const afterGrade = gradeBrief(previewNext);
      mutateActiveDraft(buildUpdatedDraft);

      if (status === 'confirmed') {
        setGradeJump(null);
        setSolveProgress({
          id: `solve-${key}-${Date.now()}`,
          draftId: activeDraft.id,
          label: dimMeta?.label ?? key,
          answer: value,
          questionAsked,
          beforeScore: beforeGrade.score,
          afterScore: afterGrade.score,
          beforeLetter: beforeGrade.letter,
          afterLetter: afterGrade.letter,
        });
      }
    },
    [activeDraft, mutateActiveDraft],
  );

  const handleResolveVagueItem = useCallback(
    (auditItemId: string, clarification: string, questionAsked?: string) => {
      const trimmed = clarification.trim();
      if (!trimmed || !activeDraft) return;
      const target = activeDraft.auditItems.find((a) => a.id === auditItemId);
      if (!target) return;

      const beforeGrade = gradeBrief(activeDraft);
      const quoteLabel = target.sourceQuote ? `“${target.sourceQuote}”` : target.category;

      const buildUpdatedDraft = (curr: BriefAnalysis): BriefAnalysis => {
        const currTarget = curr.auditItems.find((a) => a.id === auditItemId);
        if (!currTarget) return curr;
        const label = currTarget.sourceQuote ? `“${currTarget.sourceQuote}”` : currTarget.category;
        const updatedAudit = curr.auditItems.map((item) =>
          item.id === auditItemId
            ? {
                ...item,
                status: 'confirmed' as const,
                title: `Clarified ${label}`,
                detail: `Agreed concrete definition: ${trimmed}`,
                resolvedAnswer: trimmed,
                questionAsked: questionAsked ?? item.questionAsked,
                resolvedVia: 'manual' as const,
              }
            : item,
        );
        const remainingUnclear = updatedAudit.filter((i) => i.status === 'unclear').length;
        const nextAmbiguity =
          remainingUnclear === 0
            ? Math.min(curr.mlSummary.overallAmbiguityScore, 0.12)
            : Math.max(
                0.18,
                Math.min(
                  curr.mlSummary.overallAmbiguityScore - 0.18,
                  curr.mlSummary.overallAmbiguityScore * (remainingUnclear / (remainingUnclear + 1)),
                ),
              );

        return {
          ...curr,
          auditItems: updatedAudit,
          mlSummary: {
            ...curr.mlSummary,
            overallAmbiguityScore: Number(nextAmbiguity.toFixed(3)),
          },
          readiness: computeReadiness(
            curr.briefFields,
            Number(nextAmbiguity.toFixed(3)),
            remainingUnclear,
          ),
          questions: curr.questions.map((q) =>
            currTarget.sourceQuote &&
            q.question.toLowerCase().includes(currTarget.sourceQuote.toLowerCase())
              ? { ...q, included: false }
              : q,
          ),
        };
      };

      const previewNext = buildUpdatedDraft(activeDraft);
      const afterGrade = gradeBrief(previewNext);
      mutateActiveDraft(buildUpdatedDraft);

      setGradeJump(null);
      setSolveProgress({
        id: `solve-vague-${auditItemId}-${Date.now()}`,
        draftId: activeDraft.id,
        label: `Clarified ${quoteLabel}`,
        answer: trimmed,
        questionAsked,
        beforeScore: beforeGrade.score,
        afterScore: afterGrade.score,
        beforeLetter: beforeGrade.letter,
        afterLetter: afterGrade.letter,
      });
    },
    [activeDraft, mutateActiveDraft],
  );

  const handleResolveTension = useCallback(
    (
      tensionId: string,
      dimensionKey: BriefDimensionKey | undefined,
      resolution: string,
      questionAsked?: string,
    ) => {
      const trimmed = resolution.trim();
      if (!trimmed || !activeDraft) return;
      const tension = activeDraft.tensions.find((t) => t.id === tensionId);
      if (!tension) return;

      const beforeGrade = gradeBrief(activeDraft);
      const dimMeta = dimensionKey
        ? CORE_BRIEF_DIMENSIONS.find((d) => d.key === dimensionKey)
        : undefined;

      const buildUpdatedDraft = (curr: BriefAnalysis): BriefAnalysis => {
        const nextTensions = curr.tensions.filter((t) => t.id !== tensionId);
        let nextFields = curr.briefFields;
        let nextAudit = curr.auditItems;
        let nextQuestions = curr.questions;

        const linkedFieldAlreadyConfirmed = Boolean(
          dimensionKey &&
            curr.briefFields.find((f) => f.key === dimensionKey)?.status === 'confirmed',
        );

        if (dimensionKey && !linkedFieldAlreadyConfirmed) {
          nextFields = curr.briefFields.map((f) =>
            f.key === dimensionKey
              ? {
                  ...f,
                  value: trimmed,
                  status: 'confirmed' as const,
                  resolvedVia: 'manual' as const,
                }
              : f,
          );
          nextAudit = curr.auditItems.filter(
            (a) => !(a.status === 'missing' && a.dimensionKey === dimensionKey),
          );
          const existingIdx = nextAudit.findIndex(
            (a) => a.status === 'confirmed' && a.dimensionKey === dimensionKey,
          );
          const confirmedItem: AuditItem = {
            id:
              existingIdx >= 0
                ? nextAudit[existingIdx].id
                : `audit-confirmed-${dimensionKey}`,
            status: 'confirmed',
            dimensionKey,
            category: dimMeta?.label ?? dimensionKey,
            title: dimMeta?.label ?? tension.title,
            detail: trimmed,
            resolvedAnswer: trimmed,
            questionAsked,
            resolvedVia: 'manual',
            verified: true,
          };
          nextAudit =
            existingIdx >= 0
              ? nextAudit.map((a, idx) => (idx === existingIdx ? { ...a, ...confirmedItem } : a))
              : [confirmedItem, ...nextAudit];

          nextQuestions = curr.questions.map((q) =>
            q.dimensionKey === dimensionKey ? { ...q, included: false } : q,
          );
        } else {
          nextAudit = [
            {
              id: `audit-clash-resolved-${tensionId}`,
              status: 'confirmed',
              category: 'Scope Alignment',
              title: `Aligned: ${tension.title}`,
              detail: trimmed,
              resolvedAnswer: trimmed,
              questionAsked,
              resolvedVia: 'manual',
              verified: true,
            },
            ...curr.auditItems,
          ];
        }

        const unclearCount = nextAudit.filter((i) => i.status === 'unclear').length;

        return {
          ...curr,
          tensions: nextTensions,
          briefFields: nextFields,
          auditItems: nextAudit,
          questions: nextQuestions,
          readiness: computeReadiness(
            nextFields,
            curr.mlSummary.overallAmbiguityScore,
            unclearCount,
          ),
        };
      };

      const previewNext = buildUpdatedDraft(activeDraft);
      const afterGrade = gradeBrief(previewNext);
      mutateActiveDraft(buildUpdatedDraft);

      setGradeJump(null);
      setSolveProgress({
        id: `solve-tension-${tensionId}-${Date.now()}`,
        draftId: activeDraft.id,
        label: dimMeta ? `Aligned ${dimMeta.label}` : 'Scope clash resolved',
        answer: trimmed,
        questionAsked,
        beforeScore: beforeGrade.score,
        afterScore: afterGrade.score,
        beforeLetter: beforeGrade.letter,
        afterLetter: afterGrade.letter,
      });
    },
    [activeDraft, mutateActiveDraft],
  );

  const handleReconcileReply = useCallback(
    async (replyText: string, mode: 'hybrid' | 'offline_ml') => {
      if (!activeDraft) return;
      const openDimensions = activeDraft.briefFields
        .filter((f) => f.status === 'to_be_confirmed')
        .map((f) => f.key);

      if (openDimensions.length === 0) return;

      setIsReconcilingReply(true);
      setReplyError(null);
      setReplyNotice(null);

      try {
        const res = await fetch('/api/reconcile-reply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            originalRequest: activeDraft.originalRequest,
            replyText,
            openDimensions,
            mode,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setReplyError(
            data?.error || 'Could not read that reply. Try Update instantly (Offline).',
          );
          return;
        }

        const result = data as ReplyReconciliationResult;
        if (result.resolutions.length === 0 && result.newDeliverables.length === 0) {
          setReplyNotice(
            'No new concrete answers were found in that reply — open details stayed safely locked to To be confirmed.',
          );
          return;
        }

        const beforeGrade = gradeBrief(activeDraft);
        const resolutionMap = new Map(result.resolutions.map((r) => [r.dimensionKey, r]));
        const resolvedKeySet = new Set(result.resolutions.map((r) => r.dimensionKey));

        const previewFields = activeDraft.briefFields.map((field) => {
          const match = resolutionMap.get(field.key);
          if (!match) return field;
          return {
            ...field,
            value: match.value,
            status: 'confirmed' as const,
            sourceQuote: match.sourceQuote,
            span: match.span,
            resolvedVia: 'client_reply' as const,
          };
        });
        const previewAudit = activeDraft.auditItems.filter(
          (a) => !(a.status === 'missing' && a.dimensionKey && resolvedKeySet.has(a.dimensionKey)),
        );
        const previewUnclearCount = previewAudit.filter((i) => i.status === 'unclear').length;
        const afterGrade = gradeBrief({
          ...activeDraft,
          briefFields: previewFields,
          auditItems: previewAudit,
          readiness: computeReadiness(
            previewFields,
            activeDraft.mlSummary.overallAmbiguityScore,
            previewUnclearCount,
          ),
        });

        mutateActiveDraft((curr) => {
          const updatedFields = curr.briefFields.map((field) => {
            const match = resolutionMap.get(field.key);
            if (!match) return field;
            return {
              ...field,
              value: match.value,
              status: 'confirmed' as const,
              sourceQuote: match.sourceQuote,
              span: match.span,
              resolvedVia: 'client_reply' as const,
            };
          });

          // Remove resolved Missing audit items and upsert Confirmed audit items from reply
          let updatedAudit = curr.auditItems.filter(
            (a) => !(a.status === 'missing' && a.dimensionKey && resolvedKeySet.has(a.dimensionKey)),
          );
          for (const resItem of result.resolutions) {
            const dimMeta = CORE_BRIEF_DIMENSIONS.find((d) => d.key === resItem.dimensionKey);
            const existingIdx = updatedAudit.findIndex(
              (a) => a.status === 'confirmed' && a.dimensionKey === resItem.dimensionKey,
            );
            const confirmedAuditItem: AuditItem = {
              id:
                existingIdx >= 0
                  ? updatedAudit[existingIdx].id
                  : `audit-reply-${resItem.dimensionKey}-${Date.now()}`,
              status: 'confirmed',
              dimensionKey: resItem.dimensionKey,
              category: dimMeta?.label ?? resItem.dimensionKey,
              title: dimMeta?.label ?? resItem.dimensionKey,
              detail: resItem.value,
              resolvedAnswer: resItem.value,
              resolvedVia: 'client_reply',
              verified: true,
            };
            if (existingIdx >= 0) {
              updatedAudit = updatedAudit.map((item, idx) =>
                idx === existingIdx ? { ...item, ...confirmedAuditItem } : item,
              );
            } else {
              updatedAudit = [confirmedAuditItem, ...updatedAudit];
            }
          }

          const addedDeliverables = result.newDeliverables.map((nd, i) => ({
            id: `del-reply-${Date.now()}-${i}`,
            text: nd.text,
            status: 'confirmed' as const,
            completed: false,
            sourceQuote: nd.sourceQuote,
          }));

          // Uncheck clarification questions whose dimensions have now been confirmed
          const updatedQuestions = curr.questions.map((q) =>
            q.dimensionKey && resolvedKeySet.has(q.dimensionKey)
              ? { ...q, included: false }
              : q,
          );

          return {
            ...curr,
            briefFields: updatedFields,
            auditItems: updatedAudit,
            questions: updatedQuestions,
            deliverables: [...curr.deliverables, ...addedDeliverables],
            replyHistory: [
              {
                id: `reply-${Date.now()}`,
                timestamp: new Date().toISOString(),
                replyText,
                resolvedDimensions: result.resolutions.map((r) => r.dimensionKey),
              },
              ...curr.replyHistory,
            ],
          };
        });

        setSolveProgress(null);
        setGradeJump({
          draftId: activeDraft.id,
          beforeLetter: beforeGrade.letter,
          beforeScore: beforeGrade.score,
          afterLetter: afterGrade.letter,
          afterScore: afterGrade.score,
          resolvedCount: result.resolutions.length,
        });

        setReplyNotice(
          `Confirmed ${result.resolutions.length} ${
            result.resolutions.length === 1 ? 'detail' : 'details'
          } from the client reply. Your brief grade has been updated.`,
        );
        setShowReplyDrawer(false);
      } catch {
        setReplyError('Connection issue while checking the reply. Try Update instantly (Offline).');
      } finally {
        setIsReconcilingReply(false);
      }
    },
    [activeDraft, mutateActiveDraft],
  );

  const handleOpenNewReview = useCallback((prefillSampleId?: string) => {
    if (prefillSampleId) {
      const sample = BUILT_IN_SAMPLES.find((s) => s.id === prefillSampleId);
      if (sample) {
        setRawText(sample.text);
        setBriefTitle(sample.label);
      }
    } else if (page !== 'new') {
      setRawText('');
      setBriefTitle('');
      setDomainLens('Auto');
      setRedactPiiEnabled(false);
    }
    setErrorMessage(null);
    setReplyError(null);
    setReplyNotice(null);
    setShowReplyDrawer(false);
    setPage('new');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="studio-canvas flex min-h-screen flex-col text-[#172333] transition-colors duration-150 dark:text-[#EEF4FB]">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#D5E2EE]/70 bg-[#EEF4F9]/85 backdrop-blur-lg transition-colors duration-150 dark:border-[#2A3B52]/80 dark:bg-[#172130]/85 no-print">
          <div className="mx-auto flex h-[56px] max-w-[1160px] items-center justify-between gap-3 px-4 sm:gap-8 sm:px-6">
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => setPage('reviews')}
              className="font-display text-base font-semibold tracking-tight text-[#172333] transition-opacity hover:opacity-75 whitespace-nowrap shrink-0 dark:text-[#F2F7FC] sm:text-[18px]"
            >
              BriefReady
            </button>

            {/* Zone 2: Single-Line Navigation Links */}
            <nav
              aria-label="Primary navigation"
              className="flex items-center gap-4 text-xs font-medium sm:gap-7 sm:text-[13px]"
            >
              <button
                type="button"
                onClick={() => setPage('reviews')}
                aria-current={page === 'reviews' || page === 'review' ? 'page' : undefined}
                className={`relative py-3.5 transition-colors whitespace-nowrap shrink-0 ${
                  page === 'reviews' || page === 'review'
                    ? 'text-[#172333] dark:text-[#F6FAFF]'
                    : 'text-[#546880] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]'
                }`}
              >
                Reviews
                {(page === 'reviews' || page === 'review') && (
                  <motion.span
                    layoutId="top-nav-indicator"
                    transition={{ type: 'spring', stiffness: 540, damping: 40 }}
                    className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#243954] dark:bg-[#CFE2F7]"
                    aria-hidden="true"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => setPage('results')}
                aria-current={page === 'results' ? 'page' : undefined}
                className={`relative py-3.5 transition-colors whitespace-nowrap shrink-0 ${
                  page === 'results'
                    ? 'text-[#172333] dark:text-[#F6FAFF]'
                    : 'text-[#546880] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]'
                }`}
              >
                Results
                {page === 'results' && (
                  <motion.span
                    layoutId="top-nav-indicator"
                    transition={{ type: 'spring', stiffness: 540, damping: 40 }}
                    className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#243954] dark:bg-[#CFE2F7]"
                    aria-hidden="true"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => setPage('how')}
                aria-current={page === 'how' ? 'page' : undefined}
                className={`relative py-3.5 transition-colors whitespace-nowrap shrink-0 ${
                  page === 'how'
                    ? 'text-[#172333] dark:text-[#F6FAFF]'
                    : 'text-[#546880] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]'
                }`}
              >
                <span className="hidden sm:inline">How it works</span>
                <span className="sm:hidden">Guide</span>
                {page === 'how' && (
                  <motion.span
                    layoutId="top-nav-indicator"
                    transition={{ type: 'spring', stiffness: 540, damping: 40 }}
                    className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#243954] dark:bg-[#CFE2F7]"
                    aria-hidden="true"
                  />
                )}
              </button>
            </nav>

            {/* Zone 3: Theme Switch (first click -> Bright mode) + Primary Action */}
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to bright mode' : 'Switch to dark mode'}
                data-testid="theme-toggle-button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CEDCEB] bg-[#F8FBFE] px-2.5 py-1.5 text-xs font-medium text-[#24364B] transition-all hover:border-[#9EB5CF] hover:bg-[#E7F0F9] active:scale-[0.98] whitespace-nowrap shrink-0 dark:border-[#344864] dark:bg-[#212F43] dark:text-[#E7F0FA] dark:hover:border-[#536D8F] dark:hover:bg-[#293A52]"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span className="hidden sm:inline">Bright</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#47607D]" aria-hidden="true" />
                    <span className="hidden sm:inline">Dark</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleOpenNewReview()}
                className="rounded-lg bg-[#1D2F45] px-3 py-1.5 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] whitespace-nowrap shrink-0 dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] sm:px-3.5"
              >
                New<span className="hidden sm:inline"> brief</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1">
          {page === 'reviews' && (
            <motion.div
              key="page-reviews"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <ReviewsHomeView
                drafts={drafts}
                onOpenSampleReview={openSampleOrEvaluatedAnalysis}
                onOpenDraft={(id) => {
                  setActiveDraftId(id);
                  setActiveTab('audit');
                  setShowReplyDrawer(false);
                  setPage('review');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onDeleteDraft={(id) => {
                  setDrafts((prev) => prev.filter((d) => d.id !== id));
                  if (activeDraftId === id) setActiveDraftId(null);
                }}
                onClearAllData={() => {
                  setDrafts([]);
                  setActiveDraftId(null);
                  clearWorkspaceStorage();
                }}
                onStartNewReview={handleOpenNewReview}
                onOpenMeasuredResults={() => {
                  setPage('results');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </motion.div>
          )}

          {page === 'new' && (
            <motion.div
              key="page-new"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <IntakePanel
                briefTitle={briefTitle}
                onBriefTitleChange={setBriefTitle}
                rawText={rawText}
                onRawTextChange={setRawText}
                domainLens={domainLens}
                onDomainLensChange={setDomainLens}
                redactPiiEnabled={redactPiiEnabled}
                onToggleRedactPii={setRedactPiiEnabled}
                isAnalyzing={isAnalyzing}
                analysisStageLabel={STAGE_LABELS[stageIdx]}
                errorMessage={errorMessage}
                canFallbackOffline={canFallbackOffline}
                onAnalyze={(mode) =>
                  executeAnalysis(rawText, domainLens, mode, redactPiiEnabled, briefTitle)
                }
              />
            </motion.div>
          )}

          {page === 'results' && (
            <motion.div
              key="page-results"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <BenchmarkSuiteView
                onOpenEvaluatedReview={(analysis) => openSampleOrEvaluatedAnalysis(analysis)}
                onLoadCaseIntoNewReview={(requestText) => {
                  setRawText(requestText);
                  setBriefTitle('');
                  setPage('new');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </motion.div>
          )}

          {page === 'how' && (
            <motion.div
              key="page-how"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
            >
              <HowItWorksView
                onStartNewReview={() => handleOpenNewReview()}
                onOpenMeasuredResults={() => {
                  setPage('results');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </motion.div>
          )}

          {page === 'review' && activeDraft && (
            <motion.div
              key={`page-review-${activeDraft.id}`}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto flex w-full max-w-[1300px] flex-col px-4 pt-3.5 pb-6 sm:px-6 md:h-[calc(100vh-3.5rem)] md:overflow-hidden md:pb-0"
            >
              {/* Compact Single-Line Breadcrumb */}
              <div className="mb-3.5 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#D5E2EE]/75 pb-2.5 dark:border-[#2A3B52]/80 no-print">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPage('reviews')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#546880] transition-colors hover:text-[#172333] whitespace-nowrap shrink-0 dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Reviews
                  </button>
                  <span aria-hidden="true" className="text-[#C5D5E6] dark:text-[#3A4F6D]">
                    /
                  </span>
                  <h1 className="truncate font-display text-[15px] font-semibold text-[#172333] dark:text-[#F2F7FC] sm:text-base">
                    {activeDraft.title}
                  </h1>
                </div>

                <span className="hidden text-[11px] font-medium text-[#647992] whitespace-nowrap dark:text-[#8BA2BE] sm:inline">
                  {activeDraft.effectiveDomain}
                </span>
              </div>

              {/* Re-analysis error notice if a lens change / re-run fails */}
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200 no-print"
                >
                  <span>{errorMessage}</span>
                  {canFallbackOffline && (
                    <button
                      type="button"
                      onClick={() =>
                        executeAnalysis(
                          activeDraft.originalRequest,
                          activeDraft.selectedDomain,
                          'offline_ml',
                          false,
                          activeDraft.title,
                          activeDraft.id,
                        )
                      }
                      className="rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap dark:border-red-800 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-900/50"
                    >
                      Run quick check instead
                    </button>
                  )}
                </div>
              )}

              {/* Split-Pane Workspace: Compact Message on Left + Dedicated Scrolling Problems & Solutions Pane on Right */}
              <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row md:gap-4">
                {/* Left Compact Pinned Message Pane */}
                <div
                  data-testid="left-message-pane"
                  className="w-full shrink-0 md:w-[290px] lg:w-[320px] xl:w-[340px] md:overflow-y-auto md:pb-4 pane-scroll"
                >
                  <PinnedRequestPane
                    analysis={activeDraft}
                    activeAuditId={activeAuditId}
                    onSelectSpanFromRequest={handleSelectSpanFromRequest}
                    isReanalyzing={isAnalyzing}
                    onChangeDomainLens={(newLens) => {
                      executeAnalysis(
                        activeDraft.originalRequest,
                        newLens,
                        activeDraft.grounding.engineUsed === 'offline_ml' ? 'offline_ml' : 'hybrid',
                        false,
                        activeDraft.title,
                        activeDraft.id,
                      );
                    }}
                    onReanalyzeRequest={(updatedText, lens, forceMode) => {
                      executeAnalysis(
                        updatedText,
                        lens,
                        forceMode ??
                          (activeDraft.grounding.engineUsed === 'offline_ml'
                            ? 'offline_ml'
                            : 'hybrid'),
                        redactPiiEnabled,
                        activeDraft.title,
                        activeDraft.id,
                      );
                    }}
                  />
                </div>

                {/* Right Pane: Pinned Readiness Meter + Dedicated Scrolling Tab Content */}
                <div
                  data-testid="right-scroll-pane"
                  className="flex min-h-0 min-w-0 flex-1 flex-col gap-2.5"
                >
                  <div className="shrink-0 space-y-2.5">
                    <ReadinessBar
                      analysis={activeDraft}
                      lastProgress={solveProgress}
                      onDismissProgress={() => setSolveProgress(null)}
                      onOpenReplyReconciler={() => {
                        setActiveTab('brief');
                        setShowReplyDrawer(true);
                      }}
                    />

                    {/* Before -> After Grade Jump Celebration Banner (appears after client reply update) */}
                    <AnimatePresence>
                      {gradeJump && gradeJump.draftId === activeDraft.id && (
                        <motion.div
                          key="grade-jump-banner"
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                          data-testid="grade-jump-banner"
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/85 px-4 py-3 text-xs text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-100 no-print"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                              aria-hidden="true"
                            />
                            <span className="font-semibold">Brief updated from client reply:</span>
                            <span className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums">
                              <span className="text-red-700 dark:text-red-300">
                                Grade {gradeJump.beforeLetter} ({gradeJump.beforeScore})
                              </span>
                              <ArrowRight className="h-3 w-3 text-[#6E7482]" aria-hidden="true" />
                              <span className="text-emerald-700 dark:text-emerald-300">
                                Grade {gradeJump.afterLetter} ({gradeJump.afterScore})
                              </span>
                            </span>
                            {gradeJump.afterScore > gradeJump.beforeScore && (
                              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                                +{gradeJump.afterScore - gradeJump.beforeScore} pts
                              </span>
                            )}
                            <span aria-hidden="true" className="text-emerald-400/50">
                              ·
                            </span>
                            <span>
                              {gradeJump.resolvedCount}{' '}
                              {gradeJump.resolvedCount === 1 ? 'detail' : 'details'} confirmed with
                              exact quotes
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setGradeJump(null)}
                            aria-label="Dismiss grade jump notice"
                            className="rounded p-1 text-emerald-800 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Clean Editorial Underline Tab Bar */}
                    <div
                      role="tablist"
                      aria-label="Brief review sections"
                      className="flex items-center gap-6 overflow-x-auto border-b border-[#D5E2EE]/80 dark:border-[#2A3B52] no-print"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'audit'}
                        onClick={() => setActiveTab('audit')}
                        className={`relative pb-2.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          activeTab === 'audit'
                            ? 'text-[#172333] dark:text-[#F6FAFF]'
                            : 'text-[#546880] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]'
                        }`}
                      >
                        <span>
                          To fix{' '}
                          <span className="ml-1 font-mono text-[11px] text-[#647992] dark:text-[#8BA2BE] tabular-nums">
                            {activeDraft.tensions.length +
                              activeDraft.auditItems.filter((i) => i.status !== 'confirmed').length}
                          </span>
                        </span>
                        {activeTab === 'audit' && (
                          <motion.span
                            layoutId="review-tab-underline"
                            transition={{ type: 'spring', stiffness: 540, damping: 40 }}
                            className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#243954] dark:bg-[#CFE2F7]"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'brief'}
                        onClick={() => setActiveTab('brief')}
                        className={`relative pb-2.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          activeTab === 'brief'
                            ? 'text-[#172333] dark:text-[#F6FAFF]'
                            : 'text-[#546880] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]'
                        }`}
                      >
                        <span>Brief</span>
                        {activeTab === 'brief' && (
                          <motion.span
                            layoutId="review-tab-underline"
                            transition={{ type: 'spring', stiffness: 540, damping: 40 }}
                            className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#243954] dark:bg-[#CFE2F7]"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'questions'}
                        onClick={() => setActiveTab('questions')}
                        className={`relative pb-2.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          activeTab === 'questions'
                            ? 'text-[#172333] dark:text-[#F6FAFF]'
                            : 'text-[#546880] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]'
                        }`}
                      >
                        <span>
                          Questions{' '}
                          <span className="ml-1 font-mono text-[11px] text-[#647992] dark:text-[#8BA2BE] tabular-nums">
                            {activeDraft.questions.filter((q) => q.included).length}
                          </span>
                        </span>
                        {activeTab === 'questions' && (
                          <motion.span
                            layoutId="review-tab-underline"
                            transition={{ type: 'spring', stiffness: 540, damping: 40 }}
                            className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#243954] dark:bg-[#CFE2F7]"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'proof'}
                        onClick={() => setActiveTab('proof')}
                        className={`relative pb-2.5 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          activeTab === 'proof'
                            ? 'text-[#172333] dark:text-[#F6FAFF]'
                            : 'text-[#546880] hover:text-[#172333] dark:text-[#96ACC7] dark:hover:text-[#F6FAFF]'
                        }`}
                      >
                        <span>Fact check</span>
                        {activeTab === 'proof' && (
                          <motion.span
                            layoutId="review-tab-underline"
                            transition={{ type: 'spring', stiffness: 540, damping: 40 }}
                            className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#243954] dark:bg-[#CFE2F7]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Active Tab Panel (Dedicated Scroll Area) */}
                  <div className="min-h-0 flex-1 md:overflow-y-auto md:pr-1.5 md:pb-6 pane-scroll">
                    <motion.div
                      key={activeTab}
                      role="tabpanel"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.11, ease: [0.16, 1, 0.3, 1] }}
                    >
                    {activeTab === 'audit' && (
                      <AuditTab
                        analysis={activeDraft}
                        filter={auditFilter}
                        onFilterChange={setAuditFilter}
                        activeAuditId={activeAuditId}
                        onSelectAuditItem={handleSelectAuditItem}
                        onQuickConfirmDimension={(key, value, questionAsked) =>
                          handleUpdateBriefField(key, value, 'confirmed', questionAsked)
                        }
                        onResolveVagueItem={handleResolveVagueItem}
                        onResolveTension={handleResolveTension}
                        onResolveInBrief={handleResolveInBrief}
                      />
                    )}

                    {activeTab === 'brief' && (
                      <BriefChecklistTab
                        analysis={activeDraft}
                        focusedDimension={focusedDimension}
                        showReplyDrawer={showReplyDrawer}
                        onToggleReplyDrawer={setShowReplyDrawer}
                        isReconcilingReply={isReconcilingReply}
                        replyError={replyError}
                        replyNotice={replyNotice}
                        onReconcileReply={handleReconcileReply}
                        onUpdateBriefTitle={(title) =>
                          mutateActiveDraft((curr) => ({ ...curr, title }))
                        }
                        onUpdateBriefField={handleUpdateBriefField}
                        onToggleDeliverable={(id) =>
                          mutateActiveDraft((curr) => ({
                            ...curr,
                            deliverables: curr.deliverables.map((d) =>
                              d.id === id ? { ...d, completed: !d.completed } : d,
                            ),
                          }))
                        }
                        onUpdateDeliverableText={(id, text) =>
                          mutateActiveDraft((curr) => ({
                            ...curr,
                            deliverables: curr.deliverables.map((d) =>
                              d.id === id ? { ...d, text } : d,
                            ),
                          }))
                        }
                        onAddDeliverable={(text, status) =>
                          mutateActiveDraft((curr) => ({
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
                          mutateActiveDraft((curr) => ({
                            ...curr,
                            deliverables: curr.deliverables.filter((d) => d.id !== id),
                          }))
                        }
                      />
                    )}

                    {activeTab === 'questions' && (
                      <QuestionsTab
                        analysis={activeDraft}
                        onToggleQuestion={(id) =>
                          mutateActiveDraft((curr) => ({
                            ...curr,
                            questions: curr.questions.map((q) =>
                              q.id === id ? { ...q, included: !q.included } : q,
                            ),
                          }))
                        }
                        onSetAllQuestionsIncluded={(included) =>
                          mutateActiveDraft((curr) => ({
                            ...curr,
                            questions: curr.questions.map((q) => ({ ...q, included })),
                          }))
                        }
                        onUpdateQuestionText={(id, question) =>
                          mutateActiveDraft((curr) => ({
                            ...curr,
                            questions: curr.questions.map((q) =>
                              q.id === id ? { ...q, question } : q,
                            ),
                          }))
                        }
                        onAddQuestion={(question, priority) =>
                          mutateActiveDraft((curr) => ({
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
                          mutateActiveDraft((curr) => ({
                            ...curr,
                            questions: curr.questions.filter((q) => q.id !== id),
                          }))
                        }
                      />
                    )}

                    {activeTab === 'proof' && <HallucinationProofTab analysis={activeDraft} />}
                    </motion.div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </main>

        {/* Quiet Editorial Footer (hidden on desktop split-pane review so right pane owns full height) */}
        <footer
          className={`border-t border-[#D5E2F0]/80 py-5 text-xs text-[#5B7089] transition-colors duration-150 dark:border-[#2C3E58]/80 dark:text-[#8FA5C2] no-print ${
            page === 'review' ? 'md:hidden' : ''
          }`}
        >
          <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
            <span>BriefReady · Check client briefs before you quote</span>
            <span>Private by default · Saved only in your browser</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
