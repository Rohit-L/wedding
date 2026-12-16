import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { story } from "~/data/wedding";
import { Section } from "./Section";

import "./OurStoryScroll.css";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
/** How much of the window's height of scrolling takes the story on a year. */
const YEAR_SCROLL = 46;

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A year whose digits roll round to the next year's, like a counter. */
function RollYear({ year }: { year: string }) {
  return (
    <p className="told-year" aria-hidden>
      {year.split("").map((digit, i) => (
        <span key={i} style={{ "--digit": digit } as CSSProperties}>
          <span>
            {DIGITS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </span>
        </span>
      ))}
    </p>
  );
}

/** The years that have a photograph, which is what the viewer goes through. */
const SHOWN = story.filter((moment) => moment.photo);

/**
 * A year's photograph seen whole, over the page: all of it, uncropped, on the
 * dark the home page's other viewer uses, with the year and its words under
 * it. Previous / Next, the arrow keys or
 * a swipe sideways go to the year before or after; Close, Escape, a swipe
 * down or a tap beside the photograph puts it away.
 *
 * On an iPhone it borrows what that other viewer worked out (app.css,
 * `html.story-open`, `.story-lightbox`, `.story-foot`): Safari colours the
 * strips behind the clock and under its toolbar from the bar at the top and
 * a bar fixed at the bottom, so both go dark with it.
 */
function Viewer({
  index,
  from,
  onMove,
  onClose,
}: {
  index: number;
  /** Which side this photograph was asked for from: 1 the next, -1 the one before. */
  from: number;
  onMove: (by: number) => void;
  onClose: () => void;
}) {
  const moment = SHOWN[index];
  const close = useRef<HTMLButtonElement>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(0);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Already set when it was asked for; kept here so it always leaves with it.
    document.documentElement.classList.add("story-open");
    return () => {
      document.body.style.overflow = was;
      document.documentElement.classList.remove("story-open");
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onMove(1);
      else if (e.key === "ArrowLeft") onMove(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onMove]);

  return (
    <div
      className="story-lightbox told-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={`Our story, ${moment.year}: photograph ${index + 1} of ${SHOWN.length}`}
      onPointerDown={(e) => {
        press.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const start = press.current;
        press.current = null;
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        // Sideways for the next or the one before; down to put it away.
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          swiped.current = Date.now();
          onMove(dx < 0 ? 1 : -1);
        } else if (dy > 90 && dy > Math.abs(dx) * 1.5) {
          swiped.current = Date.now();
          onClose();
        }
      }}
    >
      <div className="told-viewer-bar">
        <p>
          {index + 1} / {SHOWN.length}
        </p>
        <button ref={close} type="button" onClick={onClose}>
          Close
        </button>
      </div>
      <div
        className="told-viewer-stage"
        onClick={(e) => {
          // Beside the photograph, not on it, and not at the end of a swipe.
          if (e.target === e.currentTarget && Date.now() - swiped.current > 400) onClose();
        }}
      >
        <img
          key={moment.photo}
          src={moment.photo}
          alt={`Our photograph from ${moment.year}`}
          draggable={false}
          style={{ "--from": from } as CSSProperties}
        />
      </div>
      {/* The year and what happened in it, under the photograph. The room
          for the words is that of the longest, so the photograph and the
          controls keep their places from one year to the next. */}
      <div key={moment.year} className="told-viewer-words">
        <p className="told-viewer-year">{moment.year}</p>
        <p className="told-viewer-caption body-text font-description font-light">
          {moment.caption}
        </p>
      </div>
      <div className="told-viewer-bar">
        <button type="button" onClick={() => onMove(-1)}>
          Previous
        </button>
        <button type="button" onClick={() => onMove(1)}>
          Next
        </button>
      </div>
    </div>
  );
}

/**
 * Our Story, told by scrolling, as /new8 tells it, in the home page's own
 * type and colours (OurStoryScroll.css). Under the section's heading, a
 * screen holds still while the page moves down a long track behind it, and
 * the years go by with the page: the figures of the year roll round, each
 * year's photograph slides up over the one before, its words change, and a
 * block of the burgundy travels along the row of years. Scrolling back up
 * runs it backwards. Choosing a year in the row takes the page to it, and
 * choosing the photograph opens it whole (Viewer).
 */
export function OurStoryScroll() {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  // How far the story has been followed, for which photographs to fetch.
  const [reached, setReached] = useState(0);
  const end = story.length - 1;

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const room = el.offsetHeight - window.innerHeight;
      const share = room > 0 ? clamp(-el.getBoundingClientRect().top / room, 0, 1) : 0;
      const at = share * end;
      el.style.setProperty("--at", at.toFixed(3));
      setIndex(Math.round(at));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [end]);
  useEffect(() => setReached((now) => Math.max(now, index)), [index]);

  /** Takes the page to where a year is. */
  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    const room = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + (i / end) * room;
    window.scrollTo({ top, behavior: still() ? "instant" : "smooth" });
  };

  // The photograph open whole, if one is: its place among those shown, and
  // which side it was asked for from.
  const [viewing, setViewing] = useState<{ index: number; from: number } | null>(null);
  // The dark bar an iPhone needs along the top while a photograph is open
  // (.told-head). It is a new element each time: Safari goes on using the
  // last colour it saw for as long as the same element exists.
  const [darkTop, setDarkTop] = useState(false);
  /** Opens a year's photograph whole. On an iPhone the bar goes dark first and
   *  the viewer follows a moment later, by which time Safari has picked the
   *  dark up for the strip behind the clock (see Viewer). */
  const view = (year: string) => {
    const at = SHOWN.findIndex((moment) => moment.year === year);
    if (at < 0) return;
    document.documentElement.classList.add("story-open");
    if (CSS.supports("-webkit-touch-callout", "none")) {
      setDarkTop(true);
      window.setTimeout(() => setViewing({ index: at, from: 0 }), 100);
    } else {
      setViewing({ index: at, from: 0 });
    }
  };
  const moveViewer = useCallback(
    (by: number) =>
      setViewing(
        (now) =>
          now && {
            index: (now.index + by + SHOWN.length) % SHOWN.length,
            from: by > 0 ? 1 : -1,
          },
      ),
    [],
  );
  /** Puts the photograph away, leaving the page on the year it was showing. */
  const viewingNow = useRef(viewing);
  viewingNow.current = viewing;
  const closeViewer = useCallback(() => {
    const now = viewingNow.current;
    const el = track.current;
    if (now && el) {
      const i = story.findIndex((moment) => moment.year === SHOWN[now.index].year);
      const room = el.offsetHeight - window.innerHeight;
      const top = el.getBoundingClientRect().top + window.scrollY + (i / end) * room;
      if (i >= 0 && Math.abs(top - window.scrollY) > 2) window.scrollTo({ top, behavior: "instant" });
    }
    setViewing(null);
    setDarkTop(false);
    // An iPhone keeps the dark behind the clock until the page next moves,
    // so the page is nudged a pixel and back.
    if (CSS.supports("-webkit-touch-callout", "none")) {
      requestAnimationFrame(() => {
        const y = window.scrollY;
        window.scrollTo({ top: y + 1, behavior: "instant" });
        window.setTimeout(() => window.scrollTo({ top: y, behavior: "instant" }), 150);
      });
    }
  }, [end]);

  const showing = story[index];
  return (
    <Section id="our-story" title="Our Story" intro="Twelve years together.">
      <div
        ref={track}
        className="told-track"
        style={{ "--years": end, "--step": `${YEAR_SCROLL}vh` } as CSSProperties}
      >
        <div className="told-screen">
          <div className="told-screen-in">
            <div className="told-words">
              <RollYear year={showing.year} />
              <p key={showing.year} className="told-caption body-text font-description font-light">
                {showing.caption}
              </p>
            </div>
            {/* The room there is for the photograph; the frame in it is 4:5
                whatever the screen (OurStoryScroll.css). */}
            <div className="told-photo-room">
            <button
              type="button"
              className="told-photos"
              aria-label={`See the photograph for ${showing.year} whole`}
              disabled={!showing.photo}
              onClick={() => view(showing.year)}
            >
              {story.map(
                (moment, i) =>
                  moment.photo &&
                  i <= reached + 1 && (
                    <img
                      key={moment.year}
                      src={moment.photo}
                      alt=""
                      decoding="async"
                      className={i <= index ? "is-up" : ""}
                      style={moment.focus ? { objectPosition: moment.focus } : undefined}
                    />
                  ),
              )}
            </button>
            </div>
            <div className="told-ruler">
              {story.map((moment, i) => (
                <button
                  key={moment.year}
                  type="button"
                  className={i === index ? "is-on" : ""}
                  aria-label={`Go to ${moment.year}`}
                  aria-current={i === index}
                  onClick={() => goTo(i)}
                >
                  <span>{moment.year}</span>
                </button>
              ))}
              <span aria-hidden className="told-ruler-mark" />
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {showing.year}: {showing.caption}
      </p>
      {/* iPhone Safari only: these give the strips behind the clock and under
          Safari's toolbar the viewer's colour while it is open (.told-head in
          OurStoryScroll.css, .story-foot in app.css). Not shown anywhere else. */}
      {darkTop && <div aria-hidden className="told-head" />}
      <div aria-hidden className="story-foot hidden" />
      {viewing && (
        <Viewer
          index={viewing.index}
          from={viewing.from}
          onMove={moveViewer}
          onClose={closeViewer}
        />
      )}
    </Section>
  );
}
