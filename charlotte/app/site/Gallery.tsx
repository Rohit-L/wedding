import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";

/* The engagement photographs: a row of them passing slowly by, any of which
   opens whole (site.css, `.n3-depth` and `.n3-light`). The files are in
   public/images/engagement: `014.webp` is the photograph and `014-s.webp` a
   small copy of it for the row. */

const SHOOT = "/images/engagement";
const PARK = "Central Park, New York";
const CITY = "New York";

export type Photo = {
  src: string;
  /** A small copy, for the row. */
  small: string;
  alt: string;
  /** Where it was taken, shown under it when it is open. */
  caption: string;
  /** A few words about it, shown under it when it is open, with the caption
   * as their heading (the home page's Our Story gives each year's). */
  note?: string;
  /** What to keep in view when it is cut to the row's upright shape. */
  at?: string;
};

/** One of the photographs, by the number of its file. */
function shot(n: string, alt: string, more: Partial<Photo> = {}): Photo {
  return { src: `${SHOOT}/${n}.webp`, small: `${SHOOT}/${n}-s.webp`, alt, caption: PARK, ...more };
}

/** In the order of the morning's walk. */
export const SHOTS: Photo[] = [
  shot("014", "Walking hand in hand under the elms of the Mall"),
  shot("003", "Sophia's hand on Rohit's cheek, on a park bench"),
  shot("016", "A kiss above Bethesda Terrace, between its stone piers", { at: "49% 50%" }),
  shot("020", "Walking down towards the arches of the terrace"),
  shot("023", "The two of them on the terrace steps, seen through an arch of the arcade"),
  shot("027", "A kiss in the archway, in silhouette"),
  shot("030", "Standing together before the painted tiles of the arcade"),
  shot("038", "Walking through the arcade, hand in hand"),
  shot("037", "The same walk, blurred with movement"),
  shot("051", "Coming down the great stair of the terrace under autumn trees", { at: "57% 50%" }),
  shot("061", "Sophia sitting on the balustrade, Rohit standing close"),
  shot("062", "Across the terrace with the sun coming through the trees"),
  shot("066", "Sophia looks back, smiling, as they walk hand in hand across Bethesda Terrace", {
    at: "42% 62%",
  }),
  shot("069", "Seen from above, walking over the brick of the terrace"),
  shot("073", "On a path under yellow leaves"),
  shot("077", "Rohit's arms around Sophia beside the lake", { at: "50% 30%" }),
  shot("080", "On Bow Bridge, framed by leaves", { at: "50% 50%" }),
  shot("082", "The two of them leaning on the rail of Bow Bridge"),
  shot("093", "Sophia on Bow Bridge in the morning sun"),
  shot("043", "Rohit, laughing, against a stone pier"),
  shot("103", "Rohit lifting Sophia by the lake, in silhouette against the water"),
  shot("105", "The two of them in silhouette by the lake, the towers of the San Remo above the trees"),
  shot("114", "Walking the path beside the lake, Bow Bridge behind them", { at: "66% 50%" }),
  shot("121", "Crossing the avenue hand in hand", { caption: CITY }),
  shot("126", "Walking down the middle of an empty avenue", { caption: CITY }),
  shot("136", "Sitting on the steps of a brownstone, smiling", { caption: CITY }),
  shot("146", "An embrace on the steps, the street beyond", { at: "45% 50%", caption: CITY }),
  shot("151", "Rohit lifting Sophia on the steps of a brownstone", { caption: CITY }),
];

/* ── A photograph seen whole ────────────────────────────────────────────── */

export function Lightbox({
  index,
  from,
  onMove,
  onClose,
  photos = SHOTS,
}: {
  index: number;
  /** What it was opened from (a photograph in the row): it lifts out of it. */
  from?: HTMLElement;
  onMove: (by: number) => void;
  onClose: () => void;
  /** The photographs it goes through: the engagement ones unless others are
   * given (the home page's Our Story gives its years'). */
  photos?: Photo[];
}) {
  const photo = photos[index];
  const close = useRef<HTMLButtonElement>(null);
  const press = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(0);

  // Going from one photograph to the next, the one before stays where it is
  // until the new one has arrived, and then the two cross: the new one comes
  // in as the old one goes. `ready` is whether this one has arrived;
  // `leaving` is the one before, while it is still there.
  const [was, setWas] = useState(index);
  const [leaving, setLeaving] = useState<Photo | null>(null);
  const [ready, setReady] = useState(false);
  // Which way it is going: 1 for the next (the new one glides in from the
  // right as the old one goes off to the left), -1 for the one before, and
  // 0 for the first, which only comes in.
  const [way, setWay] = useState(0);
  if (was !== index) {
    // Only a photograph that was itself seen is kept: moving on again before
    // one has arrived leaves the last one seen in place.
    if (ready) setLeaving(photos[was]);
    // Round the end of the ring counts as one step, not a leap back.
    const by = index - was;
    setWay(Math.abs(by) > 1 ? -Math.sign(by) : Math.sign(by));
    setWas(index);
    setReady(false);
  }
  const shown = useRef<HTMLImageElement | null>(null);
  const arrived = useCallback((el: HTMLImageElement | null) => {
    shown.current = el;
    // One the browser already has may have arrived before React is told.
    if (el?.complete && el.naturalWidth) setReady(true);
  }, []);
  useEffect(() => {
    if (!ready || !leaving) return;
    const timer = window.setTimeout(() => setLeaving(null), 600);
    return () => window.clearTimeout(timer);
  }, [ready, leaving]);
  // The first photograph lifts out of the one in the row it was opened
  // from: it starts where that one is, at its size and cut to its upright
  // shape, and opens out to stand whole in the middle.
  const lifted = useRef(false);
  useLayoutEffect(() => {
    if (!ready || lifted.current) return;
    lifted.current = true;
    const el = shown.current;
    if (!el || !from || still() || typeof el.animate !== "function") return;
    const a = from.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    if (!a.width || !a.height || !b.width || !b.height) return;
    // The row's photograph fills its frame, so some of the whole is cut off.
    const scale = Math.max(a.width / b.width, a.height / b.height);
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.top + a.height / 2 - (b.top + b.height / 2);
    const cutX = Math.max(0, ((b.width - a.width / scale) / 2 / b.width) * 100);
    const cutY = Math.max(0, ((b.height - a.height / scale) / 2 / b.height) * 100);
    el.animate(
      [
        {
          opacity: 1,
          transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
          clipPath: `inset(${cutY}% ${cutX}%)`,
        },
        { opacity: 1, transform: "none", clipPath: "inset(0% 0%)" },
      ],
      { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [ready, from]);
  // The photographs either side are asked for ahead of time, so that Next
  // and Previous have them to hand.
  useEffect(() => {
    for (const by of [1, -1]) {
      new Image().src = photos[(index + by + photos.length) % photos.length].src;
    }
  }, [index, photos]);

  // Closing, it fades away and is then taken down.
  const [closing, setClosing] = useState(false);
  const leave = useCallback(() => {
    if (still()) onClose();
    else setClosing(true);
  }, [onClose]);
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(onClose, 240);
    return () => window.clearTimeout(timer);
  }, [closing, onClose]);

  // While it is open the page behind can't scroll, and the photograph that
  // was chosen gets the keyboard back when it closes.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const root = document.documentElement;
    const body = document.body;
    const was = root.style.overflow;
    const paper = root.style.backgroundColor;
    const bodyPaper = body.style.backgroundColor;
    root.style.overflow = "hidden";
    // A phone browser paints the strips round the page in this colour: an
    // iPhone takes it from the body, so both are set. `n3-viewing` lets a
    // page put away a bar of its own that would colour the strip instead
    // (home.css).
    root.style.backgroundColor = "#0b0b0b";
    body.style.backgroundColor = "#0b0b0b";
    root.classList.add("n3-viewing");
    return () => {
      root.style.overflow = was;
      root.style.backgroundColor = paper;
      body.style.backgroundColor = bodyPaper;
      root.classList.remove("n3-viewing");
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
      else if (e.key === "ArrowRight") onMove(1);
      else if (e.key === "ArrowLeft") onMove(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leave, onMove]);

  return (
    <div
      className={`n3-light ${photo.note ? "has-note" : ""} ${closing ? "is-closing" : ""}`}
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
          leave();
        }
      }}
    >
      <div className="n3-light-bar">
        <p className="n3-label [font-variant-numeric:lining-nums]">
          {index + 1} / {photos.length}
        </p>
        <button ref={close} type="button" className="n3-label" onClick={leave}>
          Close
        </button>
      </div>
      <div
        className="n3-light-stage"
        onClick={(e) => {
          // Beside the photograph, not on it, and not at the end of a swipe.
          if ((e.target as HTMLElement).tagName !== "IMG" && Date.now() - swiped.current > 400) {
            leave();
          }
        }}
      >
        <div className="n3-light-frame" style={{ "--way": way } as CSSProperties}>
          {leaving && (
            <img
              key={leaving.src}
              src={leaving.src}
              alt=""
              aria-hidden
              className={`is-old ${ready ? "is-out" : ""}`}
              draggable={false}
            />
          )}
          <img
            key={photo.src}
            ref={arrived}
            src={photo.src}
            alt={photo.alt}
            className={ready ? "is-in" : ""}
            onLoad={() => setReady(true)}
            draggable={false}
          />
        </div>
      </div>
      {photo.note && (
        // Afresh for each photograph, so the words come in with it.
        <div key={photo.src} className="n3-light-note">
          <p className="n3-label [font-variant-numeric:lining-nums]">{photo.caption}</p>
          <p>{photo.note}</p>
        </div>
      )}
      <div className="n3-light-bar">
        <button type="button" className="n3-label" onClick={() => onMove(-1)}>
          Previous
        </button>
        <p className="n3-label n3-light-where hidden sm:block">{photo.caption}</p>
        <button type="button" className="n3-label" onClick={() => onMove(1)}>
          Next
        </button>
      </div>
    </div>
  );
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── The row ────────────────────────────────────────────────────────────── */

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
 * (the arrow keys and a sideways scroll move it too),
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
export function Depth({
  photos,
  label,
  onOpen,
}: {
  photos: Photo[];
  label: string;
  /** A photograph was chosen, to be seen whole: which, and the one in the
   * row that was chosen. */
  onOpen: (index: number, from?: HTMLElement) => void;
}) {
  // As /new7 of the couple's other site has its engagement photographs:
  // upright ones, passing slowly by themselves.
  const tall = true;
  const drift = true;
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const move = useRef<{ by: (n: number) => void; to: (i: number) => void } | null>(null);
  // When it was last dragged, so that letting go is not taken for a choice.
  const dragged = useRef(0);
  const count = photos.length;
  const reach = tall ? 4 : 2;
  const [front, setFront] = useState(0);
  // The photographs fetched so far: those near the front. None is asked for
  // until the row is within a screen of being seen (`near`), so that a row
  // far down a page does not hold up what the page opens on.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const close = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        close.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    close.observe(el);
    return () => close.disconnect();
  }, []);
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
    const cards = [...scene.querySelectorAll<HTMLElement>(".n3-depth-card")];
    const quiet = still();
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const half = count / 2;
    const EYE = 1500; // how far in front of the row the eye is (new7.css)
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
        className={`n3-depth ${tall ? "is-tall" : ""}`}
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") move.current?.by(1);
          else if (e.key === "ArrowLeft") move.current?.by(-1);
        }}
      >
        <div ref={world} className="n3-depth-world">
          {photos.map((photo, i) => {
            const whole = Boolean(drift) || i === front;
            return (
              <button
                key={photo.src}
                type="button"
                className="n3-depth-card"
                aria-label={whole ? `See whole: ${photo.alt}` : `Bring to the middle: ${photo.alt}`}
                tabIndex={whole ? 0 : -1}
                onClick={(e) => {
                  if (performance.now() - dragged.current < 350) return;
                  if (whole) onOpen(i, e.currentTarget);
                  else move.current?.to(i);
                }}
              >
                {near && fetched.includes(i) && (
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
    </>
  );
}
