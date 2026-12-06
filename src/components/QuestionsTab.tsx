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
      return <p className="px-5 py-4 text-xs text-[#647992] dark:text-[#8BA2BE]">{emptyText}</p>;
    }

    return (
      <ul className="divide-y divide-[#E2ECF6] dark:divide-[#2A3B52]">
        {list.map((q) => {
          const isEditing = editingId === q.id;
          return (
            <li
              key={q.id}
              className="flex items-start justify-between gap-3 px-5 py-3 hover:bg-[#F1F6FC] dark:hover:bg-[#24344B]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <input
                  type="checkbox"
                  checked={q.included}
                  onChange={() => onToggleQuestion(q.id)}
                  aria-label={`Include question: ${q.question}`}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-[#CBD9E8] text-[#1D2F45] focus:ring-[#4D698B] dark:border-[#3A5070] dark:bg-[#162030]"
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
                        className="w-full rounded-lg border border-[#4D698B] bg-[#F8FBFE] px-2.5 py-1 text-sm text-[#172333] focus:outline-none dark:border-[#7B97BA] dark:bg-[#162030] dark:text-[#F2F7FC]"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (editDraft.trim()) onUpdateQuestionText(q.id, editDraft.trim());
                          setEditingId(null);
                        }}
                        className="rounded-lg bg-[#1D2F45] px-2.5 py-1 text-xs font-medium text-[#F5F9FD] hover:bg-[#28405D] dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <>
                      <p
                        className={`text-sm leading-relaxed ${
                          q.included
                            ? 'font-medium text-[#172333] dark:text-[#F2F7FC]'
                            : 'text-[#7A8FA8] line-through dark:text-[#6C829E]'
                        }`}
                      >
                        {q.question}
                      </p>
                      <p className="mt-0.5 text-xs text-[#647992] dark:text-[#8BA2BE]">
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
                    className="rounded-lg p-1.5 text-[#647992] transition-colors hover:bg-[#E2ECF6] hover:text-[#172333] dark:text-[#8BA2BE] dark:hover:bg-[#2A3C55] dark:hover:text-[#F2F7FC]"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteQuestion(q.id)}
                    aria-label={`Delete question: ${q.question}`}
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
    );
  };

  return (
    <div className="space-y-4">
      {/* Ask Before Quoting */}
      <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECF6] px-5 py-3 dark:border-[#2A3B52]">
          <h3 className="text-[13px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
            Ask before quoting
          </h3>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-[#647992] tabular-nums dark:text-[#8BA2BE]">
              {blockers.filter((q) => q.included).length} selected
            </span>
            {analysis.questions.length > 0 && (
              <button
                type="button"
                onClick={() => onSetAllQuestionsIncluded(includedCount < analysis.questions.length)}
                className="text-xs font-medium text-[#3A4D65] underline decoration-[#CBD9E8] underline-offset-4 transition-colors hover:text-[#172333] dark:text-[#C8D8EA] dark:decoration-[#3A5070] dark:hover:text-[#F6FAFF]"
              >
                {includedCount < analysis.questions.length ? 'Select all' : 'Clear all'}
              </button>
            )}
          </div>
        </div>
        {renderQuestionList(
          blockers,
          'Nothing blocking your quote — you have enough to price this.',
        )}
      </div>

      {/* Ask Before Starting */}
      <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECF6] px-5 py-3 dark:border-[#2A3B52]">
          <h3 className="text-[13px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
            Ask before starting
          </h3>
          <span className="font-mono text-xs text-[#647992] tabular-nums dark:text-[#8BA2BE]">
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
          className="flex flex-col gap-2 border-t border-[#E2ECF6] bg-[#F1F6FC]/85 px-5 py-3.5 sm:flex-row sm:items-center dark:border-[#2A3B52] dark:bg-[#192434]/85"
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
            className="min-w-0 flex-1 rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] px-3 py-2 text-sm text-[#172333] placeholder:text-[#7A8FA8] focus:border-[#4D698B] focus:outline-none dark:border-[#344864] dark:bg-[#162030] dark:text-[#F2F7FC] dark:placeholder:text-[#7E96B2] dark:focus:border-[#7B97BA]"
          />
          <select
            aria-label="New question priority"
            value={newPriority}
            onChange={(e) =>
              setNewPriority(e.target.value as 'quote_blocker' | 'execution_detail')
            }
            className="rounded-xl border border-[#CBD9E8] bg-[#F8FBFE] px-2.5 py-2 text-xs font-medium text-[#3A4D65] focus:border-[#4D698B] focus:outline-none dark:border-[#344864] dark:bg-[#162030] dark:text-[#C8D8EA] dark:focus:border-[#7B97BA]"
          >
            <option value="quote_blocker">Ask before quoting</option>
            <option value="execution_detail">Ask before starting</option>
          </select>
          <button
            type="submit"
            disabled={!newQuestionText.trim()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D2F45] px-3.5 py-2 text-xs font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.985] disabled:opacity-40 dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add question
          </button>
        </form>
      </div>

      {/* Ready-to-Send Client Reply Composer */}
      <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2ECF6] px-5 py-3 dark:border-[#2A3B52]">
          <div>
            <h3 className="text-[13px] font-semibold text-[#172333] dark:text-[#F2F7FC]">
              Message ready to send
            </h3>
            <p className="mt-0.5 text-xs text-[#647992] dark:text-[#8BA2BE]">
              {includedCount === 0 ? (
                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                  All questions answered — ready-to-proceed confirmation note
                </span>
              ) : (
                <>
                  <span className="font-mono tabular-nums">{includedCount}</span> short{' '}
                  {includedCount === 1 ? 'question' : 'questions'} · No guessed details
                </>
              )}
            </p>
          </div>

          <div
            className="inline-flex items-center gap-1 rounded-xl bg-[#E6EFF8] p-1 dark:bg-[#162030]"
            role="group"
            aria-label="Select message style"
          >
            <button
              type="button"
              onClick={() => setTone('whatsapp')}
              className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tone === 'whatsapp'
                  ? 'text-[#172333] dark:text-[#F2F7FC]'
                  : 'text-[#52657D] hover:text-[#172333] dark:text-[#8BA2BE] dark:hover:text-[#F2F7FC]'
              }`}
            >
              {tone === 'whatsapp' && (
                <motion.span
                  layoutId="tone-thumb"
                  transition={{ type: 'spring', stiffness: 580, damping: 40 }}
                  className="absolute inset-0 rounded-lg bg-[#F8FBFE] shadow-xs dark:bg-[#26364D]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => setTone('email')}
              className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tone === 'email'
                  ? 'text-[#172333] dark:text-[#F2F7FC]'
                  : 'text-[#52657D] hover:text-[#172333] dark:text-[#8BA2BE] dark:hover:text-[#F2F7FC]'
              }`}
            >
              {tone === 'email' && (
                <motion.span
                  layoutId="tone-thumb"
                  transition={{ type: 'spring', stiffness: 580, damping: 40 }}
                  className="absolute inset-0 rounded-lg bg-[#F8FBFE] shadow-xs dark:bg-[#26364D]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">Email</span>
            </button>
          </div>
        </div>

        <div className="p-5">
          <pre
            data-testid="client-message-preview"
            className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#DCE7F4] bg-[#F1F6FC] p-4 font-sans text-sm leading-relaxed text-[#172333] dark:border-[#2A3B52] dark:bg-[#162030] dark:text-[#EBF3FB]"
          >
            {formattedMessage}
          </pre>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#647992] dark:text-[#8BA2BE]">
              Kept short and friendly so clients reply quickly.
            </span>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D2F45] px-4 py-2 text-sm font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.985] dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF] whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy message
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
