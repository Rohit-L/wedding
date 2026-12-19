import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import { PenSvg, penTimeline } from "~/components/Pen";
import { RsvpForm } from "~/components/RsvpForm";
import { heroPen } from "~/data/heroPen";
import { couple, events, faqs, rsvpDeadline, story, wedding, type WeddingEvent } from "~/data/wedding";
import { PLACING } from "~/lib/glide";
import { Depth, Lightbox, SHOTS } from "~/site/Gallery";
import { Opening as PhotoOpening } from "~/site/Opening";
import { Rise } from "~/site/Rise";

/* The home page, and /new (new.css has the idea of it): a page of pairs.
   The two evenings face each other as two panels, each in a colour taken
   from the engagement photographs. The two addresses differ only in how
   they open: the home page on one photograph filling the screen with the
   names written over it (site/Opening.tsx), /new as a spread, a photograph
   of the two of them on one side and their names on the other. */

const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/* ── /new's opening: a spread, one photograph of the two of them ────────── */

// The names are written in by the pen (Pen.tsx), once the photograph has
// arrived.
const NAMES_PEN = penTimeline(heroPen, { start: 1100, msPerUnit: 0.65, pauseScale: 0.3 });
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
const PEN_FITS = heroPen.names === NAMES;

function SpreadOpening() {
  return (
    <section id="top" className="nw-open">
      <figure className="nw-open-photo">
        <img
          src="/images/opening-new.webp"
          alt={`${couple.partnerTwo}'s arms around ${couple.partnerOne} beside the lake, the two of them looking at each other`}
          decoding="async"
          fetchPriority="high"
        />
      </figure>
      <div className="nw-open-words">
        <h1 aria-label={NAMES} className="nw-names">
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
            {PEN_FITS && <PenSvg id="nw-names-pen" pen={heroPen} timeline={NAMES_PEN} />}
          </span>
        </h1>
        <p className="nw-open-date nw-label">
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
      </div>
    </section>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

const LINKS = [
  { to: "#evenings", label: "The Evenings" },
  { to: "#our-story", label: "Our Story" },
  { to: "#photographs", label: "Photographs" },
  { to: "#questions", label: "Questions" },
];

/**
 * The bar. On /new it is under the opening at first, then along the top of
 * the window. On the home page (`over`) it lies over the top of the opening
 * photograph: clear, with white lettering, until the page is scrolled, then
 * the page's own white. Either way it slips away on the way down the page,
 * once the opening has gone by, and returns on the way up. It also stays
 * while the page is being taken to a section (a link in it followed, say):
 * the section comes to rest just under it, so without it there would be a
 * gap above the section.
 */
function Nav({ over = false }: { over?: boolean }) {
  const bar = useRef<HTMLElement>(null);
  const [away, setAway] = useState(false);
  // Clear while the page is at its top (the home page only).
  const [clear, setClear] = useState(over);
  // Not yet set for where the page actually is. A page that opens already
  // scrolled (reloaded part-way down, say) arrives with the bar clear, as at
  // the top; it is then put right at once, without the fade, which over the
  // paper would show as a grey smear and white words.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    // Until when the page is being placed at a section (root.tsx says so,
    // lib/glide.ts): long enough to cover the glide there.
    let placedUntil = 0;
    const onPlacing = () => {
      placedUntil = performance.now() + 2500;
      setAway(false);
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (over) setClear(y <= 16);
      // Until the opening has gone by, the bar stays where it is.
      const under = bar.current?.previousElementSibling;
      const held =
        performance.now() < placedUntil ||
        (under instanceof HTMLElement && y <= under.offsetTop + under.offsetHeight);
      if (held) setAway(false);
      else if (y - last > 8) setAway(true);
      else if (last - y > 8) setAway(false);
      else return;
      last = y;
    };
    // The page may arrive already scrolled (a link to a section).
    onScroll();
    // Two frames on, so that the first setting is painted before the bar's
    // changes are allowed to fade again.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setSettled(true));
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener(PLACING, onPlacing);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(PLACING, onPlacing);
    };
  }, [over]);
  return (
    <header
      ref={bar}
      className={`nw-nav ${over ? "is-over" : ""} ${clear ? "is-clear" : ""} ${away ? "is-away" : ""} ${settled ? "" : "is-still"}`}
    >
      <Link to="#top" aria-label="Back to the top" className="nw-mark">
        S <span className="text-[0.8em]">&amp;</span> R
      </Link>
      <nav aria-label="Sections" className="nw-nav-links">
        {LINKS.map((link) => (
          <Link key={link.to} to={link.to} className="nw-label">
            {link.label}
          </Link>
        ))}
      </nav>
      <Link to="#rsvp" className="nw-label nw-nav-rsvp">
        RSVP
      </Link>
    </header>
  );
}

/* ── Welcome ────────────────────────────────────────────────────────────── */

function Welcome() {
  return (
    <section className="nw-sec nw-welcome">
      <Rise>
        <p className="nw-label">Welcome</p>
      </Rise>
      <Rise as="p" className="nw-lede" delay={0.1}>
        We can't wait to see you in Charlotte! Join us for two evenings of celebration with our
        families and friends: devotional music and prayer on Friday, followed by cocktails, dinner
        and dancing on Saturday.
      </Rise>
    </section>
  );
}

/* ── The two evenings, facing each other ────────────────────────────────── */

function Evening({ event, field }: { event: WeddingEvent; field: string }) {
  return (
    <article id={event.id} className={`nw-eve ${field}`}>
      <div className="nw-eve-in">
        <Rise>
          <p className="nw-label">
            {event.day} · {event.date}
          </p>
          <h3 className="nw-eve-name">{event.name}</h3>
          <p className="nw-body mt-5">{event.description}</p>
        </Rise>

        <dl className="nw-facts">
          <Rise>
            <dt className="nw-label">When</dt>
            <dd className="nw-fact">{event.time}</dd>
          </Rise>
          <Rise delay={0.06}>
            <dt className="nw-label">Where</dt>
            <dd>
              <p className="nw-fact">{event.venue}</p>
              <p className="nw-small mt-1">{event.address}</p>
              <a href={event.mapsUrl ?? mapOf(event.mapsQuery)} {...outward} className="nw-label nw-link mt-4 inline-block">
                Get Directions
              </a>
            </dd>
          </Rise>
          <Rise delay={0.12}>
            <dt className="nw-label">Attire</dt>
            <dd>
              <p className="nw-fact">{event.dressCode}</p>
              {event.dressNote && <p className="nw-small mt-2">{event.dressNote}</p>}
            </dd>
          </Rise>
          <Rise delay={0.18}>
            <dt className="nw-label">Schedule</dt>
            <dd>
              <ol className="nw-times">
                {event.schedule.map((item) => (
                  <li key={item.time}>
                    <span className="nw-fact">{item.what}</span>
                    <span className="nw-label">{item.time}</span>
                  </li>
                ))}
              </ol>
            </dd>
          </Rise>
          {/* Last, so that the rows above it stand level with the other
              evening's. */}
          {event.parking && (
            <Rise delay={0.24}>
              <dt className="nw-label">Parking</dt>
              <dd className="nw-small">{event.parking}</dd>
            </Rise>
          )}
        </dl>
      </div>
    </article>
  );
}

/** The colour each evening is set on: a pale sage for the evening of
 * prayer, the page's deep green for the black-tie one. */
const FIELDS = ["is-sage", "is-green"];

function Evenings() {
  return (
    <section id="evenings">
      <div className="nw-sec nw-head">
        <Rise>
          <p className="nw-label">The celebrations</p>
          <h2 className="nw-title">Two evenings</h2>
        </Rise>
      </div>
      <div className="nw-eves">
        {events.map((event, i) => (
          <Evening key={event.id} event={event} field={FIELDS[i % FIELDS.length]} />
        ))}
      </div>
    </section>
  );
}

/* ── RSVP ───────────────────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="nw-sec">
      <div className="nw-head">
        <Rise>
          <p className="nw-label">Kindly reply</p>
          <h2 className="nw-title">RSVP</h2>
          <p className="nw-body mx-auto mt-6 max-w-[44ch]">
            We'd be honored to have you celebrate with us. Please respond for each guest in your
            party{rsvpDeadline ? ` by ${rsvpDeadline}` : ""}.
          </p>
        </Rise>
      </div>
      {/* The shared RSVP form (components/RsvpForm.tsx): it takes this page's
          colours (new.css re-points the theme's variables). */}
      <div className="mt-12 text-ink">
        <RsvpForm />
      </div>
    </section>
  );
}

/* ── Our story: the years in a row ──────────────────────────────────────── */

function Story() {
  const row = useRef<HTMLOListElement>(null);
  // Which ends of the row are out of sight, for the two words that move it.
  const [more, setMore] = useState({ back: false, on: true });
  const look = useCallback(() => {
    const el = row.current;
    if (!el) return;
    setMore({
      back: el.scrollLeft > 8,
      on: el.scrollLeft < el.scrollWidth - el.clientWidth - 8,
    });
  }, []);
  useEffect(() => {
    look();
    window.addEventListener("resize", look);
    return () => window.removeEventListener("resize", look);
  }, [look]);
  /** On by one year, or back by one. */
  const step = (by: number) => {
    const el = row.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: by * (card.getBoundingClientRect().width + gap), behavior: "smooth" });
  };

  return (
    <section id="our-story" className="nw-sec nw-story">
      <div className="nw-story-head">
        <Rise>
          <p className="nw-label">Our story</p>
          <h2 className="nw-title">Twelve years</h2>
        </Rise>
        <Rise className="nw-story-turn" delay={0.1}>
          <button type="button" className="nw-label nw-link" disabled={!more.back} onClick={() => step(-1)}>
            Previous
          </button>
          <button type="button" className="nw-label nw-link" disabled={!more.on} onClick={() => step(1)}>
            Next
          </button>
        </Rise>
      </div>
      <Rise delay={0.12}>
        <ol ref={row} className="nw-years" onScroll={look} aria-label="Our story, year by year">
          {story.map((moment) => (
            <li key={moment.year}>
              <div className="nw-year-photo">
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
              <p className="nw-year">{moment.year}</p>
              <p className="nw-small mt-2">{moment.caption}</p>
            </li>
          ))}
        </ol>
      </Rise>
    </section>
  );
}

/* ── Photographs ────────────────────────────────────────────────────────── */

function Photographs() {
  const [open, setOpen] = useState<number | null>(null);
  const move = useCallback(
    (by: number) =>
      setOpen((now) => (now === null ? now : (now + by + SHOTS.length) % SHOTS.length)),
    [],
  );
  const close = useCallback(() => setOpen(null), []);
  return (
    <section id="photographs" className="nw-sec nw-photos">
      <div className="nw-head">
        <Rise>
          <p className="nw-label">Gallery</p>
          <h2 className="nw-title">Photographs</h2>
        </Rise>
      </div>
      {/* The home page's row of photographs (site/Gallery.tsx), on this
          page's dark green. */}
      <Rise delay={0.12}>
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
    <div className={`nw-q ${open ? "is-open" : ""}`}>
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="nw-fact">{question}</span>
          <span aria-hidden className="nw-q-mark" />
        </button>
      </h3>
      <div className="nw-q-panel">
        <div>
          <p className="nw-body">{answer}</p>
        </div>
      </div>
    </div>
  );
}

function Questions() {
  return (
    <section id="questions" className="nw-sec">
      <div className="nw-head">
        <Rise>
          <p className="nw-label">FAQ</p>
          <h2 className="nw-title">Questions</h2>
        </Rise>
      </div>
      <Rise className="nw-qs" delay={0.1}>
        {faqs.map((faq) => (
          <Question key={faq.question} {...faq} />
        ))}
      </Rise>
      <Rise as="p" className="nw-body mx-auto mt-10 max-w-[40ch] text-center" delay={0.15}>
        Still have a question? Reach out to us any time — we're happy to help.
      </Rise>
    </section>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function NewPage({
  opening = "spread",
}: {
  /** How the page opens: "photo" is the home page's, one photograph filling
   * the screen; "spread" is /new's own. */
  opening?: "photo" | "spread";
}) {
  return (
    <div className="nw">
      {/* The home page's opening has a mark at its foot that leads on to
          the rest of the page, and its photograph falls behind the page as
          it scrolls away. */}
      {opening === "photo" ? <PhotoOpening more="#main" moving /> : <SpreadOpening />}
      <Nav over={opening === "photo"} />
      <main id="main">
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
