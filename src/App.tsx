import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ApiPlaygroundView } from './components/ApiPlaygroundView';
import { AppHeader } from './components/AppHeader';
import { BulkCheckView } from './components/BulkCheckView';
import { CalmBackdrop } from './components/CalmBackdrop';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { HowItWorksView } from './components/HowItWorksView';
import { InsightsView } from './components/InsightsView';
import { IntakePanel } from './components/IntakePanel';
import { ReviewWorkspace } from './components/ReviewWorkspace';
import { ReviewsHomeView } from './components/ReviewsHomeView';
import { ScopeKitView } from './components/ScopeKitView';
import { ScrollToTopButton } from './components/ScrollProgressBar';
import { useBriefWorkspace } from './hooks/useBriefWorkspace';

const PAGE_TRANSITION = {
  duration: 0.16,
  ease: [0.22, 1, 0.36, 1] as const,
};

export function App() {
  const ws = useBriefWorkspace();
  const activeRulesCount = ws.scopeKit.rules.filter((r) => r.enabled).length;

  // Safeguard: never render an empty main area if activeDraft was deleted while on 'review'
  const effectivePage = ws.page === 'review' && !ws.activeDraft ? 'reviews' : ws.page;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col text-[var(--ink-primary)] transition-colors duration-200">
        <CalmBackdrop />

        <AppHeader
          page={effectivePage}
          theme={ws.theme}
          onToggleTheme={ws.toggleTheme}
          onNavigate={(nextPage) => ws.navigate(nextPage)}
          onStartNewReview={() => ws.handleStartNewReview()}
        />

        <main className="relative z-10 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            {effectivePage === 'reviews' && (
              <motion.div
                key="page-reviews"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={PAGE_TRANSITION}
              >
                <ReviewsHomeView
                  drafts={ws.drafts}
                  scopeKit={ws.scopeKit}
                  activeRulesCount={activeRulesCount}
                  externalHeroPreset={ws.heroPresetTrigger}
                  onOpenCommandPalette={() => ws.setCommandPaletteOpen(true)}
                  onOpenBulkCheck={() => ws.navigate('bulk')}
                  onOpenScopeKit={() => ws.navigate('kit')}
                  onOpenApiPlayground={() => ws.navigate('api')}
                  onOpenHowItWorks={() => ws.navigate('how')}
                  onOpenSampleReview={ws.handleOpenSampleReview}
                  onOpenDraft={ws.handleOpenDraft}
                  onDeleteDraft={ws.handleDeleteDraft}
                  onClearAllData={ws.handleClearAllData}
                  onStartNewReview={ws.handleStartNewReview}
                />
              </motion.div>
            )}

            {effectivePage === 'new' && (
              <motion.div
                key="page-new"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={PAGE_TRANSITION}
              >
                <IntakePanel
                  briefTitle={ws.titleInput}
                  onBriefTitleChange={ws.setTitleInput}
                  rawText={ws.inputText}
                  onRawTextChange={(text) => {
                    ws.setInputText(text);
                    if (ws.errorMessage) ws.setErrorMessage(null);
                  }}
                  domainLens={ws.domainLens}
                  onDomainLensChange={ws.setDomainLens}
                  redactPiiEnabled={ws.redactPiiEnabled}
                  onToggleRedactPii={ws.setRedactPiiEnabled}
                  onAnalyze={ws.handleAnalyze}
                  isAnalyzing={ws.isAnalyzing}
                  analysisStageLabel="Checking brief…"
                  errorMessage={ws.errorMessage}
                  canFallbackOffline={true}
                />
              </motion.div>
            )}

            {effectivePage === 'review' && ws.activeDraft && (
              <motion.div
                key={`page-review-${ws.activeDraft.id}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={PAGE_TRANSITION}
              >
                <ReviewWorkspace
                  key={ws.activeDraft.id}
                  activeDraft={ws.activeDraft}
                  activeAuditId={ws.activeAuditId}
                  onSelectAuditId={ws.setActiveAuditId}
                  focusedDimension={ws.focusedDimension}
                  onFocusDimension={ws.setFocusedDimension}
                  isAnalyzing={ws.isAnalyzing}
                  isReconcilingReply={ws.isReconcilingReply}
                  replyNotice={ws.replyNotice}
                  onDismissReplyNotice={() => ws.setReplyNotice(null)}
                  lastSolveEvent={ws.lastSolveEvent}
                  onDismissSolveEvent={() => ws.setLastSolveEvent(null)}
                  autoOpenReplyDrawerNonce={ws.autoOpenReplyDrawerNonce}
                  onBackToReviews={() => ws.navigate('reviews')}
                  onUpdateTitle={ws.handleUpdateTitle}
                  onDomainLensChange={ws.handleDomainLensChange}
                  onReanalyzeRequest={ws.handleReanalyzeRequest}
                  onReconcileReply={ws.handleReconcileReply}
                  onUpdateBriefField={ws.handleUpdateBriefField}
                  onResolveVagueItem={ws.handleResolveVagueItem}
                  onResolveTension={ws.handleResolveTension}
                  onToggleQuestion={ws.handleToggleQuestion}
                  onSetAllQuestionsIncluded={ws.handleSetAllQuestionsIncluded}
                  onUpdateQuestionText={ws.handleUpdateQuestionText}
                  onAddQuestion={ws.handleAddQuestion}
                  onDeleteQuestion={ws.handleDeleteQuestion}
                  onToggleDeliverable={ws.handleToggleDeliverable}
                  onUpdateDeliverableText={ws.handleUpdateDeliverableText}
                  onAddDeliverable={ws.handleAddDeliverable}
                  onDeleteDeliverable={ws.handleDeleteDeliverable}
                />
              </motion.div>
            )}

            {effectivePage === 'bulk' && (
              <motion.div
                key="page-bulk"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={PAGE_TRANSITION}
              >
                <BulkCheckView
                  scopeKit={ws.scopeKit}
                  onOpenReview={(analysis) => ws.handleOpenSampleReview(analysis)}
                />
              </motion.div>
            )}

            {effectivePage === 'kit' && (
              <motion.div
                key="page-kit"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={PAGE_TRANSITION}
              >
                <ScopeKitView scopeKit={ws.scopeKit} onUpdateScopeKit={ws.setScopeKit} />
              </motion.div>
            )}

            {(effectivePage === 'insights' || effectivePage === 'results') && (
              <motion.div
                key="page-insights"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={PAGE_TRANSITION}
              >
                <InsightsView
                  drafts={ws.drafts}
                  initialSubView={effectivePage === 'results' ? 'benchmark' : 'patterns'}
                  onSubViewChange={(next) =>
                    ws.navigate(next === 'benchmark' ? 'results' : 'insights')
                  }
                  onOpenDraft={ws.handleOpenDraft}
                  onOpenSample={(analysis) => ws.handleOpenSampleReview(analysis)}
                  onLoadCaseIntoNewReview={ws.handleLoadTextIntoNewReview}
                />
              </motion.div>
            )}

            {effectivePage === 'api' && (
              <motion.div
                key="page-api"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={PAGE_TRANSITION}
              >
                <ApiPlaygroundView />
              </motion.div>
            )}

            {effectivePage === 'how' && (
              <motion.div
                key="page-how"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={PAGE_TRANSITION}
              >
                <HowItWorksView
                  onStartNewReview={() => ws.handleStartNewReview()}
                  onOpenMeasuredResults={() => ws.navigate('results')}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="relative z-10 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 backdrop-blur-md no-print">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs text-[var(--ink-muted)] sm:px-6">
            <div className="flex items-center gap-2">
              <span className="font-display font-semibold text-[var(--ink-primary)]">
                BriefReady
              </span>
              <span aria-hidden="true">·</span>
              <span>Verbatim-grounded client brief review</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => ws.navigate('how')}
                className="transition-colors hover:text-[var(--ink-primary)]"
              >
                How it works
              </button>
              <button
                type="button"
                onClick={() => ws.navigate('results')}
                className="transition-colors hover:text-[var(--ink-primary)]"
              >
                20-Case Benchmark
              </button>
              <button
                type="button"
                onClick={() => ws.setCommandPaletteOpen(true)}
                className="font-mono text-[11px] transition-colors hover:text-[var(--ink-primary)]"
              >
                ⌘K Quick switcher
              </button>
            </div>
          </div>
        </footer>

        <CommandPaletteModal
          open={ws.commandPaletteOpen}
          onClose={() => ws.setCommandPaletteOpen(false)}
          drafts={ws.drafts}
          theme={ws.theme}
          onToggleTheme={ws.toggleTheme}
          onStartNewReview={() => ws.handleStartNewReview()}
          onOpenDraft={ws.handleOpenDraft}
          onOpenSample={(analysis) => ws.handleOpenSampleReview(analysis)}
          onTrySlangLive={ws.handleTrySlangLive}
          onNavigate={(target) => ws.navigate(target)}
        />

        <ScrollToTopButton hidden={ws.commandPaletteOpen} />
      </div>
    </MotionConfig>
  );
}

export default App;
