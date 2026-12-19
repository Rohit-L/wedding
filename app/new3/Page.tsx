import { useCallback, useEffect, useState } from "react";

import { RsvpForm } from "~/components/RsvpForm";
import { couple, events, faqs, rsvpDeadline, story, wedding, type WeddingEvent } from "~/data/wedding";
import { Depth, Lightbox, SHOTS, type Photo } from "~/site/Gallery";
import { Rise } from "~/site/Rise";

/* A design to compare with the others (new3.css has the idea of it): black
   tie. A white page with black lettering, and all of its colour in the
   photographs. It opens like the cover of a magazine, a photograph of the
   two of them standing between their two names; each evening is headed by
   its date in very large figures. One page, read from top to bottom. */

const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/** One of the engagement photographs (site/Gallery.tsx), by its number. */
function shot(n: string): Photo {
  const found = SHOTS.find((photo) => photo.src.endsWith(`/${n}.webp`));
  if (!found) throw new Error(`No engagement photograph ${n}`);
  return found;
}

const SECTIONS = [
  { to: "#evenings", label: "The Evenings" },
  { to: "#our-story", label: "Our Story" },
  { to: "#photographs", label: "Photographs" },
  { to: "#questions", label: "Questions" },
];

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
      <header className={`bt-nav ${away && !open ? "is-away" : ""}`}>
        <a href="#top" className="bt-mark" aria-label="Back to the top" onClick={() => setOpen(false)}>
          S <span className="text-[0.8em]">&amp;</span> R
        </a>
        <nav aria-label="Sections" className="bt-nav-links">
          {SECTIONS.map((each) => (
            <a key={each.to} href={each.to} className="bt-label">
              {each.label}
            </a>
          ))}
          <a href="#rsvp" className="bt-label bt-nav-rsvp">
            RSVP
          </a>
        </nav>
        <button
          type="button"
          className="bt-label bt-menu-button"
          aria-expanded={open}
          aria-controls="bt-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </header>
      <div id="bt-menu" className={`bt-menu ${open ? "is-open" : ""}`} aria-hidden={!open}>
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

/* ── The opening: the two of them, between their two names ──────────────── */

const COVER = shot("082");

function Opening() {
  return (
    <section id="top" className="bt-open">
      <h1 className="bt-cover" aria-label={`${couple.partnerOne} & ${couple.partnerTwo}`}>
        <span aria-hidden className="bt-name bt-name-one font-heroInitial">
          {couple.partnerOne}
        </span>
        <span className="bt-cover-photo">
          <img src={COVER.src} alt={COVER.alt} decoding="async" fetchPriority="high" />
        </span>
        <span aria-hidden className="bt-name bt-name-two font-heroInitial">
          {couple.partnerTwo}
        </span>
      </h1>
      <p className="bt-open-date bt-label">
        <span>{wedding.dateLong}</span>
        <span>{wedding.city}</span>
      </p>
    </section>
  );
}

/* ── The welcome: one sentence, set large ───────────────────────────────── */

function Welcome() {
  return (
    <section className="bt-welcome">
      <Rise as="p" className="bt-statement">
        We can't wait to see you in Charlotte! Join us for two evenings of celebration with our
        families and friends: devotional music and prayer on Friday, followed by cocktails, dinner
        and dancing on Saturday.
      </Rise>
    </section>
  );
}

/* ── The two evenings, each under its date ──────────────────────────────── */

/** "April 30, 2027" as its day of the month and the rest. */
function dateParts(date: string) {
  const found = /^(\w+) (\d+), (\d+)$/.exec(date);
  return found
    ? { figure: found[2].padStart(2, "0"), rest: `${found[1]} ${found[3]}` }
    : { figure: "", rest: date };
}

function Evening({ event }: { event: WeddingEvent }) {
  const { figure, rest } = dateParts(event.date);
  return (
    <article id={event.id} className="bt-evening">
      <Rise className="bt-rule" />
      <div className="bt-evening-grid">
        <Rise className="bt-date">
          <p className="bt-figure" aria-hidden>
            {figure}
          </p>
          <p className="bt-label">
            <span className="sr-only">{event.date}, </span>
            {event.day}
            <span aria-hidden> · {rest}</span>
          </p>
        </Rise>
        <div>
          <Rise delay={0.08}>
            <h3 className="bt-title">{event.name}</h3>
            <p className="bt-body mt-5 max-w-[46ch]">{event.description}</p>
          </Rise>
          <div className="bt-facts">
            <Rise delay={0.12}>
              <p className="bt-label">When</p>
              <p className="bt-fact mt-2">{event.time}</p>
              <ol className="bt-times">
                {event.schedule.map((item) => (
                  <li key={item.time}>
                    <span className="bt-small">{item.time}</span>
                    <span>{item.what}</span>
                  </li>
                ))}
              </ol>
            </Rise>
            <Rise delay={0.18}>
              <p className="bt-label">Where</p>
              <p className="bt-fact mt-2">{event.venue}</p>
              <p className="bt-small mt-1">{event.address}</p>
              {event.parking && <p className="bt-small mt-3">{event.parking}</p>}
              <a
                href={event.mapsUrl ?? mapOf(event.mapsQuery)}
                {...outward}
                className="bt-label bt-link mt-4 inline-block"
              >
                Get Directions
              </a>
            </Rise>
            <Rise delay={0.24}>
              <p className="bt-label">Attire</p>
              <p className="bt-fact mt-2">{event.dressCode}</p>
              {event.dressNote && <p className="bt-small mt-2">{event.dressNote}</p>}
            </Rise>
          </div>
        </div>
      </div>
    </article>
  );
}

/** A wide photograph across the page, between two sections. */
function Band({ photo }: { photo: Photo }) {
  return (
    <Rise as="figure" className="bt-band">
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        decoding="async"
        style={photo.at ? { objectPosition: photo.at } : undefined}
      />
    </Rise>
  );
}

function Evenings() {
  return (
    <section id="evenings" className="bt-section">
      <Rise as="header" className="bt-head">
        <p className="bt-label">Events</p>
        <h2 className="bt-heading">The Evenings</h2>
      </Rise>
      {events.map((event) => (
        <Evening key={event.id} event={event} />
      ))}
    </section>
  );
}

/* ── RSVP ───────────────────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="bt-section bt-rsvp">
      <Rise as="header" className="bt-head text-center">
        <p className="bt-label">Kindly reply</p>
        <h2 className="bt-heading">RSVP</h2>
        <p className="bt-body mx-auto mt-5 max-w-[40ch]">
          We'd be honored to have you celebrate with us. Please respond for each guest in your
          party{rsvpDeadline ? ` by ${rsvpDeadline}` : ""}.
        </p>
      </Rise>
      {/* The shared RSVP form (components/RsvpForm.tsx): it takes this page's
          colours (new3.css re-points the theme's variables). */}
      <Rise className="mt-12 text-ink" delay={0.1}>
        <RsvpForm />
      </Rise>
    </section>
  );
}

/* ── Our story: the years as an index, each with its photograph ─────────── */

function Story() {
  return (
    <section id="our-story" className="bt-section">
      <Rise as="header" className="bt-head">
        <p className="bt-label">Our Story</p>
        <h2 className="bt-heading">Twelve years together</h2>
      </Rise>
      <ol className="bt-years">
        {story.map((moment) => (
          <Rise as="li" key={moment.year} className="bt-year">
            <div className="bt-year-photo">
              {moment.photo && (
                <img
                  src={moment.photo}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={moment.focus ? { objectPosition: moment.focus } : undefined}
                />
              )}
            </div>
            <div>
              <p className="bt-year-figure">{moment.year}</p>
              <p className="bt-small mt-2">{moment.caption}</p>
            </div>
          </Rise>
        ))}
      </ol>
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
    <section id="photographs" className="bt-section bt-photos">
      <Rise as="header" className="bt-head">
        <p className="bt-label">Gallery</p>
        <h2 className="bt-heading">Photographs</h2>
      </Rise>
      <Rise className="bt-full" delay={0.1}>
        <Depth photos={SHOTS} label="Engagement photographs" onOpen={setOpen} />
      </Rise>
      {open !== null && <Lightbox index={open} onMove={move} onClose={close} />}
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`bt-q ${open ? "is-open" : ""}`}>
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="bt-fact">{question}</span>
          <span aria-hidden className="bt-q-mark" />
        </button>
      </h3>
      <div className="bt-q-panel">
        <div>
          <p className="bt-body">{answer}</p>
        </div>
      </div>
    </div>
  );
}

function Questions() {
  return (
    <section id="questions" className="bt-section">
      <div className="bt-split">
        <Rise as="header" className="bt-head">
          <p className="bt-label">FAQ</p>
          <h2 className="bt-heading">Questions</h2>
        </Rise>
        <Rise delay={0.08}>
          {faqs.map((faq) => (
            <Question key={faq.question} {...faq} />
          ))}
          <p className="bt-small mt-8">
            Still have a question? Reach out to us any time — we're happy to help.
          </p>
        </Rise>
      </div>
    </section>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function New3Page() {
  return (
    <div className="bt">
      <Nav />
      <main id="main">
        <Opening />
        <Welcome />
        <Evenings />
        <Band photo={shot("051")} />
        <Rsvp />
        <Band photo={shot("114")} />
        <Story />
        <Photographs />
        <Questions />
      </main>
    </div>
  );
}
