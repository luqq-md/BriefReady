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
    <article className="mx-auto w-full max-w-[920px] px-4 py-10 sm:px-6 md:py-14">
      <header className="border-b border-[#E5E2D9] pb-7">
        <p className="text-xs font-medium tracking-wide text-[#6E6A60]">
          Simple guide &amp; grading rules
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#181816] sm:text-4xl">
          How BriefReady stops guesswork before you quote
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#524F48]">
          Normal AI chatbots try to sound helpful by filling in page counts, features, and
          deadlines the client never agreed to. BriefReady takes the opposite approach: it only
          confirms what the client actually wrote, and locks everything else to{' '}
          <strong className="font-semibold text-[#181816]">To be confirmed</strong>.
        </p>
      </header>

      {/* Four Simple Steps */}
      <section className="mt-9">
        <h2 className="font-display text-xl font-semibold text-[#181816]">
          What happens in 4 quick steps
        </h2>
        <div className="mt-5 divide-y divide-[#E5E2D9] rounded-xl border border-[#E5E2D9] bg-white">
          <div className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-12 sm:gap-6">
            <div className="sm:col-span-4">
              <p className="font-mono text-xs text-[#6E6A60]">Step 1</p>
              <h3 className="mt-0.5 text-sm font-semibold text-[#181816]">
                Reads your message
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[#524F48] sm:col-span-8">
              Optionally hides emails and phone numbers right inside your browser, spots vague
              words like &ldquo;modern&rdquo;, &ldquo;simple&rdquo;, or &ldquo;ASAP&rdquo;, checks
              for unrealistic deadlines, and figures out whether the project is a website, app, or
              design job.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-12 sm:gap-6">
            <div className="sm:col-span-4">
              <p className="font-mono text-xs text-[#6E6A60]">Step 2</p>
              <h3 className="mt-0.5 text-sm font-semibold text-[#181816]">
                Pulls out stated facts
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[#524F48] sm:col-span-8">
              Separates the client&apos;s message safely from instructions and pulls out only clear
              facts — like page count, features, assets already ready, or real dates — paired with
              the client&apos;s exact words.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-12 sm:gap-6">
            <div className="sm:col-span-4">
              <p className="font-mono text-xs text-[#6E6A60]">Step 3</p>
              <h3 className="mt-0.5 text-sm font-semibold text-[#181816]">
                Spots missing details
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[#524F48] sm:col-span-8">
              Checks the message against the 6 essential details every freelancer needs before
              quoting, lists what is still missing, and writes 5–7 short, non-repetitive questions
              ordered by what you need to know first.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-12 sm:gap-6">
            <div className="sm:col-span-4">
              <p className="font-mono text-xs text-[#6E6A60]">Step 4</p>
              <h3 className="mt-0.5 text-sm font-semibold text-[#181816]">
                Checks every quote
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[#524F48] sm:col-span-8">
              Before anything shows up as Confirmed, BriefReady double-checks that the exact quote
              truly appears in the client&apos;s message. Anything that cannot be proven is blocked
              and kept as <strong className="font-semibold text-[#181816]">To be confirmed</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Simple 100-Point Grading Guide */}
      <section className="mt-10 border-t border-[#E5E2D9] pt-9">
        <h2 className="font-display text-xl font-semibold text-[#181816]">
          How the A–F grade is calculated
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#524F48]">
          Every brief gets a clear score out of 100 from three simple parts — no hidden math:
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E5E2D9] bg-white p-5">
            <p className="font-mono text-xs text-[#6E6A60]">60 points</p>
            <h3 className="mt-1 text-sm font-semibold text-[#181816]">Key project details</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#524F48]">
              10 points for each of the 6 essential details that is clearly stated by the client or
              confirmed by you later.
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E2D9] bg-white p-5">
            <p className="font-mono text-xs text-[#6E6A60]">25 points</p>
            <h3 className="mt-1 text-sm font-semibold text-[#181816]">Clear wording</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#524F48]">
              Full points for concrete requests; loses points for vague words like
              &ldquo;modern&rdquo;, &ldquo;simple&rdquo;, or &ldquo;ASAP&rdquo;.
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E2D9] bg-white p-5">
            <p className="font-mono text-xs text-[#6E6A60]">15 points</p>
            <h3 className="mt-1 text-sm font-semibold text-[#181816]">Realistic scope</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#524F48]">
              Full 15 points when the work fits the deadline and budget; drops to 0 if a huge build
              is requested &ldquo;by Friday&rdquo; or &ldquo;cheap&rdquo;.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-[#E5E2D9] bg-white p-5">
          <h3 className="text-xs font-semibold text-[#181816]">
            The 6 essential details checked on every message
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CORE_BRIEF_DIMENSIONS.map((dim, index) => (
              <div key={dim.key} className="text-xs leading-relaxed text-[#524F48]">
                <span className="font-mono text-[#6E6A60]">{index + 1}.</span>{' '}
                <strong className="font-semibold text-[#181816]">{dim.label}</strong> —{' '}
                {dim.description}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Control */}
      <section className="mt-10 border-t border-[#E5E2D9] pt-9">
        <h2 className="font-display text-xl font-semibold text-[#181816]">
          Private and always under your control
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#524F48]">
          <li>
            <strong className="font-semibold text-[#181816]">No sign-up, no database:</strong>{' '}
            Your reviews stay privately in your own browser, and you can delete them all in one
            click anytime.
          </li>
          <li>
            <strong className="font-semibold text-[#181816]">Works instantly offline too:</strong>{' '}
            Even without an AI connection, you can still run the instant built-in checker on any
            message or client reply.
          </li>
          <li>
            <strong className="font-semibold text-[#181816]">You make the final call:</strong>{' '}
            BriefReady organizes quotes, gaps, and questions — you stay in complete control of what
            you edit, quote, and send to your client.
          </li>
        </ul>

        <div className="mt-7 flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={onStartNewReview}
            className="inline-flex items-center gap-2 rounded-lg bg-[#181816] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2F2E2A]"
          >
            Check a client message
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenMeasuredResults}
            className="text-sm font-medium text-[#181816] underline decoration-[#C8C3B6] underline-offset-4 hover:decoration-[#181816]"
          >
            See all 20 tested examples
          </button>
        </div>
      </section>
    </article>
  );
}
