import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";

import { PenSvg, penTimeline } from "~/components/Pen";
import { RsvpForm } from "~/components/RsvpForm";
import { heroPen } from "~/data/heroPen";
import { couple, events, faqs, rsvpDeadline, story, wedding } from "~/data/wedding";
import { Depth, Lightbox, SHOTS } from "~/site/Gallery";
import { Rise } from "~/site/Rise";

/* A design to compare with the others (new6.css has the idea of it): an
   evening page. Midnight blue, the home page's ink, as the ground instead of
   the lettering; ivory words and a little champagne. It opens on the two of
   them in silhouette by the lake with their names written under it; the
   welcome arrives a line at a time; each evening is a row under its day's
   name; the RSVP is the one light sheet on the page; a photograph of the
   lake path goes by at its own pace; Our Story is a year at a time, the
   photographs gliding sideways. One page, read from top to bottom. */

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
 * 0 when its top reaches the foot of the window, 1 when its foot reaches the
 * window's top.
 */
function usePassage<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      return;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const p = (window.innerHeight - box.top) / (window.innerHeight + box.height);
      el.style.setProperty("--p", Math.min(1, Math.max(0, p)).toFixed(4));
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
  }, []);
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
      <header className={`nt-nav ${away && !open ? "is-away" : ""}`}>
        <a href="#top" className="nt-mark" aria-label="Back to the top" onClick={() => setOpen(false)}>
          S <span className="text-[0.8em]">&amp;</span> R
        </a>
        <nav aria-label="Sections" className="nt-nav-links">
          {SECTIONS.map((each) => (
            <a key={each.to} href={each.to} className="nt-label">
              {each.label}
            </a>
          ))}
          <a href="#rsvp" className="nt-label nt-nav-rsvp">
            RSVP
          </a>
        </nav>
        <button
          type="button"
          className="nt-label nt-menu-button"
          aria-expanded={open}
          aria-controls="nt-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </header>
      <div id="nt-menu" className={`nt-menu ${open ? "is-open" : ""}`} aria-hidden={!open}>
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

/** A section's small label and its name. */
function Head({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Rise as="header" className="nt-head">
      <p className="nt-label nt-gilt">{label}</p>
      <h2 className="nt-heading">{children}</h2>
    </Rise>
  );
}

/* ── The opening: the two of them by the lake, and their names under it ─── */

// The names are written in by the pen, as on the home page (Pen.tsx).
const NAMES_PEN = penTimeline(heroPen, { start: 900, msPerUnit: 0.65, pauseScale: 0.3 });
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
const PEN_FITS = heroPen.names === NAMES;

function Opening() {
  return (
    <section id="top" className="nt-open">
      <p className="nt-open-line nt-label">{wedding.dateLong}</p>
      <figure className="nt-open-photo">
        <img
          src="/images/engagement/105.webp"
          alt="The two of them in silhouette by the lake, the towers of the San Remo above the trees"
          decoding="async"
          fetchPriority="high"
        />
      </figure>
      <h1 aria-label={NAMES} className="nt-names">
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
          {PEN_FITS && <PenSvg id="nt-names-pen" pen={heroPen} timeline={NAMES_PEN} />}
        </span>
      </h1>
      <p className="nt-open-line nt-label">{wedding.city}</p>
    </section>
  );
}

/* ── The welcome: it arrives a line at a time ───────────────────────────── */

const WELCOME =
  "We can't wait to see you in Charlotte! Join us for two evenings of celebration with our families and friends: devotional music and prayer on Friday, followed by cocktails, dinner and dancing on Saturday.".split(
    " ",
  );

function Welcome() {
  const ref = useRef<HTMLParagraphElement>(null);
  // Which line each word has fallen on, as the sentence is set at this width
  // (`--l`, for new6.css to bring the lines in one after another).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const number = () => {
      let line = -1;
      let top = Number.NaN;
      for (const word of el.querySelectorAll<HTMLElement>(".nt-word")) {
        if (word.offsetTop !== top) {
          top = word.offsetTop;
          line += 1;
        }
        word.style.setProperty("--l", String(line));
      }
    };
    number();
    document.fonts?.ready.then(number).catch(() => {});
    window.addEventListener("resize", number);
    return () => window.removeEventListener("resize", number);
  }, []);
  return (
    <section className="nt-section nt-welcome">
      <Rise className="nt-plain">
        <p ref={ref} className="nt-statement">
          <span className="sr-only">{WELCOME.join(" ")}</span>
          {WELCOME.map((word, i) => (
            <Fragment key={i}>
              <span aria-hidden className="nt-word">
                {word}
              </span>{" "}
            </Fragment>
          ))}
        </p>
      </Rise>
    </section>
  );
}

/* ── The two evenings: each a row under its day's name ──────────────────── */

function Evenings() {
  return (
    <section id="evenings" className="nt-section">
      <Head label={wedding.dateLong}>The Evenings</Head>
      <div className="nt-wrap">
        {events.map((event) => (
          <article key={event.id} id={event.id} className="nt-evening">
            {/* The rule over it draws across as it arrives (new6.css). */}
            <Rise className="nt-rule nt-plain" />
            <Rise className="nt-evening-day">
              <p className="nt-day">{event.day}</p>
              <p className="nt-label nt-gilt">{event.date}</p>
            </Rise>
            <Rise className="nt-evening-main" delay={0.08}>
              <h3 className="nt-title">{event.name}</h3>
              <p className="nt-body mt-4">{event.description}</p>
              <ol className="nt-times">
                {event.schedule.map((item) => (
                  <li key={item.time}>
                    <span className="nt-label">{item.time}</span>
                    <span className="nt-fact">{item.what}</span>
                  </li>
                ))}
              </ol>
            </Rise>
            <Rise className="nt-evening-side" delay={0.16}>
              <div>
                <p className="nt-label">Where</p>
                <p className="nt-fact mt-2">{event.venue}</p>
                <p className="nt-small mt-1">{event.address}</p>
                {event.parking && <p className="nt-small mt-3">{event.parking}</p>}
                <a
                  href={event.mapsUrl ?? mapOf(event.mapsQuery)}
                  {...outward}
                  className="nt-label nt-link mt-4 inline-block"
                >
                  Get Directions
                </a>
              </div>
              <div>
                <p className="nt-label">Attire</p>
                <p className="nt-fact mt-2">{event.dressCode}</p>
                {event.dressNote && <p className="nt-small mt-2">{event.dressNote}</p>}
              </div>
            </Rise>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── RSVP: the one light sheet on the page ──────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="nt-section nt-sheet">
      <div className="nt-rsvp">
        <Rise as="header" className="text-center">
          <p className="nt-label">RSVP</p>
          <h2 className="nt-heading">Kindly Reply</h2>
          <p className="nt-body mx-auto mt-5 max-w-[40ch]">
            We'd be honored to have you celebrate with us. Please respond for each guest in your
            party{rsvpDeadline ? ` by ${rsvpDeadline}` : ""}.
          </p>
        </Rise>
        {/* The shared RSVP form (components/RsvpForm.tsx): it takes the
            sheet's colours (new6.css re-points the theme's variables). */}
        <Rise className="mt-12 text-ink" delay={0.1}>
          <RsvpForm />
        </Rise>
      </div>
    </section>
  );
}

/* ── A photograph across the page, going by a little slower than it ─────── */

function Passing() {
  const ref = usePassage<HTMLElement>();
  return (
    <figure ref={ref} className="nt-passing">
      <img
        src="/images/band-new6.webp"
        alt="Walking the path beside the lake hand in hand, Bow Bridge behind them"
        loading="lazy"
        decoding="async"
      />
    </figure>
  );
}

/* ── Our story: a year at a time ────────────────────────────────────────── */

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** A year whose figures roll round to the next year's, like a counter. */
function RollYear({ year }: { year: string }) {
  return (
    <p className="nt-roll" aria-hidden>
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
  const step = (by: number) => setIndex((now) => Math.min(end, Math.max(0, now + by)));

  // On a touch screen the photograph can be pushed aside for the next year.
  const press = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: PointerEvent) => {
    press.current = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: PointerEvent) => {
    const from = press.current;
    press.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    step(dx < 0 ? 1 : -1);
  };

  return (
    <section id="our-story" className="nt-section">
      <Head label="Twelve years together">Our Story</Head>
      <Rise className="nt-story" delay={0.1}>
        <RollYear year={showing.year} />
        <button
          type="button"
          className="nt-label nt-step nt-step-back"
          disabled={index === 0}
          onClick={() => step(-1)}
        >
          Previous
        </button>
        {/* The years' photographs stand in a row, and the row glides along
            to the one that is showing. */}
        <div className="nt-story-photos" onPointerDown={onDown} onPointerUp={onUp}>
          <div className="nt-story-row" style={{ "--at": index } as CSSProperties}>
            {story.map((moment, i) => (
              <div key={moment.year} aria-hidden={i !== index}>
                {moment.photo && i <= reached + 1 && (
                  <img
                    src={moment.photo}
                    alt=""
                    decoding="async"
                    draggable={false}
                    style={moment.focus ? { objectPosition: moment.focus } : undefined}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="nt-label nt-step nt-step-on"
          disabled={index === end}
          onClick={() => step(1)}
        >
          Next
        </button>
        <p className="nt-label nt-count" aria-hidden>
          {index + 1} / {story.length}
        </p>
        {/* Afresh each year, so it comes up again (new6.css). */}
        <p key={showing.year} className="nt-story-caption nt-body">
          {showing.caption}
        </p>
      </Rise>
      <p className="sr-only" aria-live="polite">
        {showing.year}: {showing.caption}
      </p>
    </section>
  );
}

/* ── Photographs: the home page's row ───────────────────────────────────── */

function Photographs() {
  const [open, setOpen] = useState<number | null>(null);
  const move = useCallback(
    (by: number) =>
      setOpen((now) => (now === null ? now : (now + by + SHOTS.length) % SHOTS.length)),
    [],
  );
  const close = useCallback(() => setOpen(null), []);
  return (
    <section id="photographs" className="nt-section nt-photos">
      <Head label="Central Park, New York">Photographs</Head>
      <Rise delay={0.1}>
        <Depth photos={SHOTS} label="Engagement photographs" onOpen={setOpen} />
      </Rise>
      {open !== null && <Lightbox index={open} onMove={move} onClose={close} />}
    </section>
  );
}

/* ── Questions: each beside its answer ──────────────────────────────────── */

function Questions() {
  return (
    <section id="questions" className="nt-section">
      <Head label="FAQ">Questions</Head>
      <div className="nt-wrap">
        <dl className="nt-faqs">
          {faqs.map((faq) => (
            <Rise key={faq.question} className="nt-faq">
              <dt className="nt-question">{faq.question}</dt>
              <dd className="nt-body">{faq.answer}</dd>
            </Rise>
          ))}
        </dl>
        <Rise as="p" className="nt-small nt-faqs-more">
          Still have a question? Reach out to us any time — we're happy to help.
        </Rise>
      </div>
    </section>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function New6Page() {
  return (
    <div className="nt">
      <Nav />
      <main id="main">
        <Opening />
        <Welcome />
        <Evenings />
        <Rsvp />
        <Passing />
        <Story />
        <Photographs />
        <Questions />
      </main>
    </div>
  );
}
