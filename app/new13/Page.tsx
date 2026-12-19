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

/* The thirteenth new version of the site, whole (new13.css has the idea of
   it): the site as a stack of sheets. It opens on the home page's own
   photograph. Each part after that is a sheet of paper in its own quiet
   colour which slides up over the one before, and the one underneath stays
   where it is and dims a little as it is covered. The three days arrive
   photograph first. The last sheet lifts away and leaves the lake.
   Photographs are simply there. */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── The stack ──────────────────────────────────────────────────────────── */

/**
 * Makes the sheets a stack. Each sheet scrolls as any part of a page does
 * until its foot reaches the foot of the window; there it stays, and the
 * next slides up over it. (A sheet shorter than the window stays from its
 * top.) Where a sheet stops depends on how tall it is, so each one's height
 * is kept in --h, and kept right as it changes (the reply form opening, a
 * question unfolding).
 *
 * As a sheet is covered, what is on it drifts up a little and it dims: how
 * far the next has come over it is read once a frame and written to the two
 * elements that show it, not to the whole sheet.
 *
 * Without this (no script yet, or reduced motion asked for) the page is an
 * ordinary one, every sheet under the last.
 */
function useStack(root: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const page = root.current;
    if (!page || still()) return;

    const sheets = Array.from(page.querySelectorAll<HTMLElement>(".n13-sheet"));
    const lifts = sheets.map((sheet) => sheet.querySelector<HTMLElement>(":scope > .n13-lift"));
    const shades = sheets.map((sheet) => sheet.querySelector<HTMLElement>(":scope > .n13-shade"));
    const close = page.querySelector<HTMLElement>(".n13-close");
    const covered: number[] = sheets.map(() => -1);

    let frame = 0;
    const read = () => {
      frame = 0;
      const tall = window.innerHeight;
      for (let i = 0; i < sheets.length - 1; i++) {
        const top = sheets[i + 1].getBoundingClientRect().top;
        const c = Math.round(Math.min(Math.max((tall - top) / tall, 0), 1) * 500) / 500;
        // Once the next sheet is wholly over it a sheet is not drawn at all,
        // so only the two or three sheets in the window ever cost anything
        // to draw. (The next sheet's round corners are behind the bar by
        // then, so nothing of the one underneath could show in them.)
        const gone = top < 1;
        const state = gone ? 2 : c;
        if (state === covered[i]) continue;
        covered[i] = state;
        const sheet = sheets[i];
        const lift = lifts[i];
        const shade = shades[i];
        sheet.style.visibility = gone ? "hidden" : "";
        const moving = c > 0 && c < 1;
        if (lift) {
          lift.style.transform = c ? `translateY(${(-c * tall * 0.06).toFixed(1)}px)` : "";
          lift.style.willChange = moving ? "transform" : "";
        }
        if (shade) {
          shade.style.opacity = (c * 0.32).toFixed(3);
          shade.style.display = c ? "block" : "";
        }
      }
      // The lake waits behind everything; it is only there near the end.
      const last = sheets[sheets.length - 1];
      if (close && last) {
        close.classList.toggle("is-near", last.getBoundingClientRect().bottom < tall * 2);
      }
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };

    const measure = (sheet: HTMLElement) => sheet.style.setProperty("--h", `${sheet.offsetHeight}px`);
    const sizes = new ResizeObserver((entries) => {
      for (const entry of entries) measure(entry.target as HTMLElement);
      ask();
    });
    for (const sheet of sheets) {
      measure(sheet);
      sizes.observe(sheet);
    }
    page.classList.add("is-stacked");
    read();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
      sizes.disconnect();
      page.classList.remove("is-stacked");
      close?.classList.remove("is-near");
      for (const sheet of sheets) sheet.style.visibility = "";
      for (const lift of lifts) {
        if (!lift) continue;
        lift.style.transform = "";
        lift.style.willChange = "";
      }
      for (const shade of shades) {
        if (!shade) continue;
        shade.style.opacity = "";
        shade.style.display = "";
      }
    };
  }, [root]);
}

type Tone = "stone" | "sage" | "plaster" | "cypress";

/**
 * One sheet. Links in the page land on the mark before it, not on the sheet:
 * a sheet that has been covered is held where it stopped, and a jump to it
 * would go there instead of to where it lies in the page.
 */
function Sheet({
  id,
  tone,
  className = "",
  children,
}: {
  id: string;
  tone: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      <span id={id} className="n13-mark" />
      <section className={`n13-sheet n13-${tone} ${className}`}>
        <div className="n13-lift">{children}</div>
        <i aria-hidden className="n13-shade" />
      </section>
    </>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  // White over the photograph; a strip of paper once the first sheet is up.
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
    <header className={`n13-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n13-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n13-bar-links">
        <a href="#thursday" className="n13-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n13-bar-far">
          Stay
        </a>
        <a href="#story" className="n13-bar-far">
          Our story
        </a>
        <a href="#questions" className="n13-bar-far">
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
    <>
      <span id="top" className="n13-mark" />
      <section className="n13-sheet n13-open" aria-label={couple.combined}>
        <div className="n13-lift">
          {/* Held where the home page holds it, over its small blurred copy
              until it has arrived. */}
          <div
            role="img"
            aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
            className="n13-open-photo"
            style={{ backgroundImage: openingPhotoLayers(heroImage) }}
          />
          <div className="n13-open-words">
            <h1 className="n13-names n13-rise" style={{ "--i": 0 } as CSSProperties}>
              {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
            </h1>
            <p className="n13-label n13-rise" style={{ "--i": 1 } as CSSProperties}>
              <span>{wedding.dateLong}</span>
              <span>{wedding.city}</span>
            </p>
          </div>
        </div>
        <i aria-hidden className="n13-shade" />
      </section>
    </>
  );
}

/* ── The days ───────────────────────────────────────────────────────────── */

type Day = {
  day: string;
  date: string;
  place: string;
  tone: Tone;
  photo: { src: string; alt: string; at?: string };
};

const DAYS: Day[] = [
  {
    day: "Thursday",
    date: "September 16",
    place: "Venue to be announced",
    tone: "sage",
    photo: {
      src: `${COMO}/aerial-evening.webp`,
      alt: "The sun going down behind the mountains of Lake Como",
      at: "50% 14%",
    },
  },
  {
    day: "Friday",
    date: "September 17",
    place: "Villa Pizzo",
    tone: "cypress",
    photo: { src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo from above the lake", at: "58% 58%" },
  },
  {
    day: "Saturday",
    date: "September 18",
    place: "Castello Durini",
    tone: "plaster",
    photo: {
      src: "/images/castello%20durini.webp",
      alt: "Castello Durini and its grounds, from the air",
      at: "62% 62%",
    },
  },
];

const programmeOf = (day: string): WeddingEvent[] => events.filter((event) => event.day === day);

/* ── The first sheet: the date, and the weekend in three lines ──────────── */

function TheDate() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  return (
    <Sheet id="date" tone="stone" className="n13-mid">
      <div className="n13-in n13-date">
        <FadeIn className="reveal-kids">
          <p className="n13-label">We’re getting married</p>
          <h2 className="n13-huge">
            <span>September 17</span> <span>&amp; 18, 2027</span>
          </h2>
          <p className="n13-title">{wedding.city}</p>
          <p className="n13-label n13-count">
            {line && (
              <span>
                <Roll value={days} />
                {line.text.replace(/^\d+/, "")}
              </span>
            )}
            {!line?.over && <AddToCalendar className="n13-link" />}
          </p>
        </FadeIn>
        <ul className="n13-days">
          {DAYS.map((day) => (
            <li key={day.day}>
              <FadeIn>
                <a href={`#${day.day.toLowerCase()}`}>
                  <span className="n13-days-day">{day.day}</span>
                  <span className="n13-label">{day.date}</span>
                  <span className="n13-days-place">{day.place}</span>
                </a>
              </FadeIn>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  );
}

/** One day: its photograph across the head of the sheet, then what happens. */
function DaySheet({ day }: { day: Day }) {
  const programme = programmeOf(day.day);
  const code = programme[0]?.dressCode ?? "";
  const shop = dressCodeShopping[code];
  const venue = venues.find((v) => v.day === day.day);
  return (
    <Sheet id={day.day.toLowerCase()} tone={day.tone} className="n13-day">
      <figure className="n13-day-photo">
        <img
          src={day.photo.src}
          alt={day.photo.alt}
          loading="lazy"
          decoding="async"
          style={{ objectPosition: day.photo.at }}
        />
      </figure>
      <div className="n13-in">
        <FadeIn className="n13-day-head">
          <div>
            <p className="n13-label">{day.date}, 2027</p>
            <h2 className="n13-huge">{day.day}</h2>
          </div>
          <div className="n13-day-place">
            <p className="n13-title">{day.place}</p>
            {venue && (
              <a href={mapOf(venue.mapsQuery)} {...outward} className="n13-label n13-link">
                Get directions
              </a>
            )}
          </div>
        </FadeIn>
        <ol className={`n13-run ${programme.length === 1 ? "is-one" : ""}`}>
          {programme.map((event) => (
            <li key={event.id}>
              <FadeIn>
                <h3 className="n13-title">{event.name}</h3>
                {event.optional && <p className="n13-label mt-2">Optional</p>}
                {event.description && <p className="n13-body mt-3">{event.description}</p>}
              </FadeIn>
            </li>
          ))}
        </ol>
        <FadeIn className="n13-wear">
          <div>
            <p className="n13-label">What to wear</p>
            <h3 className="n13-title mt-2">{code}</h3>
          </div>
          <p className="n13-body">{dressCodeNotes[code]}</p>
          {shop && (
            <div className="n13-shops">
              {shop.groups.map((group) => (
                <p key={group.heading} className="n13-body">
                  <span className="n13-label">Where to {group.heading.toLowerCase()}</span>
                  {group.links.map((link, i) => (
                    <span key={link.name}>
                      {i > 0 && ", "}
                      <a href={link.url} {...outward} className="n13-plain-link">
                        {link.name}
                      </a>
                    </span>
                  ))}
                </p>
              ))}
            </div>
          )}
        </FadeIn>
      </div>
    </Sheet>
  );
}

/* ── Getting there, and staying ─────────────────────────────────────────── */

function Stay() {
  return (
    <Sheet id="stay" tone="cypress" className="n13-mid">
      <div className="n13-in">
        <FadeIn>
          <h2 className="n13-huge">Travel &amp; stay</h2>
        </FadeIn>
        <div className="n13-two">
          <FadeIn>
            <p className="n13-label">Getting there</p>
            <p className="n13-lead mt-4">
              Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
              taking a taxi from Milan to Lake Como.
            </p>
            <p className="n13-label mt-12">Staying</p>
            <p className="n13-body mt-4 max-w-[46ch]">
              The wedding party and family will be staying at Hotel Como and The Padel Resort. We
              suggest booking accommodations in the vicinity of these hotels, as shuttle service will
              be provided back to them at the end of each wedding day. We’ve included some nearby
              hotels for your convenience.
            </p>
          </FadeIn>
          <ul className="n13-hotels">
            {hotels.map((hotel) => (
              <li key={hotel.name}>
                <FadeIn>
                  <h3 className="n13-title">{hotel.name}</h3>
                  <p className="n13-body mt-1">{hotel.address}</p>
                  <p className="mt-3 flex gap-7">
                    <a href={hotel.website} {...outward} className="n13-label n13-link">
                      Website
                    </a>
                    <a
                      href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                      {...outward}
                      className="n13-label n13-link"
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
    </Sheet>
  );
}

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <Sheet id="rsvp" tone="stone">
      <div className="n13-in n13-reply">
        <FadeIn>
          <h2 className="n13-huge">RSVP</h2>
          <p className="n13-lead mt-8">
            We’d be honored to have you celebrate with us. Please respond for each guest in your
            party by {rsvpDeadline}.
          </p>
        </FadeIn>
        {/* The home page's own form, in this page's ink and paper. */}
        <div className="mt-12 text-ink">
          <RsvpForm />
        </div>
      </div>
    </Sheet>
  );
}

const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

function Registry() {
  const venmoUrl = `https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`;
  // The scan code is drawn ahead of time for one exact link (venmoQr.ts).
  const showCode = venmoQr.url === venmoUrl;
  return (
    <Sheet id="registry" tone="sage" className="n13-mid">
      <FadeIn className="n13-in n13-reply">
        <h2 className="n13-huge">Gifts</h2>
        <p className="n13-lead mt-8">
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
            <p className="n13-label">Venmo</p>
            <p className="n13-title mt-2">@{venmoHandle}</p>
            <a href={venmoUrl} {...outward} className="n13-label n13-link mt-4">
              Open Venmo
            </a>
          </div>
        </div>
      </FadeIn>
    </Sheet>
  );
}

/* ── The years: one row, moved by hand ──────────────────────────────────── */

function Years() {
  const row = useRef<HTMLUListElement>(null);
  // Which ends the row can still move towards, for the two buttons.
  const [ends, setEnds] = useState({ back: false, on: true });
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const read = () =>
      setEnds({
        back: el.scrollLeft > 8,
        on: el.scrollLeft < el.scrollWidth - el.clientWidth - 8,
      });
    read();
    el.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      el.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);
  const move = (way: 1 | -1) => {
    const el = row.current;
    const card = el?.querySelector<HTMLElement>("li");
    if (!el || !card) return;
    const step = card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
    const fit = Math.max(1, Math.floor(el.clientWidth / step) - 1);
    el.scrollBy({ left: way * step * fit, behavior: still() ? "auto" : "smooth" });
  };
  return (
    <Sheet id="story" tone="plaster" className="n13-story">
      <div className="n13-in">
        <FadeIn className="n13-story-head">
          <h2 className="n13-huge">Our story</h2>
          <p className="n13-steps">
            <button type="button" className="n13-label n13-link" onClick={() => move(-1)} disabled={!ends.back}>
              Prev
            </button>
            <button type="button" className="n13-label n13-link" onClick={() => move(1)} disabled={!ends.on}>
              Next
            </button>
          </p>
        </FadeIn>
      </div>
      <FadeIn>
        <ul className="n13-years" ref={row}>
          {story.map((moment) => (
            <li key={moment.year}>
              {moment.photo && (
                <img
                  src={moment.photo}
                  alt={`Sophia and Rohit in ${moment.year}`}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  style={{ objectPosition: moment.focus }}
                />
              )}
              <p className="n13-year">{moment.year}</p>
              <p className="n13-body mt-2">{moment.caption}</p>
            </li>
          ))}
        </ul>
      </FadeIn>
    </Sheet>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Questions() {
  return (
    <Sheet id="questions" tone="stone" className="n13-last">
      <div className="n13-in">
        <FadeIn>
          <h2 className="n13-huge">Questions</h2>
        </FadeIn>
        <div className="n13-asks">
          {faqs.map((faq) => (
            <FadeIn key={faq.question}>
              <details className="n13-ask">
                <summary>
                  <span className="n13-title">{faq.question}</span>
                  <span aria-hidden className="n13-ask-mark" />
                </summary>
                <p className="n13-body max-w-[62ch] pb-7">{faq.answer}</p>
              </details>
            </FadeIn>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

/* ── The close: the lake, left when the last sheet has gone ─────────────── */

function Close() {
  return (
    <section id="closing" className="n13-close" aria-label="See you in Como">
      <img
        src={`${COMO}/sail.webp`}
        alt="A sailing boat alone on Lake Como, mountains behind it"
        decoding="async"
      />
      <div className="n13-close-words">
        <p className="n13-huge">See you in Como</p>
        <p className="n13-label">
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
      </div>
      {/* The lake photographs are free to use; the page says where they are from. */}
      <p className="n13-credits">Photographs of the lake from Unsplash.</p>
    </section>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  const page = useRef<HTMLDivElement>(null);
  useStack(page);
  return (
    <div className="n13" ref={page}>
      <Bar />
      <main id="main" className="n13-stack">
        <Opening />
        <TheDate />
        {DAYS.map((day) => (
          <DaySheet key={day.day} day={day} />
        ))}
        <Stay />
        <Rsvp />
        {showRegistry && <Registry />}
        <Years />
        <Questions />
      </main>
      <Close />
    </div>
  );
}
