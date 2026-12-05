import { useMemo, useState } from 'react';
import { ClipboardCheck, Copy, Edit3, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { formatClientQuestionsMessage, type ClientReplyTone } from '../engine/exportFormatter';
import type { BriefAnalysis, ClientQuestion } from '../engine/types';
import { copyToClipboard } from '../utils/storage';

interface QuestionsTabProps {
  analysis: BriefAnalysis;
  onToggleQuestion: (id: string) => void;
  onUpdateQuestionText: (id: string, text: string) => void;
  onAddQuestion: (text: string, priority: 'quote_blocker' | 'execution_detail') => void;
  onDeleteQuestion: (id: string) => void;
}

export function QuestionsTab({
  analysis,
  onToggleQuestion,
  onUpdateQuestionText,
  onAddQuestion,
  onDeleteQuestion,
}: QuestionsTabProps) {
  const [tone, setTone] = useState<ClientReplyTone>('whatsapp');
  const [copied, setCopied] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const [newQuestionText, setNewQuestionText] = useState('');
  const [newPriority, setNewPriority] = useState<'quote_blocker' | 'execution_detail'>(
    'quote_blocker',
  );

  const blockers = analysis.questions.filter((q) => q.priority === 'quote_blocker');
  const details = analysis.questions.filter((q) => q.priority === 'execution_detail');
  const includedCount = analysis.questions.filter((q) => q.included).length;

  const formattedMessage = useMemo(
    () => formatClientQuestionsMessage(analysis, tone),
    [analysis, tone],
  );

  const handleCopyMessage = async () => {
    const ok = await copyToClipboard(formattedMessage);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const renderQuestionList = (list: ClientQuestion[], emptyText: string) => {
    if (list.length === 0) {
      return <p className="px-5 py-4 text-xs text-[#6E6A60]">{emptyText}</p>;
    }

    return (
      <ul className="divide-y divide-[#EEECE4]">
        {list.map((q) => {
          const isEditing = editingId === q.id;
          return (
            <li
              key={q.id}
              className="flex items-start justify-between gap-3 px-4 py-2.5 hover:bg-[#FCFBF8]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <input
                  type="checkbox"
                  checked={q.included}
                  onChange={() => onToggleQuestion(q.id)}
                  aria-label={`Include question: ${q.question}`}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-[#C8C3B6] text-[#181816] focus:ring-[#181816]"
                />
                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && editDraft.trim()) {
                            onUpdateQuestionText(q.id, editDraft.trim());
                            setEditingId(null);
                          }
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        aria-label="Edit client question"
                        className="w-full rounded-md border border-[#181816] px-2.5 py-1 text-sm text-[#181816] focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (editDraft.trim()) onUpdateQuestionText(q.id, editDraft.trim());
                          setEditingId(null);
                        }}
                        className="rounded-md bg-[#181816] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#2F2E2A]"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <>
                      <p
                        className={`text-sm leading-relaxed ${
                          q.included ? 'font-medium text-[#181816]' : 'text-[#9A9589] line-through'
                        }`}
                      >
                        {q.question}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6E6A60]">Why ask: {q.rationale}</p>
                    </>
                  )}
                </div>
              </div>

              {!isEditing && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(q.id);
                      setEditDraft(q.question);
                    }}
                    aria-label={`Edit question: ${q.question}`}
                    className="rounded p-1.5 text-[#8A8579] hover:bg-[#F2F0EA] hover:text-[#181816]"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteQuestion(q.id)}
                    aria-label={`Delete question: ${q.question}`}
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
    );
  };

  return (
    <div className="space-y-4">
      {/* Ask First: Needed Before Quoting */}
      <div className="rounded-xl border border-[#E5E2D9] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE4] px-4 py-2.5">
          <div>
            <h3 className="text-[13px] font-semibold text-[#181816]">
              Ask First — Needed Before Quoting
            </h3>
            <p className="mt-0.5 text-[11px] text-[#6E6A60]">
              Answers you need before giving a price or promising a finish date
            </p>
          </div>
          <span className="font-mono text-xs text-[#6E6A60] tabular-nums">
            {blockers.filter((q) => q.included).length} selected
          </span>
        </div>
        {renderQuestionList(blockers, 'No quote-blocking questions left — you can price this safely.')}
      </div>

      {/* Ask Next: Helpful Before Starting */}
      <div className="rounded-xl border border-[#E5E2D9] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE4] px-4 py-2.5">
          <div>
            <h3 className="text-[13px] font-semibold text-[#181816]">
              Ask Next — Helpful Before Starting
            </h3>
            <p className="mt-0.5 text-[11px] text-[#6E6A60]">
              Details that prevent surprises and extra unpaid rework once work begins
            </p>
          </div>
          <span className="font-mono text-xs text-[#6E6A60] tabular-nums">
            {details.filter((q) => q.included).length} selected
          </span>
        </div>
        {renderQuestionList(details, 'No extra questions needed before starting.')}

        {/* Add Custom Question */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newQuestionText.trim()) return;
            onAddQuestion(newQuestionText.trim(), newPriority);
            setNewQuestionText('');
          }}
          className="flex flex-col gap-2 border-t border-[#EEECE4] bg-[#FAF9F5] px-5 py-3.5 sm:flex-row sm:items-center"
        >
          <label htmlFor="custom-question-input" className="sr-only">
            Add your own question
          </label>
          <input
            id="custom-question-input"
            type="text"
            value={newQuestionText}
            onChange={(e) => setNewQuestionText(e.target.value)}
            placeholder="Add your own question for the client…"
            className="min-w-0 flex-1 rounded-lg border border-[#DCD8CD] bg-white px-3 py-2 text-sm text-[#181816] placeholder:text-[#9A9589] focus:border-[#181816] focus:outline-none"
          />
          <select
            aria-label="New question priority"
            value={newPriority}
            onChange={(e) =>
              setNewPriority(e.target.value as 'quote_blocker' | 'execution_detail')
            }
            className="rounded-lg border border-[#DCD8CD] bg-white px-2.5 py-2 text-xs font-medium text-[#3D3B35] focus:border-[#181816] focus:outline-none"
          >
            <option value="quote_blocker">Ask First (Before Quoting)</option>
            <option value="execution_detail">Ask Next (Before Starting)</option>
          </select>
          <button
            type="submit"
            disabled={!newQuestionText.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#181816] px-3.5 py-2 text-xs font-medium text-white transition-all hover:bg-[#2F2E2A] active:scale-[0.985] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Question
          </button>
        </form>
      </div>

      {/* Ready-to-Send Client Reply Composer */}
      <div className="rounded-xl border border-[#E5E2D9] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE4] px-4 py-2.5">
          <div>
            <h3 className="text-[13px] font-semibold text-[#181816]">Ready-to-Send Client Message</h3>
            <p className="mt-0.5 text-[11px] text-[#6E6A60]">
              Includes <span className="font-mono tabular-nums">{includedCount}</span> short{' '}
              {includedCount === 1 ? 'question' : 'questions'} · No invented details
            </p>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDEAE1] p-1"
            role="group"
            aria-label="Select message style"
          >
            <button
              type="button"
              onClick={() => setTone('whatsapp')}
              className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tone === 'whatsapp'
                  ? 'text-[#181816]'
                  : 'text-[#5D5A52] hover:text-[#181816]'
              }`}
            >
              {tone === 'whatsapp' && (
                <motion.span
                  layoutId="tone-thumb"
                  transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                  className="absolute inset-0 rounded-md bg-white shadow-xs"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">Short WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => setTone('email')}
              className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tone === 'email'
                  ? 'text-[#181816]'
                  : 'text-[#5D5A52] hover:text-[#181816]'
              }`}
            >
              {tone === 'email' && (
                <motion.span
                  layoutId="tone-thumb"
                  transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                  className="absolute inset-0 rounded-md bg-white shadow-xs"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">Polite Email</span>
            </button>
          </div>
        </div>

        <div className="p-5">
          <pre
            data-testid="client-message-preview"
            className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#EEECE4] bg-[#FAF9F5] p-4 font-sans text-sm leading-relaxed text-[#181816]"
          >
            {formattedMessage}
          </pre>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#6E6A60]">
              Duplicate questions removed automatically — kept short so clients actually reply.
            </span>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex items-center gap-2 rounded-lg bg-[#181816] px-4 py-2 text-sm font-medium text-white transition-all hover:bg-[#2F2E2A] active:scale-[0.985] whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy Message
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
