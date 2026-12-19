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

/* The seventeenth new version of the site, whole (new17.css has the idea of
   it): photographs laid over one another, the way prints lie on a table.
   Each part has one large photograph, with one or two smaller ones lying
   over its corners, all on a sheet of quiet colour, and its words beside
   them. Sides alternate down the page. The years are a loose scatter of
   prints. It opens on the home page's own photograph. */

const COMO = "/images/como";
const SMALL = "/media/new17";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/* ── Prints ─────────────────────────────────────────────────────────────── */

type Photo = { src: string; alt: string; at?: string };

/**
 * A large photograph with up to two smaller ones laid over its corners: a
 * tall one over a lower corner, a small wide one over an upper corner. A
 * sheet of colour lies under them all. They arrive one after another.
 */
function Prints({
  main,
  tall,
  wide,
  tint,
  keepRight = false,
}: {
  main: Photo;
  tall?: Photo;
  wide?: Photo;
  tint: string;
  /** On a phone, keep the tall one over the right corner whichever side
   *  the prints are on (when the left of the large one must stay clear). */
  keepRight?: boolean;
}) {
  const print = (photo: Photo, className: string, delay: number) => (
    <FadeIn className={className} delay={delay}>
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        decoding="async"
        style={{ objectPosition: photo.at }}
      />
    </FadeIn>
  );
  return (
    <div
      className={`n17-prints ${tall ? "has-tall" : ""} ${wide ? "has-wide" : ""} ${keepRight ? "keep-right" : ""}`}
      style={{ "--tint": tint } as CSSProperties}
    >
      <i aria-hidden className="n17-sheet" />
      {print(main, "n17-print n17-print-main", 0)}
      {wide && print(wide, "n17-print n17-print-wide", 220)}
      {tall && print(tall, "n17-print n17-print-tall", 380)}
    </div>
  );
}

/** A part of the page: prints on one side, its words on the other. */
function Spread({
  id,
  flip = false,
  prints,
  children,
  below,
}: {
  id: string;
  /** Prints on the left, words on the right. */
  flip?: boolean;
  prints: ReactNode;
  children: ReactNode;
  /** What runs across under both. */
  below?: ReactNode;
}) {
  return (
    <section id={id} className="n17-sec">
      <div className={`n17-spread ${flip ? "is-flipped" : ""}`}>
        <div className="n17-words">{children}</div>
        {prints}
      </div>
      {below}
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
    <header className={`n17-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n17-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n17-bar-links">
        <a href="#thursday" className="n17-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n17-bar-far">
          Stay
        </a>
        <a href="#story" className="n17-bar-far">
          Our story
        </a>
        <a href="#questions" className="n17-bar-far">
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
    <section id="top" className="n17-open" aria-label={couple.combined}>
      {/* Held where the home page holds it, over its small blurred copy
          until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n17-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div className="n17-open-words">
        <h1 className="n17-names n17-rise" style={{ "--i": 0 } as CSSProperties}>
          {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
        </h1>
        <p className="n17-label n17-rise" style={{ "--i": 1 } as CSSProperties}>
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
      </div>
    </section>
  );
}

/* ── The invitation ─────────────────────────────────────────────────────── */

function Invitation() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  return (
    <Spread
      id="invitation"
      prints={
        <Prints
          tint="#dbe4e6"
          main={{
            src: `${COMO}/aerial-day-1.webp`,
            alt: "Lake Como from the air, mountains on both sides",
          }}
          tall={{
            src: "/images/engagement/082.webp",
            alt: "Sophia and Rohit in Central Park",
            at: "50% 20%",
          }}
        />
      }
    >
      <FadeIn className="reveal-kids">
        <p className="n17-label">We’re getting married</p>
        <h2 className="n17-big">
          <span>September</span> <span>17 &amp; 18, 2027</span>
        </h2>
        <p className="n17-title">{wedding.city}</p>
        <p className="n17-label n17-count">
          {line && (
            <span>
              <Roll value={days} />
              {line.text.replace(/^\d+/, "")}
            </span>
          )}
          {!line?.over && <AddToCalendar className="n17-link" />}
        </p>
      </FadeIn>
    </Spread>
  );
}

/* ── The days ───────────────────────────────────────────────────────────── */

type Day = {
  day: string;
  date: string;
  place: string;
  tint: string;
  main: Photo;
  tall?: Photo;
  wide?: Photo;
};

const DAYS: Day[] = [
  {
    day: "Thursday",
    date: "September 16",
    place: "Venue to be announced",
    tint: "#e3dfe6",
    main: {
      src: `${COMO}/evening-lake.jpg`,
      alt: "The sun going down behind the mountains of Lake Como",
      at: "50% 34%",
    },
    tall: {
      src: `${SMALL}/sail.jpg`,
      alt: "A sailing boat alone on Lake Como, mountains behind it",
      at: "31% 60%",
    },
  },
  {
    day: "Friday",
    date: "September 17",
    place: "Villa Pizzo",
    tint: "#efdfd6",
    main: { src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo from above the lake", at: "58% 55%" },
    tall: {
      src: `${SMALL}/pizzo-balcony.jpg`,
      alt: "A balustrade and statues in front of the pink walls of Villa Pizzo",
      at: "50% 40%",
    },
    wide: {
      src: `${SMALL}/pizzo-garden.jpg`,
      alt: "The gardens of Villa Pizzo, with the lake beyond",
      at: "70% 50%",
    },
  },
  {
    day: "Saturday",
    date: "September 18",
    place: "Castello Durini",
    tint: "#e4e6d8",
    main: {
      src: "/images/castello%20durini.webp",
      alt: "Castello Durini and its grounds, from the air",
      at: "62% 60%",
    },
    tall: {
      src: `${SMALL}/durini-garden.jpg`,
      alt: "A statue on the garden terrace of Castello Durini",
      at: "50% 55%",
    },
    wide: {
      src: `${SMALL}/durini-hill.jpg`,
      alt: "Castello Durini on its hill",
      at: "62% 60%",
    },
  },
];

const programmeOf = (day: string): WeddingEvent[] => events.filter((event) => event.day === day);

function DaySection({ day, flip }: { day: Day; flip: boolean }) {
  const programme = programmeOf(day.day);
  const code = programme[0]?.dressCode ?? "";
  const shop = dressCodeShopping[code];
  const venue = venues.find((v) => v.day === day.day);
  return (
    <Spread
      id={day.day.toLowerCase()}
      flip={flip}
      prints={<Prints tint={day.tint} main={day.main} tall={day.tall} wide={day.wide} />}
      below={
        <div className="n17-facts">
          <ol className={`n17-run ${programme.length === 1 ? "is-one" : ""}`}>
            {programme.map((event) => (
              <li key={event.id}>
                <FadeIn>
                  <h3 className="n17-title">{event.name}</h3>
                  {event.optional && <p className="n17-label mt-2">Optional</p>}
                  {event.description && <p className="n17-body mt-2">{event.description}</p>}
                </FadeIn>
              </li>
            ))}
          </ol>
          <FadeIn className="n17-wear">
            <p className="n17-label">What to wear</p>
            <h3 className="n17-title mt-2">{code}</h3>
            <p className="n17-body mt-2">{dressCodeNotes[code]}</p>
            {shop?.groups.map((group) => (
              <p key={group.heading} className="n17-body mt-3">
                <span className="n17-label n17-block">Where to {group.heading.toLowerCase()}</span>
                {group.links.map((link, i) => (
                  <span key={link.name}>
                    {i > 0 && ", "}
                    <a href={link.url} {...outward} className="n17-plain-link">
                      {link.name}
                    </a>
                  </span>
                ))}
              </p>
            ))}
          </FadeIn>
        </div>
      }
    >
      <FadeIn className="reveal-kids">
        <p className="n17-label">{day.date}, 2027</p>
        <h2 className="n17-big">{day.day}</h2>
        <p className="n17-title">{day.place}</p>
        {venue && (
          <p className="mt-4">
            <a href={mapOf(venue.mapsQuery)} {...outward} className="n17-label n17-link">
              Get directions
            </a>
          </p>
        )}
      </FadeIn>
    </Spread>
  );
}

/* ── Getting there, and staying ─────────────────────────────────────────── */

function Stay() {
  return (
    <section id="stay" className="n17-sec n17-plain">
      <FadeIn>
        <p className="n17-label">Logistics</p>
        <h2 className="n17-big">Travel &amp; stay</h2>
      </FadeIn>
      <div className="n17-two">
        <FadeIn>
          <p className="n17-label">Getting there</p>
          <p className="n17-lead mt-4">
            Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
            taking a taxi from Milan to Lake Como.
          </p>
          <p className="n17-label mt-12">Staying</p>
          <p className="n17-body mt-4 max-w-[46ch]">
            The wedding party and family will be staying at Hotel Como and The Padel Resort. We
            suggest booking accommodations in the vicinity of these hotels, as shuttle service will
            be provided back to them at the end of each wedding day. We’ve included some nearby
            hotels for your convenience.
          </p>
        </FadeIn>
        <ul className="n17-hotels">
          {hotels.map((hotel) => (
            <li key={hotel.name}>
              <FadeIn>
                <h3 className="n17-title">{hotel.name}</h3>
                <p className="n17-body mt-1">{hotel.address}</p>
                <p className="mt-3 flex gap-7">
                  <a href={hotel.website} {...outward} className="n17-label n17-link">
                    Website
                  </a>
                  <a
                    href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                    {...outward}
                    className="n17-label n17-link"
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
    <section id="rsvp" className="n17-sec n17-plain n17-reply">
      <FadeIn>
        <p className="n17-label">Reply by {rsvpDeadline}</p>
        <h2 className="n17-big">RSVP</h2>
        <p className="n17-lead mt-6">
          We’d be honored to have you celebrate with us. Please respond for each guest in your
          party by {rsvpDeadline}.
        </p>
      </FadeIn>
      {/* The home page's own form, in this page's ink and paper. */}
      <div className="mt-12 text-ink">
        <RsvpForm />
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
    <section id="registry" className="n17-sec n17-plain n17-reply">
      <FadeIn>
        <p className="n17-label">Registry</p>
        <h2 className="n17-big">Gifts</h2>
        <p className="n17-lead mt-6">
          We don’t have a registry, as celebrating with our family and closest friends is the
          greatest gift we could ask for. Should you wish to give something, we’d be grateful for a
          contribution to our honeymoon fund.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-8">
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
            <p className="n17-label">Venmo</p>
            <p className="n17-title mt-2">@{venmoHandle}</p>
            <p className="mt-4">
              <a href={venmoUrl} {...outward} className="n17-label n17-link">
                Open Venmo
              </a>
            </p>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}

/* ── The years: a loose scatter of prints ───────────────────────────────── */

function Story() {
  return (
    <section id="story" className="n17-sec n17-plain">
      <FadeIn>
        <p className="n17-label">
          {story[0]?.year}–{story[story.length - 1]?.year}
        </p>
        <h2 className="n17-big">Our story</h2>
      </FadeIn>
      <ul className="n17-years">
        {story.map((moment) => (
          <li key={moment.year}>
            <FadeIn>
              {moment.photo && (
                <img
                  src={moment.photo}
                  alt={`Sophia and Rohit in ${moment.year}`}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: moment.focus }}
                />
              )}
              <h3 className="n17-title mt-4">{moment.year}</h3>
              <p className="n17-body mt-1">{moment.caption}</p>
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
    <section id="questions" className="n17-sec n17-plain">
      <FadeIn>
        <p className="n17-label">FAQ</p>
        <h2 className="n17-big">Questions</h2>
      </FadeIn>
      <div className="n17-asks">
        {faqs.map((faq) => (
          <FadeIn key={faq.question}>
            <details className="n17-ask">
              <summary>
                <span className="n17-title">{faq.question}</span>
                <span aria-hidden className="n17-ask-mark" />
              </summary>
              <p className="n17-body max-w-[62ch] pb-7">{faq.answer}</p>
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
    <Spread
      id="closing"
      flip
      prints={
        <Prints
          tint="#dbe4e6"
          keepRight
          main={{
            src: `${COMO}/sail.webp`,
            alt: "A sailing boat alone on Lake Como, mountains behind it",
            at: "32% 55%",
          }}
          tall={{
            src: "/images/engagement/066.webp",
            alt: "Sophia and Rohit walking across Bethesda Terrace",
            at: "50% 60%",
          }}
        />
      }
    >
      <FadeIn className="reveal-kids">
        <p className="n17-label">{wedding.dateLong}</p>
        <p className="n17-big">See you in Como</p>
        <p className="n17-title">{wedding.city}</p>
      </FadeIn>
    </Spread>
  );
}

/** Where the photographs of the places are from. Those from Wikimedia
 *  Commons are under licences that ask for their makers to be named. */
function Credits() {
  const commons = "https://commons.wikimedia.org/wiki/";
  return (
    <footer className="n17-credits">
      The gardens of Villa Pizzo by{" "}
      <a href={`${commons}File:Villa_Pizzo_09.jpg`} {...outward}>
        Chiyako92
      </a>
      ; the garden terrace of Castello Durini and the castle on its hill by{" "}
      <a href={`${commons}File:Giardino_all%27italiana_di_Castello_Durini.jpg`} {...outward}>
        Carlopescini
      </a>{" "}
      (
      <a href={`${commons}File:Villa_Durini_di_Alzate_Brianza.jpg`} {...outward}>
        second photograph
      </a>
      ), CC BY-SA 4.0, resized. Other photographs of the lake and Villa Pizzo from Unsplash.
    </footer>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  return (
    <div className="n17">
      <Bar />
      <main id="main">
        <Opening />
        <Invitation />
        {DAYS.map((day, i) => (
          <DaySection key={day.day} day={day} flip={i % 2 === 0} />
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
