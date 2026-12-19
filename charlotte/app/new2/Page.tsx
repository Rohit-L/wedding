import { useCallback, useEffect, useRef, useState } from "react";

import { PenSvg, penTimeline } from "~/components/Pen";
import { RsvpForm } from "~/components/RsvpForm";
import { heroPen } from "~/data/heroPen";
import { couple, events, faqs, rsvpDeadline, story, wedding, type WeddingEvent } from "~/data/wedding";
import { Lightbox, SHOTS, type Photo } from "~/site/Gallery";
import { Rise } from "~/site/Rise";

/* A design to compare with the others (new2.css has the idea of it): the
   whole site as one ribbon that is travelled from left to right. Nothing
   scrolls down the page. Each chapter is a run of leaves, every leaf the
   height of the window: columns of words, and photographs that stand the
   full height between them. A mouse wheel, the arrow keys, a swipe or the
   two arrows in the corner all move along it. */

const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/** One of the engagement photographs (site/Gallery.tsx), by its number. */
function shot(n: string): Photo {
  const found = SHOTS.find((photo) => photo.src.endsWith(`/${n}.webp`));
  if (!found) throw new Error(`No engagement photograph ${n}`);
  return found;
}

/** The chapters, in the order they are met, for the menu. */
const CHAPTERS = [
  { id: "evenings", label: "The Evenings" },
  { id: "rsvp", label: "RSVP" },
  { id: "our-story", label: "Our Story" },
  { id: "questions", label: "Questions" },
  { id: "photographs", label: "Photographs" },
];

/* ── Moving along the ribbon ────────────────────────────────────────────── */

/** Can this element, or anything between it and the ribbon, still be scrolled
 * up or down by `dy`? (The RSVP's leaf can be: its form is taller than a
 * phone.) Then the wheel is left to it. */
function scrollsDown(from: EventTarget | null, ribbon: HTMLElement, dy: number) {
  let el = from instanceof Element ? from : null;
  while (el && el !== ribbon) {
    if (el instanceof HTMLElement && el.scrollHeight > el.clientHeight + 1) {
      const flow = getComputedStyle(el).overflowY;
      if (flow === "auto" || flow === "scroll") {
        if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
        if (dy < 0 && el.scrollTop > 0) return true;
      }
    }
    el = el.parentElement;
  }
  return false;
}

/** Typing, or choosing an answer: the arrow keys belong to the field. */
const inField = (el: Element | null) =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;

function useRibbon() {
  const ribbon = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState("top");
  const [ends, setEnds] = useState({ start: true, end: false });
  // Ends the wheel's glide, so that it doesn't pull against a move made
  // some other way.
  const settle = useRef(() => {});

  /** Along by so many widths of the window. */
  const step = useCallback((by: number) => {
    const el = ribbon.current;
    settle.current();
    if (el) el.scrollBy({ left: by * el.clientWidth * 0.72, behavior: "smooth" });
  }, []);
  /** To the start of a chapter. */
  const go = useCallback((id: string) => {
    const el = ribbon.current;
    const to = el?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    settle.current();
    if (el && to) el.scrollTo({ left: to.offsetLeft, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const el = ribbon.current;
    if (!el) return;
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let goal = el.scrollLeft; // where the wheel has asked for
    let last = el.scrollLeft; // where the glide last left the ribbon
    let frame = 0;
    let wheeling = 0;
    settle.current = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const look = () => {
      const max = el.scrollWidth - el.clientWidth;
      setEnds({ start: el.scrollLeft < 8, end: el.scrollLeft > max - 8 });
      // How far along, for the line at the foot (new2.css, `--p`).
      el.parentElement?.style.setProperty("--p", max > 0 ? (el.scrollLeft / max).toFixed(4) : "0");
      // The chapter whose start has passed the first third of the window.
      const at = el.scrollLeft + el.clientWidth * 0.34;
      let now = "top";
      for (const each of el.querySelectorAll<HTMLElement>("[data-chapter]")) {
        if (each.offsetLeft <= at) now = each.id;
      }
      setChapter(now);
    };
    const glide = () => {
      frame = 0;
      // Moved by something else since (a drag, a link): the glide gives way.
      if (Math.abs(el.scrollLeft - last) > 2) return;
      const left = goal - el.scrollLeft;
      if (Math.abs(left) < 0.6) {
        el.scrollLeft = goal;
        return;
      }
      el.scrollLeft += left * 0.2;
      last = el.scrollLeft;
      frame = requestAnimationFrame(glide);
    };
    const onWheel = (e: WheelEvent) => {
      // Sideways already (a trackpad): the browser moves the ribbon itself.
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY) || e.ctrlKey) return;
      if (scrollsDown(e.target, el, e.deltaY)) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientWidth : 1;
      const max = el.scrollWidth - el.clientWidth;
      if (!frame && Date.now() - wheeling > 200) goal = el.scrollLeft;
      wheeling = Date.now();
      goal = Math.min(max, Math.max(0, goal + e.deltaY * unit));
      if (quiet) el.scrollLeft = goal;
      else if (!frame) {
        last = el.scrollLeft;
        frame = requestAnimationFrame(glide);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
      if (inField(document.activeElement) || document.querySelector("[aria-modal='true']")) return;
      const max = el.scrollWidth - el.clientWidth;
      const by =
        e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)
          ? 1
          : e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey)
            ? -1
            : 0;
      if (by) {
        // Space on a button presses it; it doesn't move the ribbon.
        if (e.key === " " && document.activeElement instanceof HTMLButtonElement) return;
        e.preventDefault();
        settle.current();
        el.scrollBy({ left: by * el.clientWidth * 0.72, behavior: quiet ? "auto" : "smooth" });
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        settle.current();
        el.scrollTo({ left: e.key === "Home" ? 0 : max, behavior: quiet ? "auto" : "smooth" });
      }
    };

    look();
    // A link to a chapter (…/new2#rsvp) opens on it.
    const wanted = window.location.hash.slice(1);
    const first = wanted ? el.querySelector<HTMLElement>(`#${CSS.escape(wanted)}`) : null;
    if (first) el.scrollLeft = first.offsetLeft;
    el.addEventListener("scroll", look, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", look);
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("scroll", look);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", look);
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(frame);
    };
  }, []);

  return { ribbon, chapter, ends, step, go };
}

/* ── The bar, and the menu a phone has in its place ─────────────────────── */

function Nav({ chapter, go }: { chapter: string; go: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const choose = (id: string) => {
    setOpen(false);
    go(id);
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <header className="hz-nav">
        <button type="button" className="hz-mark" aria-label="Back to the start" onClick={() => choose("top")}>
          S <span className="text-[0.8em]">&amp;</span> R
        </button>
        <nav aria-label="Chapters" className="hz-nav-links">
          {CHAPTERS.map((each) => (
            <button
              key={each.id}
              type="button"
              className={`hz-label ${chapter === each.id ? "is-here" : ""}`}
              aria-current={chapter === each.id ? "true" : undefined}
              onClick={() => choose(each.id)}
            >
              {each.label}
            </button>
          ))}
        </nav>
        <button
          type="button"
          className="hz-label hz-menu-button"
          aria-expanded={open}
          aria-controls="hz-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </header>
      <div id="hz-menu" className={`hz-menu ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <nav aria-label="Chapters">
          {CHAPTERS.map((each) => (
            <button
              key={each.id}
              type="button"
              tabIndex={open ? 0 : -1}
              aria-current={chapter === each.id ? "true" : undefined}
              onClick={() => choose(each.id)}
            >
              {each.label}
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}

/* ── Leaves ─────────────────────────────────────────────────────────────── */

/** The name of a chapter, set up its side like the spine of a book, at the
 * head of its run of leaves. (A phone has no room for it: there each
 * chapter's first leaf says its name at its head instead.) */
function Spine({ children }: { children: string }) {
  return (
    <div className="hz-spine" aria-hidden>
      <span>{children}</span>
    </div>
  );
}

/** A photograph standing the full height of the window. */
function Tall({ photo }: { photo: Photo }) {
  return (
    <figure className="hz-tall">
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        decoding="async"
        style={photo.at ? { objectPosition: photo.at } : undefined}
      />
    </figure>
  );
}

/* ── The opening ────────────────────────────────────────────────────────── */

// The names are written in by the pen, as on the home page (Pen.tsx).
const NAMES_PEN = penTimeline(heroPen, { start: 900, msPerUnit: 0.65, pauseScale: 0.3 });
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
const PEN_FITS = heroPen.names === NAMES;

function Opening() {
  return (
    <section id="top" className="hz-open">
      <figure className="hz-open-photo">
        <img
          src="/images/opening-new.webp"
          alt={`${couple.partnerTwo}'s arms around ${couple.partnerOne} beside the lake, the two of them looking at each other`}
          decoding="async"
          fetchPriority="high"
        />
      </figure>
      <div className="hz-open-words">
        <h1 aria-label={NAMES} className="hz-names">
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
            {PEN_FITS && <PenSvg id="hz-names-pen" pen={heroPen} timeline={NAMES_PEN} />}
          </span>
        </h1>
        <p className="hz-open-date hz-label">
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
        <p className="hz-open-welcome">
          We can't wait to see you in Charlotte! Join us for two evenings of celebration with our
          families and friends.
        </p>
        <p className="hz-hint hz-label" aria-hidden>
          <span className="when-wheel">Scroll</span>
          <span className="when-touch">Swipe</span>
          <svg viewBox="0 0 36 10">
            <path d="M1 5h34M30 1l5 4-5 4" />
          </svg>
        </p>
      </div>
    </section>
  );
}

/* ── The two evenings ───────────────────────────────────────────────────── */

function Evening({ event, head }: { event: WeddingEvent; head?: string }) {
  return (
    <>
      <article id={event.id} className="hz-leaf hz-leaf-wide">
        <Rise>
          {head && <p className="hz-label hz-chapter-head">{head}</p>}
          <p className="hz-label">
            {event.day} · {event.date}
          </p>
          <h3 className="hz-display">{event.name}</h3>
          <p className="hz-body mt-5">{event.description}</p>
          <p className="hz-fact mt-7">{event.time}</p>
        </Rise>
      </article>
      <div className="hz-leaf">
        <Rise>
          <p className="hz-label">Where</p>
          <p className="hz-fact mt-2">{event.venue}</p>
          <p className="hz-small mt-1">{event.address}</p>
          {event.parking && <p className="hz-small mt-2">{event.parking}</p>}
          <a href={event.mapsUrl ?? mapOf(event.mapsQuery)} {...outward} className="hz-label hz-link mt-4 inline-block">
            Get Directions
          </a>
        </Rise>
        <Rise className="mt-10" delay={0.08}>
          <p className="hz-label">Attire</p>
          <p className="hz-fact mt-2">{event.dressCode}</p>
          {event.dressNote && <p className="hz-small mt-2">{event.dressNote}</p>}
        </Rise>
      </div>
      <div className="hz-leaf">
        <Rise>
          <p className="hz-label">Schedule</p>
          <ol className="hz-times">
            {event.schedule.map((item) => (
              <li key={item.time}>
                <span className="hz-label">{item.time}</span>
                <span className="hz-fact">{item.what}</span>
              </li>
            ))}
          </ol>
        </Rise>
      </div>
    </>
  );
}

/** The photograph that stands after each evening. */
const AFTER = [shot("030"), shot("082")];

function Evenings() {
  return (
    <section id="evenings" data-chapter className="hz-chapter">
      <Spine>The Evenings</Spine>
      {events.map((event, i) => (
        <div key={event.id} className="hz-run">
          <Evening event={event} head={i === 0 ? "The Evenings" : undefined} />
          {AFTER[i] && <Tall photo={AFTER[i]} />}
        </div>
      ))}
    </section>
  );
}

/* ── RSVP ───────────────────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" data-chapter className="hz-chapter">
      <Spine>RSVP</Spine>
      {/* The one leaf that scrolls down within itself: the form is as long
          as the party is large. */}
      <div className="hz-leaf hz-leaf-rsvp">
        <div className="text-center">
          <p className="hz-label">Kindly reply</p>
          <h2 className="hz-display">RSVP</h2>
          <p className="hz-body mx-auto mt-5 max-w-[40ch]">
            We'd be honored to have you celebrate with us. Please respond for each guest in your
            party{rsvpDeadline ? ` by ${rsvpDeadline}` : ""}.
          </p>
        </div>
        {/* The shared RSVP form (components/RsvpForm.tsx): it takes this
            page's colours (new2.css re-points the theme's variables). */}
        <div className="mt-10 text-ink">
          <RsvpForm />
        </div>
      </div>
    </section>
  );
}

/* ── Our story: a year to a leaf ────────────────────────────────────────── */

function Story() {
  return (
    <section id="our-story" data-chapter className="hz-chapter">
      <Spine>Our Story</Spine>
      <div className="hz-leaf hz-leaf-title">
        <Rise>
          <p className="hz-label">Our story</p>
          <h2 className="hz-display">Twelve years</h2>
        </Rise>
      </div>
      {story.map((moment) => (
        <article key={moment.year} className="hz-year">
          <Rise>
            <div className="hz-year-photo">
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
            <p className="hz-year-figure">{moment.year}</p>
            <p className="hz-small mt-2">{moment.caption}</p>
          </Rise>
        </article>
      ))}
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`hz-q ${open ? "is-open" : ""}`}>
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="hz-fact">{question}</span>
          <span aria-hidden className="hz-q-mark" />
        </button>
      </h3>
      <div className="hz-q-panel">
        <div>
          <p className="hz-body">{answer}</p>
        </div>
      </div>
    </div>
  );
}

function Questions() {
  return (
    <section id="questions" data-chapter className="hz-chapter">
      <Spine>Questions</Spine>
      <div className="hz-leaf hz-leaf-wide">
        <Rise>
          <p className="hz-label">FAQ</p>
          <h2 className="hz-display">Questions</h2>
        </Rise>
        <Rise className="mt-8" delay={0.08}>
          {faqs.map((faq) => (
            <Question key={faq.question} {...faq} />
          ))}
        </Rise>
        <Rise as="p" className="hz-small mt-8" delay={0.14}>
          Still have a question? Reach out to us any time — we're happy to help.
        </Rise>
      </div>
    </section>
  );
}

/* ── Photographs: the last stretch of the ribbon ────────────────────────── */

function Photographs({ onOpen }: { onOpen: (index: number) => void }) {
  return (
    <section id="photographs" data-chapter className="hz-chapter">
      <Spine>Photographs</Spine>
      <div className="hz-leaf hz-leaf-title">
        <Rise>
          <p className="hz-label">Gallery</p>
          <h2 className="hz-display">Photographs</h2>
          <p className="hz-small mt-4">Choose any of them to see it whole.</p>
        </Rise>
      </div>
      <ul className="hz-wall">
        {SHOTS.map((photo, i) => (
          <li key={photo.src}>
            <button type="button" aria-label={`See whole: ${photo.alt}`} onClick={() => onOpen(i)}>
              <img
                src={photo.small}
                alt=""
                loading="lazy"
                decoding="async"
                style={photo.at ? { objectPosition: photo.at } : undefined}
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function New2Page() {
  const { ribbon, chapter, ends, step, go } = useRibbon();
  const [open, setOpen] = useState<number | null>(null);
  const move = useCallback(
    (by: number) =>
      setOpen((now) => (now === null ? now : (now + by + SHOTS.length) % SHOTS.length)),
    [],
  );
  const close = useCallback(() => setOpen(null), []);

  return (
    <div className="hz">
      <Nav chapter={chapter} go={go} />
      <main id="main" ref={ribbon} className="hz-ribbon" tabIndex={-1}>
        <Opening />
        <Evenings />
        <Rsvp />
        <Story />
        <Questions />
        <Photographs onOpen={setOpen} />
      </main>
      {/* Along the foot: the chapter you are in, how far along the ribbon,
          and the two arrows, for anyone without a wheel or a swipe. */}
      <footer className="hz-foot">
        <p className="hz-label" aria-live="polite">
          {CHAPTERS.find((each) => each.id === chapter)?.label ?? "Welcome"}
        </p>
        <div className="hz-along" aria-hidden>
          <i />
        </div>
        <div className="hz-arrows">
          <button type="button" aria-label="Back along the page" disabled={ends.start} onClick={() => step(-1)}>
            <svg aria-hidden viewBox="0 0 28 10">
              <path d="M27 5H1M6 1 1 5l5 4" />
            </svg>
          </button>
          <button type="button" aria-label="On along the page" disabled={ends.end} onClick={() => step(1)}>
            <svg aria-hidden viewBox="0 0 28 10">
              <path d="M1 5h26M22 1l5 4-5 4" />
            </svg>
          </button>
        </div>
      </footer>
      {open !== null && <Lightbox index={open} onMove={move} onClose={close} />}
    </div>
  );
}
