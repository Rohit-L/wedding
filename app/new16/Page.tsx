import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { AddToCalendar } from "~/components/AddToCalendar";
import { useReveal } from "~/components/FadeIn";
import { Roll } from "~/components/Roll";
import { RsvpForm } from "~/components/RsvpForm";
import { openingPhotoLayers } from "~/data/openingPhotoPreview";
import { venmoQr } from "~/data/venmoQr";
import {
  couple,
  dressCodeNotes,
  dressCodeShopping,
  events,
  faqs,
  heroImage,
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

/* The sixteenth new version of the site, whole (new16.css has the idea of
   it): the site as one ruled grid of tiles. Every tile holds one thing: a
   photograph, the date, the month with its three days marked, how many days
   are left, one event, what to wear, one hotel, one year, one question and
   its answer. Nothing is folded away; a guest sees everything by looking.
   On a phone the grid is two tiles wide. The home page's burgundy and
   cream, and its type. */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/* ── A tile ─────────────────────────────────────────────────────────────── */

/**
 * One tile. `d`, `t` and `p` are how many columns it takes on a desk (of
 * twelve), a tablet (of six) and a phone (of two). It rises into place the
 * first time it is seen, a moment after the tile before it in its row
 * (`wait` is its place in the row).
 */
function Tile({
  id,
  d = 3,
  t = 3,
  p = 2,
  wait = 0,
  className = "",
  children,
}: {
  id?: string;
  d?: number;
  t?: number;
  p?: number;
  wait?: number;
  className?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  return (
    <div
      ref={ref}
      id={id}
      className={`reveal n16-t ${className}`}
      style={
        { "--d": d, "--t": t, "--p": p, transitionDelay: wait ? `${wait * 70}ms` : undefined } as CSSProperties
      }
    >
      {children}
    </div>
  );
}

/** A tile that is a photograph, edge to edge. */
function PhotoTile({
  src,
  alt,
  at,
  ...rest
}: {
  src: string;
  alt: string;
  at?: string;
  d?: number;
  t?: number;
  p?: number;
  wait?: number;
  className?: string;
}) {
  return (
    <Tile {...rest} className={`n16-photo ${rest.className ?? ""}`}>
      <img src={src} alt={alt} loading="lazy" decoding="async" style={{ objectPosition: at }} />
    </Tile>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  return (
    <header className="n16-bar">
      <a href="#top" className="n16-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n16-bar-links">
        <a href="#thursday" className="n16-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n16-bar-far">
          Stay
        </a>
        <a href="#story" className="n16-bar-far">
          Our story
        </a>
        <a href="#questions" className="n16-bar-far">
          Questions
        </a>
        <a href="#rsvp">RSVP</a>
      </nav>
    </header>
  );
}

/* ── The first screen ───────────────────────────────────────────────────── */

/** September 2027 begins on a Wednesday. */
const MONTH = { name: "September 2027", days: 30, blanks: 3 };
const WEEK = ["S", "M", "T", "W", "T", "F", "S"];

function Month() {
  return (
    <div className="n16-month" role="img" aria-label="September 2027: Thursday the 16th, Friday the 17th and Saturday the 18th are marked">
      {WEEK.map((letter, i) => (
        <span key={`w${i}`} aria-hidden className="n16-month-week">
          {letter}
        </span>
      ))}
      {Array.from({ length: MONTH.blanks }, (_, i) => (
        <span key={`b${i}`} aria-hidden />
      ))}
      {Array.from({ length: MONTH.days }, (_, i) => {
        const date = i + 1;
        const mark = date === 17 || date === 18 ? "is-day" : date === 16 ? "is-eve" : "";
        return (
          <span key={date} aria-hidden className={mark}>
            {date}
          </span>
        );
      })}
    </div>
  );
}

function First() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  const rest = line ? line.text.replace(/^\d+\s*/, "") : "";
  return (
    <section id="top" className="n16-grid n16-first" aria-label={couple.combined}>
      <Tile className="n16-photo n16-first-photo">
        {/* Held where the home page holds it, over its small blurred copy
            until it has arrived. */}
        <div
          role="img"
          aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
          className="n16-first-img"
          style={{ backgroundImage: openingPhotoLayers(heroImage) }}
        />
      </Tile>
      <Tile className="n16-red n16-first-names" wait={1}>
        <p className="n16-label">We’re getting married</p>
        <div>
          <h1 className="n16-names">
            {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
          </h1>
          <p className="n16-title mt-4">{wedding.dateLong}</p>
          <p className="n16-title">{wedding.city}</p>
        </div>
      </Tile>
      <Tile className="n16-first-month" wait={2}>
        <p className="n16-label">{MONTH.name}</p>
        <Month />
        {!line?.over && (
          <p>
            <AddToCalendar className="n16-label n16-link" />
          </p>
        )}
      </Tile>
      <Tile className="n16-first-count" wait={3}>
        <p className="n16-label">Countdown</p>
        <p>
          {days ? (
            <>
              <span className="n16-figure">
                <Roll value={days} />
              </span>
              <span className="n16-label n16-block">{rest}</span>
            </>
          ) : (
            <span className="n16-title">{line?.text ?? " "}</span>
          )}
        </p>
      </Tile>
      <Tile className="n16-first-rsvp" wait={4}>
        <p className="n16-label">Reply by {rsvpDeadline}</p>
        <a href="#rsvp" className="n16-go">
          <span className="n16-word">RSVP</span>
          <span aria-hidden className="n16-arrow">
            →
          </span>
        </a>
      </Tile>
    </section>
  );
}

/* ── The days ───────────────────────────────────────────────────────────── */

type Day = {
  day: string;
  date: string;
  place: string;
  photo: { src: string; alt: string; at?: string };
};

const DAYS: Day[] = [
  {
    day: "Thursday",
    date: "September 16",
    place: "Venue to be announced",
    photo: {
      src: `${COMO}/evening-lake.jpg`,
      alt: "The sun going down behind the mountains of Lake Como",
      at: "50% 32%",
    },
  },
  {
    day: "Friday",
    date: "September 17",
    place: "Villa Pizzo",
    photo: { src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo from above the lake", at: "58% 55%" },
  },
  {
    day: "Saturday",
    date: "September 18",
    place: "Castello Durini",
    photo: {
      src: "/images/castello%20durini.webp",
      alt: "Castello Durini and its grounds, from the air",
      at: "62% 60%",
    },
  },
];

const programmeOf = (day: string): WeddingEvent[] => events.filter((event) => event.day === day);

function EventTile({
  event,
  d,
  wait,
  place,
}: {
  event: WeddingEvent;
  d: number;
  wait: number;
  /** Where it comes in its day, "2 / 4" say. */
  place?: string;
}) {
  return (
    <Tile d={d} t={3} wait={wait}>
      <p className="n16-label">{event.optional ? "Optional" : (place ?? event.day)}</p>
      <div>
        <h3 className="n16-title">{event.name}</h3>
        {event.description && <p className="n16-body mt-2">{event.description}</p>}
      </div>
    </Tile>
  );
}

/** One day: its name, the place in a photograph, what to wear, and a tile
 *  for each thing that happens. */
function DayGrid({ day }: { day: Day }) {
  const programme = programmeOf(day.day);
  const one = programme.length === 1;
  const code = programme[0]?.dressCode ?? "";
  const shop = dressCodeShopping[code];
  const venue = venues.find((v) => v.day === day.day);
  return (
    <section className="n16-grid" aria-label={day.day}>
      <Tile id={day.day.toLowerCase()} className="n16-red n16-head">
        <p className="n16-label">{day.date}, 2027</p>
        <div>
          <h2 className="n16-word">{day.day}</h2>
          <p className="n16-title mt-3">{day.place}</p>
          {venue && (
            <p className="mt-3">
              <a href={mapOf(venue.mapsQuery)} {...outward} className="n16-label n16-link">
                Get directions
              </a>
            </p>
          )}
        </div>
      </Tile>
      <PhotoTile {...day.photo} d={one ? 3 : 5} t={3} wait={1} />
      {one && <EventTile event={programme[0]} d={3} wait={2} />}
      <Tile d={one ? 3 : 4} t={one ? 3 : 6} wait={one ? 3 : 2} className="n16-wear">
        <p className="n16-label">What to wear</p>
        <div>
          <h3 className="n16-title">{code}</h3>
          <p className="n16-body mt-2">{dressCodeNotes[code]}</p>
          {shop?.groups.map((group) => (
            <p key={group.heading} className="n16-body mt-3">
              <span className="n16-label n16-block">Where to {group.heading.toLowerCase()}</span>
              {group.links.map((link, i) => (
                <span key={link.name}>
                  {i > 0 && ", "}
                  <a href={link.url} {...outward} className="n16-plain-link">
                    {link.name}
                  </a>
                </span>
              ))}
            </p>
          ))}
        </div>
      </Tile>
      {!one &&
        programme.map((event, i) => (
          <EventTile
            key={event.id}
            event={event}
            d={12 / programme.length}
            wait={i}
            place={`${i + 1} / ${programme.length}`}
          />
        ))}
    </section>
  );
}

/* ── Getting there, and staying ─────────────────────────────────────────── */

function Stay() {
  return (
    <section className="n16-grid" aria-label="Travel and stay">
      <Tile id="stay" t={6} className="n16-red n16-head">
        <p className="n16-label">Logistics</p>
        <h2 className="n16-word">Travel &amp; stay</h2>
      </Tile>
      <Tile d={4} wait={1}>
        <p className="n16-label">Getting there</p>
        <p className="n16-lead">
          Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
          taking a taxi from Milan to Lake Como.
        </p>
      </Tile>
      <Tile d={5} wait={2}>
        <p className="n16-label">Staying</p>
        <p className="n16-body">
          The wedding party and family will be staying at Hotel Como and The Padel Resort. We
          suggest booking accommodations in the vicinity of these hotels, as shuttle service will
          be provided back to them at the end of each wedding day. We’ve included some nearby
          hotels for your convenience.
        </p>
      </Tile>
      {hotels.map((hotel, i) => (
        <Tile key={hotel.name} p={1} wait={i}>
          <p className="n16-label">Hotel</p>
          <div>
            <h3 className="n16-title">{hotel.name}</h3>
            <p className="n16-body mt-1">{hotel.address}</p>
            <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              <a href={hotel.website} {...outward} className="n16-label n16-link">
                Website
              </a>
              <a
                href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                {...outward}
                className="n16-label n16-link"
              >
                Map
              </a>
            </p>
          </div>
        </Tile>
      ))}
    </section>
  );
}

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section className="n16-grid" aria-label="RSVP">
      <Tile id="rsvp" t={6} className="n16-red n16-head n16-top">
        <p className="n16-label">Reply by {rsvpDeadline}</p>
        <div>
          <h2 className="n16-word">RSVP</h2>
          <p className="n16-body mt-3">
            We’d be honored to have you celebrate with us. Please respond for each guest in your
            party.
          </p>
        </div>
      </Tile>
      <Tile d={9} t={6} wait={1} className="n16-form">
        {/* The home page's own form, in the home page's own colours. */}
        <div className="text-ink">
          <RsvpForm />
        </div>
      </Tile>
    </section>
  );
}

const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

function Registry() {
  const venmoUrl = `https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`;
  // The scan code is drawn ahead of time for one exact link (venmoQr.ts).
  const showCode = venmoQr.url === venmoUrl;
  return (
    <section className="n16-grid" aria-label="Gifts">
      <Tile id="registry" t={6} className="n16-red n16-head">
        <p className="n16-label">Honeymoon fund</p>
        <h2 className="n16-word">Gifts</h2>
      </Tile>
      <Tile d={5} wait={1}>
        <p className="n16-label">Registry</p>
        <p className="n16-lead">
          We don’t have a registry, as celebrating with our family and closest friends is the
          greatest gift we could ask for. Should you wish to give something, we’d be grateful for a
          contribution to our honeymoon fund.
        </p>
      </Tile>
      <Tile d={4} wait={2}>
        <p className="n16-label">Venmo</p>
        <div className="flex flex-wrap items-end gap-6">
          {showCode && (
            <svg
              viewBox={`0 0 ${venmoQr.size} ${venmoQr.size}`}
              role="img"
              aria-label="Scan code that opens Venmo on your phone"
              shapeRendering="crispEdges"
              className="hidden h-28 w-28 [@media(hover:hover)_and_(pointer:fine)]:block"
            >
              <path d={venmoQr.path} fill="currentColor" />
            </svg>
          )}
          <div>
            <p className="n16-title">@{venmoHandle}</p>
            <p className="mt-3">
              <a href={venmoUrl} {...outward} className="n16-label n16-link">
                Open Venmo
              </a>
            </p>
          </div>
        </div>
      </Tile>
    </section>
  );
}

/* ── The years ──────────────────────────────────────────────────────────── */

function Story() {
  return (
    <section className="n16-grid" aria-label="Our story">
      <Tile id="story" className="n16-red n16-head">
        <p className="n16-label">
          {story[0]?.year}–{story[story.length - 1]?.year}
        </p>
        <h2 className="n16-word">Our story</h2>
      </Tile>
      {story.map((moment, i) => (
        <Tile key={moment.year} wait={(i + 1) % 4} className="n16-year">
          {moment.photo && (
            <img
              src={moment.photo}
              alt={`Sophia and Rohit in ${moment.year}`}
              loading="lazy"
              decoding="async"
              style={{ objectPosition: moment.focus }}
            />
          )}
          <div>
            <h3 className="n16-title">{moment.year}</h3>
            <p className="n16-body mt-2">{moment.caption}</p>
          </div>
        </Tile>
      ))}
      <PhotoTile
        src="/images/engagement/082.webp"
        alt="Sophia and Rohit in Central Park"
        at="50% 24%"
        d={6}
        t={6}
        wait={2}
        className="n16-wide"
      />
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Questions() {
  return (
    <section
      className={`n16-grid n16-asks ${faqs.length % 2 ? "is-odd" : ""}`}
      aria-label="Questions"
    >
      {/* As wide as it takes for the questions after it to fill their rows. */}
      <Tile id="questions" d={12 - ((faqs.length * 3) % 12)} t={6} className="n16-red n16-head">
        <p className="n16-label">FAQ</p>
        <h2 className="n16-word">Questions</h2>
      </Tile>
      {faqs.map((faq, i) => (
        <Tile key={faq.question} wait={(i + 1) % 4} className="n16-ask">
          <h3 className="n16-title">{faq.question}</h3>
          <p className="n16-body">{faq.answer}</p>
        </Tile>
      ))}
    </section>
  );
}

/* ── The close ──────────────────────────────────────────────────────────── */

function Close() {
  return (
    <section id="closing" className="n16-grid" aria-label="See you in Como">
      <PhotoTile
        src={`${COMO}/sail.webp`}
        alt="A sailing boat alone on Lake Como, mountains behind it"
        at="32% 55%"
        d={8}
        t={6}
        className="n16-last-photo"
      />
      <Tile d={4} t={6} wait={1} className="n16-red n16-head">
        <p className="n16-label">{wedding.dateLong}</p>
        <div>
          <p className="n16-word">See you in Como</p>
          <p className="n16-title mt-3">{wedding.city}</p>
        </div>
      </Tile>
    </section>
  );
}

/** The lake photographs are free to use; the page says where they are from. */
function Credits() {
  return <footer className="n16-credits">Photographs of the lake from Unsplash.</footer>;
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  return (
    <div className="n16">
      <Bar />
      <main id="main" className="n16-all">
        <First />
        {DAYS.map((day) => (
          <DayGrid key={day.day} day={day} />
        ))}
        <Stay />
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
