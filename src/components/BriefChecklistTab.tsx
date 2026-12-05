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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E2D9] bg-white px-3.5 py-2.5 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleReplyDrawer(!showReplyDrawer)}
            disabled={openDimensionsCount === 0}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all active:scale-[0.98] whitespace-nowrap shrink-0 ${
              showReplyDrawer
                ? 'border-[#181816] bg-[#181816] text-white'
                : 'border-[#D9D5CA] bg-white text-[#181816] hover:border-[#181816] hover:bg-[#FAF9F5]'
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
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E2D9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3D3B35] hover:border-[#181816] hover:text-[#181816] whitespace-nowrap shrink-0"
          >
            {copiedFormat === 'plain' ? (
              <ClipboardCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#6E6A60]" aria-hidden="true" />
            )}
            {copiedFormat === 'plain' ? 'Copied Text' : 'Copy Plain Text'}
          </button>

          <button
            type="button"
            onClick={() => handleCopy('markdown')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E2D9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3D3B35] hover:border-[#181816] hover:text-[#181816] whitespace-nowrap shrink-0"
          >
            {copiedFormat === 'markdown' ? (
              <ClipboardCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#6E6A60]" aria-hidden="true" />
            )}
            {copiedFormat === 'markdown' ? 'Copied Markdown' : 'Copy Markdown'}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E2D9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3D3B35] hover:border-[#181816] hover:text-[#181816] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#6E6A60]" aria-hidden="true" />
            Download .md
          </button>

          <button
            type="button"
            onClick={() => setShowSignOffModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#181816] bg-[#181816] px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-[#2F2E2A] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            Sign-off sheet
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E2D9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#3D3B35] hover:border-[#181816] hover:text-[#181816] whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5 text-[#6E6A60]" aria-hidden="true" />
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
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-xl border border-[#CFCAC0] bg-[#FAF9F5] p-4 no-print"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#181816]">
                  Paste the client&apos;s reply
                </h3>
                <p className="mt-0.5 text-xs text-[#524F48]">
                  Paste what the client replied below. Only facts directly quoted from their reply
                  will replace <strong className="font-semibold text-[#181816]">To be confirmed</strong>{' '}
                  and raise your grade.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleReplyDrawer(false)}
                aria-label="Close client reply panel"
                className="rounded-md p-1 text-[#6E6A60] hover:bg-white hover:text-[#181816]"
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
                rows={3}
                placeholder='Paste what the client sent back — e.g., "We need 5 pages with a contact form. Launch by May 20, 2026. I will provide all copy and photos."'
                className="w-full rounded-lg border border-[#DCD8CD] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#181816] placeholder:text-[#9A9589] focus:border-[#181816] focus:outline-none"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setReplyText(matchingSampleReply)}
                className="rounded-md border border-[#DCD8CD] bg-white px-3 py-1.5 text-xs font-medium text-[#181816] transition-all hover:border-[#181816] active:scale-[0.98]"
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
                  className="rounded-lg border border-[#D9D5CA] bg-white px-3 py-1.5 text-xs font-medium text-[#181816] transition-all hover:border-[#181816] active:scale-[0.98] disabled:opacity-50 whitespace-nowrap shrink-0"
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
                  className="rounded-lg bg-[#181816] px-4 py-1.5 text-xs font-medium text-white transition-all hover:bg-[#2F2E2A] active:scale-[0.98] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {isReconcilingReply ? 'Checking reply…' : 'Update brief with AI'}
                </button>
              </div>
            </div>

            {replyError && (
              <p role="alert" className="mt-2.5 text-xs font-medium text-red-800">
                {replyError}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {replyNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900 no-print">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{replyNotice}</span>
        </div>
      )}

      {/* Editable 6-Dimension Project Brief */}
      <div className="rounded-xl border border-[#E5E2D9] bg-white print-break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE4] px-4 py-3">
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
                  className="w-full max-w-md rounded-md border border-[#181816] px-2.5 py-1 text-sm font-semibold text-[#181816] focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    if (titleDraft.trim()) onUpdateBriefTitle(titleDraft.trim());
                    setEditingTitle(false);
                  }}
                  aria-label="Save brief title"
                  className="rounded-md bg-[#181816] p-1.5 text-white hover:bg-[#2F2E2A]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h2 className="truncate font-display text-base font-semibold text-[#181816]">
                  {analysis.title}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  aria-label="Edit brief title"
                  className="rounded p-1 text-[#8A8579] hover:bg-[#F2F0EA] hover:text-[#181816] no-print"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            <p className="mt-0.5 text-[11px] text-[#6E6A60]">
              Confirmed facts only · Missing details stay locked to{' '}
              <strong className="font-medium text-[#181816]">To be confirmed</strong>
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-[#524F48] tabular-nums whitespace-nowrap">
            {analysis.readiness.confirmedCount}/{analysis.readiness.totalDimensions} Confirmed
          </span>
        </div>

        <div className="divide-y divide-[#EEECE4]">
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
                      <span className="font-semibold text-[#181816]">{field.label}</span>
                      <span aria-hidden="true" className="text-[#D6D2C6]">
                        ·
                      </span>
                      <span
                        className={`font-medium ${
                          isConfirmed ? 'text-emerald-800' : 'text-red-800'
                        }`}
                      >
                        {isConfirmed ? 'Confirmed' : 'To be confirmed'}
                      </span>
                      {field.resolvedVia === 'client_reply' && (
                        <>
                          <span aria-hidden="true" className="text-[#D6D2C6]">
                            ·
                          </span>
                          <span className="text-[#524F48]">From client reply</span>
                        </>
                      )}
                      {field.resolvedVia === 'manual' && (
                        <>
                          <span aria-hidden="true" className="text-[#D6D2C6]">
                            ·
                          </span>
                          <span className="text-[#6E6A60]">Edited by you</span>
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
                          className="w-full rounded-lg border border-[#181816] bg-white px-3 py-2 text-sm text-[#181816] focus:outline-none"
                          autoFocus
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => commitFieldEdit(field.key)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#181816] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2F2E2A]"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Save as Confirmed
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingFieldKey(null)}
                            className="rounded-md border border-[#E5E2D9] px-3 py-1.5 text-xs font-medium text-[#524F48] hover:bg-[#FAF9F5]"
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
                              className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#6E6A60] hover:text-red-800"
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
                              ? 'font-medium text-[#181816]'
                              : 'font-mono text-xs text-[#78746A]'
                          }`}
                        >
                          {field.value}
                        </p>
                        {field.sourceQuote && (
                          <p className="mt-1 font-mono text-xs text-[#6E6A60]">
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
                      className="rounded-md border border-[#DCD8CD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181816] hover:border-[#181816] hover:bg-[#FAF9F5] whitespace-nowrap shrink-0 no-print"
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
      <div className="rounded-xl border border-[#E5E2D9] bg-white print-break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE4] px-4 py-3">
          <div>
            <h3 className="text-[13px] font-semibold text-[#181816]">Deliverables Checklist</h3>
            <p className="mt-0.5 text-[11px] text-[#6E6A60]">
              Check off confirmed work and track open items waiting on the client
            </p>
          </div>
          <span className="font-mono text-xs text-[#5D5A52] tabular-nums">
            {analysis.deliverables.filter((d) => d.completed).length}/{analysis.deliverables.length}{' '}
            checked
          </span>
        </div>

        <ul className="divide-y divide-[#EEECE4]">
          {analysis.deliverables.map((item) => {
            const isEditingDel = editingDelId === item.id;
            return (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 px-4 py-2.5 hover:bg-[#FCFBF8]"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => onToggleDeliverable(item.id)}
                    aria-label={`Mark deliverable "${item.text}" complete`}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-[#C8C3B6] text-[#181816] focus:ring-[#181816]"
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
                          className="w-full rounded-md border border-[#181816] px-2.5 py-1 text-sm text-[#181816] focus:outline-none"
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
                          className="rounded-md bg-[#181816] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2F2E2A]"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <>
                        <p
                          className={`text-sm ${
                            item.completed ? 'text-[#9A9589] line-through' : 'text-[#181816]'
                          }`}
                        >
                          {item.text}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6E6A60]">
                          <span
                            className={`font-medium ${
                              item.status === 'confirmed' ? 'text-emerald-800' : 'text-amber-800'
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
                      className="rounded p-1.5 text-[#8A8579] hover:bg-[#F2F0EA] hover:text-[#181816]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDeliverable(item.id)}
                      aria-label={`Remove deliverable "${item.text}"`}
                      className="rounded p-1.5 text-[#8A8579] hover:bg-red-50 hover:text-red-800"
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
          className="flex flex-col gap-2 border-t border-[#EEECE4] bg-[#FAF9F5] px-5 py-3.5 sm:flex-row sm:items-center no-print"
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
            className="min-w-0 flex-1 rounded-lg border border-[#DCD8CD] bg-white px-3 py-2 text-sm text-[#181816] placeholder:text-[#9A9589] focus:border-[#181816] focus:outline-none"
          />
          <select
            aria-label="New deliverable status"
            value={newDeliverableStatus}
            onChange={(e) =>
              setNewDeliverableStatus(e.target.value as 'confirmed' | 'to_be_confirmed')
            }
            className="rounded-lg border border-[#DCD8CD] bg-white px-2.5 py-2 text-xs font-medium text-[#3D3B35] focus:border-[#181816] focus:outline-none"
          >
            <option value="to_be_confirmed">To be confirmed</option>
            <option value="confirmed">Confirmed</option>
          </select>
          <button
            type="submit"
            disabled={!newDeliverableText.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#181816] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2F2E2A] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Item
          </button>
        </form>
      </div>
    </div>
  );
}
