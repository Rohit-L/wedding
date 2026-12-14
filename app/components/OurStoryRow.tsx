import { useRef } from "react";

import { story } from "~/data/wedding";
import { FadeIn } from "./FadeIn";

const LINK =
  "underline decoration-ink/50 underline-offset-4 transition-colors hover:decoration-ink";

/**
 * Our Story as one row of every year, each a photo with its year and a few
 * words under it. The row scrolls sideways (swipe, trackpad, or Previous /
 * Next beside the heading) and snaps year to year.
 */
export function OurStoryRow() {
  const row = useRef<HTMLDivElement>(null);
  // One year at a time: line the next (or previous) card up with the left
  // edge of the row, so a year and its words are never left half cut off.
  const move = (direction: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const edge = el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft);
    const lefts = Array.from(el.children).map((card) => card.getBoundingClientRect().left - edge);
    // `lefts` is each card's distance from where a card sits at rest.
    const target =
      direction === 1
        ? lefts.find((x) => x > 4)
        : [...lefts].reverse().find((x) => x < -4);
    if (target === undefined) return;
    el.scrollBy({ left: target, behavior: "smooth" });
  };

  return (
    <section id="our-story" className="py-24 sm:py-28 md:py-36">
      {/* Same heading as the other sections: centred title, accent line, a line of intro. */}
      <FadeIn className="reveal-seq px-6 text-center">
        <h2 className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-medium uppercase leading-[1.1] tracking-[0.14em]">
          Our Story
        </h2>
        <div className="hairline mt-6" />
        <p className="mx-auto mt-6 max-w-[60ch] font-description font-light text-muted">
          Twelve years together.
        </p>
      </FadeIn>

      <div
        ref={row}
        tabIndex={0}
        aria-label="Our story, year by year"
        className="mx-auto mt-14 flex max-w-[90rem] snap-x snap-proximity scroll-px-6 gap-5 overflow-x-auto overflow-y-hidden px-6 outline-none [scrollbar-width:none] md:mt-16 md:scroll-px-12 md:gap-10 md:px-12 [&::-webkit-scrollbar]:hidden"
      >
        {story.map((moment) => (
          <article key={moment.year} className="w-[min(72vw,19rem)] flex-none snap-start">
            {/* Photos, years and words are all simply there as the row is scrolled. */}
            <div className="relative w-full overflow-hidden bg-ink/5 pt-[125%]">
              {moment.photo && (
                <img
                  src={moment.photo}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={moment.focus ? { objectPosition: moment.focus } : undefined}
                />
              )}
            </div>
            <div>
              <p className="mt-5 font-display text-[2.5rem] font-light leading-none lining-nums">
                {moment.year}
              </p>
              <p className="mt-3 font-description text-[0.9375rem] font-light leading-[1.7]">
                {moment.caption}
              </p>
            </div>
          </article>
        ))}
      </div>

      <FadeIn className="mt-10 text-center">
        <p className="eyebrow flex justify-center gap-7">
          <button type="button" className={`${LINK} uppercase`} onClick={() => move(-1)}>
            Previous
          </button>
          <button type="button" className={`${LINK} uppercase`} onClick={() => move(1)}>
            Next
          </button>
        </p>
      </FadeIn>
    </section>
  );
}
