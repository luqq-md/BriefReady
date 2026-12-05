import { useMemo, useState } from 'react';
import { ClipboardCheck, Copy, Edit3, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { formatClientQuestionsMessage, type ClientReplyTone } from '../engine/exportFormatter';
import type { BriefAnalysis, ClientQuestion } from '../engine/types';
import { copyToClipboard } from '../utils/storage';

interface QuestionsTabProps {
  analysis: BriefAnalysis;
  onToggleQuestion: (id: string) => void;
  onSetAllQuestionsIncluded: (included: boolean) => void;
  onUpdateQuestionText: (id: string, text: string) => void;
  onAddQuestion: (text: string, priority: 'quote_blocker' | 'execution_detail') => void;
  onDeleteQuestion: (id: string) => void;
}

export function QuestionsTab({
  analysis,
  onToggleQuestion,
  onSetAllQuestionsIncluded,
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
      return <p className="px-5 py-4 text-xs text-[#6E7482] dark:text-[#8E96A8]">{emptyText}</p>;
    }

    return (
      <ul className="divide-y divide-[#DCE7F4] dark:divide-[#2F415B]">
        {list.map((q) => {
          const isEditing = editingId === q.id;
          return (
            <li
              key={q.id}
              className="flex items-start justify-between gap-3 px-4 py-2.5 hover:bg-[#EDF4FB] dark:hover:bg-[#2B3C54]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <input
                  type="checkbox"
                  checked={q.included}
                  onChange={() => onToggleQuestion(q.id)}
                  aria-label={`Include question: ${q.question}`}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-[#C5CAD6] text-[#111317] focus:ring-[#111317] dark:border-[#353A47] dark:bg-[#182435]"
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
                        className="w-full rounded-md border border-[#1E2E45] bg-[#F8FBFF] px-2.5 py-1 text-sm text-[#142030] focus:outline-none dark:border-[#89A5C7] dark:bg-[#182435] dark:text-[#F0F5FC]"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (editDraft.trim()) onUpdateQuestionText(q.id, editDraft.trim());
                          setEditingId(null);
                        }}
                        className="rounded-md bg-[#1B2B40] px-2.5 py-1 text-xs font-medium text-[#F4F8FD] hover:bg-[#263B57] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <>
                      <p
                        className={`text-sm leading-relaxed ${
                          q.included
                            ? 'font-medium text-[#111317] dark:text-[#F3F4F6]'
                            : 'text-[#8E96A8] line-through dark:text-[#6E7482]'
                        }`}
                      >
                        {q.question}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6E7482] dark:text-[#8E96A8]">
                        Why ask: {q.rationale}
                      </p>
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
                    className="rounded p-1.5 text-[#556982] transition-colors hover:bg-[#DCE7F4] hover:text-[#142030] dark:text-[#9BB0CB] dark:hover:bg-[#2F415C] dark:hover:text-[#F8FBFF]"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteQuestion(q.id)}
                    aria-label={`Delete question: ${q.question}`}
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
    );
  };

  return (
    <div className="space-y-4">
      {/* Ask First: Needed Before Quoting */}
      <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] dark:border-[#344866] dark:bg-[#233146]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-2.5 dark:border-[#2F415B]">
          <div>
            <h3 className="text-[13px] font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Ask First — Needed Before Quoting
            </h3>
            <p className="mt-0.5 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
              Answers you need before giving a price or promising a finish date
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-[#556982] tabular-nums dark:text-[#9BB0CB]">
              {blockers.filter((q) => q.included).length} selected
            </span>
            {analysis.questions.length > 0 && (
              <button
                type="button"
                onClick={() => onSetAllQuestionsIncluded(includedCount < analysis.questions.length)}
                className="text-xs font-medium text-[#34475E] underline decoration-[#C5D6E8] underline-offset-4 transition-colors hover:text-[#142030] dark:text-[#C8D7E9] dark:decoration-[#3E5576] dark:hover:text-[#F8FBFF]"
              >
                {includedCount < analysis.questions.length ? 'Select all' : 'Clear all'}
              </button>
            )}
          </div>
        </div>
        {renderQuestionList(
          blockers,
          'No quote-blocking questions left — you can price this safely.',
        )}
      </div>

      {/* Ask Next: Helpful Before Starting */}
      <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] dark:border-[#344866] dark:bg-[#233146]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-2.5 dark:border-[#2F415B]">
          <div>
            <h3 className="text-[13px] font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Ask Next — Helpful Before Starting
            </h3>
            <p className="mt-0.5 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
              Details that prevent surprises and extra unpaid rework once work begins
            </p>
          </div>
          <span className="font-mono text-xs text-[#6E7482] tabular-nums dark:text-[#8E96A8]">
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
          className="flex flex-col gap-2 border-t border-[#DCE7F4] bg-[#EDF4FB] px-5 py-3.5 sm:flex-row sm:items-center dark:border-[#2F415B] dark:bg-[#2A3A52]"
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
            className="min-w-0 flex-1 rounded-lg border border-[#C5D6E8] bg-[#F7FAFE] px-3 py-2 text-sm text-[#111317] placeholder:text-[#8E96A8] focus:border-[#111317] focus:outline-none dark:border-[#3A5070] dark:bg-[#182435] dark:text-[#F3F4F6] dark:placeholder:text-[#6E7482] dark:focus:border-[#9CA3AF]"
          />
          <select
            aria-label="New question priority"
            value={newPriority}
            onChange={(e) =>
              setNewPriority(e.target.value as 'quote_blocker' | 'execution_detail')
            }
            className="rounded-lg border border-[#C5D6E8] bg-[#F7FAFE] px-2.5 py-2 text-xs font-medium text-[#3D424D] focus:border-[#111317] focus:outline-none dark:border-[#3A5070] dark:bg-[#182435] dark:text-[#D1D5DB] dark:focus:border-[#9CA3AF]"
          >
            <option value="quote_blocker">Ask First (Before Quoting)</option>
            <option value="execution_detail">Ask Next (Before Starting)</option>
          </select>
          <button
            type="submit"
            disabled={!newQuestionText.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1B2B40] px-3.5 py-2 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.985] disabled:opacity-40 dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Question
          </button>
        </form>
      </div>

      {/* Ready-to-Send Client Reply Composer */}
      <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] dark:border-[#344866] dark:bg-[#233146]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE7F4] px-4 py-2.5 dark:border-[#2F415B]">
          <div>
            <h3 className="text-[13px] font-semibold text-[#142030] dark:text-[#F0F5FC]">
              Ready-to-Send Client Message
            </h3>
            <p className="mt-0.5 text-[11px] text-[#556982] dark:text-[#9BB0CB]">
              {includedCount === 0 ? (
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  All questions answered or deselected — ready-to-proceed confirmation note
                </span>
              ) : (
                <>
                  Includes <span className="font-mono tabular-nums">{includedCount}</span> short{' '}
                  {includedCount === 1 ? 'question' : 'questions'} · No invented details
                </>
              )}
            </p>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-lg bg-[#DCE7F4] p-1 dark:bg-[#2A3A52]"
            role="group"
            aria-label="Select message style"
          >
            <button
              type="button"
              onClick={() => setTone('whatsapp')}
              className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tone === 'whatsapp'
                  ? 'text-[#142030] dark:text-[#F0F5FC]'
                  : 'text-[#4B5E75] hover:text-[#142030] dark:text-[#9BB0CB] dark:hover:text-[#F8FBFF]'
              }`}
            >
              {tone === 'whatsapp' && (
                <motion.span
                  layoutId="tone-thumb"
                  transition={{ type: 'spring', stiffness: 580, damping: 40 }}
                  className="absolute inset-0 rounded-md bg-[#F7FAFE] shadow-xs dark:bg-[#324663]"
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
                  ? 'text-[#142030] dark:text-[#F0F5FC]'
                  : 'text-[#4B5E75] hover:text-[#142030] dark:text-[#9BB0CB] dark:hover:text-[#F8FBFF]'
              }`}
            >
              {tone === 'email' && (
                <motion.span
                  layoutId="tone-thumb"
                  transition={{ type: 'spring', stiffness: 580, damping: 40 }}
                  className="absolute inset-0 rounded-md bg-[#F7FAFE] shadow-xs dark:bg-[#324663]"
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
            className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#DCE7F4] bg-[#EDF4FB] p-4 font-sans text-sm leading-relaxed text-[#142030] dark:border-[#2F415B] dark:bg-[#182435] dark:text-[#EAF2FB]"
          >
            {formattedMessage}
          </pre>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#556982] dark:text-[#9BB0CB]">
              Duplicate questions removed automatically — kept short so clients actually reply.
            </span>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B2B40] px-4 py-2 text-sm font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.985] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] whitespace-nowrap shrink-0"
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
