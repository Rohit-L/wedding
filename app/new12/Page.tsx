import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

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

/* The twelfth new version of the site, whole (new12.css has the idea of
   it): the site as a run of posters in the home page's two colours, burgundy
   and cream. It opens on the home page's own photograph. After that each
   part is announced in very large capitals that drift sideways as the page
   passes them, and the weekend is set the way a lineup is: each day's events
   in a row of capitals with points between. Photographs are simply there. */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── The big words ──────────────────────────────────────────────────────── */

/**
 * Tells every big word on the page where it stands on the screen: --t runs
 * from 1 (its middle is a screen below the middle of the window) through 0
 * (level with it) to -1 (a screen above). The words use it to drift sideways
 * (`.n12-big` in new12.css). One listener for the whole page.
 */
function useDrift() {
  useEffect(() => {
    if (still()) return;
    const words = Array.from(document.querySelectorAll<HTMLElement>(".n12-big"));
    let frame = 0;
    const read = () => {
      frame = 0;
      const tall = window.innerHeight;
      for (const word of words) {
        const box = word.getBoundingClientRect();
        if (box.bottom < -tall || box.top > tall * 2) continue;
        const t = (box.top + box.height / 2 - tall / 2) / tall;
        word.style.setProperty("--t", Math.min(Math.max(t, -1), 1).toFixed(4));
      }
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
  }, []);
}

/**
 * A part's name in very large capitals, one or more lines of it. Each line
 * is as large as fits the width of the screen for the number of letters in
 * the longest (so "Stay" is larger than "Saturday" and neither is cut), and
 * the lines drift opposite ways as the page passes.
 */
function Big({ lines, as: Tag = "h2" }: { lines: string[]; as?: "h2" | "p" }) {
  const longest = Math.max(...lines.map((line) => line.length));
  return (
    <Tag className="n12-big" style={{ "--n": longest } as CSSProperties} aria-label={lines.join(" ")}>
      {lines.map((line) => (
        <span key={line} aria-hidden>
          {line}
        </span>
      ))}
    </Tag>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  // White over the photograph; a strip of cream once the page is past it.
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const read = () => {
      const first = document.getElementById("date");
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
    <header className={`n12-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n12-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n12-bar-links">
        <a href="#weekend" className="n12-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n12-bar-far">
          Stay
        </a>
        <a href="#story" className="n12-bar-far">
          Our story
        </a>
        <a href="#questions" className="n12-bar-far">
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
    <section id="top" className="n12-open" aria-label={couple.combined}>
      {/* Held where the home page holds it, over its small blurred copy
          until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n12-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div className="n12-open-words">
        <h1 className="n12-names n12-rise" style={{ "--i": 0 } as CSSProperties}>
          {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
        </h1>
        <p className="n12-label n12-rise" style={{ "--i": 1 } as CSSProperties}>
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
      </div>
    </section>
  );
}

/* ── The date ───────────────────────────────────────────────────────────── */

function TheDate() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  return (
    <section id="date" className="n12-sec n12-red n12-date">
      <FadeIn className="reveal-kids">
        <p className="n12-label">We’re getting married</p>
      </FadeIn>
      <p className="n12-big n12-days" aria-label="September 17 and 18, 2027">
        <span aria-hidden>17</span>
        <i aria-hidden>&amp;</i>
        <span aria-hidden>18</span>
      </p>
      <FadeIn className="reveal-kids">
        <p className="n12-caps">September 2027</p>
        <p className="n12-caps">{wedding.city}</p>
        <p className="n12-label mt-8">
          {line && (
            <span>
              <Roll value={days} />
              {line.text.replace(/^\d+/, "")}
            </span>
          )}
        </p>
        {!line?.over && (
          <p className="n12-label mt-3">
            <AddToCalendar className="n12-link" />
          </p>
        )}
      </FadeIn>
    </section>
  );
}

/* ── The weekend, as a lineup ───────────────────────────────────────────── */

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

function Lineup() {
  return (
    <section id="weekend" className="n12-sec">
      <FadeIn className="reveal-kids n12-head">
        <p className="n12-label">The weekend</p>
        <p className="n12-caps n12-place mt-3">
          <span>{wedding.city}</span>
          <span aria-hidden> · </span>
          <span>September 16–18, 2027</span>
        </p>
      </FadeIn>
      <div className="n12-lineup">
        {DAYS.map((day) => (
          <FadeIn key={day.day} className="n12-bill">
            <a href={`#${day.day.toLowerCase()}`} className="n12-bill-day">
              <span className="n12-caps">{day.day}</span>
              <span className="n12-label">
                {day.date} · {day.place}
              </span>
            </a>
            <p className="n12-acts">
              <span className="n12-acts-row">
                {programmeOf(day.day).map((event, i) => (
                  <span key={event.id} style={{ "--i": i } as CSSProperties}>
                    <i aria-hidden className="n12-point">
                      ·
                    </i>
                    {event.name}
                  </span>
                ))}
              </span>
            </p>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

/** One day in full: its name, a photograph of the place, what happens. */
function DaySection({ day }: { day: Day }) {
  const programme = programmeOf(day.day);
  const code = programme[0]?.dressCode ?? "";
  const shop = dressCodeShopping[code];
  const venue = venues.find((v) => v.day === day.day);
  return (
    <section id={day.day.toLowerCase()} className="n12-sec n12-day">
      <Big lines={[day.day]} />
      <div className="n12-two">
        <FadeIn className="n12-photo">
          <img
            src={day.photo.src}
            alt={day.photo.alt}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: day.photo.at }}
          />
        </FadeIn>
        <div>
          <FadeIn>
            <p className="n12-label">{day.date}</p>
            <h3 className="n12-caps mt-2">{day.place}</h3>
            {venue && (
              <a href={mapOf(venue.mapsQuery)} {...outward} className="n12-label n12-link mt-3">
                Get directions
              </a>
            )}
          </FadeIn>
          <ol className="n12-events">
            {programme.map((event) => (
              <li key={event.id}>
                <FadeIn>
                  <h4 className="n12-title">
                    {event.name}
                    {event.optional && <span className="n12-label ml-3">Optional</span>}
                  </h4>
                  {event.description && <p className="n12-body mt-2">{event.description}</p>}
                </FadeIn>
              </li>
            ))}
          </ol>
          <FadeIn className="n12-wear">
            <p className="n12-label">What to wear</p>
            <h4 className="n12-title mt-2">{code}</h4>
            <p className="n12-body mt-2">{dressCodeNotes[code]}</p>
            {shop?.groups.map((group) => (
              <p key={group.heading} className="n12-body mt-2">
                <span className="n12-label mr-3">Where to {group.heading.toLowerCase()}</span>
                {group.links.map((link, i) => (
                  <span key={link.name}>
                    {i > 0 && ", "}
                    <a href={link.url} {...outward} className="n12-plain-link">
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

/* ── Stay ───────────────────────────────────────────────────────────────── */

function Stay() {
  return (
    <section id="stay" className="n12-sec n12-red">
      <Big lines={["Stay"]} />
      <div className="n12-two n12-two-even">
        <FadeIn>
          <p className="n12-label">Getting there</p>
          <p className="n12-lead mt-4">
            Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
            taking a taxi from Milan to Lake Como.
          </p>
          <p className="n12-label mt-12">Staying</p>
          <p className="n12-body mt-4 max-w-[46ch]">
            The wedding party and family will be staying at Hotel Como and The Padel Resort. We
            suggest booking accommodations in the vicinity of these hotels, as shuttle service will
            be provided back to them at the end of each wedding day. We’ve included some nearby
            hotels for your convenience.
          </p>
        </FadeIn>
        <ul className="n12-hotels">
          {hotels.map((hotel) => (
            <li key={hotel.name}>
              <FadeIn>
                <h3 className="n12-title">{hotel.name}</h3>
                <p className="n12-body mt-1">{hotel.address}</p>
                <p className="mt-3 flex gap-7">
                  <a href={hotel.website} {...outward} className="n12-label n12-link">
                    Website
                  </a>
                  <a
                    href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                    {...outward}
                    className="n12-label n12-link"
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
    <section id="rsvp" className="n12-sec">
      <Big lines={["RSVP"]} />
      <div className="n12-reply">
        <FadeIn>
          <p className="n12-lead">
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
    <section id="registry" className="n12-sec n12-ruled">
      <Big lines={["Gifts"]} />
      <FadeIn className="n12-reply">
        <p className="n12-lead">
          We don’t have a registry, as celebrating with our family and closest friends is the
          greatest gift we could ask for. Should you wish to give something, we’d be grateful for a
          contribution to our honeymoon fund.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-8">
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
          <div className="text-left">
            <p className="n12-label">Venmo</p>
            <p className="n12-title mt-2">@{venmoHandle}</p>
            <a href={venmoUrl} {...outward} className="n12-label n12-link mt-4">
              Open Venmo
            </a>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}

/* ── The years ──────────────────────────────────────────────────────────── */

function Years() {
  return (
    <section id="story" className="n12-sec n12-red">
      <Big lines={[`${story.length} years`]} />
      <ul className="n12-years">
        {story.map((moment) => (
          <li key={moment.year}>
            <FadeIn className="n12-year">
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
                <p className="n12-year-number">{moment.year}</p>
                <p className="n12-body mt-2">{moment.caption}</p>
              </div>
            </FadeIn>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Questions() {
  return (
    <section id="questions" className="n12-sec">
      <Big lines={["Questions"]} />
      <div className="n12-asks">
        {faqs.map((faq) => (
          <FadeIn key={faq.question}>
            <details className="n12-ask">
              <summary>
                <span className="n12-title">{faq.question}</span>
                <span aria-hidden className="n12-ask-mark" />
              </summary>
              <p className="n12-body max-w-[62ch] pb-7">{faq.answer}</p>
            </details>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

/* ── The close ──────────────────────────────────────────────────────────── */

function Close() {
  return (
    <>
      <figure className="n12-band">
        <img
          src={`${COMO}/sail.webp`}
          alt="A sailing boat alone on Lake Como, mountains behind it"
          loading="lazy"
          decoding="async"
        />
      </figure>
      <section id="closing" className="n12-sec n12-red n12-close">
        <Big lines={["See you", "in Como"]} as="p" />
        <FadeIn className="reveal-kids">
          <p className="n12-caps">{wedding.dateLong}</p>
          <p className="n12-caps">{wedding.city}</p>
        </FadeIn>
      </section>
    </>
  );
}

/** The lake photographs are free to use; the page says where they are from. */
function Credits() {
  return <footer className="n12-credits">Photographs of the lake from Unsplash.</footer>;
}

/* ── The page ───────────────────────────────────────────────────────────── */

function Sections({ children }: { children: ReactNode }) {
  useDrift();
  return <main id="main">{children}</main>;
}

export function Page({ showRegistry }: { showRegistry: boolean }) {
  return (
    <div className="n12">
      <Bar />
      <Sections>
        <Opening />
        <TheDate />
        <Lineup />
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
