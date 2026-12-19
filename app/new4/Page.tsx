import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

import { AddToCalendar } from "~/components/AddToCalendar";
import { FadeIn, useReveal } from "~/components/FadeIn";
import { PenText, penTimeline } from "~/components/Pen";
import { Roll } from "~/components/Roll";
import { RsvpForm } from "~/components/RsvpForm";
import { closingPen } from "~/data/closingPen";
import { heroPen } from "~/data/heroPen";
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

/* A fourth version of the site, whole (new4.css has the idea of it):
   written large. The home page keeps its script for a few names; here the
   script is the whole voice. Under the opening photograph the two names are
   written by the pen across the full width of the screen. Each part's name
   is in script as wide as the screen will take, and flows in from the left
   as it comes into view. "See you in Como" is written by the pen at the
   end. Everything else is small and plain. The home page's burgundy and
   cream. */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

// The pen's pace (the home page's, a little slower for the larger letters).
const NAMES_PEN = penTimeline(heroPen, { start: 350, msPerUnit: 0.75, pauseScale: 0.32 });
const CLOSE_PEN = penTimeline(closingPen, { start: 300, msPerUnit: 0.8, pauseScale: 0.35 });
const SIGN_OFF = "See you in Como";

/* ── Script as wide as the screen ───────────────────────────────────────── */

/**
 * Sets every large word to the size at which it is as wide as it may be:
 * most of the width of its part on a phone, and no taller than a set size
 * on a desk (--most in new4.css). The words differ in length and the script
 * in the width of its letters, so each is measured, and measured again when
 * the typeface has arrived or the window changes.
 */
function useFit(root: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const words = Array.from(page.querySelectorAll<HTMLElement>(".n4-word"));
    const fit = () => {
      for (const word of words) {
        const room = word.parentElement?.clientWidth ?? 0;
        if (!room) continue;
        const most = parseFloat(getComputedStyle(word).getPropertyValue("--most")) || 240;
        // Measured at a known size; the script's width grows evenly with it.
        word.style.fontSize = "100px";
        const wide = word.scrollWidth;
        if (!wide) continue;
        const size = Math.min(most, (room * 0.94 * 100) / wide);
        word.style.fontSize = `${size.toFixed(1)}px`;
      }
    };
    fit();
    document.fonts?.ready.then(fit).catch(() => {});
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [root]);
}

/**
 * A part's name, in script, large. It flows in from the left the first time
 * it is seen (`.n4-word` in new4.css).
 */
function Word({ children, as: Tag = "h2" }: { children: string; as?: "h2" | "p" }) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  return (
    <div ref={ref} className="reveal n4-word-box">
      <Tag className="n4-word">{children}</Tag>
    </div>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  // White over the photograph; a strip of cream once the photograph has
  // gone up behind it.
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const read = () => {
      const first = document.getElementById("names");
      setSolid(!!first && first.getBoundingClientRect().top <= 56);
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
    <header className={`n4-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n4-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n4-bar-links">
        <a href="#thursday" className="n4-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n4-bar-far">
          Stay
        </a>
        <a href="#story" className="n4-bar-far">
          Our story
        </a>
        <a href="#questions" className="n4-bar-far">
          Questions
        </a>
        <a href="#rsvp">RSVP</a>
      </nav>
    </header>
  );
}

/* ── The opening: the photograph, and the names written under it ────────── */

function Opening() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  return (
    <section id="top" className="n4-open" aria-label={couple.combined}>
      {/* Held where the home page holds it, over its small blurred copy
          until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n4-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div id="names" className="n4-red n4-names">
        <FadeIn eager>
          <h1 className="n4-names-pen">
            <PenText id="n4-names-pen" pen={heroPen} timeline={NAMES_PEN}>
              {couple.combined}
            </PenText>
          </h1>
          <p className="n4-caps n4-names-line">
            <span>{wedding.dateLong}</span>
            <span>{wedding.city}</span>
          </p>
          <p className="n4-label n4-names-line">
            {line && (
              <span>
                <Roll value={days} />
                {line.text.replace(/^\d+/, "")}
              </span>
            )}
            {!line?.over && <AddToCalendar className="n4-link" />}
          </p>
        </FadeIn>
      </div>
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
      src: `${COMO}/aerial-evening.webp`,
      alt: "The sun going down behind the mountains of Lake Como",
      at: "50% 16%",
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

function DaySection({ day }: { day: Day }) {
  const programme = programmeOf(day.day);
  const code = programme[0]?.dressCode ?? "";
  const shop = dressCodeShopping[code];
  const venue = venues.find((v) => v.day === day.day);
  return (
    <section id={day.day.toLowerCase()} className="n4-sec">
      <Word>{day.day}</Word>
      <FadeIn className="n4-under">
        <p className="n4-caps">
          {day.date} <span aria-hidden>·</span> {day.place}
        </p>
        {venue && (
          <a href={mapOf(venue.mapsQuery)} {...outward} className="n4-label n4-link">
            Get directions
          </a>
        )}
      </FadeIn>
      <div className="n4-day">
        <FadeIn className="n4-photo">
          <img
            src={day.photo.src}
            alt={day.photo.alt}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: day.photo.at }}
          />
        </FadeIn>
        <div>
          <ol className="n4-run">
            {programme.map((event) => (
              <li key={event.id}>
                <FadeIn>
                  <h3 className="n4-title">{event.name}</h3>
                  {event.optional && <p className="n4-label mt-2">Optional</p>}
                  {event.description && <p className="n4-body mt-2">{event.description}</p>}
                </FadeIn>
              </li>
            ))}
          </ol>
          <FadeIn className="n4-wear">
            <p className="n4-label">What to wear</p>
            <h3 className="n4-title mt-2">{code}</h3>
            <p className="n4-body mt-2">{dressCodeNotes[code]}</p>
            {shop?.groups.map((group) => (
              <p key={group.heading} className="n4-body mt-3">
                <span className="n4-label n4-block">Where to {group.heading.toLowerCase()}</span>
                {group.links.map((link, i) => (
                  <span key={link.name}>
                    {i > 0 && ", "}
                    <a href={link.url} {...outward} className="n4-plain-link">
                      {link.name}
                    </a>
                  </span>
                ))}
              </p>
            ))}
          </FadeIn>
        </div>
      </div>
    </section>
  );
}

/* ── Getting there, and staying ─────────────────────────────────────────── */

function Stay() {
  return (
    <section id="stay" className="n4-sec">
      <Word>Travel &amp; Stay</Word>
      <div className="n4-two">
        <FadeIn>
          <p className="n4-label">Getting there</p>
          <p className="n4-lead mt-4">
            Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
            taking a taxi from Milan to Lake Como.
          </p>
          <p className="n4-label mt-12">Staying</p>
          <p className="n4-body mt-4 max-w-[46ch]">
            The wedding party and family will be staying at Hotel Como and The Padel Resort. We
            suggest booking accommodations in the vicinity of these hotels, as shuttle service will
            be provided back to them at the end of each wedding day. We’ve included some nearby
            hotels for your convenience.
          </p>
        </FadeIn>
        <ul className="n4-hotels">
          {hotels.map((hotel) => (
            <li key={hotel.name}>
              <FadeIn>
                <h3 className="n4-title">{hotel.name}</h3>
                <p className="n4-body mt-1">{hotel.address}</p>
                <p className="mt-3 flex gap-7">
                  <a href={hotel.website} {...outward} className="n4-label n4-link">
                    Website
                  </a>
                  <a
                    href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                    {...outward}
                    className="n4-label n4-link"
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

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="n4-sec">
      {/* Not "RSVP": the script's capitals are all flourish, and four in a
          row cannot be read. */}
      <Word>Kindly Reply</Word>
      <div className="n4-reply">
        <FadeIn>
          <p className="n4-lead">
            We’d be honored to have you celebrate with us. Please respond for each guest in your
            party by {rsvpDeadline}.
          </p>
        </FadeIn>
        {/* The home page's own form, in the home page's own colours. */}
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
    <section id="registry" className="n4-sec">
      <Word>Gifts</Word>
      <FadeIn className="n4-reply">
        <p className="n4-lead">
          We don’t have a registry, as celebrating with our family and closest friends is the
          greatest gift we could ask for. Should you wish to give something, we’d be grateful for a
          contribution to our honeymoon fund.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-8">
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
            <p className="n4-label">Venmo</p>
            <p className="n4-title mt-2">@{venmoHandle}</p>
            <p className="mt-4">
              <a href={venmoUrl} {...outward} className="n4-label n4-link">
                Open Venmo
              </a>
            </p>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}

/* ── The years ──────────────────────────────────────────────────────────── */

function Years() {
  return (
    <div className="n4-red">
      <section id="story" className="n4-sec">
        <Word>Our Story</Word>
        <ul className="n4-years">
          {story.map((moment) => (
            <li key={moment.year}>
              <FadeIn className="n4-year">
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
                  <p className="n4-year-number">{moment.year}</p>
                  <p className="n4-body mt-2">{moment.caption}</p>
                </div>
              </FadeIn>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Questions() {
  return (
    <section id="questions" className="n4-sec">
      <Word>Questions</Word>
      <div className="n4-asks">
        {faqs.map((faq) => (
          <FadeIn key={faq.question}>
            <details className="n4-ask">
              <summary>
                <span className="n4-title">{faq.question}</span>
                <span aria-hidden className="n4-ask-mark" />
              </summary>
              <p className="n4-body max-w-[62ch] pb-7">{faq.answer}</p>
            </details>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

/* ── The close: the lake, and the sign-off written by the pen ───────────── */

function Close() {
  return (
    <section id="closing" aria-label={SIGN_OFF}>
      <figure className="n4-band">
        <img
          src={`${COMO}/sail.webp`}
          alt="A sailing boat alone on Lake Como, mountains behind it"
          loading="lazy"
          decoding="async"
        />
      </figure>
      <div className="n4-red n4-close">
        <FadeIn>
          <p className="n4-close-pen">
            <PenText id="n4-close-pen" pen={closingPen} timeline={CLOSE_PEN}>
              {SIGN_OFF}
            </PenText>
          </p>
          <p className="n4-caps n4-names-line">
            <span>{wedding.dateLong}</span>
            <span>{wedding.city}</span>
          </p>
        </FadeIn>
      </div>
    </section>
  );
}

/** The lake photographs are free to use; the page says where they are from. */
function Credits() {
  return <footer className="n4-credits">Photographs of the lake from Unsplash.</footer>;
}

/* ── The page ───────────────────────────────────────────────────────────── */

function Sections({ children }: { children: ReactNode }) {
  return <main id="main">{children}</main>;
}

export function Page({ showRegistry }: { showRegistry: boolean }) {
  const page = useRef<HTMLDivElement>(null);
  useFit(page);
  // The large words are held back only once the page can let them in.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  return (
    <div className={`n4 ${live ? "is-live" : ""}`} ref={page}>
      <Bar />
      <Sections>
        <Opening />
        {DAYS.map((day) => (
          <DaySection key={day.day} day={day} />
        ))}
        <Stay />
        <Rsvp />
        {showRegistry && <Registry />}
        <Years />
        <Questions />
        <Close />
      </Sections>
      <Credits />
    </div>
  );
}
