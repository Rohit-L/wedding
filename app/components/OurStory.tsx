import { useCallback, useEffect, useState } from "react";
import { story } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";
import { FadeIn } from "./FadeIn";
import { Section } from "./Section";

/** A gallery of one photo per year; tap a tile to see it large with its caption. */
export function OurStory() {
  const [open, setOpen] = useState<number | null>(null);

  const step = useCallback((dir: 1 | -1) => {
    setOpen((i) => (i === null ? i : (i + dir + story.length) % story.length));
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, step]);

  const current = open === null ? null : story[open];

  return (
    <Section id="our-story" title="Our Story" className={BURGUNDY_PANEL}>
      <FadeIn>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 md:gap-y-12">
          {story.map((moment, i) => (
            <li key={moment.year} className="text-center">
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`${moment.year}: view larger photo`}
                className="group block aspect-square w-full overflow-hidden rounded-sm bg-accent-soft focus-visible:outline-none"
              >
                {moment.photo && (
                  <img
                    src={moment.photo}
                    alt={`Sophia and Rohit, ${moment.year}`}
                    loading="lazy"
                    style={moment.focus ? { objectPosition: moment.focus } : undefined}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
              </button>
              <h3 className="mt-4 font-display text-3xl">{moment.year}</h3>
              <p className="mx-auto mt-2 max-w-[32ch] font-description font-extralight text-muted">
                {moment.caption}
              </p>
            </li>
          ))}
        </ul>
      </FadeIn>

      {current && open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Our story, ${current.year}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setOpen(null)}
        >
          <div
            className="relative w-full max-w-2xl text-center text-[rgb(250_248_244)]"
            onClick={(e) => e.stopPropagation()}
          >
            {current.photo ? (
              <img
                src={current.photo}
                alt={`Sophia and Rohit, ${current.year}`}
                className="mx-auto max-h-[65vh] w-auto max-w-full rounded-sm object-contain"
              />
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center rounded-sm bg-[rgb(238_231_231)] font-description text-xs font-extralight uppercase tracking-[0.18em] text-black/60">
                Photo
              </div>
            )}
            <h3 className="mt-6 font-display text-4xl">{current.year}</h3>
            <p className="mx-auto mt-3 max-w-[50ch] font-description font-extralight">
              {current.caption}
            </p>
            <div className="mt-6 flex items-center justify-center gap-8 font-display text-sm uppercase tracking-[0.14em]">
              <button type="button" onClick={() => step(-1)} aria-label="Previous year" className="px-3 py-2 hover:opacity-70">
                ← Prev
              </button>
              <button type="button" onClick={() => setOpen(null)} className="px-3 py-2 hover:opacity-70">
                Close
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next year" className="px-3 py-2 hover:opacity-70">
                Next →
              </button>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
