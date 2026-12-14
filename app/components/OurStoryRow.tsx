import { useEffect, useRef } from "react";

import { story } from "~/data/wedding";
import { FadeIn } from "./FadeIn";

const LINK =
  "underline decoration-ink/50 underline-offset-4 transition-colors hover:decoration-ink";

/**
 * A photo that is already in the row when the page opens stays put; one that
 * is off to the right floats in (the same `.reveal` as the rest of the site)
 * when it is scrolled into view.
 */
function Photo({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const scroller = el?.parentElement?.parentElement;
    if (!el || !scroller) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().left < scroller.getBoundingClientRect().right - 8) return;
    el.classList.add("reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.add("is-visible");
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="relative aspect-[4/5] overflow-hidden bg-ink/5">
      {children}
    </div>
  );
}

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
        className="mx-auto mt-14 flex max-w-[90rem] snap-x snap-proximity scroll-px-6 gap-5 overflow-x-auto overflow-y-hidden px-6 pb-12 outline-none [scrollbar-width:none] md:mt-16 md:scroll-px-12 md:gap-10 md:px-12 [&::-webkit-scrollbar]:hidden"
      >
        {story.map((moment) => (
          <article key={moment.year} className="w-[min(72vw,19rem)] flex-none snap-start">
            {/* Photos off to the right float in as they are scrolled to; the year and its words always do. */}
            <Photo>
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
            </Photo>
            <FadeIn>
              <div className="reveal-kids">
              <p className="mt-5 font-display text-[2.5rem] font-light leading-none lining-nums">
                {moment.year}
              </p>
              <p className="mt-3 font-description text-[0.9375rem] font-light leading-[1.7]">
                {moment.caption}
              </p>
              </div>
            </FadeIn>
          </article>
        ))}
      </div>

      <FadeIn className="mt-2 text-center">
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
