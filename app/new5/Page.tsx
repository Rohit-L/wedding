import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";

import { AddToCalendar } from "~/components/AddToCalendar";
import { FadeIn } from "~/components/FadeIn";
import { Roll } from "~/components/Roll";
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
import { glideTo } from "~/lib/glide";

/* The fifth new version of the site, whole (new5.css has the idea of it).
   The lake and the two venues lead: the film of the lake and the photographs
   in public/images/como (CREDITS.md there says where each came from). The
   engagement photographs (public/images/engagement) come second. */

const COMO = "/images/como";
const SHOOT = "/images/engagement";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Photo = {
  src: string;
  /** A small copy, for where the photograph is shown small. */
  small?: string;
  alt: string;
  /** What to keep in view when the photograph is cut to another shape. */
  at?: string;
  caption?: string;
};

/** One of the engagement photographs, by the number of its file. */
function shot(n: string, alt: string, more: Partial<Photo> = {}): Photo {
  return {
    src: `${SHOOT}/${n}.webp`,
    small: `${SHOOT}/${n}-s.webp`,
    alt,
    caption: "Central Park, New York",
    ...more,
  };
}
const place = (file: string, alt: string, caption: string, at?: string): Photo => ({
  src: file.startsWith("/") ? file : `${COMO}/${file}`,
  alt,
  caption,
  at,
});

/** What the page opens on, one after another: the lake, then the two houses. */
const PLACES: { film?: string; poster?: string; src?: string; at?: string; name: string; day?: string }[] = [
  { film: "/media/hero.mp4", poster: `${COMO}/hero-first.webp`, name: "Lake Como" },
  { src: "/images/villa_pizzo.jpeg", at: "62% 56%", name: "Villa Pizzo", day: "Friday" },
  { src: "/images/castello%20durini.webp", at: "64% 62%", name: "Castello Durini", day: "Saturday" },
];

/** Each day's place, in photographs. The welcome evening, whose place is
 * still to come, has the lake itself. */
const DAY_PHOTOS: Record<string, { label: string; photos: Photo[] }> = {
  Thursday: {
    label: "Lake Como",
    photos: [
      place("aerial-dusk-1.webp", "Lake Como from the air at dusk", "Lake Como"),
      place("aerial-day-2.webp", "Lake Como and its mountains from the air", "Lake Como"),
      place("aerial-mist.webp", "The lake from the air in morning haze", "Lake Como"),
      place("aerial-dusk-2.webp", "The lake and its shore from the air as the light goes", "Lake Como"),
    ],
  },
  Friday: {
    label: "Villa Pizzo",
    photos: [
      place("/images/villa_pizzo.jpeg", "Villa Pizzo from above the lake", "Villa Pizzo", "58% 55%"),
      place("pizzo-facade.webp", "The front of Villa Pizzo above its glasshouse", "Villa Pizzo"),
      place("pizzo-shore.webp", "Villa Pizzo at the edge of the lake", "Villa Pizzo"),
      place("pizzo-roses.webp", "Roses in the gardens, the lake beyond", "Villa Pizzo"),
      place("pizzo-garden.webp", "The gardens of Villa Pizzo, the lake and hills beyond", "Villa Pizzo"),
      place("pizzo-6.jpg", "A stair and fountain in the gardens", "Villa Pizzo"),
      place("pizzo-walk.webp", "A walk between the villa's buildings", "Villa Pizzo"),
      place("pizzo-8.jpg", "A lawn under the trees of the park", "Villa Pizzo"),
      place("pizzo-lake.jpg", "Villa Pizzo seen from the water", "Villa Pizzo"),
    ],
  },
  Saturday: {
    label: "Castello Durini",
    photos: [
      place("/images/castello%20durini.webp", "Castello Durini and its grounds, from the air", "Castello Durini", "62% 60%"),
      place("durini-hill.webp", "Castello Durini on its hill in the evening light", "Castello Durini", "70% 60%"),
      place("durini-garden.jpg", "A fountain in the Italian garden of Castello Durini", "Castello Durini", "50% 38%"),
    ],
  },
};

const WALK = shot("066", "Sophia looks back, smiling, as she and Rohit walk hand in hand across Bethesda Terrace", {
  at: "42% 60%",
});
const EVENING = place("aerial-evening.webp", "Lake Como from the air in the evening", "Lake Como");
const BAND = place("aerial-day-1.webp", "Lake Como from the air on a clear day", "Lake Como");
const BOAT = place("boat-bow.webp", "The lake over the bow of a wooden boat", "Lake Como");
const GIFT = shot("097", "Their hands reaching for each other over the water, her ring catching the light");
const LAST = place("aerial-dusk-3.webp", "The sun low over Lake Como, from the air", "Lake Como");

/** The engagement photographs that pass in a row, in the order of the morning. */
const REEL: Photo[] = [
  shot("014", "Walking hand in hand under the elms of the Mall"),
  shot("023", "The two of them on the terrace steps, seen through an arch of the arcade"),
  shot("030", "Standing together before the painted tiles of the arcade"),
  shot("038", "Walking through the arcade, hand in hand"),
  shot("055", "Sophia laughing, her hand on Rohit's chest"),
  shot("061", "Sophia sitting on the balustrade, Rohit standing close"),
  WALK,
  shot("069", "Seen from above, walking over the brick of the terrace"),
  shot("077", "Rohit's arms around Sophia beside the lake"),
  shot("082", "The two of them leaning on the rail of Bow Bridge"),
  shot("103", "Rohit lifting Sophia by the lake, in silhouette against the water"),
  shot("105", "The two of them in silhouette by the lake, towers above the trees"),
  shot("110", "Holding both hands by the water, Bow Bridge behind"),
  shot("121", "Crossing the avenue hand in hand", { caption: "New York" }),
  shot("136", "Sitting on the steps of a brownstone, smiling", { caption: "New York" }),
  shot("151", "Rohit lifting Sophia on the steps of a brownstone", { caption: "New York" }),
];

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

/**
 * Marks its element `is-in` the first time it comes into view. `kind` is the
 * class that says how it then arrives (new5.css, "Arriving"): `n5-rise` for a
 * block that comes up whole, `n5-group` for one whose parts come up in turn,
 * `n5-row` for a line of a list, `n5-words`, `n5-push`.
 */
function Reveal({
  as = "div",
  kind = "n5-rise",
  id,
  className = "",
  delay,
  label,
  children,
}: {
  as?: string;
  kind?: string;
  id?: string;
  className?: string;
  delay?: number;
  label?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { threshold: 0.05, rootMargin: "0px 0px -7% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return createElement(
    as,
    {
      ref,
      id,
      "aria-label": label,
      className: `${kind} ${className} ${seen ? "is-in" : ""}`,
      style: delay ? ({ "--d": `${delay}s` } as CSSProperties) : undefined,
    },
    children,
  );
}

/** A section's heading: its label, its lines coming up one after another
 * from behind their own edge, and a rule that draws under them. */
function Heading({ label, lines, rule = true }: { label: string; lines: string[]; rule?: boolean }) {
  return (
    <Reveal kind="n5-group" className="n5-heading">
      <p className="n5-label n5-up">{label}</p>
      <h2 className="n5-display" aria-label={lines.join(" ")}>
        {lines.map((line, i) => (
          <span key={line} aria-hidden className="n5-mask">
            <span style={{ "--i": i } as CSSProperties}>{line}</span>
          </span>
        ))}
      </h2>
      {rule && <span aria-hidden className="n5-rule" />}
    </Reveal>
  );
}

/* Things that drift: each is moved a little against the page as the page
   moves, easing after it instead of following it exactly. */
type Drifter = { el: HTMLElement; by: number; y: number };
const drifters = new Set<Drifter>();
let driftFrame = 0;
function driftStep() {
  driftFrame = 0;
  const height = window.innerHeight;
  let moving = false;
  for (const item of drifters) {
    const rect = item.el.getBoundingClientRect();
    // Where its middle would be without the drift, as a share of the window
    // either side of the window's own middle.
    const off = (rect.top - item.y + rect.height / 2 - height / 2) / height;
    const goal = Math.max(-1.1, Math.min(1.1, off)) * item.by;
    item.y += (goal - item.y) * 0.085;
    if (Math.abs(goal - item.y) < 0.12) item.y = goal;
    else moving = true;
    item.el.style.transform = `translate3d(0, ${item.y.toFixed(2)}px, 0)`;
  }
  if (moving) driftFrame = requestAnimationFrame(driftStep);
}
function driftWake() {
  if (!driftFrame) driftFrame = requestAnimationFrame(driftStep);
}

/** `by` is how far, in pixels, at the top and bottom of the window: more
 * than nothing and it runs ahead of the page, less and it hangs back. */
function Drift({ by, className = "", children }: { by: number; className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || still()) return;
    const item: Drifter = { el, by, y: 0 };
    if (drifters.size === 0) {
      window.addEventListener("scroll", driftWake, { passive: true });
      window.addEventListener("resize", driftWake);
    }
    drifters.add(item);
    driftWake();
    return () => {
      drifters.delete(item);
      el.style.transform = "";
      if (drifters.size === 0) {
        window.removeEventListener("scroll", driftWake);
        window.removeEventListener("resize", driftWake);
      }
    };
  }, [by]);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** Follows a link to a part of the page in one eased movement (lib/glide). */
function glide(event: MouseEvent<HTMLAnchorElement>) {
  const id = event.currentTarget.hash.slice(1);
  const target = id && document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  glideTo(target);
  history.replaceState(null, "", `#${id}`);
}

/* ── A photograph seen whole ────────────────────────────────────────────── */

function Lightbox({
  photos,
  index,
  from,
  onMove,
  onClose,
}: {
  photos: Photo[];
  index: number;
  /** Which side this photograph was asked for from: 1 the next, -1 the one before. */
  from: number;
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
      className="n5-light"
      role="dialog"
      aria-modal="true"
      aria-label={`Photograph ${index + 1} of ${photos.length}`}
      onPointerDown={(e) => {
        press.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const start = press.current;
        press.current = null;
        if (!start) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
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
      <div className="n5-light-bar">
        <p className="n5-label [font-variant-numeric:lining-nums]">
          {index + 1} / {photos.length}
        </p>
        <button ref={close} type="button" className="n5-label" onClick={onClose}>
          Close
        </button>
      </div>
      <div
        className="n5-light-stage"
        onClick={(e) => {
          // Beside the photograph, not on it, and not at the end of a swipe.
          if (e.target === e.currentTarget && Date.now() - swiped.current > 400) onClose();
        }}
      >
        <img
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          draggable={false}
          style={{ "--from": from } as CSSProperties}
        />
      </div>
      <div className="n5-light-bar">
        <button type="button" className="n5-label" onClick={() => onMove(-1)}>
          Previous
        </button>
        {photo.caption && <p className="n5-label hidden sm:block">{photo.caption}</p>}
        <button type="button" className="n5-label" onClick={() => onMove(1)}>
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
      <header className={`n5-nav ${away ? "is-away" : ""}`}>
        <a href="#top" aria-label="Back to the top" className="n5-mark" onClick={glide}>
          S <i>&amp;</i> R
        </a>
        <nav aria-label="Sections" className="n5-nav-links">
          {links.map((link) => (
            <a key={link.to} href={link.to} className="n5-label" onClick={glide}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="n5-nav-end">
          <a href="#rsvp" className="n5-label n5-nav-rsvp" onClick={glide}>
            RSVP
          </a>
          <button
            type="button"
            className="n5-label n5-nav-menu"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            Menu
          </button>
        </div>
      </header>
      {menu && (
        <div className="n5-menu" role="dialog" aria-modal="true" aria-label="Sections">
          <div className="n5-menu-bar">
            <span className="n5-mark">
              S <i>&amp;</i> R
            </span>
            <button type="button" className="n5-label !text-[color:var(--ink)]" autoFocus onClick={() => setMenu(false)}>
              Close
            </button>
          </div>
          <nav aria-label="Sections">
            {[...links, { to: "#rsvp", label: "RSVP" }].map((link, i) => (
              <a
                key={link.to}
                href={link.to}
                style={{ "--i": i } as CSSProperties}
                onClick={(event) => {
                  setMenu(false);
                  glide(event);
                }}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}

/* ── The opening ────────────────────────────────────────────────────────── */

function Hero() {
  const root = useRef<HTMLElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  // Which place is showing, and which one it took over from.
  const [at, setAt] = useState({ index: 0, last: -1 });
  // The two stills are fetched once the page is up, not with it.
  const [stills, setStills] = useState(false);
  useEffect(() => setStills(true), []);

  const go = useCallback((to: number) => {
    setAt((now) => {
      const index = (to + PLACES.length) % PLACES.length;
      return index === now.index ? now : { index, last: now.index };
    });
  }, []);

  // How far the opening has scrolled away, from 0 to 1, for the parts of it
  // that move against the page (--s in new5.css).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const share = Math.min(1, Math.max(0, window.scrollY / (el.offsetHeight || 1)));
      el.style.setProperty("--s", share.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Each place is held for a while, then gives way to the next. The film is
  // held for as long as it runs (onTimeUpdate below), or for nine seconds if
  // it cannot be played.
  useEffect(() => {
    if (still()) return;
    const video = film.current;
    if (at.index === 0 && video) {
      if (at.last !== -1) video.currentTime = 0;
      video.play().catch(() => {});
    }
    const wait = window.setTimeout(() => go(at.index + 1), at.index === 0 ? 9000 : 6500);
    return () => window.clearTimeout(wait);
  }, [at, go]);

  const showing = PLACES[at.index];
  return (
    <section id="top" ref={root} className="n5-hero">
      <div className="n5-hero-media">
        {PLACES.map((item, i) => (
          <div
            key={item.name}
            className={`n5-slide ${i === at.index ? "is-on" : i === at.last ? "is-out" : ""}`}
          >
            {item.film ? (
              <video
                ref={film}
                src={item.film}
                poster={item.poster}
                autoPlay
                muted
                playsInline
                preload="auto"
                aria-label="Lake Como from the air"
                onTimeUpdate={(e) => {
                  const video = e.currentTarget;
                  if (!video.duration) return;
                  // Its last frames dissolve into another shot: stop short of
                  // them, and hand over to the next place a little before.
                  if (video.currentTime > video.duration - 0.6) video.pause();
                  if (at.index === 0 && video.currentTime > video.duration - 2.4) go(1);
                }}
              />
            ) : (
              stills && (
                <img
                  src={item.src}
                  alt={item.name}
                  decoding="async"
                  style={{ objectPosition: item.at }}
                />
              )
            )}
          </div>
        ))}
      </div>

      <div className="n5-hero-in">
        <div>
          <p className="n5-label">The wedding of</p>
          <h1 className="n5-names" aria-label={couple.combined}>
            <span aria-hidden>
              <span style={{ "--i": 0 } as CSSProperties}>{couple.partnerOne}</span>
            </span>
            <span aria-hidden>
              <span style={{ "--i": 1 } as CSSProperties}>
                <i>&amp;</i> {couple.partnerTwo}
              </span>
            </span>
          </h1>
          <p className="n5-hero-date">
            <span className="n5-label">{wedding.dateLong}</span>
            <span className="n5-label">{wedding.city}</span>
          </p>
        </div>
        <div className="n5-hero-places">
          <p key={at.index} className="n5-label n5-hero-place" aria-live="polite">
            {showing.name}
            {showing.day && ` · ${showing.day}`}
          </p>
          <div className="n5-ticks">
            {PLACES.map((item, i) => (
              <button
                key={item.name}
                type="button"
                aria-label={`Show ${item.name}`}
                aria-current={i === at.index}
                className={i === at.index ? "is-on" : ""}
                onClick={() => go(i)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── The welcome ────────────────────────────────────────────────────────── */

const WELCOME = "We can't wait to see you in Lake Como.";

function Welcome() {
  return (
    <section className="n5-sec">
      <div className="n5-wrap">
        <Reveal as="p" kind="n5-words" className="n5-welcome" label={WELCOME}>
          {WELCOME.split(" ").map((word, i) => (
            <span key={i} aria-hidden style={{ "--w": i } as CSSProperties}>
              {word}
              {" "}
            </span>
          ))}
        </Reveal>
        <div className="n5-pair">
          <Reveal>
            <Drift by={34}>
              <div className="n5-photo">
                <img
                  src={WALK.src}
                  alt={WALK.alt}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: WALK.at }}
                />
              </div>
              <p className="n5-cap">{WALK.caption}</p>
            </Drift>
          </Reveal>
          <Reveal delay={0.15}>
            <Drift by={-34}>
              <div className="n5-photo">
                <img src={EVENING.src} alt={EVENING.alt} loading="lazy" decoding="async" />
              </div>
              <p className="n5-cap">{EVENING.caption}</p>
            </Drift>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ── The weekend ────────────────────────────────────────────────────────── */

/** A place in photographs: one at a time, each giving way to the next after
 * a few seconds while it is on screen and not being pointed at. Choosing it
 * opens the photograph whole. */
function Frame({ label, photos }: { label: string; photos: Photo[] }) {
  const open = useContext(LightCtx);
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ index: 0, last: -1 });
  // The photographs fetched so far: each one a turn before it is shown.
  const [fetched, setFetched] = useState<number[]>([0]);
  const [inView, setInView] = useState(false);
  const [held, setHeld] = useState(false);

  const go = useCallback(
    (to: number) => {
      setAt((now) => {
        const index = (to + photos.length) % photos.length;
        return index === now.index ? now : { index, last: now.index };
      });
    },
    [photos.length],
  );

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.3,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const next = (at.index + 1) % photos.length;
    setFetched((now) => {
      const more = [at.index, next].filter((i) => !now.includes(i));
      return more.length ? [...now, ...more] : now;
    });
    if (held || photos.length < 2 || still()) return;
    const wait = window.setTimeout(() => go(at.index + 1), 5200);
    return () => window.clearTimeout(wait);
  }, [at, inView, held, go, photos.length]);

  const showing = photos[at.index];
  return (
    <div
      ref={box}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="n5-frame">
        <button type="button" aria-label={`See whole: ${showing.alt}`} onClick={() => open(photos, at.index)}>
          {photos.map((photo, i) => (
            <span
              key={photo.src}
              className={`n5-slide ${i === at.index ? "is-on" : i === at.last ? "is-out" : ""}`}
            >
              {fetched.includes(i) && (
                <img
                  src={photo.src}
                  alt=""
                  loading={i === 0 ? "lazy" : undefined}
                  decoding="async"
                  style={photo.at ? { objectPosition: photo.at } : undefined}
                />
              )}
            </span>
          ))}
        </button>
      </div>
      <div className="n5-turn">
        <p className="n5-label">{label}</p>
        {photos.length > 1 && (
          <div className="n5-turn-end">
            <p className="n5-label [font-variant-numeric:lining-nums]" aria-live="off">
              {at.index + 1} / {photos.length}
            </p>
            <button type="button" className="n5-label" onClick={() => go(at.index - 1)}>
              Previous
            </button>
            <button type="button" className="n5-label" onClick={() => go(at.index + 1)}>
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Weekend() {
  return (
    <section id="events" className="n5-sec !pt-0">
      <div className="n5-wrap">
        <Heading label="Events" lines={["The weekend"]} />
        <Reveal as="p" className="n5-body mt-8 max-w-[58ch]" delay={0.3}>
          Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding
          celebrations. Exact timing of events and details to come. Each day has its own dress
          code. We kindly ask you to refrain from wearing white (or colors like white) and red to
          wedding events. When in doubt, dress to impress!
        </Reveal>

        {DAYS.map((day, i) => {
          const pictures = DAY_PHOTOS[day.name];
          const venue = venues.find((v) => v.name === day.venue);
          const shopping = dressCodeShopping[day.dressCode];
          return (
            <article
              key={day.name}
              id={day.name.toLowerCase()}
              className={`n5-day ${i % 2 ? "is-flipped" : ""}`}
            >
              <Reveal className="n5-day-place">
                <Frame label={pictures.label} photos={pictures.photos} />
              </Reveal>

              <div>
                <Reveal kind="n5-group">
                  <div className="n5-day-head">
                    <h3 className="n5-display" aria-label={day.name}>
                      <span aria-hidden className="n5-mask">
                        <span>{day.name}</span>
                      </span>
                    </h3>
                    <p className="n5-label n5-up" style={{ "--i": 2 } as CSSProperties}>
                      {day.date}
                    </p>
                  </div>
                  <span aria-hidden className="n5-rule" />
                  <div className="n5-twin mt-8">
                    <div className="n5-up" style={{ "--i": 3 } as CSSProperties}>
                      <p className="n5-label">Where</p>
                      <p className="n5-title mt-2">{day.venue}</p>
                      {venue && (
                        <a href={mapOf(venue.mapsQuery)} {...outward} className="n5-label n5-link mt-4">
                          Get Directions
                        </a>
                      )}
                    </div>
                    <div className="n5-up" style={{ "--i": 4 } as CSSProperties}>
                      <p className="n5-label">Attire</p>
                      <p className="n5-title mt-2">{day.dressCode}</p>
                    </div>
                  </div>
                </Reveal>

                <Reveal className="mt-7">
                  {dressCodeNotes[day.dressCode] && <p className="n5-body">{dressCodeNotes[day.dressCode]}</p>}
                  {shopping && (
                    <div className="mt-5">
                      <p className="n5-body">{shopping.intro}</p>
                      <div className="mt-6 flex flex-wrap gap-x-12 gap-y-6">
                        {shopping.groups.map((group) => (
                          <div key={group.heading}>
                            <p className="n5-label">{group.heading}</p>
                            <ul className="mt-3 space-y-2">
                              {group.links.map((link) => (
                                <li key={link.url}>
                                  <a href={link.url} {...outward} className="n5-title n5-link text-xl">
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
                </Reveal>

                <ol className="n5-events mt-9">
                  {day.events.map((event, j) => (
                    <Reveal as="li" kind="n5-row" key={event.id} delay={j * 0.08}>
                      <h4 className="n5-title">
                        {event.name}
                        {event.optional && <span className="n5-label ml-4 align-middle">Optional</span>}
                      </h4>
                      {event.description && <p className="n5-body mt-2">{event.description}</p>}
                    </Reveal>
                  ))}
                </ol>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** One photograph across the whole page. */
function Band({ photo }: { photo: Photo }) {
  return (
    <Reveal as="figure" kind="n5-push" className="n5-photo n5-band">
      <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
    </Reveal>
  );
}

/* ── Travel and stay ────────────────────────────────────────────────────── */

function Logistics() {
  return (
    <section id="logistics" className="n5-sec">
      <div className="n5-wrap">
        <div className="n5-travel">
          <div>
            <Heading label="Logistics" lines={["Getting", "there"]} rule={false} />
            <div className="n5-twin mt-10">
              <Reveal>
                <h3 className="n5-title">Travel</h3>
                <p className="n5-body mt-4">
                  Lake Como is about a 30 minute car ride from Milan. We recommend flying into
                  Milan and taking a taxi or train from Milan to Lake Como.
                </p>
              </Reveal>
              <Reveal delay={0.12}>
                <h3 className="n5-title">Stay</h3>
                <p className="n5-body mt-4">
                  The wedding party and family will be staying at Hotel Como and The Padel Resort.
                  We suggest booking accommodations in the vicinity of these hotels, as shuttle
                  service will be provided back to them at the end of each wedding day. We've
                  included some nearby hotels for your convenience.
                </p>
              </Reveal>
            </div>
          </div>
          <Reveal delay={0.1}>
            <Drift by={-26}>
              <div className="n5-photo">
                <img src={BOAT.src} alt={BOAT.alt} loading="lazy" decoding="async" />
              </div>
              <p className="n5-cap">{BOAT.caption}</p>
            </Drift>
          </Reveal>
        </div>

        <ul className="n5-rows mt-14">
          {hotels.map((hotel, i) => (
            <Reveal as="li" kind="n5-row" key={hotel.name} delay={i * 0.07}>
              <div>
                <h4 className="n5-title">{hotel.name}</h4>
                <p className="mt-1 text-[0.9375rem] text-[color:var(--grey)]">{hotel.address}</p>
              </div>
              <p className="n5-label flex gap-7">
                <a href={hotel.website} {...outward} className="n5-link">
                  Website
                </a>
                <a href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)} {...outward} className="n5-link">
                  Map
                </a>
              </p>
            </Reveal>
          ))}
        </ul>

        <Reveal as="h3" className="n5-title mt-16">
          Celebrate
        </Reveal>
        <ul className="n5-rows mt-6">
          {venues.map((venue, i) => (
            <Reveal as="li" kind="n5-row" key={venue.name} delay={i * 0.07}>
              <div>
                <p className="n5-label">{venue.day}</p>
                <h4 className="n5-title mt-1">{venue.name}</h4>
              </div>
              <p className="n5-label">
                <a href={mapOf(venue.mapsQuery)} {...outward} className="n5-link">
                  Get Directions
                </a>
              </p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <section id="rsvp" className="n5-sec n5-reply">
      <div className="n5-wrap">
        <div className="n5-reply-in">
          <Heading label="Kindly reply" lines={["RSVP"]} rule={false} />
          <Reveal as="p" className="n5-body mt-6 max-w-[44ch]" delay={0.25}>
            We'd be honored to have you celebrate with us. Please respond for each guest in your
            party by {rsvpDeadline}.
          </Reveal>
          {/* The home page's own form: it takes this page's ink and paper. */}
          <Reveal className="mt-12 text-ink" delay={0.35}>
            <RsvpForm />
          </Reveal>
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
    <section id="registry" className="n5-sec">
      <div className="n5-wrap n5-gift">
        <div>
          <Heading label="Registry" lines={["Your presence", "is the gift"]} rule={false} />
          <Reveal delay={0.3}>
            <p className="n5-body mt-8 max-w-[48ch]">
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
                <p className="n5-label">Venmo</p>
                <p className="n5-title mt-2">@{venmoHandle}</p>
                <a href={venmoUrl} {...outward} className="n5-label n5-link mt-4">
                  Open Venmo
                </a>
              </div>
            </div>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <Drift by={-24}>
            <div className="n5-photo">
              <img src={GIFT.src} alt={GIFT.alt} loading="lazy" decoding="async" />
            </div>
            <p className="n5-cap">{GIFT.caption}</p>
          </Drift>
        </Reveal>
      </div>
    </section>
  );
}

/* ── Our story ──────────────────────────────────────────────────────────── */

function Story() {
  const [open, setOpen] = useState(0);
  const showing = story[open];
  return (
    <section id="our-story" className="n5-sec">
      <div className="n5-wrap">
        <Heading label="Our Story" lines={["Twelve years", "together"]} rule={false} />
        <Reveal className="n5-strips">
          {story.map((moment, i) => (
            <div key={moment.year} className={`n5-strip ${i === open ? "is-open" : ""}`}>
              <button
                type="button"
                className="n5-strip-photo"
                aria-expanded={i === open}
                aria-label={moment.year}
                onClick={() => setOpen(i)}
                onMouseEnter={() => setOpen(i)}
                onFocus={() => setOpen(i)}
              >
                {moment.photo && (
                  <img
                    src={moment.photo}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={moment.focus ? { objectPosition: moment.focus } : undefined}
                  />
                )}
                <span className="n5-strip-year">{moment.year}</span>
              </button>
              {/* Under its photograph, on a phone. */}
              <div className="n5-strip-text">
                <div>
                  <div>
                    <p className="n5-year-num">{moment.year}</p>
                    <p className="n5-body">{moment.caption}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </Reveal>
        {/* Under the whole row, on a wide screen. */}
        <div key={showing.year} className="n5-story-text" aria-live="polite">
          <p className="n5-year-num">{showing.year}</p>
          <p className="n5-body">{showing.caption}</p>
        </div>
      </div>
    </section>
  );
}

/* ── The engagement photographs ─────────────────────────────────────────── */

function Photographs() {
  const open = useContext(LightCtx);
  const row = (copy: boolean) =>
    REEL.map((photo, i) => (
      <button
        key={photo.src}
        type="button"
        tabIndex={copy ? -1 : undefined}
        aria-label={`See whole: ${photo.alt}`}
        onClick={() => open(REEL, i)}
      >
        <img
          src={photo.src}
          srcSet={`${photo.small} 400w, ${photo.src} 1067w`}
          sizes="(min-width: 1024px) 22vw, 55vw"
          alt=""
          loading="lazy"
          decoding="async"
          style={photo.at ? { objectPosition: photo.at } : undefined}
        />
      </button>
    ));
  return (
    <section id="photographs" className="n5-sec !pt-0">
      <div className="n5-wrap">
        <Heading label="Engagement photographs" lines={["One morning", "in Central Park"]} rule={false} />
      </div>
      <Reveal className="n5-reel" delay={0.2}>
        <div className="n5-reel-track">
          {row(false)}
          {/* The same row again, so that it can pass without an end. */}
          <span className="n5-reel-copy" aria-hidden>
            {row(true)}
          </span>
        </div>
      </Reveal>
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer, delay }: { question: string; answer: string; delay: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Reveal kind="n5-row" className={`n5-q ${open ? "is-open" : ""}`} delay={delay}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-baseline justify-between gap-8 py-5 text-left"
        >
          <span className="n5-title">{question}</span>
          <span aria-hidden className="n5-q-mark" />
        </button>
      </h3>
      <div className="n5-q-panel">
        <div>
          <p className="n5-body pb-7">{answer}</p>
        </div>
      </div>
    </Reveal>
  );
}

function Questions() {
  return (
    <section id="faq" className="n5-sec">
      <div className="n5-wrap n5-qgrid">
        <div>
          <Heading label="FAQ" lines={["Questions"]} rule={false} />
          <Reveal as="p" className="n5-body mt-6 max-w-[34ch]" delay={0.25}>
            Still have a question? Reach out to us any time — we're happy to help.
          </Reveal>
        </div>
        <div>
          {faqs.map((faq, i) => (
            <Question key={faq.question} {...faq} delay={Math.min(i, 6) * 0.06} />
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
  return (
    <Reveal as="section" kind="n5-group" id="closing" className="n5-close" label="See you in Como">
      <img src={LAST.src} alt="" loading="lazy" decoding="async" />
      <div>
        <p className="n5-close-line" aria-hidden>
          <span className="n5-mask">
            <span style={{ "--i": 1 } as CSSProperties}>See you</span>
          </span>
          <span className="n5-mask">
            <span style={{ "--i": 2 } as CSSProperties}>in Como</span>
          </span>
        </p>
        <div className="mt-10 flex flex-col items-center gap-4">
          <p
            className="n5-label n5-up flex flex-col items-center gap-x-8 gap-y-1 sm:flex-row"
            style={{ "--i": 6 } as CSSProperties}
          >
            <span>{wedding.dateLong}</span>
            <span>{wedding.city}</span>
          </p>
          {line && (
            // The number of days rolls into place, as on the home page.
            <FadeIn>
              <p className="n5-label">
                <Roll value={days} />
                {line.text.replace(/^\d+/, "")}
              </p>
            </FadeIn>
          )}
          {!line?.over && (
            <p className="n5-label n5-up" style={{ "--i": 8 } as CSSProperties}>
              <AddToCalendar className="n5-link" />
            </p>
          )}
        </div>
      </div>
    </Reveal>
  );
}

/** The Wikimedia Commons film and photographs are under licences that ask
 * for their makers to be named. */
function Credits() {
  const commons = "https://commons.wikimedia.org/wiki/";
  return (
    <footer className="n5-credits">
      The film of the lake is from “Lake Como Drone Views” by Electric Life (CC BY 3.0), cut and
      slowed. Photographs of Villa Pizzo by Chiyako92 and Riccardo Ortelli, and of Castello Durini
      on its hill and in its garden by Carlopescini, from{" "}
      <a href={`${commons}File:Villa_Pizzo_04.jpg`} {...outward}>
        Wikimedia Commons
      </a>{" "}
      (CC BY-SA 4.0), resized. Other photographs of the lake and Villa Pizzo from Unsplash.
    </footer>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  const [light, setLight] = useState<{ photos: Photo[]; index: number; from: number } | null>(null);
  const open = useCallback(
    (photos: Photo[], index: number) => setLight({ photos, index, from: 0 }),
    [],
  );
  const move = useCallback(
    (by: number) =>
      setLight(
        (now) =>
          now && {
            ...now,
            index: (now.index + by + now.photos.length) % now.photos.length,
            from: by > 0 ? 1 : -1,
          },
      ),
    [],
  );
  const close = useCallback(() => setLight(null), []);

  return (
    <LightCtx.Provider value={open}>
      <div className="n5">
        <Nav showRegistry={showRegistry} />
        <main id="main">
          <Hero />
          <Welcome />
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
