import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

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

/* The fourteenth new version of the site, whole (new14.css has the idea of
   it): the site told in a few very large sentences, with small photographs
   set into the lines like words. "…at Villa Pizzo" is followed, in the
   line, by Villa Pizzo. Touch a photograph and it opens whole. Under each
   sentence, the plain details. Our story is one paragraph with each year's
   photograph in it. It opens on the home page's own photograph. */

const COMO = "/images/como";
const SMALL = "/media/new14";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── The photographs ────────────────────────────────────────────────────── */

type Photo = {
  /** The photograph whole, for when it is opened. */
  src: string;
  /** A small copy for the line of words (the whole one is used without). */
  small?: string;
  alt: string;
  /** Where the small one is held in its little frame. */
  at?: string;
  /** Said under it when it is open, in place of `alt`. */
  title?: string;
  note?: string;
};

const PHOTO = {
  couple: {
    src: "/images/engagement/082.webp",
    small: "/images/engagement/082-s.webp",
    alt: "Sophia and Rohit in Central Park",
    at: "50% 22%",
  },
  walking: {
    src: "/images/engagement/066.webp",
    small: "/images/engagement/066-s.webp",
    alt: "Sophia and Rohit walking across Bethesda Terrace",
    at: "50% 62%",
  },
  lake: {
    src: `${COMO}/aerial-day-1.webp`,
    small: `${SMALL}/lake-1.jpg`,
    alt: "Lake Como from the air, mountains on both sides",
  },
  lakeAgain: {
    src: `${COMO}/aerial-day-2.webp`,
    small: `${SMALL}/lake-2.jpg`,
    alt: "Lake Como from the air on a clear day",
  },
  evening: {
    src: `${COMO}/evening-lake.jpg`,
    small: `${SMALL}/evening.jpg`,
    alt: "The sun going down behind the mountains of Lake Como",
    at: "50% 38%",
  },
  pizzo: {
    src: "/images/villa_pizzo.jpeg",
    small: `${SMALL}/pizzo.jpg`,
    alt: "Villa Pizzo from above the lake",
    at: "58% 55%",
  },
  pizzoFromLake: {
    src: `${COMO}/pizzo-lake.jpg`,
    small: `${SMALL}/pizzo-lake.jpg`,
    alt: "Villa Pizzo seen from the water",
  },
  pizzoGarden: {
    src: `${COMO}/pizzo-garden.webp`,
    small: `${SMALL}/pizzo-garden.jpg`,
    alt: "The gardens of Villa Pizzo, with the lake beyond",
    at: "70% 50%",
  },
  durini: {
    src: "/images/castello%20durini.webp",
    small: `${SMALL}/durini.jpg`,
    alt: "Castello Durini and its grounds, from the air",
    at: "60% 62%",
  },
  duriniGarden: {
    src: `${COMO}/durini-garden.jpg`,
    small: `${SMALL}/durini-garden.jpg`,
    alt: "A statue on the garden terrace of Castello Durini",
    at: "50% 60%",
  },
  sail: {
    src: `${COMO}/sail.webp`,
    small: `${SMALL}/sail.jpg`,
    alt: "A sailing boat alone on Lake Como, mountains behind it",
    at: "30% 62%",
  },
} satisfies Record<string, Photo>;

/* ── Opening a photograph ───────────────────────────────────────────────── */

type Shown = { photo: Photo; from: DOMRect; back: HTMLElement };
const Open = createContext<(photo: Photo, from: HTMLElement) => void>(() => {});

/**
 * A photograph opened whole, over the page. It comes up out of its place in
 * the line (from the small one's spot and size to the middle of the window)
 * and goes back to the page at a touch anywhere, or Escape.
 */
function Viewer({ shown, onClose }: { shown: Shown | null; onClose: () => void }) {
  const img = useRef<HTMLImageElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!shown) return;
    const page = document.documentElement;
    const was = page.style.overflow;
    page.style.overflow = "hidden";
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    close.current?.focus({ preventScroll: true });
    return () => {
      page.style.overflow = was;
      window.removeEventListener("keydown", key);
      shown.back.focus({ preventScroll: true });
    };
  }, [shown, onClose]);

  useLayoutEffect(() => {
    const el = img.current;
    if (!shown || !el || still() || typeof el.animate !== "function") return;
    const rise = () => {
      const to = el.getBoundingClientRect();
      if (!to.width) return;
      const { from } = shown;
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      const scale = Math.max(from.width / to.width, from.height / to.height);
      el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0.6 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    };
    if (el.complete && el.naturalWidth) rise();
    else el.addEventListener("load", rise, { once: true });
    return () => el.removeEventListener("load", rise);
  }, [shown]);

  if (!shown) return null;
  const { photo } = shown;
  return (
    <div
      className="n14-view"
      role="dialog"
      aria-modal="true"
      aria-label={photo.title ?? photo.alt}
      onClick={onClose}
    >
      <button ref={close} type="button" className="n14-label n14-view-close" onClick={onClose}>
        Close
      </button>
      <figure>
        <img ref={img} src={photo.src} alt={photo.alt} decoding="async" />
        <figcaption>
          {photo.title && <span className="n14-view-title">{photo.title}</span>}
          <span>{photo.note ?? photo.alt}</span>
        </figcaption>
      </figure>
    </div>
  );
}

/** A small photograph in a line of words. Touch it and it opens whole. */
function Chip({ photo, i }: { photo: Photo; i?: number }) {
  const open = useContext(Open);
  return (
    <button
      type="button"
      className={`n14-chip ${i === undefined ? "" : "n14-w"}`}
      style={i === undefined ? undefined : ({ "--i": i } as CSSProperties)}
      aria-label={`See the photograph: ${photo.title ?? photo.alt}`}
      onClick={(event) => open(photo, event.currentTarget)}
    >
      <img
        src={photo.small ?? photo.src}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        style={{ objectPosition: photo.at }}
      />
    </button>
  );
}

/* ── A sentence ─────────────────────────────────────────────────────────── */

/** Plain words, or a name: set in italic, with its photograph after it (and
 *  any mark that must not be parted from it, a comma say). */
type Part = string | { say: string; photo?: Photo; then?: string };

/**
 * One large sentence. Its words (and the photographs among them) rise into
 * place one after another the first time it comes into view. A name's last
 * word, its photograph and the mark after it are kept on one line.
 */
function Say({ parts, size = "one" }: { parts: Part[]; size?: "one" | "two" }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useReveal(ref);
  let i = 0;
  const word = (text: string, key: string) => (
    <span key={key} className="n14-w" style={{ "--i": i++ } as CSSProperties}>
      {text}
    </span>
  );
  const words = (text: string, key: string) =>
    text.split(/(\s+)/).map((piece, k) => {
      if (!piece) return null;
      return /^\s+$/.test(piece) ? " " : word(piece, `${key}-${k}`);
    });
  return (
    <p ref={ref} className={`reveal n14-say n14-say-${size}`}>
      {parts.map((part, p) => {
        if (typeof part === "string") return words(part, `p${p}`);
        const all = part.say.split(/\s+/);
        const last = all.pop() ?? "";
        return (
          <span key={`p${p}`}>
            {all.length > 0 && <em>{words(all.join(" "), `n${p}`)} </em>}
            <span className="n14-glue">
              <em>{word(last, `l${p}`)}</em>
              {part.photo && <Chip photo={part.photo} i={i++} />}
              {part.then && word(part.then, `t${p}`)}
            </span>
          </span>
        );
      })}
    </p>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  // White over the photograph; a strip of paper once the page is past it.
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const read = () => {
      const first = document.getElementById("invitation");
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
    <header className={`n14-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n14-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n14-bar-links">
        <a href="#weekend" className="n14-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n14-bar-far">
          Stay
        </a>
        <a href="#story" className="n14-bar-far">
          Our story
        </a>
        <a href="#questions" className="n14-bar-far">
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
    <section id="top" className="n14-open" aria-label={couple.combined}>
      {/* Held where the home page holds it, over its small blurred copy
          until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n14-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div className="n14-open-words">
        <h1 className="n14-names n14-rise" style={{ "--i": 0 } as CSSProperties}>
          {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
        </h1>
        <p className="n14-label n14-rise" style={{ "--i": 1 } as CSSProperties}>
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
    <section id="invitation" className="n14-sec n14-first">
      <Say
        parts={[
          { say: "Sophia & Rohit", photo: PHOTO.couple },
          " are getting married on ",
          { say: "Lake Como", photo: PHOTO.lake, then: "," },
          " Italy, on September 17 & 18, 2027.",
        ]}
      />
      <FadeIn>
        <p className="n14-label n14-count">
          {line && (
            <span>
              <Roll value={days} />
              {line.text.replace(/^\d+/, "")}
            </span>
          )}
          {!line?.over && <AddToCalendar className="n14-link" />}
        </p>
      </FadeIn>
    </section>
  );
}

/* ── The weekend ────────────────────────────────────────────────────────── */

function Weekend() {
  return (
    <section id="weekend" className="n14-sec">
      <h2 className="n14-label n14-head">The weekend</h2>
      <Say
        parts={[
          "The celebration is over three days: welcome cocktails on ",
          { say: "Thursday", photo: PHOTO.evening, then: "," },
          " Friday at ",
          { say: "Villa Pizzo", photo: PHOTO.pizzoFromLake, then: "," },
          " and Saturday at ",
          { say: "Castello Durini", photo: PHOTO.durini, then: "." },
        ]}
      />
    </section>
  );
}

type Day = { day: string; date: string; place: string; say: Part[] };

const DAYS: Day[] = [
  {
    day: "Thursday",
    date: "September 16",
    place: "Venue to be announced",
    say: [
      { say: "Thursday", then: "," },
      " September 16: welcome ",
      { say: "cocktails", photo: PHOTO.evening, then: "." },
      " Venue to be announced.",
    ],
  },
  {
    day: "Friday",
    date: "September 17",
    place: "Villa Pizzo",
    say: [
      { say: "Friday", then: "," },
      " September 17, at ",
      { say: "Villa Pizzo", photo: PHOTO.pizzo },
      " on ",
      { say: "Lake Como", photo: PHOTO.pizzoGarden, then: "." },
    ],
  },
  {
    day: "Saturday",
    date: "September 18",
    place: "Castello Durini",
    say: [
      { say: "Saturday", then: "," },
      " September 18, at ",
      { say: "Castello Durini", photo: PHOTO.durini, then: "," },
      " with dinner in its ",
      { say: "gardens", photo: PHOTO.duriniGarden, then: "." },
    ],
  },
];

const programmeOf = (day: string): WeddingEvent[] => events.filter((event) => event.day === day);

/** One day: its sentence, then where, what happens and what to wear. */
function DaySection({ day }: { day: Day }) {
  const programme = programmeOf(day.day);
  const code = programme[0]?.dressCode ?? "";
  const shop = dressCodeShopping[code];
  const venue = venues.find((v) => v.day === day.day);
  return (
    <section id={day.day.toLowerCase()} className="n14-sec" aria-label={`${day.day}, ${day.date}`}>
      <Say size="two" parts={day.say} />
      <div className="n14-facts">
        <FadeIn>
          <p className="n14-label">Where</p>
          <h3 className="n14-title mt-2">{day.place}</h3>
          {venue && (
            <a href={mapOf(venue.mapsQuery)} {...outward} className="n14-label n14-link mt-3">
              Get directions
            </a>
          )}
        </FadeIn>
        <ol className={`n14-run ${programme.length === 1 ? "is-one" : ""}`}>
          {programme.map((event) => (
            <li key={event.id}>
              <FadeIn>
                <h3 className="n14-title">{event.name}</h3>
                {event.optional && <p className="n14-label mt-2">Optional</p>}
                {event.description && <p className="n14-body mt-2">{event.description}</p>}
              </FadeIn>
            </li>
          ))}
        </ol>
        <FadeIn>
          <p className="n14-label">What to wear</p>
          <h3 className="n14-title mt-2">{code}</h3>
          <p className="n14-body mt-2">{dressCodeNotes[code]}</p>
          {shop?.groups.map((group) => (
            <p key={group.heading} className="n14-body mt-3">
              <span className="n14-label n14-block">Where to {group.heading.toLowerCase()}</span>
              {group.links.map((link, i) => (
                <span key={link.name}>
                  {i > 0 && ", "}
                  <a href={link.url} {...outward} className="n14-plain-link">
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
    <section id="stay" className="n14-sec">
      <h2 className="n14-label n14-head">Travel &amp; stay</h2>
      <Say
        size="two"
        parts={[
          { say: "Lake Como", photo: PHOTO.lakeAgain },
          " is about a 30 minute car ride from Milan. We recommend flying into Milan and taking a taxi from Milan to Lake Como.",
        ]}
      />
      <div className="n14-two">
        <FadeIn>
          <p className="n14-label">Staying</p>
          <p className="n14-body mt-3 max-w-[46ch]">
            The wedding party and family will be staying at Hotel Como and The Padel Resort. We
            suggest booking accommodations in the vicinity of these hotels, as shuttle service will
            be provided back to them at the end of each wedding day. We’ve included some nearby
            hotels for your convenience.
          </p>
        </FadeIn>
        <ul className="n14-hotels">
          {hotels.map((hotel) => (
            <li key={hotel.name}>
              <FadeIn>
                <h3 className="n14-title">{hotel.name}</h3>
                <p className="n14-body mt-1">{hotel.address}</p>
                <p className="mt-3 flex gap-7">
                  <a href={hotel.website} {...outward} className="n14-label n14-link">
                    Website
                  </a>
                  <a
                    href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                    {...outward}
                    className="n14-label n14-link"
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
    <section id="rsvp" className="n14-sec">
      <h2 className="n14-label n14-head">RSVP</h2>
      <Say
        size="two"
        parts={[
          "We’d be honored to have you celebrate with ",
          { say: "us", photo: PHOTO.walking, then: "." },
          ` Please respond for each guest in your party by ${rsvpDeadline}.`,
        ]}
      />
      {/* The home page's own form, in this page's ink and paper. */}
      <div className="n14-form text-ink">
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
    <section id="registry" className="n14-sec">
      <h2 className="n14-label n14-head">Gifts</h2>
      <Say
        size="two"
        parts={[
          "We don’t have a registry, as celebrating with our family and closest friends is the greatest gift we could ask for.",
        ]}
      />
      <FadeIn className="n14-two">
        <p className="n14-body max-w-[46ch]">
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
            <p className="n14-label">Venmo</p>
            <p className="n14-title mt-2">@{venmoHandle}</p>
            <a href={venmoUrl} {...outward} className="n14-label n14-link mt-4">
              Open Venmo
            </a>
          </div>
        </div>
      </FadeIn>
    </section>
  );
}

/* ── Our story: one paragraph, each year's photograph in it ─────────────── */

function Story() {
  return (
    <section id="story" className="n14-sec">
      <h2 className="n14-label n14-head">Our story</h2>
      <FadeIn eager>
        <p className="n14-story">
          {story.map((moment) => (
            <span key={moment.year}>
              <span className="n14-glue">
                <em>{moment.year}</em>
                {moment.photo && (
                  <Chip
                    photo={{
                      src: moment.photo,
                      alt: `Sophia and Rohit in ${moment.year}`,
                      at: moment.focus,
                      title: moment.year,
                      note: moment.caption,
                    }}
                  />
                )}
              </span>{" "}
              {moment.caption}{" "}
            </span>
          ))}
        </p>
      </FadeIn>
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Questions() {
  return (
    <section id="questions" className="n14-sec">
      <h2 className="n14-label n14-head">Questions</h2>
      <div className="n14-asks">
        {faqs.map((faq) => (
          <FadeIn key={faq.question}>
            <details className="n14-ask">
              <summary>
                <span className="n14-title">{faq.question}</span>
                <span aria-hidden className="n14-ask-mark" />
              </summary>
              <p className="n14-body max-w-[62ch] pb-7">{faq.answer}</p>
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
    <section id="closing" className="n14-sec n14-close">
      <Say parts={["See you in ", { say: "Como", photo: PHOTO.sail, then: "." }]} />
      <FadeIn>
        <p className="n14-label n14-count">
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
      </FadeIn>
    </section>
  );
}

/** Where the photographs of the places are from. Those from Wikimedia
 *  Commons are under licences that ask for their makers to be named. */
function Credits() {
  const commons = "https://commons.wikimedia.org/wiki/";
  return (
    <footer className="n14-credits">
      Villa Pizzo from the water by{" "}
      <a href={`${commons}File:Villa_Pizzo_01.jpg`} {...outward}>
        Riccardo Ortelli
      </a>
      , its gardens by{" "}
      <a href={`${commons}File:Villa_Pizzo_09.jpg`} {...outward}>
        Chiyako92
      </a>
      , and the garden terrace of Castello Durini by{" "}
      <a href={`${commons}File:Giardino_all%27italiana_di_Castello_Durini.jpg`} {...outward}>
        Carlopescini
      </a>{" "}
      (CC BY-SA 4.0), resized. Photographs of the lake from Unsplash.
    </footer>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

function Sections({ children }: { children: ReactNode }) {
  return <main id="main">{children}</main>;
}

export function Page({ showRegistry }: { showRegistry: boolean }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const open = useCallback(
    (photo: Photo, from: HTMLElement) =>
      setShown({ photo, from: from.getBoundingClientRect(), back: from }),
    [],
  );
  const close = useCallback(() => setShown(null), []);
  // Words wait below their places only once the page can bring them up.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  return (
    <Open.Provider value={open}>
      <div className={`n14 ${live ? "is-live" : ""}`}>
        <Bar />
        <Sections>
          <Opening />
          <Invitation />
          <Weekend />
          {DAYS.map((day) => (
            <DaySection key={day.day} day={day} />
          ))}
          <Stay />
          <Rsvp />
          {showRegistry && <Registry />}
          <Story />
          <Questions />
          <Close />
        </Sections>
        <Credits />
        <Viewer shown={shown} onClose={close} />
      </div>
    </Open.Provider>
  );
}
