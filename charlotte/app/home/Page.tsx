import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Link } from "react-router";

import { AddToCalendar } from "~/components/AddToCalendar";
import { MonogramMark } from "~/components/Monogram";
import { RsvpForm } from "~/components/RsvpForm";
import { events, faqs, rsvpDeadline, story, wedding, type WeddingEvent } from "~/data/wedding";
import type { DayContact } from "~/lib/contact.server";
import { PLACING } from "~/lib/glide";
import { Depth, Lightbox, SHOTS, type Photo } from "~/site/Gallery";
import { Opening } from "~/site/Opening";
import { Rise } from "~/site/Rise";

/* The home page (home.css has the idea of it): a page of pairs. It opens on
   one photograph filling the screen with the names written over it
   (site/Opening.tsx, shared with the sign-in page); the two evenings then
   face each other as two panels, one sage and one deep green. */

const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/* ── The bar ────────────────────────────────────────────────────────────── */

const LINKS = [
  { to: "#evenings", label: "The Evenings" },
  { to: "#our-story", label: "Our Story" },
  { to: "#photographs", label: "Photographs" },
  { to: "#questions", label: "Questions" },
];
/** Every section a link leads to, in the order they come down the page. */
const PLACES = ["#evenings", "#rsvp", "#our-story", "#photographs", "#questions"];

/**
 * The bar. It lies over the top of the opening photograph: clear, with white
 * lettering, until the page is scrolled, then the page's own white. It
 * slips away on the way down the page, once the opening has gone by, and
 * returns on the way up. It also stays
 * while the page is being taken to a section (a link in it followed, say):
 * the section comes to rest just under it, so without it there would be a
 * gap above the section.
 *
 * A line stands under the link of the section being read. Where there is no
 * room for the links (a phone), "Menu" opens them over the whole window.
 */
function Nav() {
  const bar = useRef<HTMLElement>(null);
  const [away, setAway] = useState(false);
  // Clear while the page is at its top.
  const [clear, setClear] = useState(true);
  // Not yet set for where the page actually is. A page that opens already
  // scrolled (reloaded part-way down, say) arrives with the bar clear, as at
  // the top; it is then put right at once, without the fade, which over the
  // paper would show as a grey smear and white words.
  const [settled, setSettled] = useState(false);
  // The section being read: the last whose top has come up to the bar.
  const [reading, setReading] = useState<string | null>(null);
  // The links, over the whole window (a phone).
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    // Until when the page is being placed at a section (root.tsx says so,
    // lib/glide.ts): long enough to cover the glide there.
    let placedUntil = 0;
    const onPlacing = () => {
      placedUntil = performance.now() + 2500;
      setAway(false);
    };
    // The guest taking hold of the page ends that: the bar is theirs again.
    const onTouch = () => {
      placedUntil = 0;
    };
    const onScroll = () => {
      const y = window.scrollY;
      // A glide that is still going keeps the bar a little longer, however
      // long it takes.
      if (performance.now() < placedUntil) {
        placedUntil = Math.max(placedUntil, performance.now() + 1500);
      }
      setClear(y <= 16);
      let now: string | null = null;
      for (const place of PLACES) {
        const el = document.getElementById(place.slice(1));
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) now = place;
      }
      setReading(now);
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
    window.addEventListener("wheel", onTouch, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(PLACING, onPlacing);
      window.removeEventListener("wheel", onTouch);
      window.removeEventListener("touchstart", onTouch);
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
        ref={bar}
        className={`nw-nav ${clear && !open ? "is-clear" : ""} ${away && !open ? "is-away" : ""} ${settled ? "" : "is-still"}`}
      >
        <Link to="#top" aria-label="Back to the top" className="nw-mark" onClick={() => setOpen(false)}>
          {/* The couple's monogram, as on the sign-in page and the tab. */}
          <MonogramMark />
        </Link>
        <nav aria-label="Sections" className="nw-nav-links">
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="nw-label"
              aria-current={reading === link.to ? "true" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="nw-nav-end">
          <button
            type="button"
            className="nw-label nw-menu-button"
            aria-label={open ? "Close the menu" : "Open the menu"}
            aria-expanded={open}
            aria-controls="nw-menu"
            onClick={() => setOpen(!open)}
          >
            {/* The word rolls from one to the other (home.css). */}
            <span aria-hidden className={`nw-word ${open ? "is-open" : ""}`}>
              <span>Menu</span>
              <span>Close</span>
            </span>
          </button>
          <Link to="#rsvp" className="nw-label nw-nav-rsvp" onClick={() => setOpen(false)}>
            RSVP
          </Link>
        </div>
      </header>
      <div id="nw-menu" className={`nw-menu ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <nav aria-label="Sections">
          {[...LINKS, { to: "#rsvp", label: "RSVP" }].map((link) => (
            <Link key={link.to} to={link.to} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}

/* ── Welcome ────────────────────────────────────────────────────────────── */

/**
 * How far an element has come up the window, kept on it as `--p` (0 to 1):
 * 0 when its top reaches `from` of the way down the window, 1 when its foot
 * reaches `to`.
 */
function useTravel<T extends HTMLElement>(from: number, to: number) {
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
      const start = window.innerHeight * from;
      const run = start - window.innerHeight * to + box.height;
      el.style.setProperty("--p", Math.min(1, Math.max(0, (start - box.top) / run)).toFixed(4));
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

const WELCOME =
  "We would be delighted to welcome you to Charlotte. Please join us for two evenings of celebration with our families and friends: devotional music and prayer on Friday, and cocktails, dinner and dancing on Saturday.".split(
    " ",
  );

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** Figures that roll round to their places, like a counter (home.css). */
function Figures({ value, className }: { value: string; className: string }) {
  return (
    <p className={`nw-figures ${className}`} aria-hidden>
      {value.split("").map((digit, i) => (
        <span key={i} style={{ "--digit": digit, "--nth": i } as CSSProperties}>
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

/** How many days there are to the first evening: its figures roll up from
 * nought when it comes into view. Nothing once the day has come. */
function DaysToGo() {
  // Known only in the guest's browser, where today's date is theirs.
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => {
    // Whole days on the calendar, from today's date to the day's own date
    // (the "2027-04-30" the date begins with), whatever the hour is.
    const [year, month, day] = wedding.dateISO.slice(0, 10).split("-").map(Number);
    const today = new Date();
    const from = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    setDays(Math.round((Date.UTC(year, month - 1, day) - from) / 86_400_000));
  }, []);
  if (days !== null && days < 1) return null;
  return (
    <Rise className="nw-days" delay={0.1}>
      {days !== null && (
        <>
          <Figures value={String(days)} className="nw-days-figures" />
          <p className="nw-label" aria-hidden>
            {days === 1 ? "day" : "days"} to go
          </p>
          <p className="sr-only">
            {days} {days === 1 ? "day" : "days"} to go
          </p>
        </>
      )}
    </Rise>
  );
}

function Welcome() {
  // The words light one after another as the page is scrolled past them.
  const lede = useTravel<HTMLParagraphElement>(0.9, 0.5);
  return (
    <section className="nw-sec nw-welcome">
      <Rise>
        <p className="nw-label">Welcome</p>
      </Rise>
      <p ref={lede} className="nw-lede" style={{ "--n": WELCOME.length } as CSSProperties}>
        <span className="sr-only">{WELCOME.join(" ")}</span>
        {WELCOME.map((word, i) => (
          <span key={i} aria-hidden className="nw-lede-word" style={{ "--i": i } as CSSProperties}>
            {word}
            {/* The last two words keep together, so the paragraph never
                ends on one word alone. */}
            {i === WELCOME.length - 2 ? "\u00a0" : " "}
          </span>
        ))}
      </p>
      <DaysToGo />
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
          {/* The rows come in one after another. */}
          <Rise delay={0.1}>
            <dt className="nw-label">When</dt>
            <dd>
              <p className="nw-fact">{event.time}</p>
              {/* This evening alone, at its own hours. */}
              <AddToCalendar event={event} className="nw-label nw-link mt-4 inline-block" />
            </dd>
          </Rise>
          <Rise delay={0.2}>
            <dt className="nw-label">Where</dt>
            <dd>
              <p className="nw-fact">{event.venue}</p>
              <p className="nw-small mt-1">{event.address}</p>
              <a href={event.mapsUrl ?? mapOf(event.mapsQuery)} {...outward} className="nw-label nw-link mt-4 inline-block">
                Get Directions
              </a>
            </dd>
          </Rise>
          <Rise delay={0.3}>
            <dt className="nw-label">Attire</dt>
            <dd>
              <p className="nw-fact">{event.dressCode}</p>
              {event.dressNote && <p className="nw-small mt-2">{event.dressNote}</p>}
            </dd>
          </Rise>
          <Rise delay={0.4}>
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
            <Rise delay={0.5}>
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
          {/* The form itself says to answer for each guest and each
              evening, so this says only by when. */}
          <p className="nw-body mx-auto mt-6 max-w-[44ch]">
            We would be honored by your presence.
            {rsvpDeadline ? ` Please reply by ${rsvpDeadline}.` : ""}
          </p>
        </Rise>
      </div>
      {/* The shared RSVP form (components/RsvpForm.tsx): it takes this page's
          colours (home.css re-points the theme's variables). */}
      <div className="nw-form mt-12 text-ink">
        <RsvpForm />
      </div>
    </section>
  );
}

/* ── A photograph across the page, going by a little slower than it ─────── */

function Passing() {
  // Its movement is the browser's own, by the scroll (home.css): there is
  // nothing to do here but set the photograph in.
  return (
    <figure className="nw-passing">
      <img
        src="/images/lake-path.webp"
        srcSet="/images/lake-path-1200.jpg 1200w, /images/lake-path.webp 2400w"
        sizes="100vw"
        alt="Walking the path beside the lake hand in hand, Bow Bridge behind them"
        loading="lazy"
        decoding="async"
      />
    </figure>
  );
}

/* ── Our story: a year at a time ────────────────────────────────────────── */

// The years' photographs, as the viewer takes them (site/Gallery.tsx).
const STORY_PHOTOS: Photo[] = story.map((moment) => ({
  src: moment.photo ?? "",
  small: moment.photo ?? "",
  alt: `Our story, ${moment.year}`,
  caption: moment.year,
  note: moment.caption,
}));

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
    swiped.current = Date.now();
    step(dx < 0 ? 1 : -1);
  };

  // The year's photograph opens whole when it is chosen: it lifts out of its
  // place into the viewer the engagement photographs have, which goes on
  // through the years (round from the last to the first), and the page
  // behind keeps to the year being looked at.
  const swiped = useRef(0);
  const row = useRef<HTMLDivElement>(null);
  const [whole, setWhole] = useState<{ from?: HTMLElement } | null>(null);
  const seeWhole = () => {
    if (!showing.photo || Date.now() - swiped.current < 400) return;
    const from = row.current?.children[index]?.querySelector("img") ?? undefined;
    setWhole({ from });
  };
  const turn = useCallback(
    (by: number) => setIndex((now) => (now + by + story.length) % story.length),
    [],
  );
  const shut = useCallback(() => setWhole(null), []);

  return (
    <section id="our-story" className="nw-sec nw-story">
      <div className="nw-head">
        <Rise>
          <p className="nw-label">Our story</p>
          <h2 className="nw-title">Twelve years</h2>
        </Rise>
      </div>
      <Rise className="nw-story-stage" delay={0.12}>
        {/* The year's figures roll round to the next year's. */}
        <Figures value={showing.year} className="nw-story-year" />
        <button
          type="button"
          className="nw-label nw-link nw-step-back"
          disabled={index === 0}
          onClick={() => step(-1)}
        >
          Previous
        </button>
        {/* The years' photographs stand in a row, and the row glides along
            to the one that is showing. */}
        <div
          className="nw-story-photos"
          role="button"
          tabIndex={0}
          aria-label={`See the ${showing.year} photograph whole`}
          onPointerDown={onDown}
          onPointerUp={onUp}
          onClick={seeWhole}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              seeWhole();
            }
          }}
        >
          <div ref={row} className="nw-story-row" style={{ "--at": index } as CSSProperties}>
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
          className="nw-label nw-link nw-step-on"
          disabled={index === end}
          onClick={() => step(1)}
        >
          Next
        </button>
        <p className="nw-label nw-count" aria-hidden>
          {index + 1} / {story.length}
        </p>
        {/* Afresh each year, so it comes up again (home.css). */}
        <p key={showing.year} className="nw-story-caption nw-body">
          {showing.caption}
        </p>
      </Rise>
      <p className="sr-only" aria-live="polite">
        {showing.year}: {showing.caption}
      </p>
      {whole && (
        <Lightbox
          photos={STORY_PHOTOS}
          index={index}
          from={whole.from}
          onMove={turn}
          onClose={shut}
        />
      )}
    </section>
  );
}

/* ── Photographs ────────────────────────────────────────────────────────── */

function Photographs() {
  // The photograph open, and the one in the row it was opened from, which
  // it lifts out of (site/Gallery.tsx).
  const [open, setOpen] = useState<{ index: number; from?: HTMLElement } | null>(null);
  const move = useCallback(
    (by: number) =>
      setOpen((now) => now && { ...now, index: (now.index + by + SHOTS.length) % SHOTS.length }),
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
        <Depth
          photos={SHOTS}
          label="Engagement photographs"
          onOpen={(index, from) => setOpen({ index, from })}
        />
      </Rise>
      {open && <Lightbox index={open.index} from={open.from} onMove={move} onClose={close} />}
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer }: { question: string; answer: ReactNode }) {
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

function Questions({ contact }: { contact: DayContact | null }) {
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
        {/* Who to reach on the day comes from the server, not from the list:
            the name and number are kept out of the repository
            (lib/contact.server.ts). */}
        {contact && (
          <Question
            question="Whom may we call on the day?"
            answer={
              <>
                For anything on the day, please reach {contact.name} at{" "}
                <a href={`tel:${contact.dial}`} className="whitespace-nowrap">
                  {contact.phone}
                </a>
                .
              </>
            }
          />
        )}
      </Rise>
      <Rise as="p" className="nw-body mx-auto mt-10 max-w-[40ch] text-center" delay={0.15}>
        Should you have any other questions, please reach out to us at any time.
      </Rise>
    </section>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function HomePage({ contact }: { contact: DayContact | null }) {
  return (
    <div className="nw">
      {/* The opening has a mark at its foot that leads on to the rest of the
          page, and its photograph falls behind the page as it scrolls
          away. */}
      <Opening more="#main" moving />
      <Nav />
      <main id="main">
        <Welcome />
        <Evenings />
        <Rsvp />
        <Passing />
        <Story />
        <Photographs />
        <Questions contact={contact} />
      </main>
    </div>
  );
}
