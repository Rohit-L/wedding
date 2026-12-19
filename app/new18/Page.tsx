import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";

import { AddToCalendar } from "~/components/AddToCalendar";
import { FadeIn } from "~/components/FadeIn";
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

/* The eighteenth new version of the site, whole (new18.css has the idea of
   it): the site in the order things happen. One line runs down the page.
   It begins in 2014, passes through every year of our story, reaches 2027,
   then the day to reply by, and then the three days, each hung on the line
   by its date. The wedding is the next entry in the story. The line fills
   as the page is read. The whole page is the home page's burgundy, with its
   cream for the words. It opens on the home page's own photograph. */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── The line ───────────────────────────────────────────────────────────── */

/**
 * Fills the line as far as the page has been read: down to a point a little
 * above the middle of the window. Read once a frame, and written to the one
 * element that shows it.
 */
function useThread(line: RefObject<HTMLOListElement | null>, fill: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const list = line.current;
    const bar = fill.current;
    if (!list || !bar) return;
    if (still()) {
      bar.style.transform = "none";
      return;
    }
    let frame = 0;
    let was = -1;
    const read = () => {
      frame = 0;
      const box = list.getBoundingClientRect();
      const reached = (window.innerHeight * 0.45 - box.top) / box.height;
      const p = Math.round(Math.min(Math.max(reached, 0), 1) * 2000) / 2000;
      if (p === was) return;
      was = p;
      bar.style.transform = `scaleY(${p})`;
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
    };
  }, [line, fill]);
}

/** One thing on the line: when, and what. */
function Entry({
  id,
  label,
  when,
  small = false,
  children,
}: {
  id?: string;
  /** Said small over the date: the month, say. */
  label?: string;
  /** The date itself, large: a year, or a day of the month. */
  when: string;
  /** A year of the story: its date is set smaller than a date of 2027. */
  small?: boolean;
  children: ReactNode;
}) {
  return (
    <li id={id} className={`n18-entry ${small ? "is-small" : ""}`}>
      <FadeIn className="n18-when">
        {label && <p className="n18-label">{label}</p>}
        <p className="n18-num">{when}</p>
      </FadeIn>
      <div className="n18-what">{children}</div>
    </li>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  // Clear over the photograph; a burgundy strip once the page is past it.
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const read = () => {
      const photo = document.getElementById("top");
      setSolid(!!photo && photo.getBoundingClientRect().bottom <= 56);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);
  return (
    <header className={`n18-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n18-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n18-bar-links">
        <a href="#story" className="n18-bar-far">
          Our story
        </a>
        <a href="#thursday" className="n18-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n18-bar-far">
          Stay
        </a>
        <a href="#questions" className="n18-bar-far">
          Questions
        </a>
        <a href="#rsvp">RSVP</a>
      </nav>
    </header>
  );
}

/* ── The opening: the home page's own photograph ────────────────────────── */

function Opening() {
  return (
    <section id="top" className="n18-open" aria-label={couple.combined}>
      {/* Held where the home page holds it, over its small blurred copy
          until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n18-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div className="n18-open-words">
        <h1 className="n18-names n18-rise" style={{ "--i": 0 } as CSSProperties}>
          {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
        </h1>
        <p className="n18-label n18-rise" style={{ "--i": 1 } as CSSProperties}>
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
      </div>
    </section>
  );
}

/* ── What hangs on the line ─────────────────────────────────────────────── */

type Day = {
  day: string;
  date: number;
  place: string;
  photo: { src: string; alt: string; at?: string };
};

const DAYS: Day[] = [
  {
    day: "Thursday",
    date: 16,
    place: "Venue to be announced",
    photo: {
      src: `${COMO}/evening-lake.jpg`,
      alt: "The sun going down behind the mountains of Lake Como",
      at: "50% 34%",
    },
  },
  {
    day: "Friday",
    date: 17,
    place: "Villa Pizzo",
    photo: { src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo from above the lake", at: "58% 58%" },
  },
  {
    day: "Saturday",
    date: 18,
    place: "Castello Durini",
    photo: {
      src: "/images/castello%20durini.webp",
      alt: "Castello Durini and its grounds, from the air",
      at: "62% 62%",
    },
  },
];

const programmeOf = (day: string): WeddingEvent[] => events.filter((event) => event.day === day);

/** 2027: the wedding, as the next entry in the story. */
function TheYear() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  return (
    <Entry id="y2027" when="2027">
      <FadeIn className="reveal-kids">
        <h2 className="n18-big">We’re getting married</h2>
        <p className="n18-title mt-4">{wedding.dateLong}</p>
        <p className="n18-title">{wedding.city}</p>
        <p className="n18-label n18-count">
          {line && (
            <span>
              <Roll value={days} />
              {line.text.replace(/^\d+/, "")}
            </span>
          )}
          {!line?.over && <AddToCalendar className="n18-link" />}
        </p>
      </FadeIn>
    </Entry>
  );
}

function Reply() {
  return (
    <Entry id="rsvp" label="Reply by March" when="1">
      <FadeIn>
        <h2 className="n18-big">RSVP</h2>
        <p className="n18-lead mt-5 max-w-[34ch]">
          We’d be honored to have you celebrate with us. Please respond for each guest in your
          party by {rsvpDeadline}.
        </p>
      </FadeIn>
      {/* The home page's own form, in this page's burgundy and cream. */}
      <div className="n18-form text-ink">
        <RsvpForm />
      </div>
    </Entry>
  );
}

function DayEntry({ day }: { day: Day }) {
  const programme = programmeOf(day.day);
  const code = programme[0]?.dressCode ?? "";
  const shop = dressCodeShopping[code];
  const venue = venues.find((v) => v.day === day.day);
  return (
    <Entry id={day.day.toLowerCase()} label="September" when={String(day.date)}>
      <FadeIn className="reveal-kids">
        <h2 className="n18-big">{day.day}</h2>
        <p className="n18-title mt-3">{day.place}</p>
        {venue && (
          <p className="mt-3">
            <a href={mapOf(venue.mapsQuery)} {...outward} className="n18-label n18-link">
              Get directions
            </a>
          </p>
        )}
      </FadeIn>
      <FadeIn className="n18-photo">
        <img
          src={day.photo.src}
          alt={day.photo.alt}
          loading="lazy"
          decoding="async"
          style={{ objectPosition: day.photo.at }}
        />
      </FadeIn>
      <div className="n18-facts">
        <ol className={`n18-run ${programme.length === 1 ? "is-one" : ""}`}>
          {programme.map((event) => (
            <li key={event.id}>
              <FadeIn>
                <h3 className="n18-title">{event.name}</h3>
                {event.optional && <p className="n18-label mt-2">Optional</p>}
                {event.description && <p className="n18-body mt-2">{event.description}</p>}
              </FadeIn>
            </li>
          ))}
        </ol>
        <FadeIn className="n18-wear">
          <p className="n18-label">What to wear</p>
          <h3 className="n18-title mt-2">{code}</h3>
          <p className="n18-body mt-2">{dressCodeNotes[code]}</p>
          {shop?.groups.map((group) => (
            <p key={group.heading} className="n18-body mt-3">
              <span className="n18-label n18-block">Where to {group.heading.toLowerCase()}</span>
              {group.links.map((link, i) => (
                <span key={link.name}>
                  {i > 0 && ", "}
                  <a href={link.url} {...outward} className="n18-plain-link">
                    {link.name}
                  </a>
                </span>
              ))}
            </p>
          ))}
        </FadeIn>
      </div>
    </Entry>
  );
}

function Line() {
  const line = useRef<HTMLOListElement>(null);
  const fill = useRef<HTMLElement>(null);
  useThread(line, fill);
  return (
    <section id="story" className="n18-sec n18-first">
      <FadeIn className="n18-lede">
        <p className="n18-label">
          {story[0]?.year}–2027
        </p>
        <p className="n18-label">
          <a href="#y2027" className="n18-link">
            Skip to the wedding
          </a>
        </p>
      </FadeIn>
      <ol className="n18-line" ref={line}>
        <li aria-hidden className="n18-thread">
          <i ref={fill} />
        </li>
        {story.map((moment) => (
          <Entry key={moment.year} when={moment.year} small>
            <FadeIn className="n18-year">
              {moment.photo && (
                <img
                  src={moment.photo}
                  alt={`Sophia and Rohit in ${moment.year}`}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: moment.focus }}
                />
              )}
              <p className="n18-body">{moment.caption}</p>
            </FadeIn>
          </Entry>
        ))}
        <TheYear />
        <Reply />
        {DAYS.map((day) => (
          <DayEntry key={day.day} day={day} />
        ))}
      </ol>
    </section>
  );
}

/* ── After the line ─────────────────────────────────────────────────────── */

function Stay() {
  return (
    <section id="stay" className="n18-sec n18-plain">
      <FadeIn>
        <p className="n18-label">Logistics</p>
        <h2 className="n18-big mt-3">Travel &amp; stay</h2>
      </FadeIn>
      <div className="n18-two">
        <FadeIn>
          <p className="n18-label">Getting there</p>
          <p className="n18-lead mt-4">
            Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
            taking a taxi from Milan to Lake Como.
          </p>
          <p className="n18-label mt-12">Staying</p>
          <p className="n18-body mt-4 max-w-[46ch]">
            The wedding party and family will be staying at Hotel Como and The Padel Resort. We
            suggest booking accommodations in the vicinity of these hotels, as shuttle service will
            be provided back to them at the end of each wedding day. We’ve included some nearby
            hotels for your convenience.
          </p>
        </FadeIn>
        <ul className="n18-hotels">
          {hotels.map((hotel) => (
            <li key={hotel.name}>
              <FadeIn>
                <h3 className="n18-title">{hotel.name}</h3>
                <p className="n18-body mt-1">{hotel.address}</p>
                <p className="mt-3 flex gap-7">
                  <a href={hotel.website} {...outward} className="n18-label n18-link">
                    Website
                  </a>
                  <a
                    href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                    {...outward}
                    className="n18-label n18-link"
                  >
                    Map
                  </a>
                </p>
              </FadeIn>
            </li>
          ))}
        </ul>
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
    <section id="registry" className="n18-sec n18-plain">
      <FadeIn>
        <p className="n18-label">Registry</p>
        <h2 className="n18-big mt-3">Gifts</h2>
      </FadeIn>
      <FadeIn className="n18-two">
        <p className="n18-lead">
          We don’t have a registry, as celebrating with our family and closest friends is the
          greatest gift we could ask for. Should you wish to give something, we’d be grateful for a
          contribution to our honeymoon fund.
        </p>
        <div className="flex flex-wrap items-center gap-8">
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
            <p className="n18-label">Venmo</p>
            <p className="n18-title mt-2">@{venmoHandle}</p>
            <p className="mt-4">
              <a href={venmoUrl} {...outward} className="n18-label n18-link">
                Open Venmo
              </a>
            </p>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}

function Questions() {
  return (
    <section id="questions" className="n18-sec n18-plain">
      <FadeIn>
        <p className="n18-label">FAQ</p>
        <h2 className="n18-big mt-3">Questions</h2>
      </FadeIn>
      <div className="n18-asks">
        {faqs.map((faq) => (
          <FadeIn key={faq.question}>
            <details className="n18-ask">
              <summary>
                <span className="n18-title">{faq.question}</span>
                <span aria-hidden className="n18-ask-mark" />
              </summary>
              <p className="n18-body max-w-[62ch] pb-7">{faq.answer}</p>
            </details>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

function Close() {
  return (
    <section id="closing" className="n18-close">
      <figure className="n18-band">
        <img
          src={`${COMO}/sail.webp`}
          alt="A sailing boat alone on Lake Como, mountains behind it"
          loading="lazy"
          decoding="async"
        />
      </figure>
      <FadeIn className="n18-sec n18-last reveal-kids">
        <p className="n18-big">See you in Como</p>
        <p className="n18-title mt-4">{wedding.dateLong}</p>
        <p className="n18-title">{wedding.city}</p>
      </FadeIn>
    </section>
  );
}

/** The lake photographs are free to use; the page says where they are from. */
function Credits() {
  return <footer className="n18-credits">Photographs of the lake from Unsplash.</footer>;
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  return (
    <div className="n18">
      <Bar />
      <main id="main">
        <Opening />
        <Line />
        <Stay />
        {showRegistry && <Registry />}
        <Questions />
        <Close />
      </main>
      <Credits />
    </div>
  );
}
