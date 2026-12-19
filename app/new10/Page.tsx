import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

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

/* The tenth new version of the site, whole (new10.css has the idea of it):
   a page you travel through. It opens on the home page's own photograph;
   then scrolling carries you forward over the lake, sideways through the
   three days, and back through the years. The film and the photographs are
   real ones, as in the others. */

const COMO = "/images/como";
const FRAMES = "/media/new10";
const FRAME_COUNT = 60;
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (n: number, low: number, high: number) => Math.min(Math.max(n, low), high);
const two = (n: number) => String(n).padStart(2, "0");

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar({ showRegistry }: { showRegistry: boolean }) {
  const links = [
    ["The weekend", "#weekend"],
    ["Stay", "#stay"],
    ...(showRegistry ? [["Registry", "#registry"]] : []),
    ["Our story", "#story"],
    ["Questions", "#questions"],
  ];
  // White over the photograph and the lake; paper once the page is past them.
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const read = () => {
      const first = document.getElementById("weekend");
      setSolid(!!first && first.getBoundingClientRect().top <= 64);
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
    <header className={`n10-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n10-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n10-bar-links">
        {links.map(([name, to]) => (
          <a key={to} href={to} className="n10-bar-far">
            {name}
          </a>
        ))}
        <a href="#rsvp">RSVP</a>
      </nav>
    </header>
  );
}

/* ── The opening: the home page's own photograph ────────────────────────── */

function Opening() {
  return (
    <section id="top" className="n10-open" aria-label={couple.combined}>
      {/* The home page's opening photograph, held where the home page holds
          it, over its small blurred copy until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n10-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div className="n10-open-words">
        <p className="n10-label n10-rise" style={{ "--i": 0 } as CSSProperties}>
          The wedding of
        </p>
        <h1 className="n10-names n10-rise" style={{ "--i": 1 } as CSSProperties}>
          {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
        </h1>
        <p className="n10-label n10-rise" style={{ "--i": 2 } as CSSProperties}>
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
      </div>
      <span aria-hidden className="n10-open-cue" />
    </section>
  );
}

/* ── Forward: over the lake ─────────────────────────────────────────────── */

/**
 * A stretch of page with one screen held in place while it passes. `onTravel`
 * is told how far through it the page is, from 0 to 1 and in pixels.
 */
function useTravel(
  outer: React.RefObject<HTMLElement | null>,
  held: React.RefObject<HTMLElement | null>,
  onTravel: (part: number, px: number, room: number) => void,
) {
  const tell = useRef(onTravel);
  tell.current = onTravel;
  useEffect(() => {
    const el = outer.current;
    const screen = held.current;
    if (!el || !screen) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const room = Math.max(0, box.height - screen.offsetHeight);
      const px = clamp(-box.top, 0, room);
      tell.current(room ? px / room : 0, px, room);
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
  }, [outer, held]);
}

/**
 * The film of the lake, moved by the page: sixty frames of it, the one shown
 * chosen by how far the page has come, so scrolling down carries you forward
 * over the water and scrolling up carries you back. The words arrive on the
 * way. With motion turned down, or before the frames are in, it is the first
 * frame, still.
 */
function Crossing() {
  const outer = useRef<HTMLElement>(null);
  const held = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const want = useRef(0);
  const paint = useRef<() => void>(() => {});

  useEffect(() => {
    const el = outer.current;
    const screen = held.current;
    const cv = canvas.current;
    if (!el || !screen || !cv || still()) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    // Tall frames for an upright screen, wide ones for the rest.
    const set = screen.clientHeight > screen.clientWidth ? "t" : "w";
    const frames: HTMLImageElement[] = [];
    let drawn = -1;

    const ready = (i: number) => {
      const img = frames[i];
      return img && img.complete && img.naturalWidth > 0;
    };
    const draw = () => {
      // The frame asked for, or the nearest one that has arrived.
      let pick = -1;
      for (let d = 0; d < FRAME_COUNT && pick < 0; d++) {
        if (ready(want.current - d)) pick = want.current - d;
        else if (ready(want.current + d)) pick = want.current + d;
      }
      if (pick < 0 || pick === drawn) return;
      const img = frames[pick];
      const scale = Math.max(cv.width / img.naturalWidth, cv.height / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.drawImage(img, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
      drawn = pick;
      cv.classList.add("is-on");
    };
    paint.current = draw;
    const size = () => {
      const dense = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(screen.clientWidth * dense);
      cv.height = Math.round(screen.clientHeight * dense);
      drawn = -1;
      draw();
    };
    size();

    // The frames are fetched once the lake is near, not with the page.
    let fetched = false;
    const fetchFrames = () => {
      if (fetched) return;
      fetched = true;
      for (let i = 0; i < FRAME_COUNT; i++) {
        const img = new Image();
        img.decoding = "async";
        img.onload = draw;
        img.src = `${FRAMES}/${set}-${two(i)}.jpg`;
        frames[i] = img;
      }
    };
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          fetchFrames();
          near.disconnect();
        }
      },
      { rootMargin: "150% 0px" },
    );
    near.observe(el);
    window.addEventListener("resize", size);
    return () => {
      near.disconnect();
      window.removeEventListener("resize", size);
      paint.current = () => {};
    };
  }, []);

  useTravel(outer, held, (part) => {
    outer.current?.style.setProperty("--p", part.toFixed(4));
    want.current = Math.round(part * (FRAME_COUNT - 1));
    paint.current();
  });

  return (
    <section ref={outer} className="n10-cross" aria-label="An invitation">
      <div ref={held} className="n10-cross-held">
        <picture>
          <source media="(orientation: portrait)" srcSet={`${FRAMES}/t-00.jpg`} />
          <img src={`${FRAMES}/w-00.jpg`} alt="Lake Como from the air, mist on its mountains" decoding="async" />
        </picture>
        <canvas ref={canvas} aria-hidden />
        <p className="n10-cross-words">
          <span style={{ "--at": 0.06 } as CSSProperties}>We’re getting married</span>
          <span style={{ "--at": 0.34 } as CSSProperties}>on Lake Como,</span>
          <span style={{ "--at": 0.62 } as CSSProperties}>and we would love for you to be there.</span>
        </p>
      </div>
    </section>
  );
}

/* ── Sideways ───────────────────────────────────────────────────────────── */

/**
 * A row of panels that the page carries sideways: the row is held on screen
 * while the page scrolls past, and moves across by as much as the page has
 * moved down. `back` runs it the other way (the row starts at its far end
 * and comes back to its start). It goes sideways only where every panel fits
 * on the held screen and motion is wanted; anywhere else the panels are one
 * under another, an ordinary page.
 */
function Sideways({
  id,
  label,
  back = false,
  ends,
  className = "",
  children,
}: {
  id: string;
  label: string;
  back?: boolean;
  /** What the rail under the row says at its two ends. */
  ends: [string, string];
  className?: string;
  children: ReactNode;
}) {
  const outer = useRef<HTMLElement>(null);
  const held = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const room = useRef(0);

  useEffect(() => {
    const el = outer.current;
    const screen = held.current;
    const row = track.current;
    if (!el || !screen || !row || still()) return;
    const measure = () => {
      el.classList.add("is-live");
      const fits = Array.from(row.children).every(
        (panel) => panel.scrollHeight <= screen.clientHeight + 1,
      );
      if (!fits) {
        el.classList.remove("is-live");
        el.style.height = "";
        row.style.transform = "";
        room.current = 0;
        return;
      }
      room.current = Math.max(0, row.scrollWidth - screen.clientWidth);
      el.style.height = `${room.current + screen.clientHeight}px`;
      window.dispatchEvent(new Event("scroll"));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(row);
    window.addEventListener("resize", measure);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useTravel(outer, held, (part, px) => {
    const row = track.current;
    if (!row || !room.current) return;
    const across = back ? room.current - px : px;
    row.style.transform = `translate3d(${-across}px,0,0)`;
    outer.current?.style.setProperty("--p", part.toFixed(4));
  });

  return (
    <section
      ref={outer}
      id={id}
      aria-label={label}
      className={`n10-side ${back ? "n10-side-back" : ""} ${className}`}
    >
      <div ref={held} className="n10-side-held">
        <div ref={track} className="n10-track">
          {children}
        </div>
        <div className="n10-rail" aria-hidden>
          <span className="n10-label">{ends[0]}</span>
          <span className="n10-rail-line">
            <i />
          </span>
          <span className="n10-label">{ends[1]}</span>
        </div>
      </div>
    </section>
  );
}

/* ── The weekend, sideways ──────────────────────────────────────────────── */

type Day = {
  day: string;
  number: string;
  place: string;
  photo: { src: string; alt: string; at?: string };
};

const DAYS: Day[] = [
  {
    day: "Thursday",
    number: "16",
    place: "Venue to be announced",
    photo: {
      src: `${COMO}/aerial-evening.webp`,
      alt: "The sun going down behind the mountains of Lake Como",
      at: "50% 16%",
    },
  },
  {
    day: "Friday",
    number: "17",
    place: "Villa Pizzo",
    photo: { src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo from above the lake", at: "58% 55%" },
  },
  {
    day: "Saturday",
    number: "18",
    place: "Castello Durini",
    photo: {
      src: "/images/castello%20durini.webp",
      alt: "Castello Durini and its grounds, from the air",
      at: "62% 60%",
    },
  },
];

function Attire({ code }: { code: string }) {
  const shop = dressCodeShopping[code];
  return (
    <div className="n10-attire">
      <p className="n10-label">What to wear</p>
      <h4 className="n10-title mt-3">{code}</h4>
      <p className="n10-small mt-4">{dressCodeNotes[code]}</p>
      {shop && (
        <div className="mt-5 space-y-2">
          {shop.groups.map((group) => (
            <p key={group.heading} className="n10-small">
              <span className="n10-label mr-3">Where to {group.heading.toLowerCase()}</span>
              {group.links.map((link, i) => (
                <span key={link.name}>
                  {i > 0 && ", "}
                  <a href={link.url} {...outward} className="n10-link">
                    {link.name}
                  </a>
                </span>
              ))}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function DayPanels({ day }: { day: Day }) {
  const programme: WeddingEvent[] = events.filter((event) => event.day === day.day);
  const code = programme[0]?.dressCode ?? "";
  const short = programme.length < 2;
  return (
    <>
      <article className="n10-panel n10-lead">
        <div className="n10-lead-words">
          <p className="n10-label">September 2027</p>
          <p className="n10-date">
            <span className="n10-number">{day.number}</span>
            <span className="n10-script">{day.day}</span>
          </p>
          <h3 className="n10-title">{day.place}</h3>
          <p className="n10-label mt-3">{code}</p>
        </div>
        <div className="n10-lead-photo">
          <img
            src={day.photo.src}
            alt={day.photo.alt}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: day.photo.at }}
          />
        </div>
      </article>

      <article className={`n10-panel n10-programme ${short ? "n10-programme-short" : ""}`}>
        <p className="n10-label">
          {day.day} · {day.place}
        </p>
        <ol className="n10-events">
          {programme.map((event) => (
            <li key={event.id}>
              <h4 className="n10-title">
                {event.name}
                {event.optional && <span className="n10-label ml-3">Optional</span>}
              </h4>
              {event.description && <p className="n10-small mt-2">{event.description}</p>}
            </li>
          ))}
        </ol>
        {short && <Attire code={code} />}
      </article>

      {!short && (
        <article className="n10-panel n10-wear">
          <Attire code={code} />
        </article>
      )}
    </>
  );
}

function Weekend() {
  return (
    <Sideways id="weekend" label="The weekend" ends={["Thursday", "Saturday"]}>
      <article className="n10-panel n10-intro">
        <p className="n10-label">The weekend</p>
        <h2 className="n10-display mt-5">
          Three days
          <br />
          <em>on the lake</em>
        </h2>
        <p className="n10-body mt-7 max-w-[34ch]">
          A welcome on Thursday evening, our wedding at Villa Pizzo on Friday, and an Indian
          celebration at Castello Durini on Saturday.
        </p>
        <p className="n10-label n10-onward mt-10">Keep scrolling →</p>
      </article>
      {DAYS.map((day) => (
        <DayPanels key={day.day} day={day} />
      ))}
    </Sideways>
  );
}

/* ── Stay ───────────────────────────────────────────────────────────────── */

function Stay() {
  return (
    <section id="stay" className="n10-sec">
      <div className="n10-wrap">
        <FadeIn className="reveal-kids">
          <p className="n10-label">Getting there and staying</p>
          <h2 className="n10-display mt-5">
            Ashore, <em>for a few days</em>
          </h2>
        </FadeIn>
        <div className="n10-stay">
          <div>
            <FadeIn>
              <h3 className="n10-script">Travel</h3>
              <p className="n10-body mt-5 max-w-[44ch]">
                Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan
                and taking a taxi from Milan to Lake Como.
              </p>
            </FadeIn>
            <FadeIn className="mt-16">
              <h3 className="n10-script">Celebrate</h3>
              <ul className="mt-6 space-y-7">
                {venues.map((venue) => (
                  <li key={venue.name}>
                    <p className="n10-label">{venue.day}</p>
                    <h4 className="n10-title mt-2">{venue.name}</h4>
                    <a href={mapOf(venue.mapsQuery)} {...outward} className="n10-label n10-link mt-3">
                      Get directions
                    </a>
                  </li>
                ))}
              </ul>
            </FadeIn>
          </div>
          <div>
            <FadeIn>
              <h3 className="n10-script">Stay</h3>
              <p className="n10-body mt-5 max-w-[48ch]">
                The wedding party and family will be staying at Hotel Como and The Padel Resort. We
                suggest booking accommodations in the vicinity of these hotels, as shuttle service
                will be provided back to them at the end of each wedding day. We’ve included some
                nearby hotels for your convenience.
              </p>
            </FadeIn>
            <ul className="mt-9 space-y-8">
              {hotels.map((hotel) => (
                <li key={hotel.name}>
                  <FadeIn>
                    <h4 className="n10-title">{hotel.name}</h4>
                    <p className="n10-small mt-2">{hotel.address}</p>
                    <p className="mt-3 flex gap-7">
                      <a href={hotel.website} {...outward} className="n10-label n10-link">
                        Website
                      </a>
                      <a
                        href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                        {...outward}
                        className="n10-label n10-link"
                      >
                        Map
                      </a>
                    </p>
                  </FadeIn>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="n10-sec n10-deep">
      <div className="n10-wrap n10-reply">
        <FadeIn className="reveal-kids">
          <p className="n10-label">Kindly reply</p>
          <h2 className="n10-display mt-5">
            Will you <em>come across?</em>
          </h2>
          <p className="n10-body mt-6 max-w-[44ch]">
            We’d be honored to have you celebrate with us. Please respond for each guest in your
            party by {rsvpDeadline}.
          </p>
        </FadeIn>
        {/* The home page's own form: it takes this page's ink and paper. */}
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
    <section id="registry" className="n10-sec">
      <div className="n10-wrap n10-gift">
        <FadeIn className="reveal-kids">
          <p className="n10-label">Registry</p>
          <h2 className="n10-display mt-5">
            Your presence <em>is the gift</em>
          </h2>
        </FadeIn>
        <FadeIn>
          <p className="n10-body max-w-[48ch]">
            We don’t have a registry, as celebrating with our family and closest friends is the
            greatest gift we could ask for. Should you wish to give something, we’d be grateful for
            a contribution to our honeymoon fund.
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
              <p className="n10-label">Venmo</p>
              <p className="n10-title mt-2">@{venmoHandle}</p>
              <a href={venmoUrl} {...outward} className="n10-label n10-link mt-4">
                Open Venmo
              </a>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

/* ── The years, sideways and the other way ──────────────────────────────── */

function Years() {
  // Told from now back to the beginning: the row starts at its far end.
  const back = [...story].reverse();
  const first = story[0]?.year ?? "";
  const last = story[story.length - 1]?.year ?? "";
  return (
    <Sideways id="story" label="Our story" back ends={[first, last]} className="n10-years">
      <article className="n10-panel n10-intro" style={{ "--i": 0 } as CSSProperties}>
        <p className="n10-label">Our story</p>
        <h2 className="n10-display mt-5">
          {story.length} years,
          <br />
          <em>looking back</em>
        </h2>
        <p className="n10-body mt-7 max-w-[32ch]">
          From this year to the dormitory floor at Berkeley where we met.
        </p>
        <p className="n10-label n10-onward mt-10">← Keep scrolling</p>
      </article>
      {back.map((moment, i) => (
        <article key={moment.year} className="n10-panel n10-year" style={{ "--i": i + 1 } as CSSProperties}>
          <p className="n10-number">{moment.year}</p>
          {moment.photo && (
            <div className="n10-year-photo">
              <img
                src={moment.photo}
                alt={`Sophia and Rohit in ${moment.year}`}
                loading="lazy"
                decoding="async"
                style={{ objectPosition: moment.focus }}
              />
            </div>
          )}
          <p className="n10-small mt-4">{moment.caption}</p>
        </article>
      ))}
    </Sideways>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Questions() {
  return (
    <section id="questions" className="n10-sec">
      <div className="n10-wrap n10-asks">
        <FadeIn className="reveal-kids">
          <p className="n10-label">Questions</p>
          <h2 className="n10-display mt-5">
            Before <em>you set out</em>
          </h2>
        </FadeIn>
        <div>
          {faqs.map((faq) => (
            <FadeIn key={faq.question}>
              <details className="n10-ask">
                <summary>
                  <span className="n10-title">{faq.question}</span>
                  <span aria-hidden className="n10-ask-mark" />
                </summary>
                <p className="n10-body max-w-[60ch] pb-7">{faq.answer}</p>
              </details>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── The close ──────────────────────────────────────────────────────────── */

function Close() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  const end = two(FRAME_COUNT - 1);
  return (
    <section id="closing" className="n10-close" aria-label="See you in Como">
      <picture>
        <source media="(orientation: portrait)" srcSet={`${FRAMES}/t-${end}.jpg`} />
        <img src={`${FRAMES}/w-${end}.jpg`} alt="" loading="lazy" decoding="async" />
      </picture>
      <FadeIn className="reveal-kids n10-close-words">
        <p className="n10-names">See you in Como</p>
        <p className="n10-label mt-8">
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
        {line && (
          <p className="n10-label mt-3">
            <span>
              <Roll value={days} />
              {line.text.replace(/^\d+/, "")}
            </span>
          </p>
        )}
        {!line?.over && (
          <p className="n10-label mt-3">
            <AddToCalendar className="n10-link" />
          </p>
        )}
      </FadeIn>
    </section>
  );
}

/** The film is under a licence that asks for its maker to be named. */
function Credits() {
  const commons = "https://commons.wikimedia.org/wiki/";
  return (
    <footer className="n10-credits">
      The lake is from “Lake Como Drone Views” by Electric Life (CC BY 3.0), on{" "}
      <a href={`${commons}File:Lake_Como_Drone_Views_-_DJI_Inspire_2_%26_Zenmuse_X5S.webm`} {...outward}>
        Wikimedia Commons
      </a>
      , cut into stills. The lake at sunset is from Unsplash.
    </footer>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  return (
    <div className="n10">
      <Bar showRegistry={showRegistry} />
      <main id="main">
        <Opening />
        <Crossing />
        <Weekend />
        <Stay />
        <Rsvp />
        {showRegistry && <Registry />}
        <Years />
        <Questions />
        <Close />
      </main>
      <Credits />
    </div>
  );
}
