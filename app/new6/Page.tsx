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

/* The sixth new version of the site, whole (new6.css has the idea of it).
   The photographs are real ones, as in the others (public/images/como, with
   CREDITS.md saying where each came from, and public/images/engagement);
   what is new is that they are hung in depth and moved in three dimensions. */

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
const BOAT = place("boat-bow.webp", "The lake over the bow of a wooden boat", "Lake Como");
const GIFT = shot("097", "Their hands reaching for each other over the water, her ring catching the light");
const LAST = place("aerial-dusk-3.webp", "The sun low over Lake Como, from the air", "Lake Como");

/** The lake, far behind everything else on the opening. */
const FAR = place("aerial-dusk-1.webp", "Lake Como from the air at dusk", "Lake Como");
/** How far back it hangs, and the words, in pixels. */
const FAR_BACK = 2600;
const WORDS_BACK = 420;

/** The photographs the page opens among. `d` is how far back each hangs, in
 * pixels. `wide` and `tall` are where: across and down from the middle of the
 * window and how wide, in hundredths of the window's width and height, on a
 * wide screen and on a phone (one with no `tall` is left out there). */
type Flyer = {
  photo: Photo;
  ratio: string;
  d: number;
  wide: [number, number, number];
  tall?: [number, number, number];
};
const FLY: Flyer[] = [
  {
    photo: place("/images/villa_pizzo.jpeg", "Villa Pizzo from above the lake", "Villa Pizzo", "60% 55%"),
    ratio: "4 / 3",
    d: 500,
    wide: [-46.7, -28, 31],
    tall: [-28, -38, 65],
  },
  { photo: WALK, ratio: "2 / 3", d: 800, wide: [51.7, -36.7, 18.3], tall: [47, -41, 46] },
  {
    photo: place("/images/castello%20durini.webp", "Castello Durini and its grounds, from the air", "Castello Durini", "62% 60%"),
    ratio: "4 / 3",
    d: 1100,
    wide: [65, 40, 36.5],
    tall: [38, 61, 80],
  },
  {
    photo: shot("103", "Rohit lifting Sophia by the lake, in silhouette against the water"),
    ratio: "2 / 3",
    d: 1400,
    wide: [-65, 50, 19.5],
    tall: [-61, 52, 52],
  },
  {
    photo: place("pizzo-roses.webp", "Roses in the gardens of Villa Pizzo, the lake beyond", "Villa Pizzo"),
    ratio: "3 / 2",
    d: 1750,
    wide: [-105, 5, 29.5],
  },
  {
    photo: place("durini-hill.webp", "Castello Durini on its hill in the evening light", "Castello Durini", "70% 60%"),
    ratio: "3 / 2",
    d: 2050,
    wide: [119, -3, 30],
  },
];

/** The engagement photographs that pass in a row, in the order of the morning. */
const RING: Photo[] = [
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
 * class that says how it then arrives (new6.css, "Arriving"): `n6-rise` for a
 * block that comes up whole, `n6-group` for one whose parts come up in turn,
 * `n6-row` for a line of a list, `n6-words`, `n6-push`.
 */
function Reveal({
  as = "div",
  kind = "n6-rise",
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
    <Reveal kind="n6-group" className="n6-heading">
      <p className="n6-label n6-up">{label}</p>
      <h2 className="n6-display" aria-label={lines.join(" ")}>
        {lines.map((line, i) => (
          <span key={line} aria-hidden className="n6-mask">
            <span style={{ "--i": i } as CSSProperties}>{line}</span>
          </span>
        ))}
      </h2>
      {rule && <span aria-hidden className="n6-rule" />}
    </Reveal>
  );
}

/** Leans whatever is in it towards the pointer, as a print held in the
 * hand would lean (with a mouse only). */
function Tilt({ className = "", children }: { className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || still() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let frame = 0;
    let rx = 0;
    let ry = 0;
    let gx = 0;
    let gy = 0;
    let last = 0;
    const step = (now: number) => {
      frame = 0;
      const ease = 1 - Math.exp(-Math.min(120, now - (last || now - 16)) / 170);
      last = now;
      rx += (gx - rx) * ease;
      ry += (gy - ry) * ease;
      el.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      if (Math.abs(gx - rx) > 0.02 || Math.abs(gy - ry) > 0.02) frame = requestAnimationFrame(step);
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      gy = ((e.clientX - box.left) / box.width - 0.5) * 11;
      gx = ((e.clientY - box.top) / box.height - 0.5) * -8;
      wake();
    };
    const leave = () => {
      gx = 0;
      gy = 0;
      wake();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div ref={ref} className={`n6-tilt ${className}`}>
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
      className="n6-light"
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
      <div className="n6-light-bar">
        <p className="n6-label [font-variant-numeric:lining-nums]">
          {index + 1} / {photos.length}
        </p>
        <button ref={close} type="button" className="n6-label" onClick={onClose}>
          Close
        </button>
      </div>
      <div
        className="n6-light-stage"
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
      <div className="n6-light-bar">
        <button type="button" className="n6-label" onClick={() => onMove(-1)}>
          Previous
        </button>
        {photo.caption && <p className="n6-label hidden sm:block">{photo.caption}</p>}
        <button type="button" className="n6-label" onClick={() => onMove(1)}>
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
      <header className={`n6-nav ${away ? "is-away" : ""}`}>
        <a href="#top" aria-label="Back to the top" className="n6-mark" onClick={glide}>
          S <i>&amp;</i> R
        </a>
        <nav aria-label="Sections" className="n6-nav-links">
          {links.map((link) => (
            <a key={link.to} href={link.to} className="n6-label" onClick={glide}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="n6-nav-end">
          <a href="#rsvp" className="n6-label n6-nav-rsvp" onClick={glide}>
            RSVP
          </a>
          <button
            type="button"
            className="n6-label n6-nav-menu"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            Menu
          </button>
        </div>
      </header>
      {menu && (
        <div className="n6-menu" role="dialog" aria-modal="true" aria-label="Sections">
          <div className="n6-menu-bar">
            <span className="n6-mark">
              S <i>&amp;</i> R
            </span>
            <button type="button" className="n6-label !text-[color:var(--ink)]" autoFocus onClick={() => setMenu(false)}>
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

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/**
 * The page opens among photographs hung at different depths, with the lake
 * far behind them all. Moving down the page moves the eye forward: through
 * the names, past each photograph in turn, until the lake fills the window.
 * The whole arrangement also turns a little towards the pointer (or, with no
 * pointer, sways very slowly), which is what shows its depth.
 */
function Opening() {
  const track = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = track.current;
    const world = scene.current;
    if (!el || !world || still()) return;
    const hung = [...world.querySelectorAll<HTMLElement>("[data-d]")].map((node) => ({
      node,
      d: Number(node.dataset.d),
      // The words go as they are reached; a photograph once it is passed.
      soon: node.dataset.soon !== undefined,
    }));
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let frame = 0;
    let eye = 0; // how far forward the eye is, in pixels
    let goal = 0;
    let share = 0; // of the way through, 0 to 1
    let rx = 0;
    let ry = 0;
    let gx = 0;
    let gy = 0;
    let last = 0;

    const measure = () => {
      const room = el.offsetHeight - window.innerHeight;
      share = room > 0 ? clamp(window.scrollY / room, 0, 1) : 0;
      goal = share * FAR_BACK;
    };
    const onScreen = () => window.scrollY < el.offsetHeight;
    const step = (now: number) => {
      frame = 0;
      // Eased by the clock, not by the frame, so it is the same on any screen.
      const passed = Math.min(120, now - (last || now - 16));
      last = now;
      const near = 1 - Math.exp(-passed / 150);
      const turn = 1 - Math.exp(-passed / 260);
      eye += (goal - eye) * near;
      if (Math.abs(goal - eye) < 0.5) eye = goal;
      if (!pointer) {
        gy = Math.sin(now / 4200) * 2.4;
        gx = Math.cos(now / 5300) * 1.3;
      }
      // Level by the time the lake fills the window.
      const calm = 1 - eye / FAR_BACK;
      rx += (gx * calm - rx) * turn;
      ry += (gy * calm - ry) * turn;
      world.style.setProperty("--veil", (0.34 * calm).toFixed(3));
      world.style.transform = `translate3d(0, 0, ${eye.toFixed(1)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      for (const item of hung) {
        const past = eye - item.d;
        const seen = item.soon ? clamp(1 - (past + 230) / 330, 0, 1) : clamp(1 - (past - 40) / 420, 0, 1);
        item.node.style.opacity = seen.toFixed(3);
        item.node.style.visibility = seen === 0 ? "hidden" : "visible";
      }
      if (hint.current) hint.current.style.opacity = clamp(1 - share * 9, 0, 1).toFixed(2);
      const settling =
        Math.abs(goal - eye) > 0.5 || Math.abs(gx * calm - rx) > 0.01 || Math.abs(gy * calm - ry) > 0.01;
      if (onScreen() && (settling || !pointer)) frame = requestAnimationFrame(step);
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const onScroll = () => {
      measure();
      wake();
    };
    const onPointer = (e: PointerEvent) => {
      gy = (e.clientX / window.innerWidth - 0.5) * 7;
      gx = (e.clientY / window.innerHeight - 0.5) * -4.5;
      wake();
    };
    measure();
    eye = goal;
    wake();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    if (pointer) window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onPointer);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section id="top" ref={track} className="n6-open">
      <div className="n6-stage">
        <div ref={scene} className="n6-scene">
          <div className="n6-far">
            <img src={FAR.src} alt={FAR.alt} decoding="async" />
          </div>
          {FLY.map((item, i) => (
            <div
              key={item.photo.src}
              className={`n6-fly ${item.tall ? "" : "is-wide-only"}`}
              data-d={item.d}
              style={
                {
                  "--i": i,
                  "--z": `${-item.d}px`,
                  "--ratio": item.ratio,
                  "--x": `${item.wide[0]}vw`,
                  "--y": `${item.wide[1]}vh`,
                  "--w": `${item.wide[2]}vw`,
                  ...(item.tall && {
                    "--xm": `${item.tall[0]}vw`,
                    "--ym": `${item.tall[1]}vh`,
                    "--wm": `${item.tall[2]}vw`,
                  }),
                } as CSSProperties
              }
            >
              <div>
                <img
                  src={item.photo.src}
                  alt={item.photo.alt}
                  decoding="async"
                  style={item.photo.at ? { objectPosition: item.photo.at } : undefined}
                />
              </div>
            </div>
          ))}
          <div className="n6-open-words" data-d={WORDS_BACK} data-soon="">
            <p className="n6-label">The wedding of</p>
            <h1 className="n6-names" aria-label={couple.combined}>
              <span aria-hidden>
                <span style={{ "--i": 0 } as CSSProperties}>{couple.partnerOne}</span>
              </span>
              <span aria-hidden>
                <span style={{ "--i": 1 } as CSSProperties}>
                  <i>&amp;</i> {couple.partnerTwo}
                </span>
              </span>
            </h1>
            <p className="n6-open-date">
              <span className="n6-label">{wedding.dateLong}</span>
              <span className="n6-label">{wedding.city}</span>
            </p>
          </div>
        </div>
        <p ref={hint} aria-hidden className="n6-label n6-hint">
          Scroll
        </p>
      </div>
    </section>
  );
}

/* ── The welcome ────────────────────────────────────────────────────────── */

function Welcome() {
  return (
    <section className="n6-sec">
      <div className="n6-wrap">
        <Reveal kind="n6-group" className="n6-welcome" label="We can't wait to see you in Lake Como.">
          <span aria-hidden className="n6-mask">
            <span style={{ "--i": 0 } as CSSProperties}>We can't wait to see</span>
          </span>
          <span aria-hidden className="n6-mask">
            <span style={{ "--i": 1 } as CSSProperties}>you in Lake Como.</span>
          </span>
        </Reveal>
      </div>
    </section>
  );
}

/* ── The weekend ────────────────────────────────────────────────────────── */

/** The photographs near one, round a ring of them, to be fetched with it. */
function nearby(index: number, count: number, reach: number) {
  const found: number[] = [];
  for (let by = -reach; by <= reach; by++) {
    const i = (((index + by) % count) + count) % count;
    if (!found.includes(i)) found.push(i);
  }
  return found;
}

/**
 * Photographs in a row, every one facing the front. The one in the middle
 * stands forward; those either side stand well back, so they are seen
 * smaller, with a clear space between each and the next. The row is moved by
 * taking hold of it: it follows the hand, and comes to rest on a photograph
 * (the arrow keys, a sideways scroll and the words under it move it too),
 * each photograph stepping forward as it reaches the middle and back as it
 * leaves. The whole row turns a little towards the pointer (or, with no
 * pointer, sways very slowly), which is what shows how far apart in depth
 * the photographs are. When it first comes into view they arrive from
 * further back. Choosing a photograph at the side brings it to the middle;
 * choosing the one in the middle opens it whole.
 *
 * With `drift` it does not rest: it keeps passing slowly by itself, waits
 * while it is pointed at, and any photograph chosen opens whole.
 */
function Depth({
  photos,
  label,
  under,
  tall,
  drift,
}: {
  photos: Photo[];
  label: string;
  /** What to call it in the line under it; without this there is no line. */
  under?: string;
  /** Upright photographs, smaller, more of them in view. */
  tall?: boolean;
  drift?: boolean;
}) {
  const open = useContext(LightCtx);
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const move = useRef<{ by: (n: number) => void; to: (i: number) => void } | null>(null);
  // When it was last dragged, so that letting go is not taken for a choice.
  const dragged = useRef(0);
  const count = photos.length;
  const reach = tall ? 4 : 2;
  const [front, setFront] = useState(0);
  // The photographs fetched so far: those near the front.
  const [fetched, setFetched] = useState<number[]>(() => nearby(0, count, reach));
  useEffect(() => {
    setFetched((now) => {
      const more = nearby(front, count, reach).filter((i) => !now.includes(i));
      return more.length ? [...now, ...more] : now;
    });
  }, [front, count, reach]);

  useEffect(() => {
    const el = box.current;
    const scene = world.current;
    if (!el || !scene) return;
    const cards = [...scene.querySelectorAll<HTMLElement>(".n6-depth-card")];
    const quiet = still();
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const half = count / 2;
    const EYE = 1500; // how far in front of the row the eye is (new6.css)
    let pos = 0; // which photograph is in the middle, fractions and all
    let goal: number | null = drift ? null : 0; // where it is coming to rest
    let speed = 0; // photographs a second, when it is coasting
    let come = quiet ? 1 : 0; // 0: not yet arrived, 1: in place
    let opened = quiet;
    let inView = false;
    let over = false;
    let frame = 0;
    let last = 0;
    let shown = 0;
    let idle = 0;
    let width = 600; // of a photograph
    let stage = 1200; // of the row
    let depth = 1200; // how far back the ones at the side stand
    let pitch = 600; // pixels of drag to the next photograph
    // How far across the window a photograph is, for every twentieth of a
    // place from the middle.
    let across: number[] = [0, 1];
    let rx = 0;
    let ry = 0;
    let gx = 0;
    let gy = 0;
    let hold: { x: number; pos: number; lastX: number; at: number; moved: number } | null = null;

    /** A number of places, brought to between half the row behind and half
     * ahead (the row has no end: the last photograph is followed by the first). */
    const round = (k: number) => ((((k + half) % count) + count) % count) - half;
    /** How far back a photograph stands, so many places from the middle:
     * nothing in the middle, nearly all the way by the next place, and
     * hardly further after that, so the rest of the row is level. */
    const back = (away: number) => (depth * away * away) / (away * away + 0.55);
    /** How large that makes it look. */
    const size = (away: number) => EYE / (EYE + back(away));
    const acrossAt = (away: number) => {
      const n = Math.min(across.length - 1.001, away * 20);
      const i = Math.floor(n);
      return across[i] + (across[i + 1] - across[i]) * (n - i);
    };
    const measure = () => {
      width = cards[0]?.offsetWidth || 1;
      stage = el.offsetWidth || 1;
      depth = parseFloat(getComputedStyle(el).getPropertyValue("--depth")) || 1200;
      // Each photograph takes up its width as seen, and a space after it.
      const gap = Math.max(16, width * 0.055);
      across = [0];
      for (let n = 1; n <= (half + 1.5) * 20; n++) {
        across.push(across[n - 1] + (width * size((n - 0.5) / 20) + gap) / 20);
      }
      pitch = acrossAt(1);
    };
    const draw = () => {
      const arrived = 1 - Math.pow(1 - come, 3);
      cards.forEach((card, i) => {
        const k = round(i - pos);
        const away = Math.abs(k);
        const scale = size(away);
        const seenAt = acrossAt(away);
        // Gone once it is off the side of the window, and where the row joins.
        const off = seenAt - (width * scale) / 2 > stage / 2 + 40;
        const seen = off ? 0 : clamp((half - away) / 0.5, 0, 1) * (away < 0.5 ? 1 : arrived);
        // Until it has arrived, a little nearer the middle and further back.
        const x = (Math.sign(k) * seenAt * (0.84 + 0.16 * arrived)) / scale;
        const z = -back(away) - (1 - arrived) * 520 * Math.min(1, away);
        card.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px)`;
        card.style.opacity = seen.toFixed(3);
        card.style.visibility = seen === 0 ? "hidden" : "visible";
        card.style.setProperty("--dim", (Math.min(1, away) * 0.3 + clamp(away - 1, 0, 1) * 0.14).toFixed(3));
      });
      const now = ((Math.round(pos) % count) + count) % count;
      if (now !== shown) {
        shown = now;
        setFront(now);
      }
    };
    const tick = (now: number) => {
      frame = 0;
      // By the clock, not by the frame, so it is the same on any screen.
      const passed = Math.min(80, now - (last || now - 16));
      last = now;
      if (opened && come < 1) come = Math.min(1, come + passed / 1800);
      if (!hold) {
        if (goal !== null) {
          pos += (goal - pos) * (1 - Math.exp(-passed / 230));
          if (Math.abs(goal - pos) < 0.001) pos = goal;
        } else if (drift) {
          // Back towards its own slow pace (or to rest, while pointed at).
          const want = over || quiet ? 0 : 0.085;
          speed += (want - speed) * Math.min(1, passed / 1100);
          pos += (speed * passed) / 1000;
        }
      }
      draw();
      if (!pointer && !quiet) gy = Math.sin(now / 4600) * 1.7;
      const turn = 1 - Math.exp(-passed / 300);
      rx += (gx - rx) * turn;
      ry += (gy - ry) * turn;
      scene.style.transform = `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      const busy =
        hold !== null ||
        (opened && come < 1) ||
        (goal !== null ? pos !== goal : Boolean(drift) && (!quiet || Math.abs(speed) > 0.002)) ||
        Math.abs(gx - rx) > 0.01 ||
        Math.abs(gy - ry) > 0.01 ||
        (!pointer && !quiet);
      if (inView && busy) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!frame && inView) frame = requestAnimationFrame(tick);
    };
    const settle = (to: number) => {
      goal = to;
      speed = 0;
      wake();
    };
    move.current = {
      by: (n) => settle(Math.round(goal ?? pos) + n),
      to: (i) => {
        const from = Math.round(pos);
        settle(from + Math.round(round(i - from)));
      },
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      hold = { x: e.clientX, pos, lastX: e.clientX, at: performance.now(), moved: 0 };
    };
    const drag = (e: PointerEvent) => {
      if (!hold) return;
      const now = performance.now();
      const dx = e.clientX - hold.lastX;
      hold.moved += Math.abs(dx);
      hold.lastX = e.clientX;
      // A few pixels are a press, not a drag.
      if (hold.moved > 6) {
        goal = null;
        pos = hold.pos - (e.clientX - hold.x) / pitch;
        speed = clamp((-dx / pitch / Math.max(1, now - hold.at)) * 1000, -6, 6);
        dragged.current = now;
        wake();
      }
      hold.at = now;
    };
    const up = () => {
      if (!hold) return;
      const was = hold;
      hold = null;
      if (was.moved > 6) {
        dragged.current = performance.now();
        // On to the photograph it was heading for.
        if (!drift) settle(Math.round(pos + speed * 0.22));
      }
      wake();
    };
    const wheel = (e: WheelEvent) => {
      // Sideways only: up and down is the page's.
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      goal = null;
      speed = 0;
      pos += e.deltaX / pitch;
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        if (!drift) settle(Math.round(pos));
      }, 160);
      wake();
    };
    const lean = (e: PointerEvent) => {
      const at = el.getBoundingClientRect();
      over = true;
      gy = ((e.clientX - at.left) / at.width - 0.5) * 7;
      gx = ((e.clientY - at.top) / at.height - 0.5) * -3;
      wake();
    };
    const level = () => {
      over = false;
      gx = 0;
      gy = 0;
      wake();
    };

    measure();
    draw();
    const seen = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (entry.intersectionRatio >= 0.3) opened = true;
        wake();
      },
      { threshold: [0, 0.3] },
    );
    seen.observe(el);
    const sized = new ResizeObserver(() => {
      measure();
      draw();
    });
    sized.observe(el);
    el.addEventListener("pointerdown", down);
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", drag, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    if (pointer && !quiet) {
      el.addEventListener("pointermove", lean);
      el.addEventListener("pointerleave", level);
    }
    return () => {
      seen.disconnect();
      sized.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("pointermove", lean);
      el.removeEventListener("pointerleave", level);
      window.clearTimeout(idle);
      cancelAnimationFrame(frame);
      move.current = null;
    };
  }, [count, drift]);

  return (
    <>
      <div
        ref={box}
        className={`n6-depth ${tall ? "is-tall" : ""}`}
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move.current?.by(1);
          else if (e.key === "ArrowLeft") move.current?.by(-1);
        }}
      >
        <div ref={world} className="n6-depth-world">
          {photos.map((photo, i) => {
            const whole = Boolean(drift) || i === front;
            return (
              <button
                key={photo.src}
                type="button"
                className="n6-depth-card"
                aria-label={whole ? `See whole: ${photo.alt}` : `Bring to the middle: ${photo.alt}`}
                tabIndex={whole ? 0 : -1}
                onClick={() => {
                  if (performance.now() - dragged.current < 350) return;
                  if (whole) open(photos, i);
                  else move.current?.to(i);
                }}
              >
                {fetched.includes(i) && (
                  <img
                    src={photo.src}
                    srcSet={tall && photo.small ? `${photo.small} 400w, ${photo.src} 1067w` : undefined}
                    sizes={tall && photo.small ? "(min-width: 768px) 22vw, 56vw" : undefined}
                    alt=""
                    decoding="async"
                    draggable={false}
                    style={photo.at ? { objectPosition: photo.at } : undefined}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
      {under && (
        <div className="n6-wrap">
          <div className="n6-turn">
            <p className="n6-label">{under}</p>
            <div className="n6-turn-end">
              <button type="button" className="n6-label" onClick={() => move.current?.by(-1)}>
                Previous
              </button>
              <p className="n6-label [font-variant-numeric:lining-nums]">
                {front + 1} / {count}
              </p>
              <button type="button" className="n6-label" onClick={() => move.current?.by(1)}>
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DayPlace({ label, photos }: { label: string; photos: Photo[] }) {
  return (
    <Reveal>
      <Depth photos={photos} label={`Photographs of ${label}`} under={label} />
    </Reveal>
  );
}

function Weekend() {
  return (
    <section id="events" className="n6-sec !pt-0">
      <div className="n6-wrap">
        <Heading label="Events" lines={["The weekend"]} />
        <Reveal as="p" className="n6-body mt-8 max-w-[58ch]" delay={0.3}>
          Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding
          celebrations. Exact timing of events and details to come. Each day has its own dress
          code. We kindly ask you to refrain from wearing white (or colors like white) and red to
          wedding events. When in doubt, dress to impress!
        </Reveal>
      </div>

      {DAYS.map((day) => {
        const pictures = DAY_PHOTOS[day.name];
        const venue = venues.find((v) => v.name === day.venue);
        const shopping = dressCodeShopping[day.dressCode];
        return (
          <article key={day.name} id={day.name.toLowerCase()} className="n6-day">
            <div className="n6-wrap">
              <Reveal kind="n6-group" className="n6-day-head">
                <h3 className="n6-display" aria-label={day.name}>
                  <span aria-hidden className="n6-mask">
                    <span>{day.name}</span>
                  </span>
                </h3>
                <p className="n6-label n6-up" style={{ "--i": 2 } as CSSProperties}>
                  {day.date}
                </p>
              </Reveal>
            </div>

            <DayPlace label={pictures.label} photos={pictures.photos} />

            <div className="n6-wrap n6-day-grid">
              <Reveal kind="n6-group">
                <div className="n6-up">
                  <p className="n6-label">Where</p>
                  <p className="n6-title mt-2">{day.venue}</p>
                  {venue && (
                    <a href={mapOf(venue.mapsQuery)} {...outward} className="n6-label n6-link mt-4">
                      Get Directions
                    </a>
                  )}
                </div>
                <div className="n6-up mt-8" style={{ "--i": 1 } as CSSProperties}>
                  <p className="n6-label">Attire</p>
                  <p className="n6-title mt-2">{day.dressCode}</p>
                </div>
              </Reveal>

              <Reveal delay={0.1}>
                {dressCodeNotes[day.dressCode] && <p className="n6-body">{dressCodeNotes[day.dressCode]}</p>}
                {shopping && (
                  <div className="mt-5">
                    <p className="n6-body">{shopping.intro}</p>
                    <div className="mt-6 flex flex-wrap gap-x-12 gap-y-6">
                      {shopping.groups.map((group) => (
                        <div key={group.heading}>
                          <p className="n6-label">{group.heading}</p>
                          <ul className="mt-3 space-y-2">
                            {group.links.map((link) => (
                              <li key={link.url}>
                                <a href={link.url} {...outward} className="n6-title n6-link text-xl">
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

              <ol className="n6-events">
                {day.events.map((event, j) => (
                  <Reveal as="li" kind="n6-row" key={event.id} delay={j * 0.08}>
                    <h4 className="n6-title">
                      {event.name}
                      {event.optional && <span className="n6-label ml-4 align-middle">Optional</span>}
                    </h4>
                    {event.description && <p className="n6-body mt-2">{event.description}</p>}
                  </Reveal>
                ))}
              </ol>
            </div>
          </article>
        );
      })}
    </section>
  );
}

/* ── Travel and stay ────────────────────────────────────────────────────── */

function Logistics() {
  return (
    <section id="logistics" className="n6-sec">
      <div className="n6-wrap">
        <div className="n6-travel">
          <div>
            <Heading label="Logistics" lines={["Getting", "there"]} rule={false} />
            <div className="n6-twin mt-10">
              <Reveal>
                <h3 className="n6-title">Travel</h3>
                <p className="n6-body mt-4">
                  Lake Como is about a 30 minute car ride from Milan. We recommend flying into
                  Milan and taking a taxi or train from Milan to Lake Como.
                </p>
              </Reveal>
              <Reveal delay={0.12}>
                <h3 className="n6-title">Stay</h3>
                <p className="n6-body mt-4">
                  The wedding party and family will be staying at Hotel Como and The Padel Resort.
                  We suggest booking accommodations in the vicinity of these hotels, as shuttle
                  service will be provided back to them at the end of each wedding day. We've
                  included some nearby hotels for your convenience.
                </p>
              </Reveal>
            </div>
          </div>
          <Reveal delay={0.1}>
            <Tilt>
              <div className="n6-photo">
                <img src={BOAT.src} alt={BOAT.alt} loading="lazy" decoding="async" />
              </div>
              <p className="n6-cap">{BOAT.caption}</p>
            </Tilt>
          </Reveal>
        </div>

        <ul className="n6-rows mt-14">
          {hotels.map((hotel, i) => (
            <Reveal as="li" kind="n6-row" key={hotel.name} delay={i * 0.07}>
              <div>
                <h4 className="n6-title">{hotel.name}</h4>
                <p className="mt-1 text-[0.9375rem] text-[color:var(--grey)]">{hotel.address}</p>
              </div>
              <p className="n6-label flex gap-7">
                <a href={hotel.website} {...outward} className="n6-link">
                  Website
                </a>
                <a href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)} {...outward} className="n6-link">
                  Map
                </a>
              </p>
            </Reveal>
          ))}
        </ul>

        <Reveal as="h3" className="n6-title mt-16">
          Celebrate
        </Reveal>
        <ul className="n6-rows mt-6">
          {venues.map((venue, i) => (
            <Reveal as="li" kind="n6-row" key={venue.name} delay={i * 0.07}>
              <div>
                <p className="n6-label">{venue.day}</p>
                <h4 className="n6-title mt-1">{venue.name}</h4>
              </div>
              <p className="n6-label">
                <a href={mapOf(venue.mapsQuery)} {...outward} className="n6-link">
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
    <section id="rsvp" className="n6-sec n6-reply">
      <div className="n6-wrap">
        <div className="n6-reply-in">
          <Heading label="Kindly reply" lines={["RSVP"]} rule={false} />
          <Reveal as="p" className="n6-body mt-6 max-w-[44ch]" delay={0.25}>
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
    <section id="registry" className="n6-sec">
      <div className="n6-wrap n6-gift">
        <div>
          <Heading label="Registry" lines={["Your presence", "is the gift"]} rule={false} />
          <Reveal delay={0.3}>
            <p className="n6-body mt-8 max-w-[48ch]">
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
                <p className="n6-label">Venmo</p>
                <p className="n6-title mt-2">@{venmoHandle}</p>
                <a href={venmoUrl} {...outward} className="n6-label n6-link mt-4">
                  Open Venmo
                </a>
              </div>
            </div>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <Tilt>
            <div className="n6-photo">
              <img src={GIFT.src} alt={GIFT.alt} loading="lazy" decoding="async" />
            </div>
            <p className="n6-cap">{GIFT.caption}</p>
          </Tilt>
        </Reveal>
      </div>
    </section>
  );
}

/* ── Our story ──────────────────────────────────────────────────────────── */

/** Each year of the story, as a photograph to open whole. */
const YEARS: Photo[] = story.map((moment) => ({
  src: moment.photo ?? "",
  alt: `${moment.year}: ${moment.caption}`,
  at: moment.focus,
  caption: moment.year,
}));
/** How far each year stands behind the one before, and how far back the one
 * being read is held, in pixels. */
const YEAR_GAP = 950;
const YEAR_BACK = 150;

/**
 * The years stand one behind another going back into the page, on the left
 * and the right in turn, as the photographs do on the opening. The one being
 * read is near, with its words under it; the next can be seen waiting in the
 * distance on the other side. Going on to it carries the eye forward past
 * the year just read.
 */
function Story() {
  const open = useContext(LightCtx);
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const wanted = useRef(0);
  const nudge = useRef<() => void>(() => {});
  const press = useRef<number | null>(null);
  const swiped = useRef(0);
  const [index, setIndex] = useState(0);
  // How far the story has been followed, for which photographs to fetch.
  const [reached, setReached] = useState(0);
  const end = story.length - 1;
  const go = (to: number) => setIndex(clamp(to, 0, end));
  const by = (n: number) => setIndex((now) => clamp(now + n, 0, end));

  useEffect(() => {
    wanted.current = index * YEAR_GAP;
    setReached((now) => Math.max(now, index));
    nudge.current();
  }, [index]);

  useEffect(() => {
    const el = box.current;
    const scene = world.current;
    if (!el || !scene) return;
    const stops = [...scene.querySelectorAll<HTMLElement>(".n6-stop")];
    const quiet = still();
    const narrow = window.matchMedia("(max-width: 767.98px)");
    let eye = wanted.current;
    let frame = 0;
    let last = 0;
    let inView = false;
    let rx = 0;
    let ry = 0;
    let gx = 0;
    let gy = 0;

    const tick = (now: number) => {
      frame = 0;
      const passed = Math.min(80, now - (last || now - 16));
      last = now;
      const goal = wanted.current;
      eye = quiet ? goal : eye + (goal - eye) * (1 - Math.exp(-passed / 340));
      if (Math.abs(goal - eye) < 0.5) eye = goal;
      const turn = 1 - Math.exp(-passed / 260);
      rx += (gx - rx) * turn;
      ry += (gy - ry) * turn;
      scene.style.transform = `translate3d(0, 0, ${eye.toFixed(1)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      // How far ahead a year can be seen: the next one, on a wide screen. On
      // a phone, where they stand straight behind one another, only as it
      // arrives.
      const ahead = narrow.matches ? 0.55 : 1.9;
      const over = narrow.matches ? 0.55 : 0.6;
      stops.forEach((stop, i) => {
        const past = eye - i * YEAR_GAP;
        const seen =
          past > 0
            ? clamp(1 - (past - 30) / 360, 0, 1)
            : clamp((past + ahead * YEAR_GAP) / (over * YEAR_GAP), 0, 1);
        stop.style.opacity = seen.toFixed(3);
        stop.style.visibility = seen === 0 ? "hidden" : "visible";
        // Its words are only there while it is the one being read.
        stop.style.setProperty("--near", clamp(1 - Math.abs(past) / (0.42 * YEAR_GAP), 0, 1).toFixed(3));
      });
      const settling = eye !== goal || Math.abs(gx - rx) > 0.01 || Math.abs(gy - ry) > 0.01;
      if (inView && settling) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    nudge.current = wake;
    const lean = (e: PointerEvent) => {
      const at = el.getBoundingClientRect();
      gy = ((e.clientX - at.left) / at.width - 0.5) * 5;
      gx = ((e.clientY - at.top) / at.height - 0.5) * -3;
      wake();
    };
    const level = () => {
      gx = 0;
      gy = 0;
      wake();
    };
    const seen = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      wake();
    });
    seen.observe(el);
    wake();
    const pointer = !quiet && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (pointer) {
      el.addEventListener("pointermove", lean);
      el.addEventListener("pointerleave", level);
    }
    return () => {
      seen.disconnect();
      el.removeEventListener("pointermove", lean);
      el.removeEventListener("pointerleave", level);
      cancelAnimationFrame(frame);
      nudge.current = () => {};
    };
  }, []);

  const showing = story[index];
  return (
    <section id="our-story" className="n6-sec">
      <div className="n6-wrap">
        <Heading label="Our Story" lines={["Twelve years", "together"]} rule={false} />
      </div>
      <Reveal>
        <div
          ref={box}
          className="n6-years"
          role="group"
          aria-roledescription="carousel"
          aria-label="Our story, year by year"
          onPointerDown={(e) => {
            press.current = e.clientX;
          }}
          onPointerUp={(e) => {
            const from = press.current;
            press.current = null;
            if (from === null) return;
            const dx = e.clientX - from;
            if (Math.abs(dx) < 40) return;
            swiped.current = Date.now();
            by(dx < 0 ? 1 : -1);
          }}
          onPointerCancel={() => {
            press.current = null;
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") by(1);
            else if (e.key === "ArrowLeft") by(-1);
          }}
        >
          <div ref={world} className="n6-years-world">
            {story.map((moment, i) => (
              <div
                key={moment.year}
                className={`n6-stop ${i % 2 ? "is-right" : "is-left"}`}
                style={{ "--z": `${-(i * YEAR_GAP + YEAR_BACK)}px` } as CSSProperties}
              >
                <button
                  type="button"
                  className="n6-stop-photo"
                  aria-label={i === index ? `See whole: ${moment.year}` : `Go to ${moment.year}`}
                  tabIndex={Math.abs(i - index) > 1 ? -1 : 0}
                  onClick={() => {
                    // Not at the end of a swipe.
                    if (Date.now() - swiped.current < 400) return;
                    if (i === index) open(YEARS, i);
                    else go(i);
                  }}
                >
                  {moment.photo && i <= reached + 2 && (
                    <img
                      src={moment.photo}
                      alt=""
                      decoding="async"
                      draggable={false}
                      style={moment.focus ? { objectPosition: moment.focus } : undefined}
                    />
                  )}
                </button>
                <div className="n6-stop-words" aria-hidden>
                  <p className="n6-year-num">{moment.year}</p>
                  <p className="n6-body">{moment.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
      <div className="n6-wrap">
        <div className="n6-turn">
          <p className="n6-label">The years</p>
          <div className="n6-turn-end">
            <p className="n6-label [font-variant-numeric:lining-nums]">
              {index + 1} / {story.length}
            </p>
            <button type="button" className="n6-label" disabled={index === 0} onClick={() => by(-1)}>
              Previous
            </button>
            <button type="button" className="n6-label" disabled={index === end} onClick={() => by(1)}>
              Next
            </button>
          </div>
        </div>
        {/* The words in the scene are for the eye; these are for a screen reader. */}
        <p className="sr-only" aria-live="polite">
          {showing.year}: {showing.caption}
        </p>
      </div>
    </section>
  );
}

/* ── The engagement photographs ─────────────────────────────────────────── */

function Photographs() {
  return (
    <section id="photographs" className="n6-sec !pt-0">
      <div className="n6-wrap">
        <Heading label="Engagement photographs" lines={["One morning", "in Central Park"]} rule={false} />
      </div>
      <Reveal delay={0.15}>
        <Depth photos={RING} label="Engagement photographs" tall drift />
      </Reveal>
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer, delay }: { question: string; answer: string; delay: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Reveal kind="n6-row" className={`n6-q ${open ? "is-open" : ""}`} delay={delay}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-baseline justify-between gap-8 py-5 text-left"
        >
          <span className="n6-title">{question}</span>
          <span aria-hidden className="n6-q-mark" />
        </button>
      </h3>
      <div className="n6-q-panel">
        <div>
          <p className="n6-body pb-7">{answer}</p>
        </div>
      </div>
    </Reveal>
  );
}

function Questions() {
  return (
    <section id="faq" className="n6-sec">
      <div className="n6-wrap n6-qgrid">
        <div>
          <Heading label="FAQ" lines={["Questions"]} rule={false} />
          <Reveal as="p" className="n6-body mt-6 max-w-[34ch]" delay={0.25}>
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

/**
 * Turns whatever is in it a little towards the pointer (or, with no pointer,
 * sways very slowly), about the middle of the window: with its parts set at
 * different depths, that is what shows them to be apart.
 */
function Lean({ className = "", children }: { className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || still()) return;
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let frame = 0;
    let last = 0;
    let inView = false;
    let rx = 0;
    let ry = 0;
    let gx = 0;
    let gy = 0;
    const tick = (now: number) => {
      frame = 0;
      const ease = 1 - Math.exp(-Math.min(80, now - (last || now - 16)) / 280);
      last = now;
      if (!pointer) {
        gy = Math.sin(now / 4300) * 2.2;
        gx = Math.cos(now / 5600) * 1.2;
      }
      rx += (gx - rx) * ease;
      ry += (gy - ry) * ease;
      el.style.transform = `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      const settling = Math.abs(gx - rx) > 0.01 || Math.abs(gy - ry) > 0.01;
      if (inView && (settling || !pointer)) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!frame && inView) frame = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      gy = (e.clientX / window.innerWidth - 0.5) * 6;
      gx = (e.clientY / window.innerHeight - 0.5) * -4;
      wake();
    };
    const seen = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      wake();
    });
    seen.observe(el);
    if (pointer) window.addEventListener("pointermove", move, { passive: true });
    return () => {
      seen.disconnect();
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

function Close() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  return (
    <Reveal as="section" kind="n6-group" id="closing" className="n6-close" label="See you in Como">
      {/* The lake stands back and the words stand forward of it. */}
      <Lean className="n6-close-world">
        <div className="n6-close-far">
          <img src={LAST.src} alt="" loading="lazy" decoding="async" />
        </div>
        <div className="n6-close-words">
          <p className="n6-close-line" aria-hidden>
            <span className="n6-mask">
              <span style={{ "--i": 1 } as CSSProperties}>See you</span>
            </span>
            <span className="n6-mask">
              <span style={{ "--i": 2 } as CSSProperties}>in Como</span>
            </span>
          </p>
          <div className="mt-10 flex flex-col items-center gap-4">
            <p
              className="n6-label n6-up flex flex-col items-center gap-x-8 gap-y-1 sm:flex-row"
              style={{ "--i": 6 } as CSSProperties}
            >
              <span>{wedding.dateLong}</span>
              <span>{wedding.city}</span>
            </p>
            {line && (
              // The number of days rolls into place, as on the home page.
              <FadeIn>
                <p className="n6-label">
                  <Roll value={days} />
                  {line.text.replace(/^\d+/, "")}
                </p>
              </FadeIn>
            )}
            {!line?.over && (
              <p className="n6-label n6-up" style={{ "--i": 8 } as CSSProperties}>
                <AddToCalendar className="n6-link" />
              </p>
            )}
          </div>
        </div>
      </Lean>
    </Reveal>
  );
}

/** The Wikimedia Commons photographs are under a licence that asks for
 * their makers to be named. */
function Credits() {
  const commons = "https://commons.wikimedia.org/wiki/";
  return (
    <footer className="n6-credits">
      Photographs of Villa Pizzo by Chiyako92 and Riccardo Ortelli, and of Castello Durini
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
      <div className="n6">
        <Nav showRegistry={showRegistry} />
        <main id="main">
          <Opening />
          <Welcome />
          <Weekend />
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
