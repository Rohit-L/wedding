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
import { PenSvg, PenText, penTimeline } from "~/components/Pen";
import { RsvpForm } from "~/components/RsvpForm";
import { closingPen } from "~/data/closingPen";
import { heroPen } from "~/data/heroPen";
import { venmoQr } from "~/data/venmoQr";
import {
  couple,
  dressCodeNotes,
  dressCodeShopping,
  events,
  faqs,
  hotels,
  rsvpDeadline,
  story,
  venmoHandle,
  venues,
  wedding,
  type WeddingEvent,
} from "~/data/wedding";
import { weddingEntry } from "~/lib/calendar";
import { closingLine, type ClosingLine } from "~/lib/countdown";

/* The second new version of the site, whole (new2.css has the idea of it).
   Its photographs are of three things only: Lake Como from the air, Villa
   Pizzo, and Castello Durini (public/images/como; CREDITS.md there says
   where each came from). */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

type Photo = { src: string; alt: string };

/** Each day's photographs, the first of which also stands for the day among
 * the three at the top. The welcome evening, whose place is still to come,
 * has the lake itself. */
const DAY_PHOTOS: Record<string, Photo[]> = {
  Thursday: [{ src: `${COMO}/aerial-dusk-2.webp`, alt: "Lake Como from the air at dusk" }],
  Friday: [
    { src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo and its landing, from above the lake" },
    { src: `${COMO}/pizzo-facade.webp`, alt: "The front of Villa Pizzo across its lawn" },
    { src: `${COMO}/pizzo-lake.jpg`, alt: "Villa Pizzo seen from the water" },
    { src: `${COMO}/pizzo-11.jpg`, alt: "A corner of the villa, its balcony and shutters" },
    { src: `${COMO}/pizzo-garden.webp`, alt: "The gardens of Villa Pizzo, with the lake beyond" },
    { src: `${COMO}/pizzo-6.jpg`, alt: "Stone steps and a terrace in the gardens" },
    { src: `${COMO}/pizzo-5.jpg`, alt: "A path down to the water under the trees" },
    { src: `${COMO}/pizzo-8.jpg`, alt: "The lawn under an old tree, the lake behind" },
    { src: `${COMO}/pizzo-sign.webp`, alt: "The name Villa Pizzo cut into a stone at its gate" },
  ],
  Saturday: [
    { src: "/images/castello%20durini.webp", alt: "Castello Durini and its grounds, from the air" },
    { src: `${COMO}/durini-garden.jpg`, alt: "A fountain in the Italian garden of Castello Durini" },
  ],
};

type Day = {
  name: string;
  date: string;
  venue?: string;
  dressCode: string;
  events: WeddingEvent[];
};
const DAYS = events.reduce<Day[]>((days, event) => {
  const last = days[days.length - 1];
  if (last && last.name === event.day) last.events.push(event);
  else {
    days.push({
      name: event.day,
      date: event.date,
      venue: event.venue,
      dressCode: event.dressCode,
      events: [event],
    });
  }
  return days;
}, []);

/** Marks its element `n2-in` the first time it comes into view. */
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
        el.classList.add("n2-in");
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
      className: `n2-rise ${className}`,
      style: delay ? ({ "--d": `${delay}s` } as CSSProperties) : undefined,
    },
    children,
  );
}

/** Previous and Next for a row that scrolls sideways: each moves it on by
 * most of what is showing. */
function Arrows({ row }: { row: React.RefObject<HTMLDivElement | null> }) {
  const move = (direction: 1 | -1) => {
    const el = row.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <p className="n2-label flex gap-7">
      <button type="button" className="n2-link uppercase" onClick={() => move(-1)}>
        Previous
      </button>
      <button type="button" className="n2-link uppercase" onClick={() => move(1)}>
        Next
      </button>
    </p>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Nav({ showRegistry }: { showRegistry: boolean }) {
  const links = [
    { to: "#events", label: "The Weekend" },
    { to: "#logistics", label: "Travel" },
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
    <header className={`n2-nav ${away ? "is-away" : ""}`}>
      <Link to="#top" aria-label="Back to the top" className="n2-mark">
        S <span className="text-[0.8em]">&amp;</span> R
      </Link>
      <nav aria-label="Sections" className="n2-nav-links">
        {links.map((link) => (
          <Link key={link.to} to={link.to} className="n2-label">
            {link.label}
          </Link>
        ))}
      </nav>
      <Link to="#rsvp" className="n2-label n2-nav-rsvp">
        RSVP
      </Link>
    </header>
  );
}

/* ── The opening ────────────────────────────────────────────────────────── */

// The names are written in by the pen, as on the home page (Pen.tsx).
const NAMES_PEN = penTimeline(heroPen, { start: 900, msPerUnit: 0.65, pauseScale: 0.3 });
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
const PEN_FITS = heroPen.names === NAMES;

function Opening() {
  return (
    <section id="top" className="n2-open">
      <img src={`${COMO}/aerial-dusk-1.webp`} alt="" decoding="async" />
      <h1 aria-label={NAMES} className="n2-open-names">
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
          {PEN_FITS && <PenSvg id="n2-names-pen" pen={heroPen} timeline={NAMES_PEN} />}
        </span>
      </h1>
      <p className="n2-open-date n2-label flex flex-col items-center gap-1">
        <span>{wedding.dateLong}</span>
        <span>{wedding.city}</span>
      </p>
    </section>
  );
}

/* ── The weekend ────────────────────────────────────────────────────────── */

function Weekend() {
  return (
    <section id="events">
      <div className="n2-sec pb-[clamp(2.5rem,5vw,4rem)]">
        <div className="n2-wrap grid gap-x-16 gap-y-8 md:grid-cols-2 md:items-end">
          <Rise>
            <p className="n2-label">Events</p>
            <h2 className="n2-display mt-4">The weekend</h2>
          </Rise>
          <Rise as="p" className="n2-body max-w-[48ch]" delay={0.12}>
            Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding
            celebrations. Exact timing of events and details to come.
          </Rise>
        </div>
      </div>

      {/* The three days to choose from. */}
      <Rise className="n2-places px-[var(--pad)]">
        {DAYS.map((day) => {
          const photo = DAY_PHOTOS[day.name]?.[0];
          return (
            <Link key={day.name} to={`#${day.name.toLowerCase()}`} className="n2-place">
              {photo && <img src={photo.src} alt="" loading="lazy" decoding="async" />}
              <span className="n2-place-words block">
                <span className="n2-label block">{day.date}</span>
                <span className="n2-display mt-2 block text-[clamp(2rem,3.6vw,3.25rem)]">{day.name}</span>
                <span className="n2-body mt-1 block text-[0.9375rem] opacity-90">{day.venue}</span>
              </span>
            </Link>
          );
        })}
      </Rise>

      <div className="n2-sec pt-[clamp(2.5rem,5vw,4rem)]">
        <Rise as="p" className="n2-body n2-wrap max-w-[60ch] text-center">
          Each day has its own dress code. We kindly ask you to refrain from wearing white (or colors
          like white) and red to wedding events. When in doubt, dress to impress!
        </Rise>
      </div>

      {DAYS.map((day) => (
        <DaySection key={day.name} day={day} />
      ))}
    </section>
  );
}

function DaySection({ day }: { day: Day }) {
  const row = useRef<HTMLDivElement>(null);
  const photos = DAY_PHOTOS[day.name] ?? [];
  const venue = venues.find((v) => v.name === day.venue);
  const shopping = dressCodeShopping[day.dressCode];
  return (
    <article id={day.name.toLowerCase()} className="n2-day">
      <div className="n2-day-head">
        <Rise>
          <p className="n2-label">{day.date}</p>
          <h3 className="n2-display mt-3">{day.name}</h3>
        </Rise>
        {photos.length > 2 && <Arrows row={row} />}
      </div>

      {photos.length > 0 && (
        <div ref={row} className={`n2-run ${photos.length === 1 ? "is-one" : ""}`}>
          {photos.map((photo) => (
            <img key={photo.src} src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
          ))}
        </div>
      )}

      <div className="n2-day-grid">
        <div>
          <Rise>
            <p className="n2-label">Where</p>
            <p className="n2-title mt-2">{day.venue}</p>
            {venue && (
              <a href={mapOf(venue.mapsQuery)} {...outward} className="n2-label n2-link mt-4 inline-block">
                Get Directions
              </a>
            )}
          </Rise>
          <Rise className="mt-10" delay={0.1}>
            <p className="n2-label">Attire</p>
            <p className="n2-title mt-2">{day.dressCode}</p>
            {dressCodeNotes[day.dressCode] && (
              <p className="n2-body mt-4 max-w-[52ch]">{dressCodeNotes[day.dressCode]}</p>
            )}
            {shopping && (
              <div className="mt-5">
                <p className="n2-body max-w-[52ch]">{shopping.intro}</p>
                <div className="mt-5 flex flex-wrap gap-x-14 gap-y-6">
                  {shopping.groups.map((group) => (
                    <div key={group.heading}>
                      <p className="n2-label">{group.heading}</p>
                      <ul className="mt-3 space-y-2">
                        {group.links.map((link) => (
                          <li key={link.url}>
                            <a href={link.url} {...outward} className="n2-title n2-link text-xl">
                              {link.name}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Rise>
        </div>

        <ol className="n2-events">
          {day.events.map((event, i) => (
            <Rise as="li" key={event.id} delay={0.05 + i * 0.06}>
              <h4 className="n2-title">
                {event.name}
                {event.optional && <span className="n2-label ml-4 align-middle">Optional</span>}
              </h4>
              {event.description && <p className="n2-body mt-2 max-w-[54ch]">{event.description}</p>}
            </Rise>
          ))}
        </ol>
      </div>
    </article>
  );
}

/* ── Travel and stay ────────────────────────────────────────────────────── */

function Logistics() {
  return (
    <section id="logistics" className="n2-sec border-t border-[color:var(--line)]">
      <div className="n2-wrap">
        <Rise>
          <p className="n2-label">Logistics</p>
          <h2 className="n2-display mt-4">Getting there</h2>
        </Rise>

        <div className="mt-14 grid gap-x-16 gap-y-12 md:grid-cols-2">
          <Rise>
            <h3 className="n2-title">Travel</h3>
            <p className="n2-body mt-4 max-w-[46ch]">
              Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
              taking a taxi or train from Milan to Lake Como.
            </p>
          </Rise>
          <Rise delay={0.1}>
            <h3 className="n2-title">Stay</h3>
            <p className="n2-body mt-4 max-w-[46ch]">
              The wedding party and family will be staying at Hotel Como and The Padel Resort. We
              suggest booking accommodations in the vicinity of these hotels, as shuttle service
              will be provided back to them at the end of each wedding day. We've included some
              nearby hotels for your convenience.
            </p>
          </Rise>
        </div>

        <ul className="n2-rows mt-14">
          {hotels.map((hotel, i) => (
            <Rise as="li" key={hotel.name} delay={i * 0.06}>
              <div>
                <h4 className="n2-title">{hotel.name}</h4>
                <p className="mt-1 text-[0.9375rem] opacity-70">{hotel.address}</p>
              </div>
              <p className="n2-label flex gap-7">
                <a href={hotel.website} {...outward} className="n2-link">
                  Website
                </a>
                <a href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)} {...outward} className="n2-link">
                  Map
                </a>
              </p>
            </Rise>
          ))}
        </ul>

        <Rise as="h3" className="n2-title mt-20">
          Celebrate
        </Rise>
        <ul className="n2-rows mt-6">
          {venues.map((venue, i) => (
            <Rise as="li" key={venue.name} delay={i * 0.06}>
              <div>
                <p className="n2-label">{venue.day}</p>
                <h4 className="n2-title mt-1">{venue.name}</h4>
              </div>
              <p className="n2-label">
                <a href={mapOf(venue.mapsQuery)} {...outward} className="n2-link">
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
    <section id="rsvp" className="n2-sec n2-light">
      <div className="n2-wrap">
        <Rise className="text-center">
          <p className="n2-label">Kindly reply</p>
          <h2 className="n2-display mt-4">RSVP</h2>
          <p className="n2-body mx-auto mt-6 max-w-[44ch]">
            We'd be honored to have you celebrate with us. Please respond for each guest in your
            party by {rsvpDeadline}.
          </p>
        </Rise>
        {/* The home page's own form: it takes this panel's colours. */}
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
    <section id="registry" className="n2-sec">
      <div className="n2-wrap grid gap-x-16 gap-y-10 md:grid-cols-2">
        <Rise>
          <p className="n2-label">Registry</p>
          <h2 className="n2-display mt-4">
            Your presence
            <br />
            is the gift
          </h2>
        </Rise>
        <Rise delay={0.1}>
          <p className="n2-body max-w-[48ch]">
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
              <p className="n2-label">Venmo</p>
              <p className="n2-title mt-2">@{venmoHandle}</p>
              <a href={venmoUrl} {...outward} className="n2-label n2-link mt-4 inline-block">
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

function Story() {
  const row = useRef<HTMLDivElement>(null);
  return (
    <section id="our-story" className="border-t border-[color:var(--line)] py-[clamp(4.5rem,10vw,9rem)]">
      <div className="n2-day-head">
        <Rise>
          <p className="n2-label">Our Story</p>
          <h2 className="n2-display mt-4">Twelve years together</h2>
        </Rise>
        <Arrows row={row} />
      </div>
      <div ref={row} className="n2-years">
        {story.map((moment) => (
          <article key={moment.year}>
            <div className="n2-years-photo">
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
            <p className="n2-display mt-5 text-[2.5rem] [font-variant-numeric:lining-nums]">{moment.year}</p>
            <p className="mt-2 text-[0.9375rem] leading-[1.7] opacity-90">{moment.caption}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`n2-q ${open ? "is-open" : ""}`}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-baseline justify-between gap-8 py-5 text-left"
        >
          <span className="n2-title">{question}</span>
          <span aria-hidden className="n2-label shrink-0">
            {open ? "Close" : "Open"}
          </span>
        </button>
      </h3>
      <div className="n2-q-panel">
        <div>
          <p className="n2-body max-w-[60ch] pb-7">{answer}</p>
        </div>
      </div>
    </div>
  );
}

function Questions() {
  return (
    <section id="faq" className="n2-sec border-t border-[color:var(--line)]">
      <div className="n2-wrap grid gap-x-16 gap-y-10 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <Rise>
          <p className="n2-label">FAQ</p>
          <h2 className="n2-display mt-4">Questions</h2>
          <p className="n2-body mt-6 max-w-[34ch]">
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

const SIGN_OFF = "See you in Como";
const PEN = penTimeline(closingPen, { start: 300, msPerUnit: 0.75, pauseScale: 0.35 });

function Close() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  return (
    <section id="closing" className="n2-close" aria-label={SIGN_OFF}>
      <img src={`${COMO}/aerial-dusk-3.webp`} alt="" loading="lazy" decoding="async" />
      {/* Written in by the pen, as on the home page. */}
      <FadeIn className="reveal-pen relative">
        <p className="text-[clamp(2.5rem,10.5vw,5.5rem)]" aria-hidden>
          <PenText id="n2-closing-pen" pen={closingPen} timeline={PEN}>
            {SIGN_OFF}
          </PenText>
        </p>
      </FadeIn>
      <div className="relative mt-8 flex flex-col items-center gap-4">
        {line && <p className="n2-label">{line.text}</p>}
        {!line?.over && (
          <p className="n2-label">
            <AddToCalendar className="n2-link" />
          </p>
        )}
      </div>
    </section>
  );
}

/** The Villa Pizzo and Castello Durini photographs from Wikimedia Commons are
 * under a licence that asks for their makers to be named. */
function Credits() {
  const commons = "https://commons.wikimedia.org/wiki/";
  return (
    <footer className="n2-credits">
      Photographs of Villa Pizzo by Chiyako92, Riccardo Ortelli and Dstevanato, and of Castello
      Durini's garden by Carlopescini, from{" "}
      <a href={`${commons}File:Villa_Pizzo_04.jpg`} {...outward}>
        Wikimedia Commons
      </a>{" "}
      (CC BY-SA 4.0), resized. Lake Como from the air by neotronimz on Unsplash.
    </footer>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  return (
    <div className="n2">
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
      <Credits />
    </div>
  );
}
