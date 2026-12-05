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
      <header className="border-b border-[#D1DFEE] pb-7 dark:border-[#2F415B]">
        <p className="text-xs font-medium tracking-wide text-[#6E7482] dark:text-[#8E96A8]">
          Simple guide &amp; grading rules
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#111317] sm:text-4xl dark:text-[#F3F4F6]">
          How BriefReady stops guesswork before you quote
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
          Normal AI chatbots try to sound helpful by filling in page counts, features, and
          deadlines the client never agreed to. BriefReady takes the opposite approach: it only
          confirms what the client actually wrote, and locks everything else to{' '}
          <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
            To be confirmed
          </strong>
          .
        </p>
      </header>

      {/* Four Simple Steps */}
      <section className="mt-9">
        <h2 className="font-display text-xl font-semibold text-[#111317] dark:text-[#F3F4F6]">
          What happens in 4 quick steps
        </h2>
        <div className="mt-5 divide-y divide-[#DCE7F4] rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] dark:divide-[#2F415B] dark:border-[#344866] dark:bg-[#233146]">
          {[
            {
              step: 'Step 1',
              title: 'Reads your message',
              body: 'Optionally hides emails and phone numbers right inside your browser, spots vague words and casual slang like “modern”, “smooth”, “quick asf”, or “ASAP”, checks for unrealistic deadlines, and figures out whether the project is a website, app, or design job.',
            },
            {
              step: 'Step 2',
              title: 'Pulls out stated facts',
              body: 'Separates the client’s message safely from instructions and pulls out only clear facts — like page count, features, assets already ready, or real dates — paired with the client’s exact words.',
            },
            {
              step: 'Step 3',
              title: 'Spots missing details',
              body: 'Checks the message against the 6 essential details every freelancer needs before quoting, lists what is still missing, and writes 5–7 short, non-repetitive questions ordered by what you need to know first.',
            },
            {
              step: 'Step 4',
              title: 'Checks every quote',
              body: 'Before anything shows up as Confirmed, BriefReady double-checks that the exact quote truly appears in the client’s message. Anything that cannot be proven is blocked and kept as To be confirmed.',
            },
          ].map((item) => (
            <div key={item.step} className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-12 sm:gap-6">
              <div className="sm:col-span-4">
                <p className="font-mono text-xs text-[#6E7482] dark:text-[#8E96A8]">{item.step}</p>
                <h3 className="mt-0.5 text-sm font-semibold text-[#111317] dark:text-[#F3F4F6]">
                  {item.title}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-[#525763] sm:col-span-8 dark:text-[#A1A7B5]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Simple 100-Point Grading Guide */}
      <section className="mt-10 border-t border-[#D1DFEE] pt-9 dark:border-[#2F415B]">
        <h2 className="font-display text-xl font-semibold text-[#111317] dark:text-[#F3F4F6]">
          How the A–F grade is calculated
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
          Every brief gets a clear score out of 100 from three simple parts — no hidden math:
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] p-5 dark:border-[#344866] dark:bg-[#233146]">
            <p className="font-mono text-xs text-[#6E7482] dark:text-[#8E96A8]">60 points</p>
            <h3 className="mt-1 text-sm font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Key project details
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
              10 points for each of the 6 essential details that is clearly stated by the client or
              confirmed by you later.
            </p>
          </div>
          <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] p-5 dark:border-[#344866] dark:bg-[#233146]">
            <p className="font-mono text-xs text-[#6E7482] dark:text-[#8E96A8]">25 points</p>
            <h3 className="mt-1 text-sm font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Clear wording
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
              Full points for concrete requests; loses points for vague words like
              &ldquo;modern&rdquo;, &ldquo;smooth&rdquo;, &ldquo;quick asf&rdquo;, or
              &ldquo;ASAP&rdquo;.
            </p>
          </div>
          <div className="rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] p-5 dark:border-[#344866] dark:bg-[#233146]">
            <p className="font-mono text-xs text-[#6E7482] dark:text-[#8E96A8]">15 points</p>
            <h3 className="mt-1 text-sm font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Realistic scope
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
              Full 15 points when the work fits the deadline and budget; drops to 0 if a huge build
              is requested &ldquo;by Friday&rdquo; or &ldquo;cheap&rdquo;.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-[#D1DFEE] bg-[#F7FAFE] p-5 dark:border-[#344866] dark:bg-[#233146]">
          <h3 className="text-xs font-semibold text-[#111317] dark:text-[#F3F4F6]">
            The 6 essential details checked on every message
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CORE_BRIEF_DIMENSIONS.map((dim, index) => (
              <div
                key={dim.key}
                className="text-xs leading-relaxed text-[#525763] dark:text-[#A1A7B5]"
              >
                <span className="font-mono text-[#6E7482] dark:text-[#8E96A8]">{index + 1}.</span>{' '}
                <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
                  {dim.label}
                </strong>{' '}
                — {dim.description}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Control */}
      <section className="mt-10 border-t border-[#D1DFEE] pt-9 dark:border-[#2F415B]">
        <h2 className="font-display text-xl font-semibold text-[#111317] dark:text-[#F3F4F6]">
          Private and always under your control
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#525763] dark:text-[#A1A7B5]">
          <li>
            <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
              No sign-up, no database:
            </strong>{' '}
            Your reviews stay privately in your own browser, and you can delete them all in one
            click anytime.
          </li>
          <li>
            <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
              Fast AI + instant local verification:
            </strong>{' '}
            AI checks run smoothly via your configured AI provider and fall back to the built-in
            instant checker if offline.
          </li>
          <li>
            <strong className="font-semibold text-[#111317] dark:text-[#F3F4F6]">
              You make the final call:
            </strong>{' '}
            BriefReady organizes quotes, gaps, and questions — you stay in complete control of what
            you edit, quote, and send to your client.
          </li>
        </ul>

        <div className="mt-7 flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={onStartNewReview}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1B2B40] px-5 py-2.5 text-sm font-medium text-[#F4F8FD] transition-all hover:bg-[#263B57] active:scale-[0.985] dark:bg-[#EAF2FB] dark:text-[#142030] dark:hover:bg-[#F7FAFE]"
          >
            Check a client message
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenMeasuredResults}
            className="text-sm font-medium text-[#142030] underline decoration-[#B6C8DD] underline-offset-4 hover:decoration-[#1E2E45] dark:text-[#F0F5FC] dark:decoration-[#4A6284] dark:hover:decoration-[#EAF2FB]"
          >
            See all 20 tested examples
          </button>
        </div>
      </section>
    </article>
  );
}
