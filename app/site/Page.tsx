import {
  createElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link } from "react-router";

import { AddToCalendar } from "~/components/AddToCalendar";
import { FadeIn } from "~/components/FadeIn";
import { PenSvg, penTimeline } from "~/components/Pen";
import { RsvpForm } from "~/components/RsvpForm";
import { heroPen } from "~/data/heroPen";
import { venmoQr } from "~/data/venmoQr";
import {
  couple,
  eventNotes,
  events,
  faqs,
  invitation,
  rsvpDeadline,
  story,
  venmoHandle,
  wedding,
} from "~/data/wedding";
import { weddingEntry } from "~/lib/calendar";
import { closingLine, type ClosingLine } from "~/lib/countdown";

/* The site, whole (site.css has the idea of it).
   Its photographs are the couple's own, from their engagement
   (public/images/engagement). */

const PHOTOS = "/images/engagement";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
/** "April 30, 2027" as "April 30". */
const withoutYear = (date: string) => date.replace(/,\s*\d{4}$/, "");

type Photo = { src: string; at?: string };

/** The wall the page opens on: four columns (two on a phone), each with
 * where it starts and how fast it moves against the page (down is positive).
 * The photographs are there to be looked past, so they carry no descriptions. */
const WALL: { start: string; pace: number; photos: (Photo & { ratio: string })[] }[] = [
  {
    start: "-9vh",
    pace: -0.14,
    photos: [
      { src: `${PHOTOS}/014.webp`, ratio: "3 / 4" },
      { src: `${PHOTOS}/061.webp`, ratio: "4 / 5" },
      { src: `${PHOTOS}/103.webp`, ratio: "3 / 4" },
      { src: `${PHOTOS}/069.webp`, ratio: "3 / 4" },
    ],
  },
  {
    start: "-30vh",
    pace: 0.12,
    photos: [
      { src: `${PHOTOS}/030.webp`, ratio: "4 / 5" },
      { src: `${PHOTOS}/066.webp`, ratio: "3 / 4" },
      { src: `${PHOTOS}/110.webp`, ratio: "4 / 5" },
      { src: `${PHOTOS}/117.webp`, ratio: "3 / 4" },
    ],
  },
  {
    start: "-4vh",
    pace: -0.22,
    photos: [
      { src: `${PHOTOS}/020.webp`, ratio: "3 / 4" },
      { src: `${PHOTOS}/082.webp`, ratio: "4 / 5" },
      { src: `${PHOTOS}/121.webp`, ratio: "3 / 4" },
      { src: `${PHOTOS}/062.webp`, ratio: "3 / 4" },
    ],
  },
  {
    start: "-22vh",
    pace: 0.07,
    photos: [
      { src: `${PHOTOS}/073.webp`, ratio: "4 / 5" },
      { src: `${PHOTOS}/055.webp`, ratio: "3 / 4" },
      { src: `${PHOTOS}/126.webp`, ratio: "4 / 5" },
      { src: `${PHOTOS}/105.webp`, ratio: "3 / 4" },
    ],
  },
];

/** The photograph beside each evening, by the event's id. */
const EVENT_PHOTOS: Record<string, Photo> = {
  friday: { src: `${PHOTOS}/077.webp`, at: "50% 30%" },
  saturday: { src: `${PHOTOS}/136.webp`, at: "50% 35%" },
};

/** Marks its element `n3-in` the first time it comes into view. */
function Rise({
  as = "div",
  className = "",
  delay,
  children,
}: {
  as?: string;
  className?: string;
  delay?: number;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add("n3-in");
        observer.disconnect();
      },
      { threshold: 0.08, rootMargin: "0px 0px -5% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return createElement(
    as,
    {
      ref,
      className: `n3-rise ${className}`,
      style: delay ? ({ "--d": `${delay}s` } as CSSProperties) : undefined,
    },
    children,
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Nav({ showRegistry }: { showRegistry: boolean }) {
  const links = [
    { to: "#events", label: "The Weekend" },
    { to: "#logistics", label: "Getting There" },
    ...(showRegistry ? [{ to: "#registry", label: "Registry" }] : []),
    { to: "#our-story", label: "Our Story" },
    { to: "#faq", label: "Questions" },
  ];
  // Away on the way down the page, back on the way up, always there at the top.
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 80) setAway(false);
      else if (y - last > 8) setAway(true);
      else if (last - y > 8) setAway(false);
      else return;
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className={`n3-nav ${away ? "is-away" : ""}`}>
      <Link to="#top" aria-label="Back to the top" className="n3-mark">
        S <span className="text-[0.8em]">&amp;</span> R
      </Link>
      <nav aria-label="Sections" className="n3-nav-links">
        {links.map((link) => (
          <Link key={link.to} to={link.to} className="n3-label">
            {link.label}
          </Link>
        ))}
      </nav>
      <Link to="#rsvp" className="n3-label n3-nav-rsvp">
        RSVP
      </Link>
    </header>
  );
}

/* ── The opening ────────────────────────────────────────────────────────── */

// The names are written in by the pen, as on the home page (Pen.tsx).
const NAMES_PEN = penTimeline(heroPen, { start: 700, msPerUnit: 0.65, pauseScale: 0.3 });
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
const PEN_FITS = heroPen.names === NAMES;

function Opening() {
  const wall = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wall.current;
    if (!el) return;
    // How far the page has moved, for as long as the wall is on screen.
    const update = () => {
      el.style.setProperty("--y", `${Math.min(window.scrollY, window.innerHeight * 1.2)}px`);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <section id="top" className="n3-open">
      <div ref={wall} aria-hidden className="n3-wall">
        {WALL.map((column, i) => (
          <div
            key={i}
            className="n3-col"
            style={{ "--start": column.start, "--pace": column.pace } as CSSProperties}
          >
            {column.photos.map((photo) => (
              <img
                key={photo.src}
                src={photo.src}
                alt=""
                decoding="async"
                style={{ aspectRatio: photo.ratio }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="n3-card">
        <p className="n3-card-words n3-label">{invitation.before}</p>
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
        <div className="n3-card-date">
          <p className="n3-label flex flex-col items-center gap-1">
            {invitation.after.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
          <p className="n3-label mt-5 flex flex-col items-center gap-1">
            <span>{wedding.dateLong}</span>
            <span>{wedding.city}</span>
          </p>
          <p className="n3-label mt-5">{invitation.hosts}</p>
        </div>
      </div>
    </section>
  );
}

/* ── The weekend ────────────────────────────────────────────────────────── */

function Weekend() {
  return (
    <section id="events">
      <div className="n3-sec pb-0">
        <div className="n3-wrap grid gap-x-16 gap-y-8 md:grid-cols-2 md:items-end">
          <Rise>
            <p className="n3-label">Events</p>
            <h2 className="n3-display mt-4">The weekend</h2>
          </Rise>
          <Rise as="p" className="n3-body max-w-[50ch]" delay={0.12}>
            Two evenings of celebration in Charlotte. {eventNotes.join(" ")}
          </Rise>
        </div>
      </div>

      {events.map((event, i) => {
        const photo = EVENT_PHOTOS[event.id];
        return (
          <article key={event.id} id={event.id} className={`n3-day ${i % 2 ? "is-flipped" : ""}`}>
            {photo && (
              <div className="n3-photo n3-day-photo">
                <img
                  src={photo.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: photo.at }}
                />
              </div>
            )}

            <div>
              <Rise>
                <p className="n3-label">
                  {event.day}, {event.date}
                </p>
                <h3 className="n3-event mt-3">{event.name}</h3>
                <p className="n3-body mt-6 max-w-[54ch]">{event.description}</p>
              </Rise>

              <Rise className="mt-9 grid gap-8 sm:grid-cols-2" delay={0.1}>
                <div className="sm:col-span-2">
                  <p className="n3-label">Where</p>
                  <p className="n3-title mt-2">{event.venue}</p>
                  <p className="mt-1 text-[0.9375rem] opacity-70">{event.address}</p>
                  <a href={mapOf(event.mapsQuery)} {...outward} className="n3-label n3-link mt-4 inline-block">
                    Get Directions
                  </a>
                </div>
                <div>
                  <p className="n3-label">When</p>
                  <p className="n3-title mt-2">{event.time}</p>
                </div>
                <div>
                  <p className="n3-label">Attire</p>
                  <p className="n3-title mt-2">{event.dressCode}</p>
                  {event.dressNote && (
                    <p className="mt-1 text-[0.9375rem] opacity-70">{event.dressNote}</p>
                  )}
                </div>
              </Rise>

              <ol className="n3-events mt-10">
                {event.schedule.map((item, j) => (
                  <Rise as="li" key={item.time} delay={0.05 + j * 0.06}>
                    <p className="n3-label">{item.time}</p>
                    <h4 className="n3-title mt-1">{item.what}</h4>
                  </Rise>
                ))}
              </ol>
            </div>
          </article>
        );
      })}
    </section>
  );
}

/* ── Getting there ──────────────────────────────────────────────────────── */

function Logistics() {
  return (
    <section id="logistics" className="n3-sec border-t border-[color:var(--line)]">
      <div className="n3-wrap">
        <Rise>
          <p className="n3-label">Logistics</p>
          <h2 className="n3-display mt-4">Getting there</h2>
        </Rise>

        <ul className="n3-rows mt-14">
          {events.map((event, i) => (
            <Rise as="li" key={event.id} delay={i * 0.06}>
              <div>
                <p className="n3-label">
                  {event.day}, {withoutYear(event.date)} · {event.time}
                </p>
                <h3 className="n3-title mt-1">{event.venue}</h3>
                <p className="mt-1 text-[0.9375rem] opacity-70">{event.address}</p>
                {event.parking && (
                  <p className="mt-3 max-w-[52ch] text-[0.9375rem] leading-[1.65]">
                    <span className="n3-label mr-3">Parking</span>
                    {event.parking}
                  </p>
                )}
              </div>
              <p className="n3-label">
                <a href={mapOf(event.mapsQuery)} {...outward} className="n3-link">
                  Get Directions
                </a>
              </p>
            </Rise>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="n3-sec n3-pale">
      <div className="n3-wrap">
        <Rise className="text-center">
          <p className="n3-label">Kindly reply</p>
          <h2 className="n3-display mt-4">RSVP</h2>
          <p className="n3-body mx-auto mt-6 max-w-[44ch]">
            We'd be honored to have you celebrate with us. Please respond for each guest in your
            party{rsvpDeadline ? ` by ${rsvpDeadline}` : ""}.
          </p>
        </Rise>
        {/* The shared RSVP form (components/RsvpForm.tsx): it takes this panel's
            colours. */}
        <div className="mt-12 text-ink">
          <RsvpForm />
        </div>
      </div>
    </section>
  );
}

const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

function Registry() {
  const venmoUrl = `https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`;
  // The scan code is drawn ahead of time for one exact link (venmoQr.ts).
  const showCode = venmoQr.url === venmoUrl;
  return (
    <section id="registry" className="n3-sec">
      <div className="n3-wrap grid gap-x-16 gap-y-10 md:grid-cols-2">
        <Rise>
          <p className="n3-label">Registry</p>
          <h2 className="n3-display mt-4">
            Your presence
            <br />
            is the gift
          </h2>
        </Rise>
        <Rise delay={0.1}>
          <p className="n3-body max-w-[48ch]">
            We don't have a registry, as celebrating with our family and closest friends is the
            greatest gift we could ask for. Should you wish to give something, we'd be grateful for
            a contribution to our honeymoon fund.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-8">
            {showCode && (
              <svg
                viewBox={`0 0 ${venmoQr.size} ${venmoQr.size}`}
                role="img"
                aria-label="Scan code that opens Venmo on your phone"
                shapeRendering="crispEdges"
                className="hidden h-32 w-32 [@media(hover:hover)_and_(pointer:fine)]:block"
              >
                <path d={venmoQr.path} fill="currentColor" />
              </svg>
            )}
            <div>
              <p className="n3-label">Venmo</p>
              <p className="n3-title mt-2">@{venmoHandle}</p>
              <a href={venmoUrl} {...outward} className="n3-label n3-link mt-4 inline-block">
                Open Venmo
              </a>
            </div>
          </div>
        </Rise>
      </div>
    </section>
  );
}

/* ── Our story ──────────────────────────────────────────────────────────── */

/** The prints are cut to three shapes in turn, so the rows aren't a grid of
 * identical boxes. */
const SHAPES = ["4 / 5", "1 / 1", "3 / 4"];

function Story() {
  return (
    <section id="our-story" className="n3-sec border-t border-[color:var(--line)]">
      <div className="n3-wrap">
        <Rise>
          <p className="n3-label">Our Story</p>
          <h2 className="n3-display mt-4">Twelve years together</h2>
        </Rise>
        <div className="n3-years">
          {story.map((moment, i) => (
            <article key={moment.year}>
              <div className="n3-photo" style={{ aspectRatio: SHAPES[i % SHAPES.length] }}>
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
              <p className="n3-title mt-3 [font-variant-numeric:lining-nums]">{moment.year}</p>
              <p className="mt-1 text-[0.9375rem] leading-[1.65] opacity-85">{moment.caption}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`n3-q ${open ? "is-open" : ""}`}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-baseline justify-between gap-8 py-5 text-left"
        >
          <span className="n3-title">{question}</span>
          <span aria-hidden className="n3-label shrink-0">
            {open ? "Close" : "Open"}
          </span>
        </button>
      </h3>
      <div className="n3-q-panel">
        <div>
          <p className="n3-body max-w-[60ch] pb-7">{answer}</p>
        </div>
      </div>
    </div>
  );
}

function Questions() {
  return (
    <section id="faq" className="n3-sec border-t border-[color:var(--line)]">
      <div className="n3-wrap grid gap-x-16 gap-y-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <Rise>
          <p className="n3-label">FAQ</p>
          <h2 className="n3-display mt-4">Questions</h2>
          <p className="n3-body mt-6 max-w-[34ch]">
            Still have a question? Reach out to us any time — we're happy to help.
          </p>
        </Rise>
        <div>
          {faqs.map((faq) => (
            <Question key={faq.question} {...faq} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── The close ──────────────────────────────────────────────────────────── */

const SIGN_OFF = "See you in Charlotte";

function Close() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  return (
    <section id="closing" className="n3-close" aria-label={SIGN_OFF}>
      {/* A tall photograph on a phone, a wide one elsewhere, so the two of
          them are in the picture either way. */}
      <picture>
        <source media="(max-width: 767px)" srcSet={`${PHOTOS}/073.webp`} />
        <img src={`${PHOTOS}/114.webp`} alt="" loading="lazy" decoding="async" />
      </picture>
      <FadeIn className="relative">
        <p className="font-heroInitial text-[clamp(2.5rem,10.5vw,5.5rem)] leading-[1.2]" aria-hidden>
          {SIGN_OFF}
        </p>
      </FadeIn>
      <div className="relative mt-8 flex flex-col items-center gap-4">
        {line && <p className="n3-label">{line.text}</p>}
        {!line?.over && (
          <p className="n3-label">
            <AddToCalendar className="n3-link" />
          </p>
        )}
      </div>
    </section>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  return (
    <div className="n3">
      <Nav showRegistry={showRegistry} />
      <main id="main">
        <Opening />
        <Weekend />
        <Logistics />
        <Rsvp />
        {showRegistry && <Registry />}
        <Story />
        <Questions />
        <Close />
      </main>
    </div>
  );
}
