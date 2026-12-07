import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { ApiPlaygroundView } from './components/ApiPlaygroundView';
import { AppHeader, type AppPage } from './components/AppHeader';
import { BulkCheckView } from './components/BulkCheckView';
import { CalmBackdrop } from './components/CalmBackdrop';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { HowItWorksView } from './components/HowItWorksView';
import { InsightsView } from './components/InsightsView';
import { IntakePanel } from './components/IntakePanel';
import type { SolveProgressEvent } from './components/ReadinessBar';
import {
  ReviewWorkspace,
  type GradeJumpState,
  type ReviewTab,
} from './components/ReviewWorkspace';
import { ReviewsHomeView } from './components/ReviewsHomeView';
import { ScopeKitView } from './components/ScopeKitView';
import { ScrollToTopButton } from './components/ScrollProgressBar';
import { buildPreSeededSampleReviews, gradeBrief } from './engine/grader';
import { computeReadiness, TO_BE_CONFIRMED } from './engine/groundingVerifier';
import { runOfflineBriefEngine, runOfflineReplyReconciliation } from './engine/offlineEngine';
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
  applyScopeKitToAnalysis,
  loadScopeKit,
  saveScopeKit,
  type ScopeKitConfig,
} from './utils/scopeKit';
import {
  clearWorkspaceStorage,
  loadTheme,
  loadWorkspace,
  saveTheme,
  saveWorkspace,
  type AppTheme,
} from './utils/storage';

const STAGE_LABELS = [
  'Checking message clarity…',
  'Pulling out confirmed facts…',
  'Verifying every exact quote…',
];

const SLANG_LIVE_DEMO_TEXT =
  'Build a super clean modern website quick asf with cool animations and make it smooth';

async function postJsonWithRetry<T>(
  url: string,
  payload: unknown,
  options: { timeoutMs?: number; maxRetries?: number } = {},
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const timeoutMs = options.timeoutMs ?? 18_000;
  const maxRetries = options.maxRetries ?? 1;
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const rawText = await response.text();
      let parsed: T | null = null;
      if (rawText) {
        try {
          parsed = JSON.parse(rawText) as T;
        } catch {
          parsed = null;
        }
      }

      const isTransientGateway =
        response.status === 502 ||
        response.status === 503 ||
        response.status === 504 ||
        (!response.ok && parsed === null);

      if (isTransientGateway && attempt < maxRetries) {
        await new Promise((resolve) => window.setTimeout(resolve, 450));
        continue;
      }

      return { ok: response.ok, status: response.status, data: parsed };
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((resolve) => window.setTimeout(resolve, 450));
        continue;
      }
    } finally {
      window.clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Network request failed');
}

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
  const [scopeKit, setScopeKit] = useState<ScopeKitConfig>(() => loadScopeKit());
  const [page, setPage] = useState<AppPage>(() => (shouldAutostart ? 'review' : 'reviews'));
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [externalHeroPreset, setExternalHeroPreset] = useState<{
    text: string;
    nonce: number;
  } | null>(null);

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
    root.style.colorScheme = theme === 'dark' ? 'dark' : 'only light';
    saveTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'bright' : 'dark'));
  }, []);

  // Persist Scope Kit rules & guardrails
  const handleUpdateScopeKit = useCallback((next: ScopeKitConfig) => {
    setScopeKit(next);
    saveScopeKit(next);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for Quick Command Palette
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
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
    (
      analysis: BriefAnalysis,
      options?: { openReplyDrawer?: boolean; resetSample?: boolean; focusAuditId?: string },
    ) => {
      const enriched = applyScopeKitToAnalysis(analysis, scopeKit);
      setDrafts((prev) => {
        const exists = prev.some((d) => d.id === enriched.id);
        if (exists) {
          return options?.resetSample
            ? prev.map((d) => (d.id === enriched.id ? enriched : d))
            : prev;
        }
        return [enriched, ...prev.slice(0, 24)];
      });
      setActiveDraftId(enriched.id);
      setErrorMessage(null);
      setReplyError(null);
      setReplyNotice(null);
      setGradeJump(null);
      setSolveProgress(null);
      setActiveAuditId(options?.focusAuditId ?? null);
      setFocusedDimension(null);

      if (options?.openReplyDrawer) {
        setActiveTab('audit');
        setShowReplyDrawer(true);
      } else {
        setActiveTab('audit');
        setShowReplyDrawer(false);
      }
      setPage('review');
      if (!options?.focusAuditId) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [scopeKit],
  );

  const handleTriggerHeroSlang = useCallback(() => {
    setPage('reviews');
    setExternalHeroPreset({ text: SLANG_LIVE_DEMO_TEXT, nonce: Date.now() });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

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

      const commitAnalysis = (rawAnalysis: BriefAnalysis) => {
        const analysis = applyScopeKitToAnalysis(rawAnalysis, scopeKit);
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
        setActiveAuditId(null);
        setFocusedDimension(null);
        setShowReplyDrawer(false);
        setPage('review');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };

      // Instant check runs directly in-browser (<5ms) with zero network dependency
      if (mode === 'offline_ml') {
        const localAnalysis = runOfflineBriefEngine({
          rawRequest: payloadText,
          domainLens: lens,
          piiRedacted: applyPiiMask && piiRedactionCount > 0,
          piiRedactionCount,
        });
        commitAnalysis(localAnalysis);
        setIsAnalyzing(false);
        return;
      }

      try {
        const { ok, status, data } = await postJsonWithRetry<
          BriefAnalysis & { error?: string; canFallbackOffline?: boolean }
        >('/api/analyze', {
          rawRequest: payloadText,
          domainLens: lens,
          mode,
          piiRedacted: applyPiiMask && piiRedactionCount > 0,
          piiRedactionCount,
        });

        if (ok && data && Array.isArray(data.briefFields)) {
          commitAnalysis(data);
          return;
        }

        // Only surface user-fixable validation/rate-limit errors; auto-recover from transient server hiccups
        if (status === 400 || status === 429) {
          setErrorMessage(data?.error || 'Could not analyze request. Please try again.');
          setCanFallbackOffline(status === 429);
          return;
        }

        const localFallback = runOfflineBriefEngine({
          rawRequest: payloadText,
          domainLens: lens,
          piiRedacted: applyPiiMask && piiRedactionCount > 0,
          piiRedactionCount,
        });
        commitAnalysis(localFallback);
      } catch {
        // Seamless local fallback when mobile device drops connection or server is waking up
        const localFallback = runOfflineBriefEngine({
          rawRequest: payloadText,
          domainLens: lens,
          piiRedacted: applyPiiMask && piiRedactionCount > 0,
          piiRedactionCount,
        });
        commitAnalysis(localFallback);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [scopeKit],
  );

  // Bi-directional highlight sync: Left Message Quote -> Right Compact Finding
  const handleSelectSpanFromRequest = useCallback((auditId: string) => {
    setActiveAuditId(auditId);
    setActiveTab('audit');
  }, []);

  // Bi-directional highlight sync: Right Finding -> Left Message Quote (never hijack scroll on stacked layouts)
  const handleSelectAuditItem = useCallback((item: AuditItem) => {
    setActiveAuditId(item.id);
    if (window.innerWidth >= 1024) {
      window.setTimeout(() => {
        const el = document.getElementById(`request-span-${item.id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 40);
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
    async (replyText: string, mode: 'hybrid' | 'offline_ml'): Promise<boolean> => {
      if (!activeDraft) return false;
      const openDimensions = activeDraft.briefFields
        .filter((f) => f.status === 'to_be_confirmed')
        .map((f) => f.key);

      if (openDimensions.length === 0) return false;

      setIsReconcilingReply(true);
      setReplyError(null);
      setReplyNotice(null);

      try {
        let result: ReplyReconciliationResult;
        if (mode === 'offline_ml') {
          result = runOfflineReplyReconciliation(replyText, openDimensions);
        } else {
          try {
            const { ok, status, data } = await postJsonWithRetry<
              ReplyReconciliationResult & { error?: string }
            >('/api/reconcile-reply', {
              originalRequest: activeDraft.originalRequest,
              replyText,
              openDimensions,
              mode,
            });
            if (ok && data && Array.isArray(data.resolutions)) {
              result = data;
            } else if (status === 400 || status === 429) {
              setReplyError(data?.error || 'Could not read that reply. Please try again.');
              return false;
            } else {
              result = runOfflineReplyReconciliation(replyText, openDimensions);
            }
          } catch {
            result = runOfflineReplyReconciliation(replyText, openDimensions);
          }
        }

        if (result.resolutions.length === 0 && result.newDeliverables.length === 0) {
          setReplyNotice(
            'No new concrete answers were found in that reply — open details stayed safely locked to To be confirmed.',
          );
          return false;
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
        return true;
      } catch {
        setReplyError('Connection issue while checking the reply. Try Update instantly (Offline).');
        return false;
      } finally {
        setIsReconcilingReply(false);
      }
    },
    [activeDraft, mutateActiveDraft],
  );

  const handleOpenNewReview = useCallback(
    (prefillSampleId?: string) => {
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
    },
    [page],
  );

  const handleNavigate = useCallback(
    (nextPage: 'reviews' | 'bulk' | 'kit' | 'insights' | 'results' | 'api' | 'how') => {
      setPage(nextPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const handleOpenDraft = useCallback((id: string) => {
    setActiveDraftId(id);
    setActiveTab('audit');
    setShowReplyDrawer(false);
    setPage('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const enabledRulesCount = useMemo(
    () => scopeKit.rules.filter((r) => r.enabled).length,
    [scopeKit.rules],
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col text-[var(--ink-primary)] transition-colors duration-200">
        <CalmBackdrop />

        <AppHeader
          page={page}
          theme={theme}
          onNavigate={handleNavigate}
          onToggleTheme={toggleTheme}
          onStartNewReview={() => handleOpenNewReview()}
        />

        {/* Main Content */}
        <main className="relative z-10 flex-1">
            {page === 'reviews' && (
              <motion.div
                key="page-reviews"
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              >
                <ReviewsHomeView
                  drafts={drafts}
                  activeRulesCount={enabledRulesCount}
                  externalHeroPreset={externalHeroPreset}
                  onOpenCommandPalette={() => setPaletteOpen(true)}
                  onOpenBulkCheck={() => handleNavigate('bulk')}
                  onOpenScopeKit={() => handleNavigate('kit')}
                  onOpenApiPlayground={() => handleNavigate('api')}
                  onOpenHowItWorks={() => handleNavigate('how')}
                  onOpenSampleReview={openSampleOrEvaluatedAnalysis}
                  onOpenDraft={handleOpenDraft}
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
                  onOpenMeasuredResults={() => handleNavigate('results')}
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

            {page === 'bulk' && (
              <motion.div
                key="page-bulk"
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              >
                <BulkCheckView
                  scopeKit={scopeKit}
                  onOpenReview={(analysis) => openSampleOrEvaluatedAnalysis(analysis)}
                />
              </motion.div>
            )}

            {page === 'kit' && (
              <motion.div
                key="page-kit"
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              >
                <ScopeKitView scopeKit={scopeKit} onUpdateScopeKit={handleUpdateScopeKit} />
              </motion.div>
            )}

            {(page === 'insights' || page === 'results') && (
              <motion.div
                key={`page-patterns-${page}`}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              >
                <InsightsView
                  drafts={drafts}
                  initialSubView={page === 'results' ? 'benchmark' : 'patterns'}
                  onOpenDraft={handleOpenDraft}
                  onOpenSample={(analysis) =>
                    openSampleOrEvaluatedAnalysis(analysis, { resetSample: true })
                  }
                  onLoadCaseIntoNewReview={(requestText) => {
                    setRawText(requestText);
                    setBriefTitle('');
                    setPage('new');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </motion.div>
            )}

            {page === 'api' && (
              <motion.div
                key="page-api"
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
              >
                <ApiPlaygroundView />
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
                  onOpenMeasuredResults={() => handleNavigate('results')}
                />
              </motion.div>
            )}

            {page === 'review' && activeDraft && (
              <ReviewWorkspace
                activeDraft={activeDraft}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                activeAuditId={activeAuditId}
                focusedDimension={focusedDimension}
                isAnalyzing={isAnalyzing}
                errorMessage={errorMessage}
                canFallbackOffline={canFallbackOffline}
                redactPiiEnabled={redactPiiEnabled}
                showReplyDrawer={showReplyDrawer}
                onToggleReplyDrawer={setShowReplyDrawer}
                isReconcilingReply={isReconcilingReply}
                replyError={replyError}
                replyNotice={replyNotice}
                gradeJump={gradeJump}
                onDismissGradeJump={() => setGradeJump(null)}
                solveProgress={solveProgress}
                onDismissSolveProgress={() => setSolveProgress(null)}
                onBackToReviews={() => handleNavigate('reviews')}
                onExecuteAnalysis={executeAnalysis}
                onSelectSpanFromRequest={handleSelectSpanFromRequest}
                onSelectAuditItem={handleSelectAuditItem}
                onUpdateBriefField={handleUpdateBriefField}
                onResolveVagueItem={handleResolveVagueItem}
                onResolveTension={handleResolveTension}
                onReconcileReply={handleReconcileReply}
                onMutateDraft={mutateActiveDraft}
              />
            )}
          </main>

          {/* Quiet Footer */}
          <footer className="relative z-10 border-t border-[var(--border-hairline)] bg-[var(--bg-shell-translucent)] backdrop-blur-sm py-5 text-xs text-[var(--ink-muted)] transition-colors duration-150 no-print">
            <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
              <span>BriefReady · Pre-quote scope desk</span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleNavigate('how')}
                  className="transition-colors hover:text-[var(--ink-primary)]"
                >
                  How it works
                </button>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  className="font-mono text-[11px] transition-colors hover:text-[var(--ink-primary)]"
                >
                  ⌘K Quick switcher
                </button>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  ·
                </span>
                <span>Saved locally in your browser</span>
              </div>
            </div>
          </footer>

        {/* Floating Smooth Back-to-Top Control */}
        <ScrollToTopButton />

        {/* Fast Cmd/Ctrl+K Command Palette */}
        <CommandPaletteModal
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          drafts={drafts}
          theme={theme}
          onToggleTheme={toggleTheme}
          onStartNewReview={() => handleOpenNewReview()}
          onOpenDraft={handleOpenDraft}
          onOpenSample={(analysis) => openSampleOrEvaluatedAnalysis(analysis, { resetSample: true })}
          onTrySlangLive={handleTriggerHeroSlang}
          onNavigate={handleNavigate}
        />
      </div>
    </MotionConfig>
  );
}
