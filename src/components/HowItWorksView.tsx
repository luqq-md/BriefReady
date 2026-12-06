import { ArrowRight } from 'lucide-react';
import { CORE_BRIEF_DIMENSIONS } from '../engine/types';

interface HowItWorksViewProps {
  onStartNewReview: () => void;
  onOpenMeasuredResults: () => void;
}

export function HowItWorksView({
  onStartNewReview,
  onOpenMeasuredResults,
}: HowItWorksViewProps) {
  return (
    <article className="mx-auto w-full max-w-[880px] px-4 py-9 sm:px-6 md:py-13">
      <header className="border-b border-[#D5E2EE]/80 pb-8 dark:border-[#2A3B52]">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#172333] sm:text-4xl dark:text-[#F2F7FC]">
          How BriefReady works
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
          Normal chatbots guess page counts and deadlines the client never agreed to. BriefReady
          only confirms what the client actually wrote and keeps everything else{' '}
          <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
            To be confirmed
          </strong>
          .
        </p>
      </header>

      {/* Four Simple Steps */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-[#172333] dark:text-[#F2F7FC]">
          Four quick steps
        </h2>
        <div className="mt-5 divide-y divide-[#E2ECF6] rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:divide-[#2A3B52] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
          {[
            {
              step: '01',
              title: 'Spots vague words',
              body: 'Highlights unclear words like “modern”, “smooth”, or “quick asf”, catches unrealistic deadlines, and optionally hides emails and phone numbers right in your browser.',
            },
            {
              step: '02',
              title: 'Pulls out clear facts',
              body: 'Extracts only concrete details the client actually stated — like page counts, features, ready assets, or real dates — tied to their exact words.',
            },
            {
              step: '03',
              title: 'Writes short questions',
              body: 'Checks the 6 essentials you need before quoting and drafts a short, friendly WhatsApp or email message for whatever is still missing.',
            },
            {
              step: '04',
              title: 'Verifies every quote',
              body: 'Double-checks that every confirmed fact appears verbatim in the client’s message. Anything that cannot be proven stays locked to To be confirmed.',
            },
          ].map((item) => (
            <div key={item.step} className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-12 sm:gap-6">
              <div className="sm:col-span-4">
                <p className="font-mono text-xs text-[#647992] dark:text-[#8BA2BE]">
                  Step {item.step}
                </p>
                <h3 className="mt-0.5 text-sm font-semibold text-[#172333] dark:text-[#F2F7FC]">
                  {item.title}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-[#52657D] sm:col-span-8 dark:text-[#A4B8D0]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Simple 100-Point Readiness Score */}
      <section className="mt-11 border-t border-[#D5E2EE]/80 pt-10 dark:border-[#2A3B52]">
        <h2 className="font-display text-xl font-semibold text-[#172333] dark:text-[#F2F7FC]">
          How readiness is scored
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
          Every brief is scored out of 100 from three straightforward parts:
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 p-5 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
            <p className="font-mono text-xs text-[#647992] dark:text-[#8BA2BE]">60 points</p>
            <h3 className="mt-1 text-sm font-semibold text-[#172333] dark:text-[#F2F7FC]">
              Clear details
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
              10 points for each of the 6 essentials stated by the client or added by you.
            </p>
          </div>
          <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 p-5 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
            <p className="font-mono text-xs text-[#647992] dark:text-[#8BA2BE]">25 points</p>
            <h3 className="mt-1 text-sm font-semibold text-[#172333] dark:text-[#F2F7FC]">
              Plain wording
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
              Full points for concrete requests; lowers when vague words or slang need clarifying.
            </p>
          </div>
          <div className="rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 p-5 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
            <p className="font-mono text-xs text-[#647992] dark:text-[#8BA2BE]">15 points</p>
            <h3 className="mt-1 text-sm font-semibold text-[#172333] dark:text-[#F2F7FC]">
              Realistic scope
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
              Full points when the work fits the timeline; drops to 0 if a big build is rushed.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-[#D5E2EE]/80 bg-[#F8FBFE]/95 p-5 shadow-[0_1px_2px_rgba(23,35,51,0.03)] dark:border-[#2C3D55]/85 dark:bg-[#1E2B3E]/95">
          <h3 className="text-xs font-semibold text-[#172333] dark:text-[#F2F7FC]">
            The 6 essentials checked every time
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CORE_BRIEF_DIMENSIONS.map((dim, index) => (
              <div
                key={dim.key}
                className="text-xs leading-relaxed text-[#52657D] dark:text-[#A4B8D0]"
              >
                <span className="font-mono text-[#647992] dark:text-[#8BA2BE]">{index + 1}.</span>{' '}
                <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
                  {dim.label}
                </strong>{' '}
                — {dim.description}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Control */}
      <section className="mt-11 border-t border-[#D5E2EE]/80 pt-10 dark:border-[#2A3B52]">
        <h2 className="font-display text-xl font-semibold text-[#172333] dark:text-[#F2F7FC]">
          Private &amp; under your control
        </h2>
        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#52657D] dark:text-[#A4B8D0]">
          <li>
            <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
              Saved only in your browser:
            </strong>{' '}
            No sign-up or external database, and you can clear your saved reviews anytime.
          </li>
          <li>
            <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
              Fast AI + instant local mode:
            </strong>{' '}
            Uses fast AI analysis when available and falls back smoothly to instant local checks.
          </li>
          <li>
            <strong className="font-medium text-[#172333] dark:text-[#F2F7FC]">
              You stay in charge:
            </strong>{' '}
            Edit any detail, question, or deliverable before you quote or share a sign-off sheet.
          </li>
        </ul>

        <div className="mt-8 flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={onStartNewReview}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D2F45] px-5 py-2.5 text-sm font-medium text-[#F5F9FD] transition-all hover:bg-[#28405D] active:scale-[0.985] dark:bg-[#E7F0FA] dark:text-[#172333] dark:hover:bg-[#F6FAFF]"
          >
            Check a client message
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenMeasuredResults}
            className="text-sm font-medium text-[#172333] underline decoration-[#CBD9E8] underline-offset-4 hover:decoration-[#172333] dark:text-[#F2F7FC] dark:decoration-[#4A6284] dark:hover:decoration-[#F2F7FC]"
          >
            See all 20 tested examples
          </button>
        </div>
      </section>
    </article>
  );
}
