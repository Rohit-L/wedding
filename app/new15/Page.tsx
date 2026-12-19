import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { AddToCalendar } from "~/components/AddToCalendar";
import { FadeIn, useReveal } from "~/components/FadeIn";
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

/* The fifteenth new version of the site, whole (new15.css has the idea of
   it): the site as the questions a guest asks. Each part is a question, set
   very large and light, and under it the answer in one bold line: "When is
   it?" "September 17 & 18, 2027." The details follow, plainly. So the page
   is arranged by question, not by day: what happens on all three days is
   in one place, and what to wear on all three in another. One plain sans
   throughout. It opens on the home page's own photograph. */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/* ── A question and its answer ──────────────────────────────────────────── */

/**
 * One part of the page: the question, the answer in a line, then whatever
 * follows. The first time it comes into view a rule draws across, the
 * question rises, and a moment later the answer does.
 */
function Ask({
  id,
  q,
  a,
  children,
}: {
  id: string;
  q: string;
  a?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  return (
    <section id={id} className="n15-ask">
      <div ref={ref} className="reveal n15-qa">
        <i aria-hidden className="n15-rule" />
        <h2 className="n15-q">{q}</h2>
        {a && <p className="n15-a">{a}</p>}
      </div>
      {children}
    </section>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  // White over the photograph; a strip of paper once the page is past it.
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
    <header className={`n15-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n15-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S &amp; R
      </a>
      <nav aria-label="Sections" className="n15-bar-links">
        <a href="#happening" className="n15-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n15-bar-far">
          Stay
        </a>
        <a href="#story" className="n15-bar-far">
          Our story
        </a>
        <a href="#else" className="n15-bar-far">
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
    <section id="top" className="n15-open" aria-label={couple.combined}>
      {/* Held where the home page holds it, over its small blurred copy
          until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n15-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div className="n15-open-words">
        <h1 className="n15-names n15-rise" style={{ "--i": 0 } as CSSProperties}>
          {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
        </h1>
        <p className="n15-open-line n15-rise" style={{ "--i": 1 } as CSSProperties}>
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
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
      src: `${COMO}/evening-lake.jpg`,
      alt: "The sun going down behind the mountains of Lake Como",
      at: "50% 30%",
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
const codeOf = (day: string) => programmeOf(day)[0]?.dressCode ?? "";
const venueOf = (day: string) => venues.find((venue) => venue.day === day);

/* ── When ───────────────────────────────────────────────────────────────── */

function When() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  return (
    <Ask id="when" q="When is it?" a="September 17 & 18, 2027.">
      <div className="n15-body n15-split">
        <FadeIn>
          <p className="n15-big">
            {line ? (
              <span>
                <Roll value={days} />
                {line.text.replace(/^\d+/, "")}
              </span>
            ) : (
              <span>&nbsp;</span>
            )}
          </p>
          {!line?.over && (
            <p className="mt-4">
              <AddToCalendar className="n15-link" />
            </p>
          )}
        </FadeIn>
        <ul className="n15-rows">
          {DAYS.map((day) => (
            <li key={day.day}>
              <FadeIn className="n15-row">
                <span className="n15-strong">{day.day}</span>
                <span>{day.date}</span>
                <span className="n15-quiet">{day.place}</span>
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </Ask>
  );
}

/* ── Where ──────────────────────────────────────────────────────────────── */

function Where() {
  return (
    <Ask id="where" q="Where is it?" a="Lake Como, Italy.">
      <ul className="n15-body n15-three">
        {DAYS.map((day) => {
          const venue = venueOf(day.day);
          return (
            <li key={day.day}>
              <FadeIn>
                <figure className="n15-photo">
                  <img
                    src={day.photo.src}
                    alt={day.photo.alt}
                    loading="lazy"
                    decoding="async"
                    style={{ objectPosition: day.photo.at }}
                  />
                </figure>
                <p className="n15-quiet mt-4">
                  {day.day}, {day.date}
                </p>
                <h3 className="n15-title mt-1">{day.place}</h3>
                {venue && (
                  <p className="mt-3">
                    <a href={mapOf(venue.mapsQuery)} {...outward} className="n15-link">
                      Get directions
                    </a>
                  </p>
                )}
              </FadeIn>
            </li>
          );
        })}
      </ul>
    </Ask>
  );
}

/* ── What's happening ───────────────────────────────────────────────────── */

function Happening() {
  return (
    <Ask id="happening" q="What’s happening?" a="Three days of celebration.">
      <div className="n15-body n15-three">
        {DAYS.map((day) => (
          <div key={day.day} id={day.day.toLowerCase()} className="n15-col">
            <FadeIn>
              <p className="n15-quiet">
                {day.date} · {day.place}
              </p>
              <h3 className="n15-title mt-1">{day.day}</h3>
            </FadeIn>
            <ol className="n15-list">
              {programmeOf(day.day).map((event) => (
                <li key={event.id}>
                  <FadeIn>
                    <h4 className="n15-strong">
                      {event.name}
                      {event.optional && <span className="n15-tag">Optional</span>}
                    </h4>
                    {event.description && <p className="n15-text mt-1">{event.description}</p>}
                  </FadeIn>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </Ask>
  );
}

/* ── What to wear ───────────────────────────────────────────────────────── */

function Wear() {
  return (
    <Ask id="wear" q="What do I wear?" a="Cocktail, black tie optional, then Indian formal.">
      <div className="n15-body n15-three">
        {DAYS.map((day) => {
          const code = codeOf(day.day);
          const shop = dressCodeShopping[code];
          return (
            <FadeIn key={day.day} className="n15-col">
              <p className="n15-quiet">{day.day}</p>
              <h3 className="n15-title mt-1">{code}</h3>
              <p className="n15-text mt-3">{dressCodeNotes[code]}</p>
              {shop?.groups.map((group) => (
                <p key={group.heading} className="n15-text mt-3">
                  <span className="n15-quiet n15-block">Where to {group.heading.toLowerCase()}</span>
                  {group.links.map((link, i) => (
                    <span key={link.name}>
                      {i > 0 && ", "}
                      <a href={link.url} {...outward} className="n15-plain-link">
                        {link.name}
                      </a>
                    </span>
                  ))}
                </p>
              ))}
            </FadeIn>
          );
        })}
      </div>
    </Ask>
  );
}

/* ── Getting there, and staying ─────────────────────────────────────────── */

function Travel() {
  return (
    <Ask id="travel" q="How do I get there?" a="Fly into Milan, then take a taxi.">
      <div className="n15-body n15-split">
        <FadeIn>
          <p className="n15-text n15-measure">
            Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
            taking a taxi from Milan to Lake Como.
          </p>
        </FadeIn>
        <ul className="n15-rows">
          {venues.map((venue) => (
            <li key={venue.name}>
              <FadeIn className="n15-row">
                <span className="n15-strong">{venue.name}</span>
                <span>{venue.day}</span>
                <a href={mapOf(venue.mapsQuery)} {...outward} className="n15-link">
                  Get directions
                </a>
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </Ask>
  );
}

function Stay() {
  return (
    <Ask id="stay" q="Where do I stay?" a="Near Hotel Como or The Padel Resort.">
      <div className="n15-body n15-split">
        <FadeIn>
          <p className="n15-text n15-measure">
            The wedding party and family will be staying at Hotel Como and The Padel Resort. We
            suggest booking accommodations in the vicinity of these hotels, as shuttle service will
            be provided back to them at the end of each wedding day. We’ve included some nearby
            hotels for your convenience.
          </p>
        </FadeIn>
        <ul className="n15-rows">
          {hotels.map((hotel) => (
            <li key={hotel.name}>
              <FadeIn className="n15-row n15-row-hotel">
                <span>
                  <span className="n15-strong n15-block">{hotel.name}</span>
                  <span className="n15-quiet">{hotel.address}</span>
                </span>
                <span className="n15-row-links">
                  <a href={hotel.website} {...outward} className="n15-link">
                    Website
                  </a>
                  <a
                    href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                    {...outward}
                    className="n15-link"
                  >
                    Map
                  </a>
                </span>
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </Ask>
  );
}

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <Ask id="rsvp" q="Can you make it?" a={`Please reply by ${rsvpDeadline}.`}>
      <div className="n15-body">
        <FadeIn>
          <p className="n15-text n15-measure">
            We’d be honored to have you celebrate with us. Please respond for each guest in your
            party.
          </p>
        </FadeIn>
        {/* The home page's own form, in this page's ink and paper. */}
        <div className="n15-form text-ink">
          <RsvpForm />
        </div>
      </div>
    </Ask>
  );
}

const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

function Registry() {
  const venmoUrl = `https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`;
  // The scan code is drawn ahead of time for one exact link (venmoQr.ts).
  const showCode = venmoQr.url === venmoUrl;
  return (
    <Ask id="registry" q="What about gifts?" a="We don’t have a registry.">
      <FadeIn className="n15-body n15-split">
        <p className="n15-text n15-measure">
          Celebrating with our family and closest friends is the greatest gift we could ask for.
          Should you wish to give something, we’d be grateful for a contribution to our honeymoon
          fund.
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
            <p className="n15-quiet">Venmo</p>
            <p className="n15-title mt-1">@{venmoHandle}</p>
            <p className="mt-3">
              <a href={venmoUrl} {...outward} className="n15-link">
                Open Venmo
              </a>
            </p>
          </div>
        </div>
      </FadeIn>
    </Ask>
  );
}

/* ── The years ──────────────────────────────────────────────────────────── */

function Story() {
  return (
    <Ask id="story" q="What’s your story?" a={"We met at UC\u00a0Berkeley in 2014."}>
      <ul className="n15-body n15-years">
        {story.map((moment) => (
          <li key={moment.year}>
            <FadeIn className="n15-year">
              <p className="n15-year-number">{moment.year}</p>
              <p className="n15-text">{moment.caption}</p>
              {moment.photo && (
                <img
                  src={moment.photo}
                  alt={`Sophia and Rohit in ${moment.year}`}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: moment.focus }}
                />
              )}
            </FadeIn>
          </li>
        ))}
      </ul>
    </Ask>
  );
}

/* ── Everything else ────────────────────────────────────────────────────── */

function Else() {
  return (
    <Ask id="else" q="Anything else?">
      <div className="n15-body n15-asks">
        {faqs.map((faq) => (
          <FadeIn key={faq.question}>
            <details className="n15-faq">
              <summary>
                <span className="n15-title">{faq.question}</span>
                <span aria-hidden className="n15-faq-mark" />
              </summary>
              <p className="n15-text n15-measure pb-7">{faq.answer}</p>
            </details>
          </FadeIn>
        ))}
      </div>
    </Ask>
  );
}

/* ── The close ──────────────────────────────────────────────────────────── */

function Close() {
  return (
    <section id="closing" className="n15-close">
      <figure className="n15-band">
        <img
          src={`${COMO}/sail.webp`}
          alt="A sailing boat alone on Lake Como, mountains behind it"
          loading="lazy"
          decoding="async"
        />
      </figure>
      <div className="n15-ask">
        <FadeIn>
          <p className="n15-a">See you in Como.</p>
          <p className="n15-quiet mt-6">
            {wedding.dateLong} · {wedding.city}
          </p>
        </FadeIn>
      </div>
    </section>
  );
}

/** The lake photographs are free to use; the page says where they are from. */
function Credits() {
  return <footer className="n15-credits">Photographs of the lake from Unsplash.</footer>;
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  // Questions wait below their places only once the page can bring them up.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  return (
    <div className={`n15 ${live ? "is-live" : ""}`}>
      <Bar />
      <main id="main">
        <Opening />
        <When />
        <Where />
        <Happening />
        <Wear />
        <Travel />
        <Stay />
        <Rsvp />
        {showRegistry && <Registry />}
        <Story />
        <Else />
        <Close />
      </main>
      <Credits />
    </div>
  );
}
