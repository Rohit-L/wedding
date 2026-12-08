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

  /** One framed photo with its engraved year and caption. */
  const renderTile = (i: number, label?: string, delay = 0) => {
    const moment = story[i];
    return (
      <FadeIn className="reveal-float text-center" delay={delay}>
        {label && <p className="eyebrow mb-5">{label}</p>}
        {/* Framed like a print: a thin ivory line with a mat around the photo. */}
        <button
          type="button"
          onClick={() => setOpen(i)}
          aria-label={`${moment.year}: view larger photo`}
          className="group block aspect-square w-full border border-ink/50 p-2 focus-visible:outline-none"
        >
          <span className="block h-full w-full overflow-hidden bg-accent-soft">
            {moment.photo && (
              <img
                src={moment.photo}
                alt={`Sophia and Rohit, ${moment.year}`}
                loading="lazy"
                style={moment.focus ? { objectPosition: moment.focus } : undefined}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            )}
          </span>
        </button>
        <h3 className="mt-5 font-display text-sm uppercase tracking-[0.3em]">
          {moment.year}
        </h3>
        <div aria-hidden className="mx-auto mt-3 h-px w-8 bg-ink/40" />
        <p className="mx-auto mt-3 max-w-[32ch] font-description font-extralight text-muted">
          {moment.caption}
        </p>
      </FadeIn>
    );
  };

  return (
    <Section
      id="our-story"
      title="Our Story"
      intro={
        <span className="font-display text-xl font-normal italic text-ink">
          Twelve years together.
        </span>
      }
      className={BURGUNDY_PANEL}
    >
      {/* The first and last years bookend the story; the years between form the grid. */}
      <div className="mx-auto max-w-md">{renderTile(0, "The Beginning")}</div>
      <div aria-hidden className="hairline my-16" />
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-12 md:gap-x-6">
        {story.slice(1, -1).map((_, k) => (
          <li
            key={story[k + 1].year}
            className="w-[calc(50%-0.5rem)] md:w-[calc((100%-3rem)/3)]"
          >
            {/* Stagger across a row so the photos float in one after another. */}
            {renderTile(k + 1, undefined, (k % 3) * 150)}
          </li>
        ))}
      </ul>
      <div aria-hidden className="hairline my-16" />
      <div className="mx-auto max-w-md">
        {renderTile(story.length - 1, "Today")}
      </div>

      {current && open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Our story, ${current.year}`}
          className="story-lightbox fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[rgb(18_6_10/0.94)] p-4"
          onClick={() => setOpen(null)}
        >
          <div
            className="relative w-full max-w-2xl text-center text-[rgb(224_213_205)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Same framed-print treatment as the gallery tiles. */}
            <div className="mx-auto inline-block max-w-full border border-[rgb(224_213_205/0.5)] p-3">
              {current.photo ? (
                <img
                  src={current.photo}
                  alt={`Sophia and Rohit, ${current.year}`}
                  className="block max-h-[58vh] w-auto max-w-full object-contain"
                />
              ) : (
                <div className="flex aspect-[4/3] w-[min(36rem,80vw)] items-center justify-center bg-[rgb(238_231_231)] font-description text-xs font-extralight uppercase tracking-[0.18em] text-black/60">
                  Photo
                </div>
              )}
            </div>

            {/* Caption plate: engraved year, hairline, then the story. */}
            <h3 className="mt-6 font-display text-base uppercase tracking-[0.3em]">
              {current.year}
            </h3>
            <div aria-hidden className="mx-auto mt-3 h-px w-10 bg-[rgb(224_213_205/0.5)]" />
            <p className="mx-auto mt-4 max-w-[50ch] font-description font-extralight">
              {current.caption}
            </p>

            <div className="mt-8 flex items-center justify-center gap-6 font-display text-xs uppercase tracking-[0.3em]">
              <button type="button" onClick={() => step(-1)} aria-label="Previous year" className="px-2 py-2 hover:opacity-70">
                Prev
              </button>
              <span aria-hidden className="opacity-50">·</span>
              <button type="button" onClick={() => setOpen(null)} className="px-2 py-2 hover:opacity-70">
                Close
              </button>
              <span aria-hidden className="opacity-50">·</span>
              <button type="button" onClick={() => step(1)} aria-label="Next year" className="px-2 py-2 hover:opacity-70">
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
