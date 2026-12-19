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

/* A third version of the site, whole (new3.css has the idea of it):
   ribbons. Each part of the site is announced by a band of very large
   capitals that runs across the screen from edge to edge, saying what the
   part is over and over: "Friday · September 17 · Villa Pizzo ·". The
   ribbons move slowly on their own, one way and then the other down the
   page, and faster while the page is being scrolled (backwards when it is
   scrolled back up). Between them, the details are plain. The home page's
   burgundy and cream, and its type. It opens on the home page's own
   photograph. */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── Ribbons ────────────────────────────────────────────────────────────── */

/** How many times a ribbon's words are set side by side: enough to cross
 *  the widest screen twice over, so the run never shows an end. */
const COPIES = 12;
/** How fast a ribbon moves when nothing else is happening, in px a second. */
const DRIFT = 26;

/**
 * Moves every ribbon on the page. Each is a row of the same words repeated;
 * it is carried along and, once it has gone the width of one repeat, put
 * back, so it runs without end. On its own it drifts; scrolling the page
 * adds to that, by how far the page moved, and scrolling back up takes it
 * the other way. Ribbons out of sight are left alone. One loop for them all.
 */
function useRibbons(root: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const page = root.current;
    if (!page || still()) return;

    const ribbons = Array.from(page.querySelectorAll<HTMLElement>(".n3-ribbon")).map((el, i) => ({
      el,
      track: el.querySelector<HTMLElement>(".n3-track"),
      way: el.dataset.way === "right" ? 1 : -1,
      unit: 0,
      // Each starts at a different point in its words.
      x: -(i * 137) % 400,
      seen: false,
    }));
    const measure = () => {
      for (const ribbon of ribbons) {
        const first = ribbon.track?.firstElementChild;
        ribbon.unit = first ? first.getBoundingClientRect().width : 0;
      }
    };
    measure();
    // The words are measured again once their typeface has arrived.
    document.fonts?.ready.then(measure).catch(() => {});

    const watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const ribbon = ribbons.find((r) => r.el === entry.target);
          if (ribbon) ribbon.seen = entry.isIntersecting;
        }
      },
      { rootMargin: "20% 0px" },
    );
    for (const ribbon of ribbons) watch.observe(ribbon.el);

    let frame = 0;
    let last = performance.now();
    let lastY = window.scrollY;
    let push = 0;
    const tick = (now: number) => {
      const dt = Math.min(now - last, 60);
      last = now;
      const y = window.scrollY;
      // What the scrolling adds, eased so it dies away after the page stops.
      // (A jump down the page, from a link in the bar, counts as a nudge.)
      const moved = Math.max(-120, Math.min(120, y - lastY));
      push = push * 0.86 + moved * 0.14;
      lastY = y;
      const step = (DRIFT * dt) / 1000 + push * 0.5;
      for (const ribbon of ribbons) {
        if (!ribbon.seen || !ribbon.unit || !ribbon.track) continue;
        let x = ribbon.x + ribbon.way * step;
        // Kept between one repeat to the left and none.
        x = ((x % ribbon.unit) - ribbon.unit) % ribbon.unit;
        ribbon.x = x;
        ribbon.track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [root]);
}

/**
 * One ribbon: its words in very large capitals, repeated across the screen
 * with a point between them. The words are said once for a screen reader,
 * as the part's heading; the run itself is for the eye.
 */
function Ribbon({
  id,
  words,
  tone,
  way,
  as: Tag = "h2",
}: {
  id?: string;
  words: string[];
  tone: "red" | "cream";
  way: "left" | "right";
  as?: "h2" | "p";
}) {
  return (
    <div id={id} className={`n3-ribbon n3-ribbon-${tone}`} data-way={way}>
      <Tag className="sr-only">{words.join(", ")}</Tag>
      <div className="n3-track" aria-hidden>
        {Array.from({ length: COPIES }, (_, copy) => (
          <span key={copy} className="n3-unit">
            {words.map((word) => (
              <span key={word}>
                {word}
                <i>·</i>
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  // White over the photograph; a strip of cream once the page is past it.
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
    <header className={`n3-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n3-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n3-bar-links">
        <a href="#thursday" className="n3-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n3-bar-far">
          Stay
        </a>
        <a href="#story" className="n3-bar-far">
          Our story
        </a>
        <a href="#questions" className="n3-bar-far">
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
    <section id="top" className="n3-open" aria-label={couple.combined}>
      {/* Held where the home page holds it, over its small blurred copy
          until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n3-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div className="n3-open-words">
        <h1 className="n3-names n3-rise" style={{ "--i": 0 } as CSSProperties}>
          {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
        </h1>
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
  const rest = line ? line.text.replace(/^\d+\s*/, "") : "";
  return (
    <section className="n3-sec n3-date">
      <FadeIn className="reveal-kids">
        <p className="n3-label">We’re getting married</p>
        {days ? (
          <p className="n3-count">
            <span className="n3-figure">
              <Roll value={days} />
            </span>
            <span className="n3-caps">{rest}</span>
          </p>
        ) : (
          <p className="n3-caps n3-count">{line?.text ?? " "}</p>
        )}
        {!line?.over && (
          <p>
            <AddToCalendar className="n3-label n3-link" />
          </p>
        )}
      </FadeIn>
    </section>
  );
}

/* ── The days ───────────────────────────────────────────────────────────── */

type Day = {
  day: string;
  date: string;
  place: string;
  /** What its ribbon says after the day and the date. */
  says: string;
  photo: { src: string; alt: string; at?: string };
};

const DAYS: Day[] = [
  {
    day: "Thursday",
    date: "September 16",
    place: "Venue to be announced",
    says: "Welcome Cocktails",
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
    says: "Villa Pizzo",
    photo: { src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo from above the lake", at: "58% 58%" },
  },
  {
    day: "Saturday",
    date: "September 18",
    place: "Castello Durini",
    says: "Castello Durini",
    photo: {
      src: "/images/castello%20durini.webp",
      alt: "Castello Durini and its grounds, from the air",
      at: "62% 62%",
    },
  },
];

const programmeOf = (day: string): WeddingEvent[] => events.filter((event) => event.day === day);

/** One day, under its ribbon: the place in a photograph, then what happens
 *  and what to wear. */
function DaySection({ day }: { day: Day }) {
  const programme = programmeOf(day.day);
  const code = programme[0]?.dressCode ?? "";
  const shop = dressCodeShopping[code];
  const venue = venues.find((v) => v.day === day.day);
  return (
    <section className="n3-day" aria-label={day.day}>
      <figure className="n3-photo">
        <img
          src={day.photo.src}
          alt={day.photo.alt}
          loading="lazy"
          decoding="async"
          style={{ objectPosition: day.photo.at }}
        />
      </figure>
      <div className="n3-sec n3-facts">
        <FadeIn>
          <p className="n3-label">{day.date}, 2027</p>
          {/* A place with a name is in script; "to be announced" is not. */}
          <h3 className={venue ? "n3-script" : "n3-title mt-2"}>{day.place}</h3>
          {venue && (
            <p className="mt-4">
              <a href={mapOf(venue.mapsQuery)} {...outward} className="n3-label n3-link">
                Get directions
              </a>
            </p>
          )}
        </FadeIn>
        <ol className={`n3-run ${programme.length === 1 ? "is-one" : ""}`}>
          {programme.map((event) => (
            <li key={event.id}>
              <FadeIn>
                <h4 className="n3-title">{event.name}</h4>
                {event.optional && <p className="n3-label mt-2">Optional</p>}
                {event.description && <p className="n3-body mt-2">{event.description}</p>}
              </FadeIn>
            </li>
          ))}
        </ol>
        <FadeIn>
          <p className="n3-label">What to wear</p>
          <h4 className="n3-title mt-2">{code}</h4>
          <p className="n3-body mt-2">{dressCodeNotes[code]}</p>
          {shop?.groups.map((group) => (
            <p key={group.heading} className="n3-body mt-3">
              <span className="n3-label n3-block">Where to {group.heading.toLowerCase()}</span>
              {group.links.map((link, i) => (
                <span key={link.name}>
                  {i > 0 && ", "}
                  <a href={link.url} {...outward} className="n3-plain-link">
                    {link.name}
                  </a>
                </span>
              ))}
            </p>
          ))}
        </FadeIn>
      </div>
    </section>
  );
}

/* ── Getting there, and staying ─────────────────────────────────────────── */

function Stay() {
  return (
    <section className="n3-sec n3-two">
      <FadeIn>
        <p className="n3-label">Getting there</p>
        <p className="n3-lead mt-4">
          Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
          taking a taxi from Milan to Lake Como.
        </p>
        <p className="n3-label mt-12">Staying</p>
        <p className="n3-body mt-4 max-w-[46ch]">
          The wedding party and family will be staying at Hotel Como and The Padel Resort. We
          suggest booking accommodations in the vicinity of these hotels, as shuttle service will
          be provided back to them at the end of each wedding day. We’ve included some nearby
          hotels for your convenience.
        </p>
      </FadeIn>
      <ul className="n3-hotels">
        {hotels.map((hotel) => (
          <li key={hotel.name}>
            <FadeIn>
              <h3 className="n3-title">{hotel.name}</h3>
              <p className="n3-body mt-1">{hotel.address}</p>
              <p className="mt-3 flex gap-7">
                <a href={hotel.website} {...outward} className="n3-label n3-link">
                  Website
                </a>
                <a
                  href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                  {...outward}
                  className="n3-label n3-link"
                >
                  Map
                </a>
              </p>
            </FadeIn>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section className="n3-sec n3-reply">
      <FadeIn>
        <p className="n3-lead">
          We’d be honored to have you celebrate with us. Please respond for each guest in your
          party by {rsvpDeadline}.
        </p>
      </FadeIn>
      {/* The home page's own form, in the home page's own colours. */}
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
    <section className="n3-sec n3-reply">
      <FadeIn>
        <p className="n3-lead">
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
            <p className="n3-label">Venmo</p>
            <p className="n3-title mt-2">@{venmoHandle}</p>
            <p className="mt-4">
              <a href={venmoUrl} {...outward} className="n3-label n3-link">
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
    <section className="n3-sec">
      <ul className="n3-years">
        {story.map((moment) => (
          <li key={moment.year}>
            <FadeIn className="n3-year">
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
                <p className="n3-year-number">{moment.year}</p>
                <p className="n3-body mt-2">{moment.caption}</p>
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
    <section className="n3-sec">
      <div className="n3-asks">
        {faqs.map((faq) => (
          <FadeIn key={faq.question}>
            <details className="n3-ask">
              <summary>
                <span className="n3-title">{faq.question}</span>
                <span aria-hidden className="n3-ask-mark" />
              </summary>
              <p className="n3-body max-w-[62ch] pb-7">{faq.answer}</p>
            </details>
          </FadeIn>
        ))}
      </div>
    </section>
  );
}

/** The lake photograph is free to use; the page says where it is from. */
function Credits() {
  return <footer className="n3-credits">Photographs of the lake from Unsplash.</footer>;
}

/* ── The page ───────────────────────────────────────────────────────────── */

type Part = { id: string; words: string[]; body: ReactNode };

export function Page({ showRegistry }: { showRegistry: boolean }) {
  const page = useRef<HTMLDivElement>(null);
  useRibbons(page);

  // Every part after the date, in order; each gets a ribbon, burgundy and
  // cream by turns, running one way and then the other.
  const parts: Part[] = [
    ...DAYS.map((day) => ({
      id: day.day.toLowerCase(),
      words: [day.day, day.date, day.says],
      body: <DaySection day={day} />,
    })),
    { id: "stay", words: ["Travel", "Stay"], body: <Stay /> },
    { id: "rsvp", words: ["RSVP", `Reply by ${rsvpDeadline}`], body: <Rsvp /> },
    ...(showRegistry ? [{ id: "registry", words: ["Gifts"], body: <Registry /> }] : []),
    {
      id: "story",
      words: ["Our Story", `${story[0]?.year}–${story[story.length - 1]?.year}`],
      body: <Years />,
    },
    { id: "questions", words: ["Questions"], body: <Questions /> },
  ];

  return (
    <div className="n3" ref={page}>
      <Bar />
      <main id="main">
        <Opening />
        <Ribbon words={[wedding.dateLong, wedding.city]} tone="red" way="left" as="p" />
        <TheDate />
        {parts.map((part, i) => (
          <div key={part.id}>
            <Ribbon
              id={part.id}
              words={part.words}
              tone={i % 2 ? "red" : "cream"}
              way={i % 2 ? "left" : "right"}
            />
            {part.body}
          </div>
        ))}
        <section id="closing" aria-label="See you in Como">
          <figure className="n3-photo n3-last-photo">
            <img
              src={`${COMO}/sail.webp`}
              alt="A sailing boat alone on Lake Como, mountains behind it"
              loading="lazy"
              decoding="async"
              style={{ objectPosition: "32% 55%" }}
            />
          </figure>
          <Ribbon words={["See you in Como"]} tone="red" way="right" as="p" />
          <Ribbon words={[wedding.dateLong, wedding.city]} tone="cream" way="left" as="p" />
        </section>
      </main>
      <Credits />
    </div>
  );
}
