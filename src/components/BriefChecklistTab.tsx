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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] px-3.5 py-2.5 no-print dark:border-[#344866] dark:bg-[#233146]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleReplyDrawer(!showReplyDrawer)}
            disabled={openDimensionsCount === 0}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.98] whitespace-nowrap shrink-0 ${
              showReplyDrawer
                ? 'border-[#1B2B40] bg-[#1B2B40] text-[#F4F8FD] dark:border-[#EAF2FB] dark:bg-[#EAF2FB] dark:text-[#142030]'
                : 'border-[#C5D6E8] bg-[#F7FAFE] text-[#142030] hover:border-[#1E2E45] hover:bg-[#E4EEF8] dark:border-[#3A5070] dark:bg-[#2A3A52] dark:text-[#F0F5FC] dark:hover:border-[#6B86AA]'
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
            {openDimensionsCount === 0
              ? 'All 6 Essentials Confirmed'
              : `Paste client reply (${openDimensionsCount} missing)`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy('plain')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1DFEE] bg-[#F7FAFE] px-2.5 py-1.5 text-xs font-medium text-[#3D424D] transition-colors hover:border-[#111317] hover:text-[#111317] dark:border-[#3A5070] dark:bg-[#2A3A52] dark:text-[#D1D5DB] dark:hover:border-[#6E7482] dark:hover:text-white whitespace-nowrap shrink-0"
          >
            {copiedFormat === 'plain' ? (
              <ClipboardCheck
                className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#6E7482] dark:text-[#8E96A8]" aria-hidden="true" />
            )}
            {copiedFormat === 'plain' ? 'Copied Text' : 'Copy Plain Text'}
          </button>

          <button
            type="button"
            onClick={() => handleCopy('markdown')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1DFEE] bg-[#F7FAFE] px-2.5 py-1.5 text-xs font-medium text-[#3D424D] transition-colors hover:border-[#111317] hover:text-[#111317] dark:border-[#3A5070] dark:bg-[#2A3A52] dark:text-[#D1D5DB] dark:hover:border-[#6E7482] dark:hover:text-white whitespace-nowrap shrink-0"
          >
            {copiedFormat === 'markdown' ? (
              <ClipboardCheck
                className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
                aria-hidden="true"
              />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#6E7482] dark:text-[#8E96A8]" aria-hidden="true" />
            )}
            {copiedFormat === 'markdown' ? 'Copied Markdown' : 'Copy Markdown'}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1DFEE] bg-[#F7FAFE] px-2.5 py-1.5 text-xs font-medium text-[#3D424D] transition-colors hover:border-[#111317] hover:text-[#111317] dark:border-[#3A5070] dark:bg-[#2A3A52] dark:text-[#D1D5DB] dark:hover:border-[#6E7482] dark:hover:text-white whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#6E7482] dark:text-[#8E96A8]" aria-hidden="true" />
            Download .md
          </button>

          <button
            type="button"
            onClick={() => setShowSignOffModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#1B2B40] bg-[#1B2B40] px-3 py-1.5 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] dark:border-[#EAF2FB] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] whitespace-nowrap shrink-0"
          >
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            Sign-off sheet
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1DFEE] bg-[#F7FAFE] px-2.5 py-1.5 text-xs font-medium text-[#3D424D] transition-colors hover:border-[#111317] hover:text-[#111317] dark:border-[#3A5070] dark:bg-[#2A3A52] dark:text-[#D1D5DB] dark:hover:border-[#6E7482] dark:hover:text-white whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5 text-[#6E7482] dark:text-[#8E96A8]" aria-hidden="true" />
            Print / PDF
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
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-xl border border-[#C5D6E8] bg-[#E4EEF8] p-4 no-print dark:border-[#3A5070] dark:bg-[#2A3A52]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#111317] dark:text-[#F3F4F6]">
                  Paste the client&apos;s reply
                </h3>
                <p className="mt-0.5 text-xs text-[#525763] dark:text-[#A1A7B5]">
                  Paste what the client replied below. Only facts directly quoted from their reply
                  will replace{' '}
                  <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
                    To be confirmed
                  </strong>{' '}
                  and raise your grade.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleReplyDrawer(false)}
                aria-label="Close client reply panel"
                className="rounded-md p-1 text-[#6E7482] hover:bg-white hover:text-[#111317] dark:text-[#8E96A8] dark:hover:bg-[#334866] dark:hover:text-[#F3F4F6]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-3">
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
                className="w-full rounded-lg border border-[#C5D6E8] bg-[#F8FBFF] px-3.5 py-2.5 text-sm leading-relaxed text-[#142030] placeholder:text-[#6D8199] focus:border-[#1E2E45] focus:outline-none dark:border-[#3A5070] dark:bg-[#182435] dark:text-[#F0F5FC] dark:placeholder:text-[#7D93B0] dark:focus:border-[#89A5C7]"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setReplyText(matchingSampleReply)}
                className="rounded-md border border-[#C5D6E8] bg-[#F7FAFE] px-3 py-1.5 text-xs font-medium text-[#142030] transition-all hover:border-[#1E2E45] active:scale-[0.98] dark:border-[#3A5070] dark:bg-[#233146] dark:text-[#F0F5FC] dark:hover:border-[#6B86AA]"
              >
                Try a sample client reply
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isReconcilingReply || replyText.trim().length < 3}
                  onClick={async () => {
                    await onReconcileReply(replyText, 'offline_ml');
                    setReplyText('');
                  }}
                  className="rounded-lg border border-[#C5D6E8] bg-[#F7FAFE] px-3 py-1.5 text-xs font-medium text-[#142030] transition-all hover:border-[#1E2E45] active:scale-[0.98] disabled:opacity-50 dark:border-[#3A5070] dark:bg-[#233146] dark:text-[#F0F5FC] dark:hover:border-[#6B86AA] whitespace-nowrap shrink-0"
                >
                  Update instantly (Offline)
                </button>
                <button
                  type="button"
                  disabled={isReconcilingReply || replyText.trim().length < 3}
                  onClick={async () => {
                    await onReconcileReply(replyText, 'hybrid');
                    setReplyText('');
                  }}
                  className="rounded-lg bg-[#1B2B40] px-4 py-1.5 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] disabled:opacity-50 dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] whitespace-nowrap shrink-0"
                >
                  {isReconcilingReply ? 'Checking reply…' : 'Update brief with AI'}
                </button>
              </div>
            </div>

            {replyError && (
              <p role="alert" className="mt-2.5 text-xs font-medium text-red-700 dark:text-red-400">
                {replyError}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {replyNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900 no-print dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-200">
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
            aria-hidden="true"
          />
          <span>{replyNotice}</span>
        </div>
      )}

      {/* Editable 6-Dimension Project Brief */}
      <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] print-break-inside-avoid dark:border-[#344866] dark:bg-[#233146]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-3 dark:border-[#2F415B]">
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
                  className="w-full max-w-md rounded-md border border-[#1E2E45] bg-[#F8FBFF] px-2.5 py-1 text-sm font-semibold text-[#142030] focus:outline-none dark:border-[#89A5C7] dark:bg-[#182435] dark:text-[#F0F5FC]"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    if (titleDraft.trim()) onUpdateBriefTitle(titleDraft.trim());
                    setEditingTitle(false);
                  }}
                  aria-label="Save brief title"
                  className="rounded-md bg-[#1B2B40] p-1.5 text-[#F4F8FD] hover:bg-[#263B57] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="truncate font-display text-base font-semibold text-[#142030] dark:text-[#F0F5FC]">
                  {analysis.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  aria-label="Edit brief title"
                  className="rounded p-1 text-[#556982] transition-colors hover:bg-[#E4EEF8] hover:text-[#142030] no-print dark:text-[#9BB0CB] dark:hover:bg-[#2F415C] dark:hover:text-[#F8FBFF]"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            <p className="mt-0.5 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
              Confirmed facts only · Missing details stay locked to{' '}
              <strong className="font-medium text-[#111317] dark:text-[#F3F4F6]">
                To be confirmed
              </strong>
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-[#525763] tabular-nums whitespace-nowrap dark:text-[#A1A7B5]">
            {analysis.readiness.confirmedCount}/{analysis.readiness.totalDimensions} Confirmed
          </span>
        </div>

        <div className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
          {analysis.briefFields.map((field) => {
            const isEditing = editingFieldKey === field.key;
            const isConfirmed = field.status === 'confirmed';

            return (
              <div
                key={field.key}
                id={`brief-field-${field.key}`}
                data-testid={`brief-field-${field.key}`}
                className="px-4 py-3"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
                        {field.label}
                      </span>
                      <span aria-hidden="true" className="text-[#D4D8E2] dark:text-[#353A47]">
                        ·
                      </span>
                      <span
                        className={`font-medium ${
                          isConfirmed
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {isConfirmed ? 'Confirmed' : 'To be confirmed'}
                      </span>
                      {field.resolvedVia === 'client_reply' && (
                        <>
                          <span aria-hidden="true" className="text-[#D4D8E2] dark:text-[#353A47]">
                            ·
                          </span>
                          <span className="text-[#525763] dark:text-[#A1A7B5]">
                            From client reply
                          </span>
                        </>
                      )}
                      {field.resolvedVia === 'manual' && (
                        <>
                          <span aria-hidden="true" className="text-[#D4D8E2] dark:text-[#353A47]">
                            ·
                          </span>
                          <span className="text-[#6E7482] dark:text-[#8E96A8]">Edited by you</span>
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
                          className="w-full rounded-lg border border-[#1E2E45] bg-[#F8FBFF] px-3 py-2 text-sm text-[#142030] focus:outline-none dark:border-[#89A5C7] dark:bg-[#182435] dark:text-[#F0F5FC]"
                          autoFocus
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => commitFieldEdit(field.key)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#1B2B40] px-3 py-1.5 text-xs font-medium text-[#F4F8FD] hover:bg-[#263B57] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Save as Confirmed
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingFieldKey(null)}
                            className="rounded-md border border-[#C5D6E8] px-3 py-1.5 text-xs font-medium text-[#4B5E75] hover:bg-[#E4EEF8] dark:border-[#3A5070] dark:text-[#A8BDD6] dark:hover:bg-[#2F415C]"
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
                              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#6E7482] hover:text-red-700 dark:text-[#8E96A8] dark:hover:text-red-400"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              Reset to &ldquo;To be confirmed&rdquo;
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        <p
                          className={`mt-1 text-sm ${
                            isConfirmed
                              ? 'font-medium text-[#111317] dark:text-[#F3F4F6]'
                              : 'font-mono text-xs text-[#6E7482] dark:text-[#8E96A8]'
                          }`}
                        >
                          {field.value}
                        </p>
                        {field.sourceQuote && (
                          <p className="mt-1 font-mono text-xs text-[#6E7482] dark:text-[#8E96A8]">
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
                      aria-label={`${isConfirmed ? 'Edit' : 'Fill in'} ${field.label}`}
                      className="rounded-md border border-[#C5D6E8] bg-[#F7FAFE] px-2.5 py-1.5 text-xs font-medium text-[#111317] hover:border-[#111317] hover:bg-[#E4EEF8] dark:border-[#3A5070] dark:bg-[#2A3A52] dark:text-[#F3F4F6] dark:hover:border-[#6E7482] whitespace-nowrap shrink-0 no-print"
                    >
                      {isConfirmed ? 'Edit' : 'Fill in'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Deliverables Checklist */}
      <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] print-break-inside-avoid dark:border-[#344866] dark:bg-[#233146]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-3 dark:border-[#2F415B]">
          <div>
            <h3 className="text-[13px] font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Deliverables Checklist
            </h3>
            <p className="mt-0.5 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
              Check off confirmed work and track open items waiting on the client
            </p>
          </div>
          <span className="font-mono text-xs text-[#525763] tabular-nums dark:text-[#A1A7B5]">
            {analysis.deliverables.filter((d) => d.completed).length}/{analysis.deliverables.length}{' '}
            checked
          </span>
        </div>

        <ul className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
          {analysis.deliverables.map((item) => {
            const isEditingDel = editingDelId === item.id;
            return (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 px-4 py-2.5 hover:bg-[#EDF4FB] dark:hover:bg-[#2B3C54]"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => onToggleDeliverable(item.id)}
                    aria-label={`Mark deliverable "${item.text}" complete`}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-[#C5CAD6] text-[#111317] focus:ring-[#111317] dark:border-[#353A47] dark:bg-[#182435]"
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
                          className="w-full rounded-md border border-[#1E2E45] bg-[#F8FBFF] px-2.5 py-1 text-sm text-[#142030] focus:outline-none dark:border-[#89A5C7] dark:bg-[#182435] dark:text-[#F0F5FC]"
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
                          className="rounded-md bg-[#1B2B40] px-2.5 py-1 text-xs font-medium text-[#F4F8FD] hover:bg-[#263B57] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <>
                        <p
                          className={`text-sm ${
                            item.completed
                              ? 'text-[#8E96A8] line-through dark:text-[#6E7482]'
                              : 'text-[#111317] dark:text-[#F3F4F6]'
                          }`}
                        >
                          {item.text}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6E7482] dark:text-[#8E96A8]">
                          <span
                            className={`font-medium ${
                              item.status === 'confirmed'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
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
                      className="rounded p-1.5 text-[#556982] transition-colors hover:bg-[#DCE7F4] hover:text-[#142030] dark:text-[#9BB0CB] dark:hover:bg-[#2F415C] dark:hover:text-[#F8FBFF]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDeliverable(item.id)}
                      aria-label={`Remove deliverable "${item.text}"`}
                      className="rounded p-1.5 text-[#6E7482] hover:bg-red-50 hover:text-red-700 dark:text-[#8E96A8] dark:hover:bg-red-500/15 dark:hover:text-red-400"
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
          className="flex flex-col gap-2 border-t border-[#DCE7F4] bg-[#EDF4FB] px-5 py-3.5 sm:flex-row sm:items-center no-print dark:border-[#2F415B] dark:bg-[#2A3A52]"
        >
          <label htmlFor="new-deliverable-input" className="sr-only">
            Add a deliverable item
          </label>
          <input
            id="new-deliverable-input"
            type="text"
            value={newDeliverableText}
            onChange={(e) => setNewDeliverableText(e.target.value)}
            placeholder="Add a deliverable or confirmation step…"
            className="min-w-0 flex-1 rounded-lg border border-[#C5D6E8] bg-[#F7FAFE] px-3 py-2 text-sm text-[#111317] placeholder:text-[#8E96A8] focus:border-[#111317] focus:outline-none dark:border-[#3A5070] dark:bg-[#182435] dark:text-[#F3F4F6] dark:placeholder:text-[#6E7482] dark:focus:border-[#9CA3AF]"
          />
          <select
            aria-label="New deliverable status"
            value={newDeliverableStatus}
            onChange={(e) =>
              setNewDeliverableStatus(e.target.value as 'confirmed' | 'to_be_confirmed')
            }
            className="rounded-lg border border-[#C5D6E8] bg-[#F7FAFE] px-2.5 py-2 text-xs font-medium text-[#3D424D] focus:border-[#111317] focus:outline-none dark:border-[#3A5070] dark:bg-[#182435] dark:text-[#D1D5DB] dark:focus:border-[#9CA3AF]"
          >
            <option value="to_be_confirmed">To be confirmed</option>
            <option value="confirmed">Confirmed</option>
          </select>
          <button
            type="submit"
            disabled={!newDeliverableText.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1B2B40] px-3.5 py-2 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.985] disabled:opacity-40 dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Item
          </button>
        </form>
      </div>
    </div>
  );
}
