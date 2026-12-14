import { useEffect, useRef } from "react";

import { PenSvg, penTimeline } from "~/components/Pen";
import { heroPen } from "~/data/heroPen";
import { couple, wedding } from "~/data/wedding";

// The names are written in by the pen, as on the home page (Pen.tsx).
const PEN = penTimeline(heroPen, { start: 900, msPerUnit: 0.65, pauseScale: 0.3 });
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
const PEN_FITS = heroPen.names === NAMES;

/**
 * The opening: a short film of the lake from the air (a drone gliding down
 * it, slowed, which comes to rest on its last frame), with the names written
 * over it and the date under them.
 *
 * Where a phone won't play film by itself (low power mode, say) the still of
 * its first frame stays, which is the same view.
 *
 * As the page starts to move the film draws in to a framed picture and the
 * words leave: this sets `--f` on the section, 0 to 1, for new.css.
 */
export function Opening() {
  const scene = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = scene.current;
    if (!el) return;
    const update = () => {
      const moved = -el.getBoundingClientRect().top / Math.max(1, el.offsetHeight);
      el.style.setProperty("--f", String(Math.min(1, Math.max(0, moved))));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section ref={scene} id="top" className="nv-film">
      <div className="nv-film-frame">
        <video
          autoPlay
          muted
          playsInline
          preload="auto"
          poster="/images/como/hero-first.webp"
          aria-hidden
          tabIndex={-1}
          // Held just short of its end, where the source film starts to
          // dissolve into its next shot.
          onTimeUpdate={(event) => {
            const film = event.currentTarget;
            if (film.duration && film.currentTime > film.duration - 0.6) film.pause();
          }}
        >
          <source src="/media/hero.mp4" type="video/mp4" />
        </video>
      </div>

      <div className="nv-film-words">
        <h1 aria-label={NAMES} className="nv-film-names">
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
            {PEN_FITS && <PenSvg id="nv-names-pen" pen={heroPen} timeline={PEN} />}
          </span>
        </h1>
        <p className="nv-film-date nv-label flex flex-col items-center gap-2 leading-none">
          <span>{wedding.dateLong}</span>
          <span className="opacity-80">{wedding.city}</span>
        </p>
      </div>

      <div aria-hidden className="nv-film-cue">
        <svg viewBox="0 0 28 10">
          <path d="M1 1 14 9 27 1" />
        </svg>
      </div>
    </section>
  );
}
