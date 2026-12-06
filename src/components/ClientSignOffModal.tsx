import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Copy, Printer, ShieldCheck, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatBriefPlainText } from '../engine/exportFormatter';
import { gradeBrief } from '../engine/grader';
import type { BriefAnalysis } from '../engine/types';
import { copyToClipboard } from '../utils/storage';

interface ClientSignOffModalProps {
  analysis: BriefAnalysis;
  onClose: () => void;
}

export function ClientSignOffModal({ analysis, onClose }: ClientSignOffModalProps) {
  const [copied, setCopied] = useState(false);
  const grade = gradeBrief(analysis);

  const confirmedFields = analysis.briefFields.filter((f) => f.status === 'confirmed');
  const openFields = analysis.briefFields.filter((f) => f.status === 'to_be_confirmed');
  const clarifiedTerms = analysis.auditItems
    .filter(
      (i) =>
        i.status === 'confirmed' &&
        (i.title.startsWith('Clarified ') ||
          (!i.dimensionKey && (Boolean(i.resolvedAnswer) || i.resolvedVia === 'manual'))),
    )
    .map((item) => ({
      id: item.id,
      label: item.sourceQuote ? `“${item.sourceQuote}”` : item.title,
      answer:
        item.resolvedAnswer ||
        item.detail.replace(/^Agreed concrete definition:\s*/i, '').trim() ||
        item.detail,
    }));
  const todayStr = new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCopySignOff = async () => {
    const baseText = formatBriefPlainText(analysis);
    const signOffFooter = [
      '',
      'SCOPE PROTECTION NOTE',
      'Only items marked [CONFIRMED] above are included in the initial quote. Any item still marked "To be confirmed" or requested later will be scoped and priced separately once agreed.',
      '',
      `Client Sign-Off: __________________________   Date: ${todayStr}`,
      'Builder Sign-Off: _________________________   Date: ____________',
    ].join('\n');

    const ok = await copyToClipboard(`${baseText}\n${signOffFooter}`);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signoff-modal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#121D2E]/55 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 4 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#C5D6E8] bg-[#F7FAFE] shadow-xl dark:border-[#344866] dark:bg-[#223045]"
      >
        {/* Top Modal Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE7F4]/90 bg-[#EFF5FC] px-6 py-3.5 no-print dark:border-[#2C3E58] dark:bg-[#1C283B]">
          <div className="flex items-center gap-2 text-xs font-medium text-[#4B5E75] dark:text-[#A8BDD6]">
            <ShieldCheck
              className="h-4 w-4 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>Client Scope Sign-Off Sheet</span>
            <span aria-hidden="true" className="text-[#C0D1E5] dark:text-[#3A5070]">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#142030] dark:text-[#F0F5FC]">
              Grade {grade.letter} ({grade.score}%)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySignOff}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C5D6E8] bg-[#F7FAFE] px-3 py-1.5 text-xs font-medium text-[#142030] transition-colors hover:border-[#1E2E45] hover:bg-[#E4EEF8] dark:border-[#3E5576] dark:bg-[#233146] dark:text-[#F0F5FC] dark:hover:border-[#6B86AA] whitespace-nowrap"
            >
              {copied ? (
                <ClipboardCheck
                  className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <Copy
                  className="h-3.5 w-3.5 text-[#556982] dark:text-[#9BB0CB]"
                  aria-hidden="true"
                />
              )}
              {copied ? 'Copied' : 'Copy sign-off'}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1B2B40] px-3 py-1.5 text-xs font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.98] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE] whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print / PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign-off sheet"
              className="rounded-md p-1.5 text-[#556982] transition-colors hover:bg-[#DCE7F4] hover:text-[#142030] dark:text-[#9BB0CB] dark:hover:bg-[#334866] dark:hover:text-[#F8FBFF]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="overflow-y-auto px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D1DFEE] pb-5 dark:border-[#2F415B]">
            <div>
              <p className="text-[11px] font-medium tracking-wide text-[#6E7482] dark:text-[#8E96A8]">
                Project Scope Confirmation · {analysis.effectiveDomain}
              </p>
              <h2
                id="signoff-modal-title"
                className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#111317] dark:text-[#F3F4F6]"
              >
                {analysis.title}
              </h2>
              <p className="mt-1 text-xs text-[#6E7482] dark:text-[#8E96A8]">
                Prepared {todayStr} · Verified by BriefReady
              </p>
            </div>

            <div className="text-right">
              <p className="font-mono text-sm font-semibold text-[#111317] tabular-nums dark:text-[#F3F4F6]">
                {confirmedFields.length} / {analysis.briefFields.length} Essentials Confirmed
              </p>
              <p
                className={`mt-0.5 text-xs font-medium ${
                  openFields.length === 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {openFields.length === 0
                  ? 'Ready for final quote & kickoff'
                  : `${openFields.length} open item${openFields.length === 1 ? '' : 's'} pending confirmation`}
              </p>
            </div>
          </div>

          {/* Confirmed Scope Table */}
          <div className="mt-6">
            <h3 className="text-xs font-semibold tracking-wide text-[#111317] dark:text-[#F3F4F6]">
              1. Confirmed Project Details ({confirmedFields.length})
            </h3>
            {confirmedFields.length === 0 ? (
              <p className="mt-2 text-xs text-[#6E7482] dark:text-[#8E96A8]">
                No essential details confirmed yet. Send the client questions before quoting.
              </p>
            ) : (
              <div className="mt-2.5 divide-y divide-[#DCE7F4] rounded-lg border border-[#D1DFEE] dark:divide-[#2F415B] dark:border-[#344866]">
                {confirmedFields.map((field) => (
                  <div
                    key={field.key}
                    className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-12 sm:gap-4"
                  >
                    <div className="text-xs font-medium text-[#525763] sm:col-span-4 dark:text-[#A1A7B5]">
                      {field.label}
                    </div>
                    <div className="sm:col-span-8">
                      <p className="text-sm font-medium text-[#111317] dark:text-[#F3F4F6]">
                        {field.value}
                      </p>
                      {field.sourceQuote && (
                        <p className="mt-0.5 font-mono text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
                          Client quote: &ldquo;{field.sourceQuote}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Clarified Wording (if any vague terms were resolved) */}
          {clarifiedTerms.length > 0 && (
            <div className="mt-6" data-testid="signoff-clarified-terms">
              <h3 className="text-xs font-semibold tracking-wide text-[#142030] dark:text-[#F0F5FC]">
                Clarified Wording ({clarifiedTerms.length})
              </h3>
              <div className="mt-2.5 divide-y divide-[#DCE7F4] rounded-lg border border-[#D1DFEE] dark:divide-[#2F415B] dark:border-[#344866]">
                {clarifiedTerms.map((term) => (
                  <div
                    key={term.id}
                    className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-12 sm:gap-4"
                  >
                    <div className="font-mono text-xs font-medium text-[#4B5E75] sm:col-span-4 dark:text-[#A8BDD6]">
                      {term.label}
                    </div>
                    <div className="text-xs font-medium text-[#142030] sm:col-span-8 dark:text-[#F0F5FC]">
                      {term.answer}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Open / Pending Items Protection Box */}
          <div className="mt-6">
            <h3 className="text-xs font-semibold tracking-wide text-[#142030] dark:text-[#F0F5FC]">
              2. Pending Client Confirmation ({openFields.length})
            </h3>
            {openFields.length === 0 ? (
              <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-200">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                All 6 core dimensions are confirmed with zero unverified assumptions.
              </div>
            ) : (
              <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10">
                <p className="text-xs text-amber-950 dark:text-amber-200">
                  The following items were not explicitly specified and remain locked to{' '}
                  <strong>To be confirmed</strong> (not included in initial pricing until agreed):
                </p>
                <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {openFields.map((f) => (
                    <li
                      key={f.key}
                      className="text-xs font-medium text-[#111317] dark:text-[#F3F4F6]"
                    >
                      · {f.label}{' '}
                      <span className="font-mono text-[11px] text-amber-800 dark:text-amber-300">
                        (To be confirmed)
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Deliverables */}
          <div className="mt-6">
            <h3 className="text-xs font-semibold tracking-wide text-[#111317] dark:text-[#F3F4F6]">
              3. Deliverables Checklist ({analysis.deliverables.length})
            </h3>
            <ul className="mt-2.5 divide-y divide-[#DCE7F4] rounded-lg border border-[#D1DFEE] dark:divide-[#2F415B] dark:border-[#344866]">
              {analysis.deliverables.map((del) => (
                <li
                  key={del.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <span className="font-medium text-[#111317] dark:text-[#F3F4F6]">
                    {del.completed ? '☑' : '☐'} {del.text}
                  </span>
                  <span
                    className={
                      del.status === 'confirmed'
                        ? 'font-medium text-emerald-700 dark:text-emerald-400'
                        : 'font-mono text-[11px] text-[#6E7482] dark:text-[#8E96A8]'
                    }
                  >
                    {del.status === 'confirmed' ? 'Confirmed' : 'To be confirmed'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Scope Protection Clause & Sign-off Lines */}
          <div className="mt-6 rounded-lg border border-[#D1DFEE] bg-[#EDF4FB] p-4 dark:border-[#344866] dark:bg-[#2A3A52]">
            <p className="text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
              <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
                Scope protection note:
              </strong>{' '}
              This summary includes only requirements explicitly confirmed by the client. Any
              additions, extra pages, revisions, or features outside the confirmed items above will
              be estimated separately before work begins.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <div className="border-b border-[#B8BECB] pb-6 dark:border-[#353A47]" />
                <p className="mt-1.5 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
                  Client Name &amp; Approval Date
                </p>
              </div>
              <div>
                <div className="border-b border-[#B8BECB] pb-6 dark:border-[#353A47]" />
                <p className="mt-1.5 text-[11px] text-[#6E7482] dark:text-[#8E96A8]">
                  Builder Name &amp; Date
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
