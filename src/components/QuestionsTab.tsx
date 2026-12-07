import { useMemo, useState } from 'react';
import { ClipboardCheck, Copy, Edit3, Plus, Trash2 } from 'lucide-react';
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
      return <p className="px-4 py-4 text-xs text-[var(--ink-muted)]">{emptyText}</p>;
    }

    return (
      <ul className="divide-y divide-[var(--border-hairline)]">
        {list.map((q) => {
          const isEditing = editingId === q.id;
          return (
            <li
              key={q.id}
              className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-surface-hover)]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <input
                  type="checkbox"
                  checked={q.included}
                  onChange={() => onToggleQuestion(q.id)}
                  aria-label={`Include question: ${q.question}`}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-[var(--border-strong)] accent-[var(--accent)]"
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
                        className="w-full rounded-lg border border-[var(--accent)] bg-[var(--bg-inset)] px-2.5 py-1 text-xs text-[var(--ink-primary)] focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (editDraft.trim()) onUpdateQuestionText(q.id, editDraft.trim());
                          setEditingId(null);
                        }}
                        className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <>
                      <p
                        className={`text-[13px] leading-relaxed ${
                          q.included
                            ? 'font-medium text-[var(--ink-primary)]'
                            : 'text-[var(--ink-muted)] line-through'
                        }`}
                      >
                        {q.question}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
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
                    className="rounded-md p-1.5 text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--ink-primary)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteQuestion(q.id)}
                    aria-label={`Delete question: ${q.question}`}
                    className="rounded-md p-1.5 text-[var(--ink-muted)] transition-colors hover:bg-[var(--status-risk-bg)] hover:text-[var(--status-risk)]"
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
      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
          <h3 className="text-xs font-semibold text-[var(--ink-primary)]">Ask before quoting</h3>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
              {blockers.filter((q) => q.included).length} selected
            </span>
            {analysis.questions.length > 0 && (
              <button
                type="button"
                onClick={() => onSetAllQuestionsIncluded(includedCount < analysis.questions.length)}
                className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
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
      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
          <h3 className="text-xs font-semibold text-[var(--ink-primary)]">Ask before starting</h3>
          <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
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
          className="flex flex-col gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-inset)] px-4 py-3 sm:flex-row sm:items-center"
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
            className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <select
            aria-label="New question priority"
            value={newPriority}
            onChange={(e) =>
              setNewPriority(e.target.value as 'quote_blocker' | 'execution_detail')
            }
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="quote_blocker">Before quoting</option>
            <option value="execution_detail">Before starting</option>
          </select>
          <button
            type="submit"
            disabled={!newQuestionText.trim()}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </form>
      </div>

      {/* Ready-to-Send Client Reply Composer */}
      <div className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
          <div>
            <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
              Message ready to send
            </h3>
            <p className="mt-0.5 text-[11.5px] text-[var(--ink-muted)]">
              {includedCount === 0 ? (
                <span className="font-medium text-[var(--status-ok)]">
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
            className="inline-flex items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] p-0.5"
            role="group"
            aria-label="Select message style"
          >
            <button
              type="button"
              onClick={() => setTone('whatsapp')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tone === 'whatsapp'
                  ? 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              WhatsApp
            </button>
            <button
              type="button"
              onClick={() => setTone('email')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tone === 'email'
                  ? 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Email
            </button>
          </div>
        </div>

        <div className="p-4">
          <pre
            data-testid="client-message-preview"
            className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-inset)] p-3.5 font-sans text-xs leading-relaxed text-[var(--ink-primary)] pane-scroll"
          >
            {formattedMessage}
          </pre>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11.5px] text-[var(--ink-muted)]">
              Kept short so clients reply quickly.
            </span>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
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
