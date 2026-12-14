import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link } from "react-router";

import { AddToCalendar } from "~/components/AddToCalendar";
import { RsvpForm } from "~/components/RsvpForm";
import { venmoQr } from "~/data/venmoQr";
import {
  couple,
  dressCodeNotes,
  dressCodeShopping,
  events,
  faqs,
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

/* The fourth new version of the site, whole (new4.css has the idea of it).
   It is built from the engagement photographs, taken in Central Park in
   October 2026: public/images/engagement holds the ones used here, made
   smaller for the web (the full-size files are kept out of the site).
   The places of the weekend have their own photographs (public/images/como).
   Every photograph is shown as it was taken. */

const SHOOT = "/images/engagement";
const COMO = "/images/como";
const PARK = "Central Park, New York";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

type Photo = {
  src: string;
  /** A small copy, shown at once while the full one loads. */
  small?: string;
  alt: string;
  /** What to keep in view when the photograph is cut to a tall shape. */
  at?: string;
  caption?: string;
  /** Wider than tall, so it is shown that way in the page on a phone. */
  wide?: boolean;
};

/** One of the engagement photographs, by the number of its file. */
function shot(n: string, alt: string, more: Partial<Photo> = {}): Photo {
  return { src: `${SHOOT}/${n}.webp`, small: `${SHOOT}/${n}-s.webp`, alt, caption: PARK, ...more };
}

const OPENING = shot("066", "Sophia looks back, smiling, as she and Rohit walk hand in hand across Bethesda Terrace", {
  at: "42% 62%",
  caption: "Bethesda Terrace, Central Park",
});
const TRAVEL = shot("126", "Sophia and Rohit walking down the middle of an empty avenue", {
  caption: "New York",
});
const REPLY = shot("136", "Sophia and Rohit sitting on the steps of a brownstone, smiling", {
  caption: "New York",
});
const GIFT = shot("097", "Their hands reaching for each other over the lake, her ring catching the light", {
  wide: true,
});
const ASK = shot("105", "The two of them in silhouette by the lake, the towers of the San Remo above the trees");
const LAST = shot("103", "Rohit lifting Sophia by the lake, in silhouette against the water");

/** The engagement photographs, in the order of the morning's walk. */
const SHOTS: Photo[] = [
  shot("014", "Walking hand in hand under the elms of the Mall"),
  shot("003", "Sophia's hand on Rohit's cheek, on a park bench"),
  shot("016", "A kiss above Bethesda Terrace, between its stone piers", { at: "49% 50%", wide: true }),
  shot("020", "Walking down towards the arches of the terrace"),
  shot("023", "The two of them on the terrace steps, seen through an arch of the arcade"),
  shot("027", "A kiss in the archway, in silhouette"),
  shot("030", "Standing together before the painted tiles of the arcade"),
  shot("038", "Walking through the arcade, hand in hand"),
  shot("037", "The same walk, blurred with movement"),
  shot("051", "Coming down the great stair of the terrace under autumn trees", { at: "57% 50%", wide: true }),
  shot("055", "Sophia laughing, her hand on Rohit's chest"),
  shot("061", "Sophia sitting on the balustrade, Rohit standing close"),
  shot("062", "Across the terrace with the sun coming through the trees"),
  OPENING,
  shot("069", "Seen from above, walking over the brick of the terrace"),
  shot("073", "On a path under yellow leaves"),
  shot("077", "Rohit's arms around Sophia beside the lake", { at: "50% 30%" }),
  shot("080", "On Bow Bridge, framed by leaves", { at: "50% 50%", wide: true }),
  shot("082", "The two of them leaning on the rail of Bow Bridge"),
  shot("093", "Sophia on Bow Bridge in the morning sun"),
  shot("043", "Rohit, laughing, against a stone pier"),
  GIFT,
  shot("098", "Their hands together, her ring against the satin of her dress"),
  LAST,
  ASK,
  shot("110", "Holding both hands by the water, Bow Bridge behind"),
  shot("114", "Walking the path beside the lake, Bow Bridge behind them", { at: "66% 50%", wide: true }),
  shot("117", "Under a lamp post with the sun behind", { caption: "New York" }),
  shot("121", "Crossing the avenue hand in hand", { caption: "New York" }),
  TRAVEL,
  shot("129", "Sharing a slice of pizza on the steps of a brownstone", { caption: "New York" }),
  shot("007", "Her ring on the pizza box", { caption: "New York" }),
  REPLY,
  shot("140", "Close together on the steps, laughing", { caption: "New York" }),
  shot("146", "An embrace on the steps, the street beyond", { at: "45% 50%", wide: true, caption: "New York" }),
  shot("151", "Rohit lifting Sophia on the steps of a brownstone", { caption: "New York" }),
];
/** The three frames the page opens on (wide screens): one walk across
 * Bethesda Terrace. */
const TRIO: Photo[] = [SHOTS[12], OPENING, SHOTS[14]];
/** The photograph across the page after the weekend. */
const BAND = SHOTS[26];

/** Each day's photograph, and any smaller ones of its place. The welcome
 * evening, whose place is still to come, has the lake itself. */
const DAY_PHOTOS: Record<string, { main: Photo; more?: Photo[] }> = {
  Thursday: {
    main: { src: `${COMO}/aerial-evening.webp`, alt: "Lake Como from the air in the evening", caption: "Lake Como" },
  },
  Friday: {
    main: {
      src: "/images/villa_pizzo.jpeg",
      alt: "Villa Pizzo from above the lake",
      at: "64% 50%",
      caption: "Villa Pizzo",
      wide: true,
    },
    more: [
      { src: `${COMO}/pizzo-balcony.webp`, alt: "Statues along a balcony at Villa Pizzo", caption: "Villa Pizzo" },
      { src: `${COMO}/pizzo-roses.webp`, alt: "Roses in the gardens, the lake beyond", caption: "Villa Pizzo" },
      { src: `${COMO}/pizzo-walk.webp`, alt: "A walk between the villa's buildings", caption: "Villa Pizzo" },
      { src: `${COMO}/pizzo-steps.jpg`, alt: "Garden steps beside the water", caption: "Villa Pizzo" },
      { src: `${COMO}/pizzo-tree.jpg`, alt: "A tree in flower on the lawn", caption: "Villa Pizzo" },
      { src: `${COMO}/pizzo-houses.jpg`, alt: "The villa's houses among the trees", caption: "Villa Pizzo" },
    ],
  },
  Saturday: {
    main: {
      src: "/images/castello%20durini.webp",
      alt: "Castello Durini and its grounds, from the air",
      at: "66% 50%",
      caption: "Castello Durini",
      wide: true,
    },
  },
};

/** Each year of the story, as a photograph for beside the page. */
const YEARS: Photo[] = story.map((moment) => ({
  src: moment.photo ?? "",
  alt: "",
  at: moment.focus,
  caption: moment.year,
}));

type Day = {
  name: string;
  date: string;
  venue?: string;
  dressCode: string;
  events: WeddingEvent[];
};
const DAYS = events.reduce<Day[]>((days, event) => {
  const last = days[days.length - 1];
  if (last && last.name === event.day) last.events.push(event);
  else {
    days.push({
      name: event.day,
      date: event.date,
      venue: event.venue,
      dressCode: event.dressCode,
      events: [event],
    });
  }
  return days;
}, []);

/* ── What the parts of the page share ───────────────────────────────────── */

/** Opens a photograph whole, among the others of its set. */
const LightCtx = createContext<(photos: Photo[], index: number) => void>(() => {});

/** Marks its element `n4-in` the first time it comes into view. */
function Rise({
  as = "div",
  className = "",
  delay,
  children,
}: {
  as?: string;
  className?: string;
  delay?: number;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add("n4-in");
        observer.disconnect();
      },
      { threshold: 0.08, rootMargin: "0px 0px -5% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return createElement(
    as,
    {
      ref,
      className: `n4-rise ${className}`,
      style: delay ? ({ "--d": `${delay}s` } as CSSProperties) : undefined,
    },
    children,
  );
}

/** A photograph in the page, with where it was taken under it. */
function Shot({
  photo,
  eager,
  plain,
  className = "",
}: {
  photo: Photo;
  eager?: boolean;
  /** Without the line under it. */
  plain?: boolean;
  className?: string;
}) {
  return (
    <figure className={`n4-shot ${photo.wide ? "is-wide" : ""} ${className}`}>
      <div className="n4-shot-img">
        <img
          src={photo.src}
          alt={photo.alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          style={photo.at ? { objectPosition: photo.at } : undefined}
        />
      </div>
      {photo.caption && !plain && <figcaption>{photo.caption}</figcaption>}
    </figure>
  );
}

/** Small photographs; choosing one opens it whole. */
function Thumbs({ photos, small }: { photos: Photo[]; small?: boolean }) {
  const open = useContext(LightCtx);
  return (
    <ul className={`n4-thumbs ${small ? "is-small" : ""}`}>
      {photos.map((photo, i) => (
        <li key={photo.src}>
          <button type="button" aria-label={`See whole: ${photo.alt}`} onClick={() => open(photos, i)}>
            <img
              src={photo.small ?? photo.src}
              alt=""
              loading="lazy"
              decoding="async"
              style={photo.at ? { objectPosition: photo.at } : undefined}
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ── A photograph seen whole ────────────────────────────────────────────── */

function Lightbox({
  photos,
  index,
  onMove,
  onClose,
}: {
  photos: Photo[];
  index: number;
  onMove: (by: number) => void;
  onClose: () => void;
}) {
  const photo = photos[index];
  const close = useRef<HTMLButtonElement>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(0);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const root = document.documentElement;
    const was = root.style.overflow;
    const paper = root.style.backgroundColor;
    root.style.overflow = "hidden";
    // A phone browser paints the strips round the page in this colour.
    root.style.backgroundColor = "#0b0b0b";
    return () => {
      root.style.overflow = was;
      root.style.backgroundColor = paper;
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onMove(1);
      else if (e.key === "ArrowLeft") onMove(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onMove]);

  return (
    <div
      className="n4-light"
      role="dialog"
      aria-modal="true"
      aria-label={`Photograph ${index + 1} of ${photos.length}`}
      onPointerDown={(e) => {
        press.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const from = press.current;
        press.current = null;
        if (!from) return;
        const dx = e.clientX - from.x;
        const dy = e.clientY - from.y;
        // Sideways for the next or the one before; down to put it away.
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          swiped.current = Date.now();
          onMove(dx < 0 ? 1 : -1);
        } else if (dy > 90 && dy > Math.abs(dx) * 1.5) {
          swiped.current = Date.now();
          onClose();
        }
      }}
    >
      <div className="n4-light-bar">
        <p className="n4-label [font-variant-numeric:lining-nums]">
          {index + 1} / {photos.length}
        </p>
        <button ref={close} type="button" className="n4-label" onClick={onClose}>
          Close
        </button>
      </div>
      <div
        className="n4-light-stage"
        onClick={(e) => {
          // Beside the photograph, not on it, and not at the end of a swipe.
          if (e.target === e.currentTarget && Date.now() - swiped.current > 400) onClose();
        }}
      >
        <img key={photo.src} src={photo.src} alt={photo.alt} draggable={false} />
      </div>
      <div className="n4-light-bar">
        <button type="button" className="n4-label" onClick={() => onMove(-1)}>
          Previous
        </button>
        {photo.caption && <p className="n4-label hidden sm:block">{photo.caption}</p>}
        <button type="button" className="n4-label" onClick={() => onMove(1)}>
          Next
        </button>
      </div>
    </div>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Nav({ showRegistry }: { showRegistry: boolean }) {
  const links = [
    { to: "#events", label: "The Weekend" },
    { to: "#logistics", label: "Travel" },
    ...(showRegistry ? [{ to: "#registry", label: "Registry" }] : []),
    { to: "#our-story", label: "Our Story" },
    { to: "#photographs", label: "Photographs" },
    { to: "#faq", label: "Questions" },
  ];
  const [menu, setMenu] = useState(false);
  // On a phone: away on the way down the page, back on the way up.
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 80) setAway(false);
      else if (y - last > 8) setAway(true);
      else if (last - y > 8) setAway(false);
      else return;
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const root = document.documentElement;
    const was = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = was;
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);
  return (
    <>
      <header className={`n4-nav ${away ? "is-away" : ""}`}>
        <Link to="#top" aria-label="Back to the top" className="n4-mark">
          S <i>&amp;</i> R
        </Link>
        <nav aria-label="Sections" className="n4-nav-links">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="n4-label">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="n4-nav-end">
          <Link to="#rsvp" className="n4-label n4-nav-rsvp">
            RSVP
          </Link>
          <button
            type="button"
            className="n4-label n4-nav-menu"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            Menu
          </button>
        </div>
      </header>
      {menu && (
        <div className="n4-menu" role="dialog" aria-modal="true" aria-label="Sections">
          <div className="n4-menu-bar">
            <span className="n4-mark !block">
              S <i>&amp;</i> R
            </span>
            <button type="button" className="n4-label !text-[color:var(--ink)]" autoFocus onClick={() => setMenu(false)}>
              Close
            </button>
          </div>
          <nav aria-label="Sections">
            {[...links, { to: "#rsvp", label: "RSVP" }].map((link, i) => (
              <Link
                key={link.to}
                to={link.to}
                style={{ "--i": i } as CSSProperties}
                onClick={() => setMenu(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}

/* ── The opening ────────────────────────────────────────────────────────── */

function Opening() {
  return (
    <section id="top" className="n4-open">
      {/* A phone has this one photograph; a wide screen the three below. */}
      <Shot photo={OPENING} eager className="n4-open-shot" />
      <div className="n4-open-in">
        <p className="n4-label">The wedding of</p>
        <h1 className="n4-names" aria-label={couple.combined}>
          <span aria-hidden>
            <span style={{ "--i": 0 } as CSSProperties}>{couple.partnerOne}</span>
          </span>
          <span aria-hidden>
            <span style={{ "--i": 1 } as CSSProperties}>
              <i>&amp;</i> {couple.partnerTwo}
            </span>
          </span>
        </h1>
        <p className="n4-open-date">
          <span className="n4-label">{wedding.dateLong}</span>
          <span className="n4-label">{wedding.city}</span>
        </p>
      </div>
      <div className="n4-trio">
        {TRIO.map((photo, i) => (
          <div key={photo.src}>
            <img
              src={photo.src}
              alt={photo.alt}
              loading="lazy"
              decoding="async"
              style={{ "--i": i } as CSSProperties}
            />
          </div>
        ))}
      </div>
      <p className="n4-trio-cap n4-label">Bethesda Terrace, Central Park</p>
    </section>
  );
}

/* ── The weekend ────────────────────────────────────────────────────────── */

function Weekend() {
  return (
    <section id="events" className="n4-sec">
      <div className="n4-wrap">
        <div className="n4-head">
          <Rise>
            <p className="n4-label">Events</p>
            <h2 className="n4-display mt-4">The weekend</h2>
          </Rise>
          <Rise as="p" className="n4-body" delay={0.1}>
            Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding
            celebrations. Exact timing of events and details to come. Each day has its own dress
            code. We kindly ask you to refrain from wearing white (or colors like white) and red to
            wedding events. When in doubt, dress to impress!
          </Rise>
        </div>

        <div className="n4-days">
          {DAYS.map((day, i) => {
            const photos = DAY_PHOTOS[day.name];
            const venue = venues.find((v) => v.name === day.venue);
            const shopping = dressCodeShopping[day.dressCode];
            return (
              <article key={day.name} id={day.name.toLowerCase()} className="n4-day">
                <Rise delay={i * 0.08}>
                  <Shot photo={photos.main} plain className="n4-bleed" />
                </Rise>
                <div className="n4-day-head">
                  <h3 className="n4-display">{day.name}</h3>
                  <p className="n4-label">{day.date}</p>
                </div>

                <div className="n4-pair mt-8">
                  <div>
                    <p className="n4-label">Where</p>
                    <p className="n4-title mt-2">{day.venue}</p>
                    {venue && (
                      <a href={mapOf(venue.mapsQuery)} {...outward} className="n4-label n4-link mt-4 inline-block">
                        Get Directions
                      </a>
                    )}
                  </div>
                  <div>
                    <p className="n4-label">Attire</p>
                    <p className="n4-title mt-2">{day.dressCode}</p>
                  </div>
                </div>

                <div className="mt-7">
                  {dressCodeNotes[day.dressCode] && <p className="n4-body">{dressCodeNotes[day.dressCode]}</p>}
                  {shopping && (
                    <div className="mt-5">
                      <p className="n4-body">{shopping.intro}</p>
                      <div className="mt-6 flex flex-wrap gap-x-12 gap-y-6">
                        {shopping.groups.map((group) => (
                          <div key={group.heading}>
                            <p className="n4-label">{group.heading}</p>
                            <ul className="mt-3 space-y-2">
                              {group.links.map((link) => (
                                <li key={link.url}>
                                  <a href={link.url} {...outward} className="n4-title n4-link text-xl">
                                    {link.name}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <ol className="n4-events">
                  {day.events.map((event) => (
                    <li key={event.id}>
                      <h4 className="n4-title">
                        {event.name}
                        {event.optional && <span className="n4-label ml-4 align-middle">Optional</span>}
                      </h4>
                      {event.description && <p className="n4-body mt-2">{event.description}</p>}
                    </li>
                  ))}
                </ol>

                {photos.more && (
                  <div className="mt-8">
                    <Thumbs photos={photos.more} small />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** One photograph across the whole page. */
function Band({ photo }: { photo: Photo }) {
  return (
    <figure className="n4-band">
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        decoding="async"
        style={photo.at ? { objectPosition: photo.at } : undefined}
      />
    </figure>
  );
}

/* ── Travel and stay ────────────────────────────────────────────────────── */

function Logistics() {
  return (
    <section id="logistics" className="n4-sec">
      <div className="n4-wrap n4-split is-flipped">
        <Shot photo={TRAVEL} className="n4-bleed" />
        <div>
          <Rise>
            <p className="n4-label">Logistics</p>
            <h2 className="n4-display mt-4">Getting there</h2>
          </Rise>

          <div className="n4-pair mt-12">
            <Rise>
              <h3 className="n4-title">Travel</h3>
              <p className="n4-body mt-4">
                Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan
                and taking a taxi or train from Milan to Lake Como.
              </p>
            </Rise>
            <Rise delay={0.08}>
              <h3 className="n4-title">Stay</h3>
              <p className="n4-body mt-4">
                The wedding party and family will be staying at Hotel Como and The Padel Resort. We
                suggest booking accommodations in the vicinity of these hotels, as shuttle service
                will be provided back to them at the end of each wedding day. We've included some
                nearby hotels for your convenience.
              </p>
            </Rise>
          </div>

          <ul className="n4-rows mt-12">
            {hotels.map((hotel, i) => (
              <Rise as="li" key={hotel.name} delay={i * 0.05}>
                <div>
                  <h4 className="n4-title">{hotel.name}</h4>
                  <p className="mt-1 text-[0.9375rem] text-[color:var(--grey)]">{hotel.address}</p>
                </div>
                <p className="n4-label flex gap-7">
                  <a href={hotel.website} {...outward} className="n4-link">
                    Website
                  </a>
                  <a href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)} {...outward} className="n4-link">
                    Map
                  </a>
                </p>
              </Rise>
            ))}
          </ul>

          <Rise as="h3" className="n4-title mt-16">
            Celebrate
          </Rise>
          <ul className="n4-rows mt-6">
            {venues.map((venue, i) => (
              <Rise as="li" key={venue.name} delay={i * 0.05}>
                <div>
                  <p className="n4-label">{venue.day}</p>
                  <h4 className="n4-title mt-1">{venue.name}</h4>
                </div>
                <p className="n4-label">
                  <a href={mapOf(venue.mapsQuery)} {...outward} className="n4-link">
                    Get Directions
                  </a>
                </p>
              </Rise>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="n4-sec n4-rule">
      <div className="n4-wrap n4-split">
        <Shot photo={REPLY} className="n4-bleed" />
        <div>
          <Rise>
            <p className="n4-label">Kindly reply</p>
            <h2 className="n4-display mt-4">RSVP</h2>
            <p className="n4-body mt-6 max-w-[44ch]">
              We'd be honored to have you celebrate with us. Please respond for each guest in your
              party by {rsvpDeadline}.
            </p>
          </Rise>
          {/* The home page's own form: it takes this page's ink and paper. */}
          <div className="mt-12 text-ink">
            <RsvpForm />
          </div>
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
    <section id="registry" className="n4-sec n4-rule">
      <div className="n4-wrap n4-split is-flipped is-level">
        <Shot photo={GIFT} className="n4-bleed" />
        <div>
          <Rise>
            <p className="n4-label">Registry</p>
            <h2 className="n4-display mt-4">
              Your presence
              <br />
              is the gift
            </h2>
          </Rise>
          <Rise delay={0.08}>
            <p className="n4-body n4-measure mt-8">
              We don't have a registry, as celebrating with our family and closest friends is the
              greatest gift we could ask for. Should you wish to give something, we'd be grateful
              for a contribution to our honeymoon fund.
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
                <a href={venmoUrl} {...outward} className="n4-label n4-link mt-4 inline-block">
                  Open Venmo
                </a>
              </div>
            </div>
          </Rise>
        </div>
      </div>
    </section>
  );
}

/* ── Our story ──────────────────────────────────────────────────────────── */

/** A year of the story. On a wide screen it puts its photograph in the
 * frame beside the list while it lies across the middle of the window. */
function Year({
  year,
  caption,
  photo,
  show,
}: {
  year: string;
  caption: string;
  photo: Photo;
  show: (photo: Photo) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        el.classList.toggle("is-here", entry.isIntersecting);
        if (entry.isIntersecting) show(photo);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [photo, show]);
  return (
    <article ref={ref} className="n4-year">
      {photo.src && <Shot photo={photo} plain />}
      <div className="n4-year-in">
        <p className="n4-year-num">{year}</p>
        <p className="n4-body">{caption}</p>
      </div>
    </article>
  );
}

type Shown = { photo: Photo; key: number };

function FrameLayer({ photo, first }: { photo: Photo; first: boolean }) {
  const [on, setOn] = useState(first);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (img.current?.complete) setOn(true);
  }, []);
  return (
    <div className={`n4-layer ${on ? "is-on" : ""}`}>
      <img
        ref={img}
        src={photo.src}
        alt=""
        decoding="async"
        style={{ objectPosition: photo.at }}
        onLoad={() => setOn(true)}
      />
    </div>
  );
}

function Story() {
  // The photographs in the frame, the newest last (it lies over the rest).
  const [layers, setLayers] = useState<Shown[]>([{ photo: YEARS[0], key: 0 }]);
  const show = useCallback((photo: Photo) => {
    if (!photo.src || !window.matchMedia("(min-width: 1024px)").matches) return;
    setLayers((now) => {
      const top = now[now.length - 1];
      if (top.photo.src === photo.src) return now;
      return [...now.slice(-3), { photo, key: top.key + 1 }];
    });
  }, []);
  return (
    <section id="our-story" className="n4-sec n4-rule">
      <div className="n4-wrap">
        <Rise>
          <p className="n4-label">Our Story</p>
          <h2 className="n4-display mt-4">Twelve years together</h2>
        </Rise>
        <div className="n4-story">
          <div className="n4-years">
            {story.map((moment, i) => (
              <Year key={moment.year} year={moment.year} caption={moment.caption} photo={YEARS[i]} show={show} />
            ))}
          </div>
          <div className="n4-frame" aria-hidden>
            {layers.map((shown) => (
              <FrameLayer key={shown.key} photo={shown.photo} first={shown.key === 0} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── The engagement photographs ─────────────────────────────────────────── */

function Photographs() {
  return (
    <section id="photographs" className="n4-sec n4-rule">
      <div className="n4-wrap">
        <div className="n4-head">
          <Rise>
            <p className="n4-label">Engagement photographs</p>
            <h2 className="n4-display mt-4">
              One morning
              <br />
              in Central Park
            </h2>
          </Rise>
          <Rise as="p" className="n4-body" delay={0.1}>
            October 2026. Choose any photograph to see it whole.
          </Rise>
        </div>
        <Rise className="mt-12" delay={0.08}>
          <Thumbs photos={SHOTS} />
        </Rise>
      </div>
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`n4-q ${open ? "is-open" : ""}`}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-baseline justify-between gap-8 py-5 text-left"
        >
          <span className="n4-title">{question}</span>
          <span aria-hidden className="n4-label shrink-0">
            {open ? "Close" : "Open"}
          </span>
        </button>
      </h3>
      <div className="n4-q-panel">
        <div>
          <p className="n4-body pb-7">{answer}</p>
        </div>
      </div>
    </div>
  );
}

function Questions() {
  return (
    <section id="faq" className="n4-sec n4-rule">
      <div className="n4-wrap n4-qgrid">
        <Rise>
          <p className="n4-label">FAQ</p>
          <h2 className="n4-display mt-4">Questions</h2>
          <p className="n4-body mt-6 max-w-[34ch]">
            Still have a question? Reach out to us any time — we're happy to help.
          </p>
        </Rise>
        <div>
          {faqs.map((faq) => (
            <Question key={faq.question} {...faq} />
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
  return (
    <section id="closing" className="n4-sec n4-rule">
      <div className="n4-wrap n4-split is-level">
        <Shot photo={LAST} className="n4-bleed" />
        <div>
          <Rise as="p" className="n4-close-line">
            See you
            <br />
            in Como
          </Rise>
          <Rise className="mt-10 flex flex-col items-start gap-4" delay={0.1}>
            <p className="n4-label !text-[color:var(--ink)]">
              {wedding.dateLong} · {wedding.city}
            </p>
            {line && <p className="n4-label">{line.text}</p>}
            {!line?.over && (
              <p className="n4-label">
                <AddToCalendar className="n4-link" />
              </p>
            )}
          </Rise>
        </div>
      </div>
    </section>
  );
}

/** The Wikimedia Commons photographs are under a licence that asks for their
 * makers to be named. */
function Credits() {
  return (
    <footer className="n4-credits">
      Villa Pizzo garden photographs by Chiyako92, from{" "}
      <a href="https://commons.wikimedia.org/wiki/File:Villa_Pizzo_13.jpg" {...outward}>
        Wikimedia Commons
      </a>{" "}
      (CC BY-SA 4.0), resized. Other photographs of the lake and Villa Pizzo from Unsplash.
    </footer>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  const [light, setLight] = useState<{ photos: Photo[]; index: number } | null>(null);
  const open = useCallback((photos: Photo[], index: number) => setLight({ photos, index }), []);
  const move = useCallback(
    (by: number) =>
      setLight((now) =>
        now && { ...now, index: (now.index + by + now.photos.length) % now.photos.length },
      ),
    [],
  );
  const close = useCallback(() => setLight(null), []);

  return (
    <LightCtx.Provider value={open}>
      <div className="n4">
        <Nav showRegistry={showRegistry} />
        <main id="main">
          <Opening />
          <Weekend />
          <Band photo={BAND} />
          <Logistics />
          <Rsvp />
          {showRegistry && <Registry />}
          <Story />
          <Photographs />
          <Questions />
          <Close />
        </main>
        <Credits />
        {light && <Lightbox {...light} onMove={move} onClose={close} />}
      </div>
    </LightCtx.Provider>
  );
}
