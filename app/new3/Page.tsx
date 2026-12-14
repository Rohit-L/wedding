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

/* The third new version of the site, whole (new3.css has the idea of it).
   Its photographs are of three things only: Lake Como from the air, Villa
   Pizzo, and Castello Durini (public/images/como; CREDITS.md there says
   where each came from). */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

type Photo = { src: string; alt: string; at?: string };

/** The wall the page opens on: four columns (two on a phone), each with
 * where it starts and how fast it moves against the page (down is positive). */
const WALL: { start: string; pace: number; photos: (Photo & { ratio: string })[] }[] = [
  {
    start: "-9vh",
    pace: -0.14,
    photos: [
      { src: `${COMO}/aerial-day-1.webp`, alt: "Lake Como from the air on a clear day", ratio: "3 / 4" },
      { src: `${COMO}/pizzo-balcony.webp`, alt: "Statues along a balcony at Villa Pizzo", ratio: "4 / 5" },
      { src: "/images/castello%20durini.webp", alt: "Castello Durini from the air", ratio: "1 / 1" },
    ],
  },
  {
    start: "-30vh",
    pace: 0.12,
    photos: [
      { src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo from above the lake", ratio: "4 / 5" },
      { src: `${COMO}/aerial-mist.webp`, alt: "The lake from the air in morning haze", ratio: "1 / 1" },
      { src: `${COMO}/pizzo-roses.webp`, alt: "Roses in the gardens of Villa Pizzo, the lake beyond", ratio: "3 / 4" },
    ],
  },
  {
    start: "-4vh",
    pace: -0.22,
    photos: [
      { src: `${COMO}/pizzo-walk.webp`, alt: "A walk between the buildings of Villa Pizzo", ratio: "3 / 4" },
      { src: `${COMO}/aerial-day-2.webp`, alt: "Lake Como and its mountains from the air", ratio: "1 / 1" },
      { src: `${COMO}/pizzo-steps.jpg`, alt: "Garden steps beside the water at Villa Pizzo", ratio: "4 / 5" },
    ],
  },
  {
    start: "-22vh",
    pace: 0.07,
    photos: [
      { src: `${COMO}/aerial-day-4.webp`, alt: "The lake and a town on its shore, from the air", ratio: "1 / 1" },
      { src: `${COMO}/pizzo-houses.jpg`, alt: "The houses of Villa Pizzo among the trees", ratio: "3 / 4" },
      { src: `${COMO}/aerial-evening.webp`, alt: "The lake from the air in the evening", ratio: "4 / 5" },
    ],
  },
];

/** Each day's photograph, and any smaller ones of its place. The welcome
 * evening, whose place is still to come, has the lake itself. */
const DAY_PHOTOS: Record<string, { main: Photo; more?: Photo[] }> = {
  Thursday: { main: { src: `${COMO}/aerial-day-2.webp`, alt: "Lake Como and its mountains from the air" } },
  Friday: {
    main: { src: `${COMO}/pizzo-shore.webp`, alt: "Villa Pizzo at the edge of the lake" },
    more: [
      { src: `${COMO}/pizzo-balcony.webp`, alt: "Statues along a balcony at Villa Pizzo" },
      { src: `${COMO}/pizzo-roses.webp`, alt: "Roses in the gardens, the lake beyond" },
      { src: `${COMO}/pizzo-walk.webp`, alt: "A walk between the villa's buildings" },
      { src: `${COMO}/pizzo-steps.jpg`, alt: "Garden steps beside the water" },
      { src: `${COMO}/pizzo-tree.jpg`, alt: "A tree in flower on the lawn" },
      { src: `${COMO}/pizzo-houses.jpg`, alt: "The villa's houses among the trees" },
    ],
  },
  Saturday: {
    main: { src: "/images/castello%20durini.webp", alt: "Castello Durini and its grounds, from the air" },
    more: [{ src: `${COMO}/durini-garden.jpg`, alt: "A fountain in the Italian garden of Castello Durini" }],
  },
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
        <p className="n3-card-date n3-label flex flex-col items-center gap-1">
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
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
            Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding
            celebrations. Exact timing of events and details to come. Each day has its own dress
            code. We kindly ask you to refrain from wearing white (or colors like white) and red to
            wedding events. When in doubt, dress to impress!
          </Rise>
        </div>
      </div>

      {DAYS.map((day, i) => {
        const photos = DAY_PHOTOS[day.name];
        const venue = venues.find((v) => v.name === day.venue);
        const shopping = dressCodeShopping[day.dressCode];
        return (
          <article key={day.name} id={day.name.toLowerCase()} className={`n3-day ${i % 2 ? "is-flipped" : ""}`}>
            {photos && (
              <div className="n3-photo n3-day-photo">
                <img
                  src={photos.main.src}
                  alt={photos.main.alt}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: photos.main.at }}
                />
              </div>
            )}

            <div>
              <Rise>
                <p className="n3-label">{day.date}</p>
                <h3 className="n3-display mt-3">{day.name}</h3>
              </Rise>

              <Rise className="mt-9 grid gap-8 sm:grid-cols-2" delay={0.1}>
                <div>
                  <p className="n3-label">Where</p>
                  <p className="n3-title mt-2">{day.venue}</p>
                  {venue && (
                    <a href={mapOf(venue.mapsQuery)} {...outward} className="n3-label n3-link mt-4 inline-block">
                      Get Directions
                    </a>
                  )}
                </div>
                <div>
                  <p className="n3-label">Attire</p>
                  <p className="n3-title mt-2">{day.dressCode}</p>
                </div>
              </Rise>

              <Rise className="mt-7" delay={0.15}>
                {dressCodeNotes[day.dressCode] && (
                  <p className="n3-body max-w-[54ch]">{dressCodeNotes[day.dressCode]}</p>
                )}
                {shopping && (
                  <div className="mt-5">
                    <p className="n3-body max-w-[54ch]">{shopping.intro}</p>
                    <div className="mt-5 flex flex-wrap gap-x-14 gap-y-6">
                      {shopping.groups.map((group) => (
                        <div key={group.heading}>
                          <p className="n3-label">{group.heading}</p>
                          <ul className="mt-3 space-y-2">
                            {group.links.map((link) => (
                              <li key={link.url}>
                                <a href={link.url} {...outward} className="n3-title n3-link text-xl">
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

              <ol className="n3-events mt-10">
                {day.events.map((event, j) => (
                  <Rise as="li" key={event.id} delay={0.05 + j * 0.06}>
                    <h4 className="n3-title">
                      {event.name}
                      {event.optional && <span className="n3-label ml-4 align-middle">Optional</span>}
                    </h4>
                    {event.description && <p className="n3-body mt-2 max-w-[54ch]">{event.description}</p>}
                  </Rise>
                ))}
              </ol>

              {photos?.more && (
                <Rise className="n3-more">
                  {photos.more.map((photo) => (
                    <div key={photo.src} className="n3-photo">
                      <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
                    </div>
                  ))}
                </Rise>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}

/* ── Travel and stay ────────────────────────────────────────────────────── */

function Logistics() {
  return (
    <section id="logistics" className="n3-sec border-t border-[color:var(--line)]">
      <div className="n3-wrap">
        <Rise>
          <p className="n3-label">Logistics</p>
          <h2 className="n3-display mt-4">Getting there</h2>
        </Rise>

        <div className="mt-14 grid gap-x-16 gap-y-12 md:grid-cols-2">
          <Rise>
            <h3 className="n3-title">Travel</h3>
            <p className="n3-body mt-4 max-w-[46ch]">
              Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
              taking a taxi or train from Milan to Lake Como.
            </p>
          </Rise>
          <Rise delay={0.1}>
            <h3 className="n3-title">Stay</h3>
            <p className="n3-body mt-4 max-w-[46ch]">
              The wedding party and family will be staying at Hotel Como and The Padel Resort. We
              suggest booking accommodations in the vicinity of these hotels, as shuttle service
              will be provided back to them at the end of each wedding day. We've included some
              nearby hotels for your convenience.
            </p>
          </Rise>
        </div>

        <ul className="n3-rows mt-14">
          {hotels.map((hotel, i) => (
            <Rise as="li" key={hotel.name} delay={i * 0.06}>
              <div>
                <h4 className="n3-title">{hotel.name}</h4>
                <p className="mt-1 text-[0.9375rem] opacity-70">{hotel.address}</p>
              </div>
              <p className="n3-label flex gap-7">
                <a href={hotel.website} {...outward} className="n3-link">
                  Website
                </a>
                <a href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)} {...outward} className="n3-link">
                  Map
                </a>
              </p>
            </Rise>
          ))}
        </ul>

        <Rise as="h3" className="n3-title mt-20">
          Celebrate
        </Rise>
        <ul className="n3-rows mt-6">
          {venues.map((venue, i) => (
            <Rise as="li" key={venue.name} delay={i * 0.06}>
              <div>
                <p className="n3-label">{venue.day}</p>
                <h4 className="n3-title mt-1">{venue.name}</h4>
              </div>
              <p className="n3-label">
                <a href={mapOf(venue.mapsQuery)} {...outward} className="n3-link">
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

const SIGN_OFF = "See you in Como";
const PEN = penTimeline(closingPen, { start: 300, msPerUnit: 0.75, pauseScale: 0.35 });

function Close() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  return (
    <section id="closing" className="n3-close" aria-label={SIGN_OFF}>
      <img src={`${COMO}/aerial-day-1.webp`} alt="" loading="lazy" decoding="async" />
      {/* Written in by the pen, as on the home page. */}
      <FadeIn className="reveal-pen relative">
        <p className="text-[clamp(2.5rem,10.5vw,5.5rem)]" aria-hidden>
          <PenText id="n3-closing-pen" pen={closingPen} timeline={PEN}>
            {SIGN_OFF}
          </PenText>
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

/** The Wikimedia Commons photographs are under a licence that asks for their
 * makers to be named. */
function Credits() {
  return (
    <footer className="n3-credits">
      Villa Pizzo garden photographs by Chiyako92 and the Castello Durini fountain by Carlopescini,
      from{" "}
      <a href="https://commons.wikimedia.org/wiki/File:Villa_Pizzo_13.jpg" {...outward}>
        Wikimedia Commons
      </a>{" "}
      (CC BY-SA 4.0), resized. Other photographs of the lake and Villa Pizzo from Unsplash.
    </footer>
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
      <Credits />
    </div>
  );
}
