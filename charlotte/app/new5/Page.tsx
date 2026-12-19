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

/* A design to compare with the others (new5.css has the idea of it):
   marigold and black tie, one colour for each evening. It opens on a title
   page in marigold with nothing on it but the names, written by the pen, the
   date and the city; the rest of the page comes up over it, a photograph
   first. The two evenings stand side by side; Our Story is a list of the
   years, on black, with the chosen year's photograph beside it. One page,
   read from top to bottom. */

const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

const SECTIONS = [
  { to: "#evenings", label: "The Evenings" },
  { to: "#our-story", label: "Our Story" },
  { to: "#photographs", label: "Photographs" },
  { to: "#questions", label: "Questions" },
];

/* ── The bar: clear over the title page, plain after it, and out of the way
   on the way down the page ───────────────────────────────────────────────── */

function Nav() {
  const [away, setAway] = useState(false);
  const [top, setTop] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      // Over the title page still: the photograph has not come up to the bar.
      setTop(y < window.innerHeight - 72);
      if (Math.abs(y - last) < 6) return;
      setAway(y > last && y > 160);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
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
      <header
        className={`mg-nav ${away && !open ? "is-away" : ""} ${top && !open ? "is-top" : ""}`}
      >
        <a href="#top" className="mg-mark" aria-label="Back to the top" onClick={() => setOpen(false)}>
          S <span className="text-[0.8em]">&amp;</span> R
        </a>
        <nav aria-label="Sections" className="mg-nav-links">
          {SECTIONS.map((each) => (
            <a key={each.to} href={each.to} className="mg-label">
              {each.label}
            </a>
          ))}
          <a href="#rsvp" className="mg-label mg-nav-rsvp">
            RSVP
          </a>
        </nav>
        <button
          type="button"
          className="mg-label mg-menu-button"
          aria-expanded={open}
          aria-controls="mg-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </header>
      <div id="mg-menu" className={`mg-menu ${open ? "is-open" : ""}`} aria-hidden={!open}>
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

/** A section's name, a few words beside it, and a rule that draws under them. */
function Head({ aside, children }: { aside?: string; children: ReactNode }) {
  return (
    <Rise as="header" className="mg-head mg-plain">
      <div className="mg-head-row">
        <h2 className="mg-heading">{children}</h2>
        {aside && <p className="mg-label">{aside}</p>}
      </div>
      <span aria-hidden className="mg-rule" />
    </Rise>
  );
}

/* ── The title page: the names, written, and nothing else but when and
   where. It holds still while the rest of the page comes up over it. ────── */

// The names are written in by the pen, as on the home page (Pen.tsx).
const NAMES_PEN = penTimeline(heroPen, { start: 500, msPerUnit: 0.65, pauseScale: 0.3 });
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
const PEN_FITS = heroPen.names === NAMES;

function Title() {
  return (
    <section id="top" className="mg-title">
      <p className="mg-title-line mg-label">{wedding.dateLong}</p>
      <h1 aria-label={NAMES} className="mg-names">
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
          {PEN_FITS && <PenSvg id="mg-names-pen" pen={heroPen} timeline={NAMES_PEN} />}
        </span>
      </h1>
      <p className="mg-title-line mg-label">{wedding.city}</p>
    </section>
  );
}

/* ── The first thing over the title page: one photograph, edge to edge ──── */

function First() {
  return (
    <figure className="mg-first">
      <img
        src="/images/opening-new5.webp"
        alt="The two of them face to face on Bow Bridge, hand in hand, under the autumn leaves"
        decoding="async"
        fetchPriority="high"
      />
    </figure>
  );
}

/* ── The welcome: its words come up one after another ───────────────────── */

const WELCOME =
  "We can't wait to see you in Charlotte! Join us for two evenings of celebration with our families and friends: devotional music and prayer on Friday, followed by cocktails, dinner and dancing on Saturday.".split(
    " ",
  );

function Welcome() {
  return (
    <section className="mg-section mg-welcome">
      <div className="mg-wrap">
        <Rise as="p" className="mg-statement mg-plain">
          <span className="sr-only">{WELCOME.join(" ")}</span>
          {WELCOME.map((word, i) => (
            <Fragment key={i}>
              <span aria-hidden className="mg-word">
                <span style={{ "--i": i } as CSSProperties}>{word}</span>
              </span>{" "}
            </Fragment>
          ))}
        </Rise>
      </div>
    </section>
  );
}

/* ── The two evenings, side by side ─────────────────────────────────────── */

function Evenings() {
  return (
    <section id="evenings" className="mg-section">
      <div className="mg-wrap">
        <Head aside={wedding.dateLong}>The Evenings</Head>
        {/* The same parts of each evening stand level with each other
            (new5.css); the rule between the two draws as they arrive. */}
        <Rise className="mg-evenings mg-plain">
          {events.map((event, n) => (
            <article key={event.id} id={event.id} className="mg-evening">
              <Rise delay={n * 0.12}>
                <p className="mg-label">
                  {event.day} · {event.date}
                </p>
                <h3 className="mg-title-2">{event.name}</h3>
                <p className="mg-body mt-4">{event.description}</p>
              </Rise>
              <Rise as="ol" className="mg-times" delay={n * 0.12}>
                {event.schedule.map((item) => (
                  <li key={item.time}>
                    <span className="mg-label">{item.time}</span>
                    <span className="mg-fact">{item.what}</span>
                  </li>
                ))}
              </Rise>
              <Rise className="mg-part" delay={n * 0.12}>
                <p className="mg-label">Where</p>
                <div>
                  <p className="mg-fact">{event.venue}</p>
                  <p className="mg-small mt-1">{event.address}</p>
                  {event.parking && <p className="mg-small mt-3">{event.parking}</p>}
                  <a
                    href={event.mapsUrl ?? mapOf(event.mapsQuery)}
                    {...outward}
                    className="mg-label mg-link mt-4 inline-block"
                  >
                    Get Directions
                  </a>
                </div>
              </Rise>
              <Rise className="mg-part" delay={n * 0.12}>
                <p className="mg-label">Attire</p>
                <div>
                  <p className="mg-fact">{event.dressCode}</p>
                  {event.dressNote && <p className="mg-small mt-2">{event.dressNote}</p>}
                </div>
              </Rise>
            </article>
          ))}
        </Rise>
      </div>
    </section>
  );
}

/* ── RSVP, on the marigold ──────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="mg-section mg-gold">
      <div className="mg-wrap mg-rsvp">
        <Rise as="header">
          <h2 className="mg-heading">RSVP</h2>
          <p className="mg-body mt-5 max-w-[34ch]">
            We'd be honored to have you celebrate with us. Please respond for each guest in your
            party{rsvpDeadline ? ` by ${rsvpDeadline}` : ""}.
          </p>
        </Rise>
        {/* The shared RSVP form (components/RsvpForm.tsx): it takes this
            page's colours (new5.css re-points the theme's variables). */}
        <Rise className="text-ink" delay={0.1}>
          <RsvpForm />
        </Rise>
      </div>
    </section>
  );
}

/* ── Our story: the years in a list, and the chosen one beside it ───────── */

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** A year whose figures roll round to the next year's, like a counter. */
function RollYear({ year }: { year: string }) {
  return (
    <p className="mg-roll" aria-hidden>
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
  // Only the first years' photographs are asked for until the story is
  // taken up; then all of them, so that any year can be chosen from the list
  // and its photograph is there.
  const [taken, setTaken] = useState(false);
  const end = story.length - 1;
  useEffect(() => {
    if (index > 0) setTaken(true);
  }, [index]);
  const showing = story[index];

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
    setIndex((now) => Math.min(end, Math.max(0, now + (dx < 0 ? 1 : -1))));
  };

  return (
    <section id="our-story" className="mg-section mg-night">
      <div className="mg-wrap">
        <Head aside="Twelve years together">Our Story</Head>
        <Rise className="mg-story" delay={0.1}>
          <ol className="mg-years" style={{ "--at": index } as CSSProperties}>
            {story.map((moment, i) => (
              <li key={moment.year}>
                <button
                  type="button"
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => setIndex(i)}
                >
                  {moment.year}
                </button>
              </li>
            ))}
          </ol>
          <div className="mg-story-photos" onPointerDown={onDown} onPointerUp={onUp}>
            {story.map(
              (moment, i) =>
                moment.photo &&
                (taken || i < 2) && (
                  <img
                    key={moment.year}
                    src={moment.photo}
                    alt=""
                    decoding="async"
                    draggable={false}
                    className={i === index ? "is-on" : ""}
                    style={moment.focus ? { objectPosition: moment.focus } : undefined}
                  />
                ),
            )}
          </div>
          <div className="mg-story-words">
            <RollYear year={showing.year} />
            <p className="mg-steps">
              <button
                type="button"
                className="mg-label"
                disabled={index === 0}
                onClick={() => setIndex(index - 1)}
              >
                Previous
              </button>
              <span className="mg-label" aria-hidden>
                {index + 1} / {story.length}
              </span>
              <button
                type="button"
                className="mg-label"
                disabled={index === end}
                onClick={() => setIndex(index + 1)}
              >
                Next
              </button>
            </p>
            {/* Afresh each year, so it comes up again (new5.css). */}
            <p key={showing.year} className="mg-story-caption mg-body">
              {showing.caption}
            </p>
          </div>
        </Rise>
        <p className="sr-only" aria-live="polite">
          {showing.year}: {showing.caption}
        </p>
      </div>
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
    <section id="photographs" className="mg-section mg-photos">
      <div className="mg-wrap">
        <Head aside="Central Park, New York">Photographs</Head>
      </div>
      <Rise delay={0.1}>
        <Depth photos={SHOTS} label="Engagement photographs" onOpen={setOpen} />
      </Rise>
      {open !== null && <Lightbox index={open} onMove={move} onClose={close} />}
    </section>
  );
}

/* ── Questions: few enough to stand open, side by side ──────────────────── */

function Questions() {
  return (
    <section id="questions" className="mg-section mg-questions">
      <div className="mg-wrap">
        <Head>Questions</Head>
        <dl className="mg-faqs">
          {faqs.map((faq, i) => (
            <Rise key={faq.question} delay={i * 0.1}>
              <dt className="mg-fact">{faq.question}</dt>
              <dd className="mg-body mt-3">{faq.answer}</dd>
            </Rise>
          ))}
        </dl>
        <Rise as="p" className="mg-small mg-faqs-more">
          Still have a question? Reach out to us any time — we're happy to help.
        </Rise>
      </div>
    </section>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function New5Page() {
  return (
    <div className="mg">
      <Nav />
      <main id="main">
        <Title />
        {/* Everything after the title page comes up over it. */}
        <div className="mg-rest">
          <First />
          <Welcome />
          <Evenings />
          <Rsvp />
          <Story />
          <Photographs />
          <Questions />
        </div>
      </main>
    </div>
  );
}
