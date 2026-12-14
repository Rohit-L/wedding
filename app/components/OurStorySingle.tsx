import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { story } from "~/data/wedding";
import { FadeIn, useReveal } from "./FadeIn";
// The year turning over like an odometer (`.year-roll`).
import "./OurStorySingle.css";

const N = story.length;
const pad = (v: number) => String(v).padStart(2, "0");
const mod = (a: number, m: number) => ((a % m) + m) % m;

/** Label under the year, for the two ends of the story. */
function labelFor(i: number) {
  if (i === 0) return "The Beginning";
  if (i === N - 1) return "Today";
  return null;
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * The year as a row of rolling digits: each digit slides to its new value on
 * its own, so 2014 to 2015 turns only the last digit. Screen readers get the
 * plain year.
 */
function RollingYear({ year }: { year: string }) {
  if (!/^\d+$/.test(year)) return <>{year}</>;
  return (
    <>
      <span className="sr-only">{year}</span>
      <span aria-hidden className="year-roll">
        {year.split("").map((digit, i) => (
          <span key={i} className="year-roll-digit">
            <span
              className="year-roll-strip"
              style={{ transform: `translateY(-${Number(digit) * 10}%)` }}
            >
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * Our Story, one photo at a time: the photo on the left, the year and its
 * caption on the right. Prev / Next, the arrow keys and a swipe on the photo
 * all walk through the years, looping past either end. The photo fades into
 * the next one, and the year and caption fade with it. On phones the photo
 * sits above the text.
 */
export function OurStorySingle() {
  const headerRef = useRef<HTMLElement>(null);
  useReveal(headerRef);

  const [active, setActive] = useState(0);
  /** The text on show trails `active` by the fade. */
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (active === shown) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(active);
      return;
    }
    const timer = window.setTimeout(() => setShown(active), 220);
    return () => window.clearTimeout(timer);
  }, [active, shown]);

  const step = (dir: 1 | -1) => setActive((a) => mod(a + dir, N));

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      step(1);
      e.preventDefault();
    } else if (e.key === "ArrowLeft") {
      step(-1);
      e.preventDefault();
    }
  };

  // A swipe on the photo: sideways far enough, and more sideways than down.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    touch.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  };

  const text = story[shown];
  const label = labelFor(shown);
  const fading = active !== shown;

  return (
    <section id="our-story" className="px-6 py-20 sm:py-24 md:py-28">
      <header ref={headerRef} className="reveal reveal-seq text-center">
        <h2 className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-medium uppercase leading-[1.1] tracking-[0.14em]">
          Our Story
        </h2>
        <div className="hairline mt-4" />
        <p className="mt-4 font-display text-xl font-normal italic">Twelve years together.</p>
      </header>

      <FadeIn>
        <div
          className="reveal-kids mx-auto mt-10 grid items-center gap-10 outline-none md:mt-12 md:grid-cols-[20rem_28rem] md:justify-center md:gap-14 lg:gap-16"
          tabIndex={0}
          role="group"
          aria-roledescription="slideshow"
          aria-label="Our story, year by year"
          onKeyDown={onKeyDown}
        >
          {/* The photo: every year's photo stacked, the current one showing. */}
          <div
            className="relative mx-auto aspect-[4/5] w-full max-w-sm touch-pan-y select-none overflow-hidden rounded-[2px] bg-black/20 md:max-w-none"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
          >
            {story.map((moment, i) => (
              <img
                key={moment.year}
                src={moment.photo}
                alt={i === active ? moment.caption : ""}
                aria-hidden={i !== active}
                loading={i === 0 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[600ms] ease-out motion-reduce:transition-none ${
                  i === active ? "opacity-100" : "opacity-0"
                }`}
                style={{ objectPosition: moment.focus ?? "50% 50%" }}
              />
            ))}
          </div>

          {/* The year and what happened in it. */}
          <div className="reveal-kids text-center md:self-stretch md:text-left md:flex md:flex-col md:justify-center">
            {/* The year turns digit by digit as soon as the photo changes. */}
            <h3 className="font-display text-[clamp(3.25rem,6vw,5rem)] lining-nums tracking-[0.1em]">
              <RollingYear year={story[active].year} />
            </h3>
            {/* The rest fades out and in with the photo. (The extra wrapper
                keeps the page's float-in separate from this fade.) */}
            <div>
            <div
              aria-live="polite"
              className={`transition-opacity duration-[220ms] ease-out motion-reduce:transition-none ${
                fading ? "opacity-0" : "opacity-100"
              }`}
            >
              {label && <span className="eyebrow mt-3 block">{label}</span>}
              <div className="hairline mt-4 md:mx-0 md:ml-0" />
              <p className="mx-auto mt-6 max-w-[42ch] font-description text-[1.125rem] font-light leading-relaxed md:mx-0 md:min-h-[6.5rem]">
                {text.caption}
              </p>
            </div>
            </div>

            <div className="mt-6 flex items-center justify-center gap-6 font-description text-xs font-medium uppercase tracking-[0.18em] md:justify-start">
              <button
                type="button"
                onClick={() => step(-1)}
                className="px-1 py-2 opacity-80 transition-opacity hover:opacity-100"
              >
                Prev
              </button>
              <span className="tabular-nums opacity-70" aria-hidden>
                {pad(active + 1)} / {pad(N)}
              </span>
              <button
                type="button"
                onClick={() => step(1)}
                className="px-1 py-2 opacity-80 transition-opacity hover:opacity-100"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}
