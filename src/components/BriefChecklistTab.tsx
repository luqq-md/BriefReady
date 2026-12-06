import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  Edit3,
  FileCheck2,
  MessageSquarePlus,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatBriefMarkdown, formatBriefPlainText } from '../engine/exportFormatter';
import { TO_BE_CONFIRMED } from '../engine/groundingVerifier';
import { BUILT_IN_SAMPLES } from '../engine/samples';
import type { BriefAnalysis, BriefDimensionKey, BriefField } from '../engine/types';
import { copyToClipboard, downloadTextFile } from '../utils/storage';
import { ClientSignOffModal } from './ClientSignOffModal';

interface BriefChecklistTabProps {
  analysis: BriefAnalysis;
  focusedDimension: BriefDimensionKey | null;
  showReplyDrawer: boolean;
  onToggleReplyDrawer: (open: boolean) => void;
  isReconcilingReply: boolean;
  replyError: string | null;
  replyNotice: string | null;
  onReconcileReply: (replyText: string, mode: 'hybrid' | 'offline_ml') => Promise<void>;
  onUpdateBriefTitle: (title: string) => void;
  onUpdateBriefField: (
    key: BriefDimensionKey,
    value: string,
    status: 'confirmed' | 'to_be_confirmed',
  ) => void;
  onToggleDeliverable: (id: string) => void;
  onUpdateDeliverableText: (id: string, text: string) => void;
  onAddDeliverable: (text: string, status: 'confirmed' | 'to_be_confirmed') => void;
  onDeleteDeliverable: (id: string) => void;
}

export function BriefChecklistTab({
  analysis,
  focusedDimension,
  showReplyDrawer,
  onToggleReplyDrawer,
  isReconcilingReply,
  replyError,
  replyNotice,
  onReconcileReply,
  onUpdateBriefTitle,
  onUpdateBriefField,
  onToggleDeliverable,
  onUpdateDeliverableText,
  onAddDeliverable,
  onDeleteDeliverable,
}: BriefChecklistTabProps) {
  const [editingFieldKey, setEditingFieldKey] = useState<BriefDimensionKey | null>(null);
  const [fieldDraft, setFieldDraft] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(analysis.title);

  const [newDeliverableText, setNewDeliverableText] = useState('');
  const [newDeliverableStatus, setNewDeliverableStatus] = useState<'confirmed' | 'to_be_confirmed'>(
    'to_be_confirmed',
  );
  const [editingDelId, setEditingDelId] = useState<string | null>(null);
  const [delDraftText, setDelDraftText] = useState('');

  const [replyText, setReplyText] = useState('');
  const [copiedFormat, setCopiedFormat] = useState<'plain' | 'markdown' | null>(null);
  const [showSignOffModal, setShowSignOffModal] = useState(false);

  useEffect(() => {
    setTitleDraft(analysis.title);
  }, [analysis.title]);

  useEffect(() => {
    setEditingFieldKey(null);
    setFieldDraft('');
    setEditingTitle(false);
    setEditingDelId(null);
    setDelDraftText('');
    setReplyText('');
    setShowSignOffModal(false);
  }, [analysis.id]);

  useEffect(() => {
    if (focusedDimension) {
      const field = analysis.briefFields.find((f) => f.key === focusedDimension);
      if (field) {
        setEditingFieldKey(focusedDimension);
        setFieldDraft(field.status === 'confirmed' ? field.value : '');
        const el = document.getElementById(`brief-field-${focusedDimension}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [focusedDimension, analysis.briefFields]);

  const startEditingField = (field: BriefField) => {
    setEditingFieldKey(field.key);
    setFieldDraft(field.status === 'confirmed' ? field.value : '');
  };

  const commitFieldEdit = (key: BriefDimensionKey) => {
    const trimmed = fieldDraft.trim();
    if (!trimmed || trimmed.toLowerCase() === TO_BE_CONFIRMED.toLowerCase()) {
      onUpdateBriefField(key, TO_BE_CONFIRMED, 'to_be_confirmed');
    } else {
      onUpdateBriefField(key, trimmed, 'confirmed');
    }
    setEditingFieldKey(null);
    setFieldDraft('');
  };

  const openDimensionsCount = analysis.briefFields.filter(
    (f) => f.status === 'to_be_confirmed',
  ).length;

  const matchingSampleReply =
    BUILT_IN_SAMPLES.find((s) =>
      analysis.originalRequest.toLowerCase().includes(s.text.slice(0, 20).toLowerCase()),
    )?.sampleClientReply ??
    BUILT_IN_SAMPLES.find((s) => s.domainHint === analysis.effectiveDomain)?.sampleClientReply ??
    BUILT_IN_SAMPLES[0].sampleClientReply;

  const handleCopy = async (format: 'plain' | 'markdown') => {
    const content =
      format === 'plain' ? formatBriefPlainText(analysis) : formatBriefMarkdown(analysis);
    const ok = await copyToClipboard(content);
    if (ok) {
      setCopiedFormat(format);
      window.setTimeout(() => setCopiedFormat(null), 2000);
    }
  };

  const handleDownloadMarkdown = () => {
    const slug = analysis.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    downloadTextFile(`${slug || 'project-brief'}.md`, formatBriefMarkdown(analysis));
  };

  return (
    <div className="space-y-4">
      {/* Multi-Format Export & Client Reply Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 px-4 py-3 shadow-[0_1px_2px_rgba(23,35,51,0.03)] no-print dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleReplyDrawer(!showReplyDrawer)}
            disabled={openDimensionsCount === 0}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.98] whitespace-nowrap shrink-0 ${
              showReplyDrawer
                ? 'border-[#1D2F45] bg-[#1D2F45] text-[#F5F9FD] dark:border-[#E7F0FA] dark:bg-[#E7F0FA] dark:text-[#172333]'
                : 'border-[#CBD9E8] bg-[#F8FBFE] text-[#172333] hover:border-[#8BA3BE] hover:bg-[#EDF4FB] dark:border-[#344864] dark:bg-[#223146] dark:text-[#EBF3FB] dark:hover:border-[#536D90] dark:hover:bg-[#2A3C55]'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            {openDimensionsCount === 0
              ? 'All 6 clear'
              : `Paste reply (${openDimensionsCount} open)`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleCopy('plain')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5E2EE] bg-[#F8FBFE] px-2.5 py-1.5 text-xs font-medium text-[#3A4D65] transition-colors hover:border-[#8BA3BE] hover:text-[#172333] dark:border-[#344864] dark:bg-[#223146] dark:text-[#D5E2F2] dark:hover:border-[#536D90] dark:hover:text-[#F6FAFF] whitespace-nowrap shrink-0"
          >
            {copiedFormat === 'plain' ? (
              <ClipboardCheck
                className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300"
                aria-hidden="true"
              />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#647992] dark:text-[#8BA2BE]" aria-hidden="true" />
            )}
            {copiedFormat === 'plain' ? 'Copied' : 'Copy text'}
          </button>

          <button
            type="button"
            onClick={() => handleCopy('markdown')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5E2EE] bg-[#F8FBFE] px-2.5 py-1.5 text-xs font-medium text-[#3A4D65] transition-colors hover:border-[#8BA3BE] hover:text-[#172333] dark:border-[#344864] dark:bg-[#223146] dark:text-[#D5E2F2] dark:hover:border-[#536D90] dark:hover:text-[#F6FAFF] whitespace-nowrap shrink-0"
          >
            {copiedFormat === 'markdown' ? (
              <ClipboardCheck
                className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300"
                aria-hidden="true"
              />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#647992] dark:text-[#8BA2BE]" aria-hidden="true" />
            )}
            {copiedFormat === 'markdown' ? 'Copied' : 'Markdown'}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5E2EE] bg-[#F8FBFE] px-2.5 py-1.5 text-xs font-medium text-[#3A4D65] transition-colors hover:border-[#8BA3BE] hover:text-[#172333] dark:border-[#344864] dark:bg-[#223146] dark:text-[#D5E2F2] dark:hover:border-[#536D90] dark:hover:text-[#F6FAFF] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#647992] dark:text-[#8BA2BE]" aria-hidden="true" />
            .md
          </button>

          <button
            type="button"
            onClick={() => setShowSignOffModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D2F45] px-3 py-1.5 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] whitespace-nowrap shrink-0"
          >
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            Sign-off sheet
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5E2EE] bg-[#F8FBFE] px-2.5 py-1.5 text-xs font-medium text-[#3A4D65] transition-colors hover:border-[#8BA3BE] hover:text-[#172333] dark:border-[#344864] dark:bg-[#223146] dark:text-[#D5E2F2] dark:hover:border-[#536D90] dark:hover:text-[#F6FAFF] whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5 text-[#647992] dark:text-[#8BA2BE]" aria-hidden="true" />
            PDF
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showSignOffModal && (
          <ClientSignOffModal
            key="client-signoff-modal"
            analysis={analysis}
            onClose={() => setShowSignOffModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Inline Client-Reply Resolution Panel */}
      <AnimatePresence>
        {showReplyDrawer && (
          <motion.div
            key="client-reply-drawer"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-[#CBD9E8] bg-[#EFF5FB] p-5 no-print dark:border-[#344864] dark:bg-[#192434]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#172333] dark:text-[#F2F7FC]">
                  Paste the client&apos;s reply
                </h3>
                <p className="mt-0.5 text-xs text-[#52657D] dark:text-[#A4B8D0]">
                  Confirmed facts from their reply will replace{' '}
                  <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
                    To be confirmed
                  </strong>{' '}
                  and raise your readiness score.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleReplyDrawer(false)}
                aria-label="Close client reply panel"
                className="rounded-lg p-1.5 text-[#647992] hover:bg-[#E2ECF6] hover:text-[#172333] dark:text-[#8BA2BE] dark:hover:bg-[#26364D] dark:hover:text-[#F2F7FC]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3.5">
              <label htmlFor="client-reply-textarea" className="sr-only">
                Paste client reply
              </label>
              <textarea
                id="client-reply-textarea"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={async (e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isReconcilingReply && replyText.trim().length >= 3) {
                    e.preventDefault();
                    await onReconcileReply(replyText, 'hybrid');
                    setReplyText('');
                  }
                }}
                rows={3}
                placeholder='Paste what the client sent back — e.g., "We need 5 pages with a contact form. Launch by May 20, 2026. I will provide all copy and photos."'
                className="w-full rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] px-3.5 py-2.5 text-sm leading-relaxed text-[#172333] placeholder:text-[#7A8FA8] focus:border-[#4D698B] focus:outline-none dark:border-[#344864] dark:bg-[#162030] dark:text-[#F2F7FC] dark:placeholder:text-[#7E96B2] dark:focus:border-[#7B97BA]"
              />
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setReplyText(matchingSampleReply)}
                className="rounded-lg border border-[#CBD9E8] bg-[#F8FBFE] px-3 py-1.5 text-xs font-medium text-[#172333] transition-all hover:border-[#8BA3BE] active:scale-[0.98] dark:border-[#344864] dark:bg-[#223146] dark:text-[#EBF3FB] dark:hover:border-[#536D90]"
              >
                Try a sample reply
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isReconcilingReply || replyText.trim().length < 3}
                  onClick={async () => {
                    await onReconcileReply(replyText, 'offline_ml');
                    setReplyText('');
                  }}
                  className="rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] px-3 py-1.5 text-xs font-medium text-[#172333] transition-all hover:border-[#8BA3BE] active:scale-[0.98] disabled:opacity-50 dark:border-[#344864] dark:bg-[#223146] dark:text-[#EBF3FB] dark:hover:border-[#536D90] whitespace-nowrap shrink-0"
                >
                  Update instantly
                </button>
                <button
                  type="button"
                  disabled={isReconcilingReply || replyText.trim().length < 3}
                  onClick={async () => {
                    await onReconcileReply(replyText, 'hybrid');
                    setReplyText('');
                  }}
                  className="rounded-xl bg-[#1D2F45] px-4 py-1.5 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.98] disabled:opacity-50 dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] whitespace-nowrap shrink-0"
                >
                  {isReconcilingReply ? 'Checking reply…' : 'Update with AI'}
                </button>
              </div>
            </div>

            {replyError && (
              <p role="alert" className="mt-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                {replyError}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {replyNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-2.5 text-xs font-medium text-emerald-900 no-print dark:border-emerald-500/25 dark:bg-emerald-500/12 dark:text-emerald-200">
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300"
            aria-hidden="true"
          />
          <span>{replyNotice}</span>
        </div>
      )}

      {/* Editable 6-Dimension Project Brief */}
      <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_2px_rgba(23,35,51,0.03)] print-break-inside-avoid dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECF6] px-5 py-3.5 dark:border-[#2A3B52]">
          <div className="min-w-0 flex-1">
            {editingTitle ? (
              <div className="flex items-center gap-2">
                <label htmlFor="brief-title-input" className="sr-only">
                  Brief Title
                </label>
                <input
                  id="brief-title-input"
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && titleDraft.trim()) {
                      onUpdateBriefTitle(titleDraft.trim());
                      setEditingTitle(false);
                    }
                    if (e.key === 'Escape') {
                      setTitleDraft(analysis.title);
                      setEditingTitle(false);
                    }
                  }}
                  className="w-full max-w-md rounded-lg border border-[#4D698B] bg-[#F8FBFE] px-2.5 py-1 text-sm font-semibold text-[#172333] focus:outline-none dark:border-[#7B97BA] dark:bg-[#162030] dark:text-[#F2F7FC]"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    if (titleDraft.trim()) onUpdateBriefTitle(titleDraft.trim());
                    setEditingTitle(false);
                  }}
                  aria-label="Save brief title"
                  className="rounded-lg bg-[#1D2F45] p-1.5 text-[#F5F9FD] hover:bg-[#28405D] dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="truncate font-display text-base font-semibold text-[#172333] dark:text-[#F2F7FC]">
                  {analysis.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  aria-label="Edit brief title"
                  className="rounded-lg p-1 text-[#647992] transition-colors hover:bg-[#E7F0F9] hover:text-[#172333] no-print dark:text-[#8BA2BE] dark:hover:bg-[#26364D] dark:hover:text-[#F2F7FC]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            <p className="mt-0.5 text-xs text-[#647992] dark:text-[#8BA2BE]">
              Only confirmed facts are filled in — missing items stay{' '}
              <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
                To be confirmed
              </strong>
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-[#52657D] tabular-nums whitespace-nowrap dark:text-[#A4B8D0]">
            {analysis.readiness.confirmedCount}/{analysis.readiness.totalDimensions} clear
          </span>
        </div>

        <div className="divide-y divide-[#E2ECF6] dark:divide-[#2A3B52]">
          {analysis.briefFields.map((field) => {
            const isEditing = editingFieldKey === field.key;
            const isConfirmed = field.status === 'confirmed';

            return (
              <div
                key={field.key}
                id={`brief-field-${field.key}`}
                data-testid={`brief-field-${field.key}`}
                className="px-5 py-3.5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#172333] dark:text-[#F2F7FC]">
                        {field.label}
                      </span>
                      <span aria-hidden="true" className="text-[#CBD9E8] dark:text-[#344864]">
                        ·
                      </span>
                      <span
                        className={`font-medium ${
                          isConfirmed
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {isConfirmed ? 'Confirmed' : 'To be confirmed'}
                      </span>
                      {field.resolvedVia === 'client_reply' && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD9E8] dark:text-[#344864]">
                            ·
                          </span>
                          <span className="text-[#52657D] dark:text-[#A4B8D0]">
                            From client reply
                          </span>
                        </>
                      )}
                      {field.resolvedVia === 'manual' && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD9E8] dark:text-[#344864]">
                            ·
                          </span>
                          <span className="text-[#647992] dark:text-[#8BA2BE]">Added by you</span>
                        </>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-2.5 space-y-2.5">
                        <label htmlFor={`input-${field.key}`} className="sr-only">
                          {field.label}
                        </label>
                        <input
                          id={`input-${field.key}`}
                          type="text"
                          value={fieldDraft}
                          onChange={(e) => setFieldDraft(e.target.value)}
                          placeholder={`Enter confirmed ${field.label.toLowerCase()}…`}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitFieldEdit(field.key);
                            if (e.key === 'Escape') setEditingFieldKey(null);
                          }}
                          className="w-full rounded-xl border border-[#4D698B] bg-[#F8FBFE] px-3 py-2 text-sm text-[#172333] focus:outline-none dark:border-[#7B97BA] dark:bg-[#162030] dark:text-[#F2F7FC]"
                          autoFocus
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => commitFieldEdit(field.key)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1D2F45] px-3 py-1.5 text-xs font-medium text-[#F5F9FD] hover:bg-[#28405D] dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Save answer
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingFieldKey(null)}
                            className="rounded-lg border border-[#CBD9E8] px-3 py-1.5 text-xs font-medium text-[#52657D] hover:bg-[#EDF4FB] dark:border-[#344864] dark:text-[#A4B8D0] dark:hover:bg-[#26364D]"
                          >
                            Cancel
                          </button>
                          {isConfirmed && (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateBriefField(field.key, TO_BE_CONFIRMED, 'to_be_confirmed');
                                setEditingFieldKey(null);
                              }}
                              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#647992] hover:text-rose-700 dark:text-[#8BA2BE] dark:hover:text-rose-300"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              Reset
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        <p
                          className={`mt-1 text-sm ${
                            isConfirmed
                              ? 'font-medium text-[#172333] dark:text-[#F2F7FC]'
                              : 'font-mono text-xs text-[#647992] dark:text-[#8BA2BE]'
                          }`}
                        >
                          {field.value}
                        </p>
                        {field.sourceQuote && (
                          <p className="mt-1 font-mono text-xs text-[#647992] dark:text-[#8BA2BE]">
                            Client said: &ldquo;{field.sourceQuote}&rdquo;
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEditingField(field)}
                      aria-label={`${isConfirmed ? 'Edit' : 'Add'} ${field.label}`}
                      className="rounded-lg border border-[#CBD9E8] bg-[#F8FBFE] px-3 py-1.5 text-xs font-medium text-[#172333] hover:border-[#8BA3BE] hover:bg-[#EDF4FB] dark:border-[#344864] dark:bg-[#223146] dark:text-[#EBF3FB] dark:hover:border-[#536D90] dark:hover:bg-[#2A3C55] whitespace-nowrap shrink-0 no-print"
                    >
                      {isConfirmed ? 'Edit' : 'Add answer'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Deliverables Checklist */}
      <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_2px_rgba(23,35,51,0.03)] print-break-inside-avoid dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECF6] px-5 py-3.5 dark:border-[#2A3B52]">
          <h3 className="text-[13px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
            Deliverables checklist
          </h3>
          <span className="font-mono text-xs text-[#647992] tabular-nums dark:text-[#8BA2BE]">
            {analysis.deliverables.filter((d) => d.completed).length}/{analysis.deliverables.length}{' '}
            done
          </span>
        </div>

        <ul className="divide-y divide-[#E2ECF6] dark:divide-[#2A3B52]">
          {analysis.deliverables.map((item) => {
            const isEditingDel = editingDelId === item.id;
            return (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 px-5 py-3 hover:bg-[#F1F6FC] dark:hover:bg-[#24344B]"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => onToggleDeliverable(item.id)}
                    aria-label={`Mark deliverable "${item.text}" complete`}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-[#CBD9E8] text-[#1D2F45] focus:ring-[#4D698B] dark:border-[#3A5070] dark:bg-[#162030]"
                  />
                  <div className="min-w-0 flex-1">
                    {isEditingDel ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={delDraftText}
                          onChange={(e) => setDelDraftText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && delDraftText.trim()) {
                              onUpdateDeliverableText(item.id, delDraftText.trim());
                              setEditingDelId(null);
                            }
                            if (e.key === 'Escape') setEditingDelId(null);
                          }}
                          aria-label="Edit deliverable item"
                          className="w-full rounded-lg border border-[#4D698B] bg-[#F8FBFE] px-2.5 py-1 text-sm text-[#172333] focus:outline-none dark:border-[#7B97BA] dark:bg-[#162030] dark:text-[#F2F7FC]"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (delDraftText.trim()) {
                              onUpdateDeliverableText(item.id, delDraftText.trim());
                            }
                            setEditingDelId(null);
                          }}
                          className="rounded-lg bg-[#1D2F45] px-2.5 py-1 text-xs font-medium text-[#F5F9FD] hover:bg-[#28405D] dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <>
                        <p
                          className={`text-sm ${
                            item.completed
                              ? 'text-[#7A8FA8] line-through dark:text-[#6C829E]'
                              : 'text-[#172333] dark:text-[#F2F7FC]'
                          }`}
                        >
                          {item.text}
                        </p>
                        <p className="mt-0.5 text-xs text-[#647992] dark:text-[#8BA2BE]">
                          <span
                            className={`font-medium ${
                              item.status === 'confirmed'
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {item.status === 'confirmed' ? 'Confirmed' : 'To be confirmed'}
                          </span>
                          {item.sourceQuote && (
                            <>
                              {' '}
                              · <span className="font-mono">&ldquo;{item.sourceQuote}&rdquo;</span>
                            </>
                          )}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {!isEditingDel && (
                  <div className="flex items-center gap-1 no-print">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDelId(item.id);
                        setDelDraftText(item.text);
                      }}
                      aria-label={`Edit deliverable "${item.text}"`}
                      className="rounded-lg p-1.5 text-[#647992] transition-colors hover:bg-[#E2ECF6] hover:text-[#172333] dark:text-[#8BA2BE] dark:hover:bg-[#2A3C55] dark:hover:text-[#F2F7FC]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDeliverable(item.id)}
                      aria-label={`Remove deliverable "${item.text}"`}
                      className="rounded-lg p-1.5 text-[#647992] hover:bg-rose-50 hover:text-rose-700 dark:text-[#8BA2BE] dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {/* Add New Deliverable Inline Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newDeliverableText.trim()) return;
            onAddDeliverable(newDeliverableText.trim(), newDeliverableStatus);
            setNewDeliverableText('');
          }}
          className="flex flex-col gap-2 border-t border-[#E2ECF6] bg-[#F1F6FC]/85 px-5 py-3.5 sm:flex-row sm:items-center no-print dark:border-[#2A3B52] dark:bg-[#192434]/85"
        >
          <label htmlFor="new-deliverable-input" className="sr-only">
            Add a deliverable item
          </label>
          <input
            id="new-deliverable-input"
            type="text"
            value={newDeliverableText}
            onChange={(e) => setNewDeliverableText(e.target.value)}
            placeholder="Add a deliverable or step…"
            className="min-w-0 flex-1 rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] px-3 py-2 text-sm text-[#172333] placeholder:text-[#7A8FA8] focus:border-[#4D698B] focus:outline-none dark:border-[#344864] dark:bg-[#162030] dark:text-[#F2F7FC] dark:placeholder:text-[#7E96B2] dark:focus:border-[#7B97BA]"
          />
          <select
            aria-label="New deliverable status"
            value={newDeliverableStatus}
            onChange={(e) =>
              setNewDeliverableStatus(e.target.value as 'confirmed' | 'to_be_confirmed')
            }
            className="rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] px-2.5 py-2 text-xs font-medium text-[#3A4D65] focus:border-[#4D698B] focus:outline-none dark:border-[#344864] dark:bg-[#162030] dark:text-[#C8D8EA] dark:focus:border-[#7B97BA]"
          >
            <option value="to_be_confirmed">To be confirmed</option>
            <option value="confirmed">Confirmed</option>
          </select>
          <button
            type="submit"
            disabled={!newDeliverableText.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D2F45] px-3.5 py-2 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.985] disabled:opacity-40 dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add item
          </button>
        </form>
      </div>
    </div>
  );
}
