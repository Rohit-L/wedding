import { useEffect, useRef } from "react";
import { Link } from "react-router";

import { PenSvg, penTimeline } from "~/components/Pen";
import { heroPen } from "~/data/heroPen";
import { couple, wedding } from "~/data/wedding";
import { OpeningPhoto } from "~/site/OpeningPhoto";

/* The opening of the home page (`.n3-open` in site.css): one photograph
   filling the screen, with the names written over it by the pen, then the
   dates and the city. It is the same photograph, placed the same way, as the
   sign-in page, so signing in leaves it where it is. */

// The names are written in by the pen (Pen.tsx).
const NAMES_PEN = penTimeline(heroPen, { start: 700, msPerUnit: 0.65, pauseScale: 0.3 });
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
const PEN_FITS = heroPen.names === NAMES;

export function Opening({
  more,
  moving = false,
}: {
  /** Where the rest of the page begins (e.g. "#main"). Given, a small mark
   * floats at the foot of the screen, pointing down, and leads there. */
  more?: string;
  /** As the opening scrolls away, the photograph falls behind the page and
   * the words go up ahead of it and fade (`.is-moving` in site.css). */
  moving?: boolean;
}) {
  // Once the opening has scrolled out of sight the page is marked
  // (`n3-past` on <html>), and the dark an iPhone paints around the page
  // while the photograph is in view gives way to the page's own paper white
  // (home.css): otherwise it would show as a dark band under Safari's
  // toolbar at the very end of the page.
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = section.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const root = document.documentElement;
    const seen = new IntersectionObserver(([entry]) => {
      root.classList.toggle("n3-past", !entry.isIntersecting);
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      root.classList.remove("n3-past");
    };
  }, []);

  return (
    <section ref={section} id="top" className={`n3-open ${moving ? "is-moving" : ""}`}>
      {/* The same photograph, placed the same way, as the sign-in page. */}
      <OpeningPhoto />
      <div className="n3-open-words">
        <h1 aria-label={NAMES} className="n3-names">
          <span className="relative flex items-center justify-center gap-[0.25em] font-heroInitial font-normal">
            <span aria-hidden className={PEN_FITS ? "invisible" : undefined}>
              {couple.partnerOne}
            </span>
            <span aria-hidden className={`text-[0.7em] ${PEN_FITS ? "invisible" : ""}`}>
              &amp;
            </span>
            <span aria-hidden className={PEN_FITS ? "invisible" : undefined}>
              {couple.partnerTwo}
            </span>
            {PEN_FITS && <PenSvg id="n3-names-pen" pen={heroPen} timeline={NAMES_PEN} />}
          </span>
        </h1>
        <p className="n3-open-rest n3-label flex flex-col items-center gap-1">
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
      </div>
      {more && (
        <Link to={more} className="n3-open-more" aria-label="Scroll down to the rest of the page">
          <svg aria-hidden viewBox="0 0 24 24">
            <path d="M5 9l7 7 7-7" />
          </svg>
        </Link>
      )}
    </section>
  );
}
