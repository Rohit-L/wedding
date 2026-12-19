import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { PenSvg, penTimeline } from "~/components/Pen";
import { RsvpForm } from "~/components/RsvpForm";
import { heroPen } from "~/data/heroPen";
import { couple, events, faqs, rsvpDeadline, story, wedding } from "~/data/wedding";
import { Lightbox, SHOTS, type Photo } from "~/site/Gallery";
import { Rise } from "~/site/Rise";

/* A design to compare with the others (new4.css has the idea of it): blush
   and wine, and more of it moving. The names are written in by the pen above
   one wide photograph; the welcome lights word by word as it is read; a line
   draws down through the two evenings as the page is scrolled; Our Story
   goes a year at a time, its figures rolling round; the photographs pass by
   in two rows. One page, read from top to bottom. */

const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

const SECTIONS = [
  { to: "#evenings", label: "The Evenings" },
  { to: "#our-story", label: "Our Story" },
  { to: "#photographs", label: "Photographs" },
  { to: "#questions", label: "Questions" },
];

/**
 * How far an element has come up the window, kept on it as `--p` (0 to 1):
 * 0 when its top reaches `from` of the way down the window, 1 when its bottom
 * reaches `to`. `then` is told each time, for anything CSS can't do with it.
 */
function useTravel<T extends HTMLElement>(
  from: number,
  to: number,
  then?: (p: number, el: T) => void,
) {
  const ref = useRef<T>(null);
  const after = useRef(then);
  after.current = then;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      after.current?.(1, el);
      return;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const start = window.innerHeight * from;
      const run = start - window.innerHeight * to + box.height;
      const p = Math.min(1, Math.max(0, (start - box.top) / run));
      el.style.setProperty("--p", p.toFixed(4));
      after.current?.(p, el);
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
    };
  }, [from, to]);
  return ref;
}

/* ── The bar: plain, and out of the way on the way down the page ────────── */

function Nav() {
  const [away, setAway] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setAway(y > last && y > 160);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // The menu open: the page behind it holds still, and Escape closes it.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header className={`bl-nav ${away && !open ? "is-away" : ""}`}>
        <a href="#top" className="bl-mark" aria-label="Back to the top" onClick={() => setOpen(false)}>
          S <span className="text-[0.8em]">&amp;</span> R
        </a>
        <nav aria-label="Sections" className="bl-nav-links">
          {SECTIONS.map((each) => (
            <a key={each.to} href={each.to} className="bl-label">
              {each.label}
            </a>
          ))}
          <a href="#rsvp" className="bl-label bl-nav-rsvp">
            RSVP
          </a>
        </nav>
        <button
          type="button"
          className="bl-label bl-menu-button"
          aria-expanded={open}
          aria-controls="bl-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </header>
      <div id="bl-menu" className={`bl-menu ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <nav aria-label="Sections">
          {[...SECTIONS, { to: "#rsvp", label: "RSVP" }].map((each) => (
            <a key={each.to} href={each.to} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
              {each.label}
            </a>
          ))}
        </nav>
      </div>
    </>
  );
}

/** A section's small label and its name in the script. */
function Head({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Rise as="header" className="bl-head">
      <p className="bl-label">{label}</p>
      <h2 className="bl-script font-heroInitial">{children}</h2>
    </Rise>
  );
}

/* ── The opening: the names, written, above one wide photograph ─────────── */

// The names are written in by the pen, as on the home page (Pen.tsx).
const NAMES_PEN = penTimeline(heroPen, { start: 700, msPerUnit: 0.65, pauseScale: 0.3 });
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
const PEN_FITS = heroPen.names === NAMES;

function Opening() {
  return (
    <section id="top" className="bl-open">
      <p className="bl-open-line bl-label">{wedding.dateLong}</p>
      <h1 aria-label={NAMES} className="bl-names">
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
          {PEN_FITS && <PenSvg id="bl-names-pen" pen={heroPen} timeline={NAMES_PEN} />}
        </span>
      </h1>
      <p className="bl-open-line bl-label">{wedding.city}</p>
      <figure className="bl-open-photo">
        <img
          src="/images/opening-new4.webp"
          alt="A kiss above Bethesda Terrace, between its stone piers, under the autumn trees"
          decoding="async"
          fetchPriority="high"
        />
      </figure>
    </section>
  );
}

/* ── The welcome: it lights, word by word, as it is read ────────────────── */

const WELCOME =
  "We can't wait to see you in Charlotte! Join us for two evenings of celebration with our families and friends: devotional music and prayer on Friday, followed by cocktails, dinner and dancing on Saturday.".split(
    " ",
  );

function Welcome() {
  const ref = useTravel<HTMLParagraphElement>(0.88, 0.42);
  return (
    <section className="bl-welcome">
      <p
        ref={ref}
        className="bl-statement"
        aria-label={WELCOME.join(" ")}
        style={{ "--n": WELCOME.length } as CSSProperties}
      >
        {WELCOME.map((word, i) => (
          <span key={i} aria-hidden style={{ "--i": i } as CSSProperties}>
            {word}{" "}
          </span>
        ))}
      </p>
    </section>
  );
}

/* ── The two evenings, on one line that draws as the page goes by ───────── */

function Evenings() {
  // The line has reached a time's mark once it is drawn as far down as it.
  const ref = useTravel<HTMLDivElement>(0.72, 0.6, (p, el) => {
    const box = el.getBoundingClientRect();
    for (const mark of el.querySelectorAll<HTMLElement>(".bl-mark-dot")) {
      const at = mark.getBoundingClientRect();
      mark.classList.toggle("is-on", (at.top + at.height / 2 - box.top) / box.height <= p);
    }
  });
  return (
    <section id="evenings" className="bl-section">
      <Head label="Events">The Evenings</Head>
      <div ref={ref} className="bl-weekend">
        <div className="bl-line" aria-hidden>
          <i />
        </div>
        {events.map((event) => (
          <article key={event.id} id={event.id} className="bl-evening">
            <Rise className="bl-evening-name">
              <p className="bl-label">
                {event.day} · {event.date}
              </p>
              <h3 className="bl-title">{event.name}</h3>
              <p className="bl-body mt-4">{event.description}</p>
            </Rise>
            <div className="bl-evening-detail">
              <ol className="bl-times">
                {event.schedule.map((item, i) => (
                  <Rise as="li" key={item.time} delay={i * 0.08}>
                    <span aria-hidden className="bl-mark-dot" />
                    <span className="bl-label">{item.time}</span>
                    <span className="bl-fact">{item.what}</span>
                  </Rise>
                ))}
              </ol>
              <div className="bl-pair">
                <Rise>
                  <p className="bl-label">Where</p>
                  <p className="bl-fact mt-2">{event.venue}</p>
                  <p className="bl-small mt-1">{event.address}</p>
                  {event.parking && <p className="bl-small mt-3">{event.parking}</p>}
                  <a
                    href={event.mapsUrl ?? mapOf(event.mapsQuery)}
                    {...outward}
                    className="bl-label bl-link mt-4 inline-block"
                  >
                    Get Directions
                  </a>
                </Rise>
                <Rise delay={0.08}>
                  <p className="bl-label">Attire</p>
                  <p className="bl-fact mt-2">{event.dressCode}</p>
                  {event.dressNote && <p className="bl-small mt-2">{event.dressNote}</p>}
                </Rise>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── RSVP ───────────────────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="bl-section bl-panel">
      <div className="bl-rsvp">
        <Rise as="header" className="text-center">
          <p className="bl-label">RSVP</p>
          <h2 className="bl-script font-heroInitial">Kindly Reply</h2>
          <p className="bl-body mx-auto mt-5 max-w-[40ch]">
            We'd be honored to have you celebrate with us. Please respond for each guest in your
            party{rsvpDeadline ? ` by ${rsvpDeadline}` : ""}.
          </p>
        </Rise>
        {/* The shared RSVP form (components/RsvpForm.tsx): it takes this
            page's colours (new4.css re-points the theme's variables). */}
        <Rise className="mt-12 text-ink" delay={0.1}>
          <RsvpForm />
        </Rise>
      </div>
    </section>
  );
}

/* ── Our story: a year at a time ────────────────────────────────────────── */

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** A year whose figures roll round to the next year's, like a counter. */
function RollYear({ year }: { year: string }) {
  return (
    <p className="bl-roll" aria-hidden>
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

function Story() {
  const [index, setIndex] = useState(0);
  // How far the story has been followed, for which photographs to fetch.
  const [reached, setReached] = useState(0);
  const end = story.length - 1;
  useEffect(() => setReached((now) => Math.max(now, index)), [index]);
  const showing = story[index];

  return (
    <section id="our-story" className="bl-section">
      <Head label="Twelve years together">Our Story</Head>
      <Rise className="bl-story" delay={0.1}>
        <div className="bl-story-words">
          <RollYear year={showing.year} />
          {/* Afresh each year, so it comes up again (new4.css). */}
          <p key={showing.year} className="bl-story-caption bl-body">
            {showing.caption}
          </p>
          <p className="bl-steps">
            <button
              type="button"
              className="bl-label"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              Previous
            </button>
            <span className="bl-label" aria-hidden>
              {index + 1} / {story.length}
            </span>
            <button
              type="button"
              className="bl-label"
              disabled={index === end}
              onClick={() => setIndex(index + 1)}
            >
              Next
            </button>
          </p>
        </div>
        {/* Each year's photograph slides up over the one before. */}
        <div className="bl-story-photos">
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
        </div>
      </Rise>
      <p className="sr-only" aria-live="polite">
        {showing.year}: {showing.caption}
      </p>
    </section>
  );
}

/* ── Photographs: two rows passing, one each way ────────────────────────── */

type Placed = { photo: Photo; at: number };
const PLACED: Placed[] = SHOTS.map((photo, at) => ({ photo, at }));
const ROWS = [PLACED.filter((_, i) => i % 2 === 0), PLACED.filter((_, i) => i % 2 === 1)];

function Row({ photos, onOpen }: { photos: Placed[]; onOpen: (at: number) => void }) {
  // The row is set out twice over, so that it can go round without a gap;
  // the second setting is only for the eye.
  return (
    <div className="bl-row">
      <div className="bl-row-track">
        {[false, true].map((again) => (
          <ul key={String(again)} aria-hidden={again || undefined}>
            {photos.map(({ photo, at }) => (
              <li key={photo.src}>
                <button
                  type="button"
                  tabIndex={again ? -1 : undefined}
                  aria-label={`See whole: ${photo.alt}`}
                  onClick={() => onOpen(at)}
                >
                  <img
                    src={photo.small}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    style={photo.at ? { objectPosition: photo.at } : undefined}
                  />
                </button>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

function Photographs() {
  const [open, setOpen] = useState<number | null>(null);
  const move = useCallback(
    (by: number) =>
      setOpen((now) => (now === null ? now : (now + by + SHOTS.length) % SHOTS.length)),
    [],
  );
  const close = useCallback(() => setOpen(null), []);
  return (
    <section id="photographs" className="bl-section bl-photos">
      <Head label="Gallery">Photographs</Head>
      <Rise className="bl-rows" delay={0.1}>
        {ROWS.map((photos, i) => (
          <Row key={i} photos={photos} onOpen={setOpen} />
        ))}
      </Rise>
      {open !== null && <Lightbox index={open} onMove={move} onClose={close} />}
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`bl-q ${open ? "is-open" : ""}`}>
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="bl-fact">{question}</span>
          <span aria-hidden className="bl-q-mark" />
        </button>
      </h3>
      <div className="bl-q-panel">
        <div>
          <p className="bl-body">{answer}</p>
        </div>
      </div>
    </div>
  );
}

function Questions() {
  return (
    <section id="questions" className="bl-section bl-panel">
      <div className="bl-questions">
        <Head label="FAQ">Questions</Head>
        <Rise delay={0.08}>
          {faqs.map((faq) => (
            <Question key={faq.question} {...faq} />
          ))}
          <p className="bl-small mt-8 text-center">
            Still have a question? Reach out to us any time — we're happy to help.
          </p>
        </Rise>
      </div>
    </section>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function New4Page() {
  return (
    <div className="bl">
      <Nav />
      <main id="main">
        <Opening />
        <Welcome />
        <Evenings />
        <Rsvp />
        <Story />
        <Photographs />
        <Questions />
      </main>
    </div>
  );
}
