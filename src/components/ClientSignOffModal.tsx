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
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181816]/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#DCD8CD] bg-white shadow-xl"
      >
        {/* Top Modal Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEECE4] bg-[#FAF9F5] px-6 py-3.5 no-print">
          <div className="flex items-center gap-2 text-xs font-medium text-[#524F48]">
            <ShieldCheck className="h-4 w-4 text-emerald-800" aria-hidden="true" />
            <span>Client Scope Sign-Off Sheet</span>
            <span aria-hidden="true" className="text-[#D6D2C6]">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#181816]">
              Grade {grade.letter} ({grade.score}/100)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySignOff}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD8CD] bg-white px-3 py-1.5 text-xs font-medium text-[#181816] hover:border-[#181816] whitespace-nowrap"
            >
              {copied ? (
                <ClipboardCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#6E6A60]" aria-hidden="true" />
              )}
              {copied ? 'Copied' : 'Copy sign-off'}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#181816] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2F2E2A] whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print / PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign-off sheet"
              className="rounded-md p-1.5 text-[#6E6A60] hover:bg-[#EDEAE1] hover:text-[#181816]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="overflow-y-auto px-6 py-6 sm:px-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E2D9] pb-5">
            <div>
              <p className="text-[11px] font-medium tracking-wide text-[#6E6A60]">
                Project Scope Confirmation · {analysis.effectiveDomain}
              </p>
              <h2
                id="signoff-modal-title"
                className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#181816]"
              >
                {analysis.title}
              </h2>
              <p className="mt-1 text-xs text-[#6E6A60]">Prepared {todayStr} · Verified by BriefReady</p>
            </div>

            <div className="text-right">
              <p className="font-mono text-sm font-semibold text-[#181816] tabular-nums">
                {confirmedFields.length} / {analysis.briefFields.length} Essentials Confirmed
              </p>
              <p
                className={`mt-0.5 text-xs font-medium ${
                  openFields.length === 0 ? 'text-emerald-800' : 'text-amber-800'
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
            <h3 className="text-xs font-semibold tracking-wide text-[#181816]">
              1. Confirmed Project Details ({confirmedFields.length})
            </h3>
            {confirmedFields.length === 0 ? (
              <p className="mt-2 text-xs text-[#6E6A60]">
                No essential details confirmed yet. Send the client questions before quoting.
              </p>
            ) : (
              <div className="mt-2.5 divide-y divide-[#EEECE4] rounded-lg border border-[#E5E2D9]">
                {confirmedFields.map((field) => (
                  <div
                    key={field.key}
                    className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-12 sm:gap-4"
                  >
                    <div className="text-xs font-medium text-[#524F48] sm:col-span-4">
                      {field.label}
                    </div>
                    <div className="sm:col-span-8">
                      <p className="text-sm font-medium text-[#181816]">{field.value}</p>
                      {field.sourceQuote && (
                        <p className="mt-0.5 font-mono text-[11px] text-[#6E6A60]">
                          Client quote: &ldquo;{field.sourceQuote}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Open / Pending Items Protection Box */}
          <div className="mt-6">
            <h3 className="text-xs font-semibold tracking-wide text-[#181816]">
              2. Pending Client Confirmation ({openFields.length})
            </h3>
            {openFields.length === 0 ? (
              <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
                All 6 core dimensions are confirmed with zero unverified assumptions.
              </div>
            ) : (
              <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50/50 px-4 py-3">
                <p className="text-xs text-amber-950">
                  The following items were not explicitly specified and remain locked to{' '}
                  <strong>To be confirmed</strong> (not included in initial pricing until agreed):
                </p>
                <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {openFields.map((f) => (
                    <li key={f.key} className="text-xs font-medium text-[#181816]">
                      · {f.label} <span className="font-mono text-[11px] text-amber-900">(To be confirmed)</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Deliverables */}
          <div className="mt-6">
            <h3 className="text-xs font-semibold tracking-wide text-[#181816]">
              3. Deliverables Checklist ({analysis.deliverables.length})
            </h3>
            <ul className="mt-2.5 divide-y divide-[#EEECE4] rounded-lg border border-[#E5E2D9]">
              {analysis.deliverables.map((del) => (
                <li
                  key={del.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                >
                  <span className="font-medium text-[#181816]">
                    {del.completed ? '☑' : '☐'} {del.text}
                  </span>
                  <span
                    className={
                      del.status === 'confirmed'
                        ? 'font-medium text-emerald-800'
                        : 'font-mono text-[11px] text-[#6E6A60]'
                    }
                  >
                    {del.status === 'confirmed' ? 'Confirmed' : 'To be confirmed'}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Scope Protection Clause & Sign-off Lines */}
          <div className="mt-6 rounded-lg border border-[#E5E2D9] bg-[#FAF9F5] p-4">
            <p className="text-xs leading-relaxed text-[#524F48]">
              <strong className="font-semibold text-[#181816]">Scope protection note:</strong> This
              summary includes only requirements explicitly confirmed by the client. Any additions,
              extra pages, revisions, or features outside the confirmed items above will be
              estimated separately before work begins.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <div className="border-b border-[#B8B3A6] pb-6" />
                <p className="mt-1.5 text-[11px] text-[#6E6A60]">Client Name &amp; Approval Date</p>
              </div>
              <div>
                <div className="border-b border-[#B8B3A6] pb-6" />
                <p className="mt-1.5 text-[11px] text-[#6E6A60]">Builder Name &amp; Date</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
