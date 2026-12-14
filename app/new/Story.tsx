import { useEffect, useRef, useState, type CSSProperties } from "react";

import { story } from "~/data/wedding";
import { Lines, Reveal } from "./parts";

/** How far a print has to be dragged before it is let go of the pile. */
const THROW = 70;
/** How many prints show at once; the rest wait unseen underneath. */
const SHOWN = 4;

/** Each print lies at its own slight angle, the same every time. */
const tilt = (i: number) => (((i * 37) % 7) - 3) * 1.9;

/**
 * Our story: a pile of prints, one a year, with the year and its few words
 * beside it.
 *
 * The top print can be flicked aside with a finger or the mouse, tapped, or
 * sent on with Next; it goes to the bottom of the pile and the next year is
 * on top. Previous brings the last one back.
 */
export function Story() {
  const count = story.length;
  // Which year is on top, and which print (if any) is on its way under.
  const [top, setTop] = useState(0);
  const [leaving, setLeaving] = useState<{ index: number; side: 1 | -1 } | null>(null);
  const drag = useRef<{ id: number; x: number; moved: number } | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const next = (side: 1 | -1 = 1) => {
    if (leaving) return;
    setLeaving({ index: top, side });
    // Off to the side first; then it is put under the pile while out of
    // sight, and slides back in at the bottom.
    timer.current = window.setTimeout(() => {
      setTop((t) => (t + 1) % count);
      setLeaving(null);
    }, 420);
  };
  const previous = () => {
    if (leaving) return;
    setTop((t) => (t - 1 + count) % count);
  };

  const moment = story[top];

  return (
    <section id="our-story" className="nv-sec nv-dark overflow-hidden">
      <div className="nv-wrap nv-story">
        <div className="nv-story-head">
          <Reveal as="p" className="nv-label nv-rise opacity-70">
            Our Story
          </Reveal>
          <Lines className="nv-title mt-6" lines={["Twelve years", "together"]} />
        </div>

        <div className="nv-story-text">
          <div className="min-h-[17rem]" aria-live="polite">
            <p className="nv-year" aria-label={String(moment.year)}>
              <span key={moment.year}>{moment.year}</span>
            </p>
            <p key={moment.year} className="nv-caption nv-body mt-6 max-w-[40ch] opacity-90">
              {moment.caption}
            </p>
          </div>

          <div className="mt-8 flex items-center gap-8">
            <button type="button" className="nv-label nv-link" onClick={previous}>
              Previous
            </button>
            <button type="button" className="nv-label nv-link" onClick={() => next(1)}>
              Next
            </button>
            <span className="nv-label ml-auto opacity-60 [font-variant-numeric:lining-nums_tabular-nums]">
              {String(top + 1).padStart(2, "0")} / {count}
            </span>
          </div>
        </div>

        <Reveal className="nv-story-pile nv-rise">
          <div className="nv-pile">
            {story.map((item, i) => {
              // 0 is the top of the pile.
              const depth = (i - top + count) % count;
              const isLeaving = leaving?.index === i;
              if (depth >= SHOWN && !isLeaving) return null;
              const isTop = depth === 0 && !leaving;
              return (
                <div
                  key={item.year}
                  className={`nv-print ${isTop ? "is-top" : ""} ${isLeaving ? "is-leaving" : ""}`}
                  style={
                    {
                      zIndex: isLeaving ? count + 1 : count - depth,
                      "--depth": Math.min(depth, SHOWN - 1),
                      "--tilt": `${tilt(i)}deg`,
                      "--side": isLeaving ? leaving.side : 1,
                    } as CSSProperties
                  }
                  onPointerDown={
                    isTop
                      ? (event) => {
                          event.currentTarget.setPointerCapture(event.pointerId);
                          event.currentTarget.classList.add("is-held");
                          drag.current = { id: event.pointerId, x: event.clientX, moved: 0 };
                        }
                      : undefined
                  }
                  onPointerMove={(event) => {
                    const held = drag.current;
                    if (!held || held.id !== event.pointerId) return;
                    held.moved = event.clientX - held.x;
                    event.currentTarget.style.setProperty("--dx", `${held.moved}px`);
                  }}
                  onPointerUp={(event) => {
                    const held = drag.current;
                    if (!held || held.id !== event.pointerId) return;
                    drag.current = null;
                    event.currentTarget.classList.remove("is-held");
                    event.currentTarget.style.removeProperty("--dx");
                    // A flick sends it on; so does a plain tap.
                    if (Math.abs(held.moved) > THROW) next(held.moved > 0 ? 1 : -1);
                    else if (Math.abs(held.moved) < 6) next(1);
                  }}
                  onPointerCancel={(event) => {
                    drag.current = null;
                    event.currentTarget.classList.remove("is-held");
                    event.currentTarget.style.removeProperty("--dx");
                  }}
                >
                  {item.photo && (
                    <img
                      src={item.photo}
                      alt=""
                      draggable={false}
                      decoding="async"
                      style={item.focus ? { objectPosition: item.focus } : undefined}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
