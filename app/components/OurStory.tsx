import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { story } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";
import { useReveal } from "./FadeIn";
// Styles for the refined look only (everything under `.story-refined`).
import "./OurStory.refined.css";
// The photo lifting out of the carousel into the viewer (`.is-lifting`).
import "./motion.css";

const N = story.length;
/** Below this width the year and caption stack above the photos (see app.css). */
/** Card height / width — 3:4 portrait. Keep in step with --ratio in app.css. */
const CARD_RATIO = 4 / 3;
/** Layout scale used for the server render, before the stage is measured. */
const FALLBACK_UNIT = 1200;
/** The viewer's photo never shrinks below this height (px); it scrolls instead. */
const VIEWER_MIN_PHOTO = 160;

/** The viewer's photo lifts out of the carousel and settles back into it:
 *  how long each way takes (ms), and how it eases. */
const LIFT_IN_MS = 620;
const LIFT_OUT_MS = 460;
const LIFT_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** In the viewer, one year gives way to the next: the photo slips out the way
 *  the row is travelling and the next one arrives from the other side. How
 *  long each half takes (ms), and how far the photo travels (px). */
const GLIDE_OUT_MS = 170;
const GLIDE_IN_MS = 460;
const GLIDE_PX = 36;

const mod = (a: number, m: number) => ((a % m) + m) % m;
const pad = (v: number) => String(v).padStart(2, "0");
const round = (v: number) => Math.round(v * 100) / 100;

/** Shortest signed distance, in cards, from the centre slot to card `i`. */
function offsetFrom(i: number, pos: number) {
  let d = mod(i - pos, N);
  if (d > N / 2) d -= N;
  return d;
}

/**
 * The arc: a card's place is a pure function of its distance `d` (in cards)
 * from the centre slot. Cards spread out and drop away along the curve while
 * staying level; the centre card is larger.
 */
function arcStyle(d: number, unit: number, refined = false): CSSProperties {
  const a = Math.abs(d);
  const s = Math.sign(d);
  const x = s * unit * 0.24 * Math.pow(a, 0.8); // spread, tightening outward
  if (refined) {
    // The refined look: one level row. Depth comes from size alone — the
    // centre card is larger and the rest shrink a little with distance. The
    // side photos keep their colour under a light dark veil, in place of
    // fading them into the panel's burgundy (`--dim`: drawn in CSS).
    const k = a < 1 ? 1 + 0.45 * (1 - a) : Math.max(0.8, 1 - 0.07 * (a - 1));
    return {
      transform: `translate(${round(x)}px, 0px) scale(${round(k)})`,
      zIndex: 100 - Math.round(a * 10),
      // Only the cards furthest round the back fade, where the two ends meet.
      opacity: round(a > N / 2 - 0.5 ? Math.max(0, (N / 2 - a) * 2) : 1),
      "--dim": round(Math.min(0.45, 0.3 * a)),
    } as CSSProperties;
  }
  const y = unit * 0.046 * a; // drop away from the centre
  const r = 0; // photos stay level: depth comes from size, drop and fade
  const k = 1 + 0.45 * Math.max(0, 1 - a); // centre card is larger
  return {
    transform: `translate(${round(x)}px, ${round(y)}px) rotate(${round(r)}deg) scale(${round(k)})`,
    zIndex: 100 - Math.round(a * 10),
    // Photos dim as they move away from the centre, so it is the clear focus;
    // the cards furthest round the back fade out where the two ends meet.
    opacity: round(
      Math.min(1, Math.max(0.22, 1 - 0.5 * a)) *
        (a > N / 2 - 0.5 ? Math.max(0, (N / 2 - a) * 2) : 1),
    ),
  };
}

/** Index of the frontmost card at a point on the screen, or -1. */
function cardAt(cards: (HTMLButtonElement | null)[], x: number, y: number) {
  for (const el of document.elementsFromPoint(x, y)) {
    const i = cards.indexOf(el as HTMLButtonElement);
    if (i >= 0) return i;
  }
  return -1;
}

/**
 * Where the viewer's photo has to be put, and how much of it shown, for it to
 * lie exactly over a card's photo in the carousel: the card shows the photo
 * cropped to fill it (around `focus`), the viewer shows all of it. Returns
 * null when either can't be measured.
 */
function liftFrom(
  card: HTMLElement,
  photo: HTMLImageElement,
  focus?: string,
): { transform: string; clipPath: string } | null {
  const art = card.querySelector("img");
  const nw = photo.naturalWidth;
  const nh = photo.naturalHeight;
  if (!art || !nw || !nh) return null;
  const c = card.getBoundingClientRect(); // what shows of the card's photo
  const a = art.getBoundingClientRect(); // the box the card's photo fills
  const to = photo.getBoundingClientRect(); // the viewer's photo, at rest
  if (!c.width || !a.width || !to.width || !to.height) return null;
  const [px, py] = (focus ?? "50% 50%")
    .split(/\s+/)
    .map((v) => (Number.isFinite(parseFloat(v)) ? parseFloat(v) / 100 : 0.5));
  // The whole photo as the card draws it, most of it out of sight.
  const cover = Math.max(a.width / nw, a.height / nh);
  const w = nw * cover;
  const h = nh * cover;
  const left = a.left + (a.width - w) * px;
  const top = a.top + (a.height - h) * (py ?? 0.5);
  const sx = w / to.width;
  const sy = h / to.height;
  const inset = [
    (c.top - top) / sy,
    (left + w - c.right) / sx,
    (top + h - c.bottom) / sy,
    (c.left - left) / sx,
  ].map((v) => `${round(Math.max(0, v))}px`);
  return {
    transform: `translate(${round(left - to.left)}px, ${round(top - to.top)}px) scale(${sx}, ${sy})`,
    clipPath: `inset(${inset.join(" ")})`,
  };
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * The year as a row of rolling digits, like an odometer (the refined look):
 * each digit is a strip of 0–9 behind a one-digit window, slid to the digit
 * to show, so a change of year rolls only the digits that differ
 * (`.story-roll` in OurStory.refined.css). Screen readers get the plain year.
 */
function RollingYear({ year }: { year: string }) {
  if (!/^\d+$/.test(year)) return <>{year}</>;
  return (
    <>
      <span className="sr-only">{year}</span>
      <span aria-hidden className="story-roll">
        {year.split("").map((digit, i) => (
          <span key={i} className="story-roll-digit">
            <span
              className="story-roll-strip"
              style={{ transform: `translateY(-${Number(digit) * 10}%)` }}
            >
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

/** Label under the year, for the two ends of the story. */
function labelFor(i: number) {
  if (i === 0) return "The Beginning";
  if (i === N - 1) return "Today";
  return null;
}

/**
 * One photo per year on an arc. The carousel moves sideways: a horizontal
 * scroll or swipe, a mouse drag, the arrow keys, the arrows by the counter or
 * tapping a side photo all walk it a photo at a time, while vertical scrolling
 * is left to the page. The centre photo's year and caption sit beside it, and
 * tapping it opens the full photo.
 *
 * `refined` is a second look for the same carousel, kept beside the original
 * so the two can be compared: a level row instead of the arc, side photos in
 * black and white (and a little darker) instead of faded, a wider caption
 * on wide screens that leaves the photos more room, a year that rolls over
 * like an odometer, and a centre photo that drifts in a very slow zoom (see
 * OurStory.refined.css).
 */
export function OurStory({ refined = false }: { refined?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  // The section arrives on scroll like the others: the heading piece by
  // piece (`.reveal-seq`), then the carousel fades in when it comes into
  // view. The carousel's own class list changes as it runs, so its arrival
  // is marked on the page around it (`.stage-in` in app.css).
  const headerRef = useRef<HTMLElement>(null);
  useReveal(headerRef);

  // The photos are not fetched with the page: the section is a long way down
  // it, and thirteen photos are most of the page's weight. They are asked for
  // once the guest is within two screens of the section (or at once, where
  // that can't be watched for), the centre photo and its neighbours ahead of
  // the rest, and each fades in when it has arrived (`.is-loaded` in
  // app.css). Left without a `src` until then, the server's page does not
  // hint them to the browser either.
  const sectionRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || near) return;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200% 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [near]);
  useReveal(stageRef, { mark: (stage) => stage.parentElement, as: "stage-in" });
  const scrollerRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const rulerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  /** Set by the carousel effect; scrolls the carousel so card `i` is centred
   *  (round whichever end is nearer, so it loops). */
  const goToRef = useRef<(i: number) => void>(() => {});
  /** Set by the carousel effect; moves one card on, looping past either end. */
  const stepRef = useRef<(dir: 1 | -1) => void>(() => {});
  /** Index the carousel is easing towards (unrounded). */
  const targetRef = useRef(0);
  /** True while (and just after) a drag, so the drag's click is ignored. */
  const draggedRef = useRef(false);

  /** The card in the centre slot. */
  const [active, setActive] = useState(0);
  /** The card whose text is showing — trails `active` by the swap fade. */
  const [shown, setShown] = useState(0);
  /** The photo open in the full-size viewer, if any. */
  const [open, setOpen] = useState<number | null>(null);
  const openRef = useRef(open);
  openRef.current = open;
  // The viewer's photo lifts out of the carousel when it opens and settles
  // back when it closes (see playLift). `lift` is whether this viewer does
  // (not for a guest who has asked for less motion); the refs are a lift
  // still owed to a photo that had not arrived, and a close under way.
  const [lift, setLift] = useState(false);
  const liftOwed = useRef(false);
  const closing = useRef(false);

  // Fade the text out, swap it, fade it back in.
  useEffect(() => {
    if (active === shown) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(active);
      return;
    }
    const timer = window.setTimeout(() => setShown(active), 200);
    return () => window.clearTimeout(timer);
  }, [active, shown]);

  // ── The carousel: scroll position → eased position → card transforms ──
  useEffect(() => {
    const stage = stageRef.current;
    const scroller = scrollerRef.current;
    const area = areaRef.current;
    if (!stage || !scroller || !area) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let pos = 0; // continuous position, in cards
    let target = 0; // where pos is easing towards
    let current = 0; // last card reported as active
    let unit = FALLBACK_UNIT; // layout scale
    let step = 1; // sideways scroll distance per card
    let lastWidth = -1;

    // The scroller holds three laps of the photos (see the snap points below),
    // and starts on the middle one: card i of the middle lap sits at scrollLeft
    // (i + N) * step. Scrolling off either lap's end just lands on the next
    // lap, and once it settles the scroller is moved back by whole laps — the
    // cards look identical a lap away — so the carousel never runs out.
    // `target` / `pos` are counted in cards from the middle lap's first card,
    // so they run past 0..N-1; the arc wraps them (see offsetFrom).
    const minIndex = -N;
    const maxIndex = 2 * N - 1;
    const clampIndex = (i: number) => Math.min(maxIndex, Math.max(minIndex, i));

    // The scroller's horizontal scroll position is the single source of truth.
    // Every input just scrolls it; the browser handles swipes, momentum and
    // snapping.
    const syncFromScroll = () => {
      target = scroller.scrollLeft / step - N;
      targetRef.current = target;
    };

    // Move the scroller (and everything counted from it) by whole laps so it is
    // back on the middle one. Nothing visible changes. Not done mid-glide: a
    // scroll that is set while it is animating stops the animation.
    let dragStartShift: (shift: number) => void = () => {};
    const recenter = () => {
      const shift = -Math.floor(target / N) * N;
      if (!shift) return;
      scroller.scrollLeft += shift * step;
      pos += shift;
      target += shift;
      targetRef.current = target;
      dragStartShift(shift * step);
    };
    let idle = 0;
    const onScroll = () => {
      syncFromScroll();
      window.clearTimeout(idle);
      // Settled (or, very rarely, about to run off the end of the three laps).
      if (target < minIndex + 2 || target > maxIndex - 2) recenter();
      else idle = window.setTimeout(recenter, 160);
    };

    const goTo = (i: number) => {
      scroller.scrollTo({
        left: (clampIndex(Math.round(i)) + N) * step,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    };
    // Card `i` (0..N-1) by the shorter way round.
    goToRef.current = (i) => {
      const here = Math.round(target);
      goTo(here + offsetFrom(i, here));
    };
    stepRef.current = (dir) => goTo(Math.round(target) + dir);

    const layout = () => {
      for (let i = 0; i < N; i++) {
        const card = cardRefs.current[i];
        if (!card) continue;
        const style = arcStyle(offsetFrom(i, pos), unit, refined);
        card.style.transform = String(style.transform);
        card.style.zIndex = String(style.zIndex);
        card.style.opacity = String(style.opacity);
        if (refined) {
          const vars = style as Record<string, unknown>;
          card.style.setProperty("--dim", String(vars["--dim"]));
        }
      }
      const now = mod(Math.round(pos), N);
      if (now !== current) {
        current = now;
        setActive(now);
      }
    };

    const measure = () => {
      const width = window.innerWidth;
      unit = Math.max(width, 820);
      // The refined look lets the photos grow a little larger on wide screens.
      let size = Math.min(Math.max(unit * 0.147, 150), refined ? 340 : 300);
      // The page is about one screen tall: what is left under the heading,
      // the caption and the counter is the room for the centre photo, which is
      // drawn 1.45x its base size (`size` is its width; height = size * ratio).
      const header = stage.parentElement?.querySelector<HTMLElement>(".story-header");
      const text = stage.querySelector<HTMLElement>(".story-text");
      const counterRoom = parseFloat(getComputedStyle(stage).paddingBottom) || 0;
      // The screen's height with the browser's bars showing (the ruler is
      // 100svh tall), not window.innerHeight: on a phone that grows when the
      // address bar shrinks away mid-scroll, and the photos grew with it.
      const tall = rulerRef.current?.offsetHeight || window.innerHeight;
      // Short screens get a tighter heading (see .story-page[data-short]).
      // Set before the heading is measured below.
      stage.parentElement?.toggleAttribute("data-short", tall <= 720);
      const screen = Math.min(tall - 67, 820);
      const room =
        screen - (header?.offsetHeight ?? 0) - (text?.offsetHeight ?? 0) - counterRoom;
      size = Math.min(size, (room - 24) / (1.45 * CARD_RATIO));
      size = Math.max(size, 72);
      stage.style.setProperty("--size", `${size}px`);
      // The arc is drawn in proportion to the card, not the window: when the
      // photos are held back (a very wide window, or a short one) the spacing
      // and drop shrink with them instead of stretching out of proportion.
      unit = Math.min(unit, size / 0.147);

      const nextStep = Math.round(unit * 0.24);
      if (width !== lastWidth || nextStep !== step) {
        const index = Math.round(target);
        lastWidth = width;
        // One card of scroll = the gap between neighbouring cards, so the
        // photos track a finger or a drag one-to-one.
        step = nextStep;
        stage.style.setProperty("--step", `${step}px`);
        // Keep the same photo centred when the scroll distances change (and
        // start on the middle lap).
        scroller.scrollLeft = (index + N) * step;
      }
      syncFromScroll();
    };

    // ── animation loop ──
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(200, now - last);
      last = now;
      const diff = target - pos;
      if (Math.abs(diff) > 0.0005) {
        // Time-based easing, so the motion is the same at any frame rate.
        pos = reduceMotion ? target : pos + diff * (1 - Math.exp(-dt / 220));
        layout();
      } else if (pos !== target) {
        pos = target;
        layout();
      }
      raf = requestAnimationFrame(tick);
    };

    // ── input: mouse drag (touch and trackpads scroll the scroller natively) ──
    let dragging = false;
    let startX = 0;
    let startScroll = 0;
    dragStartShift = (by) => {
      startScroll += by;
    };
    let resnap = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true;
      draggedRef.current = false;
      startX = e.clientX;
      startScroll = scroller.scrollLeft;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!draggedRef.current && Math.abs(dx) > 6) {
        draggedRef.current = true;
        window.clearTimeout(resnap);
        scroller.style.cursor = "";
        stage.classList.add("is-dragging");
        // Snapping would fight the drag; it comes back once the drag settles.
        scroller.classList.add("is-free");
      }
      if (draggedRef.current) scroller.scrollLeft = startScroll - dx;
    };
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("is-dragging");
      if (draggedRef.current) {
        goTo(Math.round(target)); // rest on a card, never between two
        resnap = window.setTimeout(
          () => scroller.classList.remove("is-free"),
          700,
        );
      }
      // Let the click that ends the drag see the flag before clearing it.
      window.setTimeout(() => {
        draggedRef.current = false;
      }, 0);
    };

    // The scroller covers the photos, so it shows their pointer cursor for
    // them.
    const onHover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || draggedRef.current) return;
      const over = cardAt(cardRefs.current, e.clientX, e.clientY) >= 0;
      scroller.style.cursor = over ? "pointer" : "";
    };

    const onResize = () => {
      measure();
      layout();
    };

    scroller.addEventListener("pointerdown", onPointerDown);
    scroller.addEventListener("pointermove", onHover);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    measure();
    pos = target; // start where the scroller already is — no opening sweep
    layout();
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resnap);
      window.clearTimeout(idle);
      scroller.removeEventListener("pointerdown", onPointerDown);
      scroller.removeEventListener("pointermove", onHover);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
    // `refined` is fixed for the life of the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── input: keyboard (on the stage) ──
  const onStageKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (openRef.current !== null) return; // the viewer handles keys while open
    if (e.key === "ArrowRight") {
      stepRef.current(1);
      e.preventDefault();
    }
    if (e.key === "ArrowLeft") {
      stepRef.current(-1);
      e.preventDefault();
    }
  };

  // Next / Prev loop past either end.
  const stepCarousel = (dir: 1 | -1) => stepRef.current(dir);

  /**
   * Open the viewer. On an iPhone, Safari colours the strip behind the clock
   * from the nav, and stops looking once a full-screen layer covers it. So the
   * nav goes dark first (`html.story-open` in app.css) and the viewer follows
   * a moment later, by which time Safari has picked the dark up.
   */
  const openViewer = (i: number) => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLift(!still);
    liftOwed.current = !still;
    closing.current = false;
    document.documentElement.classList.add("story-open");
    if (CSS.supports("-webkit-touch-callout", "none")) {
      window.setTimeout(() => setOpen(i), 100);
    } else {
      setOpen(i);
    }
  };

  const onCardClick = (i: number) => {
    if (draggedRef.current) return;
    if (i === active) openViewer(i);
    else goToRef.current(i);
  };

  // ── full-size viewer ──
  /** A step to another year under way in the viewer: which way, and the
   *  year it will land on (a second press while the photo is leaving goes
   *  one further). */
  const leaving = useRef<{ dir: 1 | -1; to: number; timer: number } | null>(null);
  /** Which side the next photo is to arrive from, once it is in the page. */
  const arriving = useRef<1 | -1 | 0>(0);
  const stepViewer = useCallback((dir: 1 | -1, swipedTo?: number) => {
    const from = openRef.current;
    if (closing.current || from === null) return;
    liftOwed.current = false;
    const photo = viewerPhotoRef.current;
    const caption = viewerRef.current?.querySelector("[data-viewer-caption]");
    if (!photo || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(mod(from + dir, N));
      return;
    }
    if (leaving.current) {
      leaving.current.to = mod(leaving.current.to + dir, N);
      leaving.current.dir = dir;
      return;
    }
    const step = { dir, to: mod(from + dir, N), timer: 0 };
    leaving.current = step;
    // After a swipe the photo is already part of the way (`swipedTo`, where
    // the finger left it): it carries on from there, the same distance further.
    const at = swipedTo ?? 0;
    const leave = { opacity: 0, transform: `translateX(${at - dir * GLIDE_PX}px)` };
    photo.animate(
      swipedTo === undefined
        ? [leave]
        : [{ opacity: getComputedStyle(photo).opacity, transform: `translateX(${at}px)` }, leave],
      { duration: GLIDE_OUT_MS, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
    );
    // What the finger did is the animation's from here on.
    photo.style.transform = "";
    photo.style.opacity = "";
    caption?.animate([{ opacity: 0 }], { duration: GLIDE_OUT_MS, fill: "forwards" });
    step.timer = window.setTimeout(() => {
      leaving.current = null;
      arriving.current = step.dir;
      setOpen(step.to);
    }, GLIDE_OUT_MS);
  }, []);
  // A step still waiting when the viewer goes is dropped.
  useEffect(() => () => window.clearTimeout(leaving.current?.timer), []);

  // Keep the carousel underneath on the photo the viewer is showing, so it
  // turns with each Prev / Next instead of catching up when the viewer closes.
  useEffect(() => {
    if (open === null) return;
    // Stepping across either end loops round, like the carousel's own arrows.
    goToRef.current(open);
  }, [open]);

  const viewerRef = useRef<HTMLDivElement>(null);
  const viewerPhotoRef = useRef<HTMLImageElement>(null);

  /**
   * The photo lifts out of the carousel: the viewer's photo starts exactly
   * over the card that was tapped, cropped as the card crops it, and grows to
   * its place while the rest of the viewer arrives around it. The card's own
   * photo is hidden meanwhile (`.is-lifted`), so there is only ever one.
   */
  const playLift = useCallback((i: number) => {
    const box = viewerRef.current;
    const photo = viewerPhotoRef.current;
    const card = cardRefs.current[i];
    if (!box || !photo || !card) return;
    const from = liftFrom(card, photo, story[i].focus);
    if (!from) return;
    photo.animate([from, { transform: "none", clipPath: "inset(0px)" }], {
      duration: LIFT_IN_MS,
      easing: LIFT_EASE,
    });
    // The dark behind it. (On an iPhone it is there at once: see app.css.)
    if (!CSS.supports("-webkit-touch-callout", "none")) {
      box.animate(
        [{ backgroundColor: "rgb(18 6 10 / 0)" }, {}],
        { duration: LIFT_IN_MS * 0.75, easing: "ease-out" },
      );
    }
    // The year, caption and buttons follow.
    for (const el of box.querySelectorAll("[data-viewer-text]")) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 450,
        delay: LIFT_IN_MS * 0.4,
        easing: "ease-out",
        fill: "backwards",
      });
    }
  }, []);

  /**
   * Close the viewer; the carousel is already on the photo it was showing.
   * The photo settles back into its card first, where it can. `pulled` is
   * where a finger has left the photo (see the pull-down effect below): it
   * sets off from there.
   */
  const closeFrom = useCallback((pulled?: string) => {
    const i = openRef.current;
    if (i === null || closing.current) return;
    window.clearTimeout(leaving.current?.timer);
    leaving.current = null;
    arriving.current = 0;
    const done = () => {
      closing.current = false;
      setOpen(null);
      goToRef.current(i);
    };
    const box = viewerRef.current;
    const photo = viewerPhotoRef.current;
    const card = cardRefs.current[i];
    if (!box?.classList.contains("is-lifting") || !photo || !card) return done();
    // Measured at rest, so a lift still under way is dropped first.
    for (const running of photo.getAnimations()) running.cancel();
    photo.style.transform = "";
    const to = liftFrom(card, photo, story[i].focus);
    if (!to) return done();
    closing.current = true;
    for (const el of box.querySelectorAll("[data-viewer-text]")) {
      for (const running of el.getAnimations()) running.cancel();
      el.animate([{ opacity: 0 }], { duration: 160, fill: "forwards" });
    }
    if (!CSS.supports("-webkit-touch-callout", "none")) {
      box.animate([{ backgroundColor: "rgb(18 6 10 / 0)" }], {
        duration: LIFT_OUT_MS,
        easing: "ease-in",
        fill: "forwards",
      });
    }
    photo
      .animate([{ transform: pulled ?? "none", clipPath: "inset(0px)" }, to], {
        duration: LIFT_OUT_MS,
        easing: LIFT_EASE,
        fill: "forwards",
      })
      .finished.then(done, done);
  }, []);
  const closeViewer = useCallback(() => closeFrom(), [closeFrom]);

  /**
   * Two gestures on a touch screen.
   *
   * Pull down to close: the photo follows the finger and shrinks a little,
   * and the year, caption and buttons fade as it goes (`--pull` in
   * motion.css). Let go far enough down, or with a flick, and the photo
   * settles back into its card from where it is; let go sooner and it returns
   * to its place.
   *
   * Swipe sideways for the next or previous year, as Next and Prev do: the
   * photo follows the finger and fades a little; let go far enough across, or
   * with a flick, and it carries on out as the next one arrives.
   *
   * One finger only, so pinching to zoom is left alone, and not when the
   * viewer has had to scroll (a phone on its side), where a drag scrolls it.
   * For a guest who has asked for less motion nothing follows the finger and
   * there is no pull to close; a swipe still changes the year.
   */
  const viewerUp = open !== null;
  useEffect(() => {
    const box = viewerRef.current;
    if (!viewerUp || !box) return;
    const onIphone = CSS.supports("-webkit-touch-callout", "none");
    let start: { x: number; y: number } | null = null;
    let mode: "pull" | "swipe" | null = null;
    let still = false;
    let dx = 0;
    let dy = 0;
    let transform = "";
    // The finger's speed in px per ms over its last moves: down the screen
    // for a pull, across it for a swipe.
    let speed = 0;
    let last = { at: 0, pos: 0 };

    const placePull = () => {
      const photo = viewerPhotoRef.current;
      if (!photo) return;
      const p = Math.min(1, dy / (window.innerHeight * 0.45));
      const s = 1 - 0.3 * p;
      // The photo is scaled from its top-left corner (for the lift), so it is
      // moved back by half of what it has lost: it shrinks about its centre.
      const x = dx * 0.5 + ((1 - s) * photo.offsetWidth) / 2;
      const y = dy + ((1 - s) * photo.offsetHeight) / 2;
      transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
      photo.style.transform = transform;
      box.style.setProperty("--pull", p.toFixed(3));
      // An iPhone's viewer stays solid (app.css); elsewhere the carousel
      // begins to show through.
      if (!onIphone) {
        box.style.backgroundColor = `rgb(18 6 10 / ${(0.94 * (1 - 0.45 * p)).toFixed(3)})`;
      }
    };

    const placeSwipe = () => {
      const photo = viewerPhotoRef.current;
      if (!photo || still) return;
      transform = `translateX(${dx.toFixed(1)}px)`;
      photo.style.transform = transform;
      photo.style.opacity = (1 - Math.min(0.45, Math.abs(dx) / 500)).toFixed(3);
    };

    const putBack = () => {
      const photo = viewerPhotoRef.current;
      const texts = [...box.querySelectorAll<HTMLElement>("[data-viewer-text]")];
      const faded = texts.map((el) => getComputedStyle(el).opacity);
      const dark = getComputedStyle(box).backgroundColor;
      box.style.removeProperty("--pull");
      box.style.backgroundColor = "";
      const timing = { duration: 320, easing: LIFT_EASE };
      texts.forEach((el, i) => el.animate([{ opacity: faded[i] }, {}], timing));
      box.animate([{ backgroundColor: dark }, {}], timing);
      if (!photo || !transform) return;
      const opacity = getComputedStyle(photo).opacity;
      photo.style.transform = "";
      photo.style.opacity = "";
      photo.animate([{ transform, opacity }, { transform: "none", opacity: 1 }], timing);
    };

    const reset = () => {
      start = null;
      mode = null;
      dx = 0;
      dy = 0;
      speed = 0;
      transform = "";
    };

    const onStart = (e: TouchEvent) => {
      reset();
      if (e.touches.length !== 1 || closing.current || leaving.current) return;
      if (box.scrollHeight > box.clientHeight) return;
      still = !box.classList.contains("is-lifting");
      const touch = e.touches[0];
      start = { x: touch.clientX, y: touch.clientY };
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      if (e.touches.length !== 1) {
        // A second finger: this is a pinch.
        if (mode) putBack();
        reset();
        return;
      }
      // Nothing in the viewer scrolls, so a drag is ours from its first
      // move (Safari only lets a drag be claimed then).
      if (e.cancelable) e.preventDefault();
      const touch = e.touches[0];
      const across = touch.clientX - start.x;
      const down = touch.clientY - start.y;
      if (!mode) {
        if (Math.abs(across) < 8 && Math.abs(down) < 8) return;
        if (Math.abs(across) > Math.abs(down) * 1.5) mode = "swipe";
        else if (!still && down > Math.abs(across) * 1.5) mode = "pull";
        else {
          start = null; // upwards, or neither one nor the other
          return;
        }
        last = { at: e.timeStamp, pos: mode === "pull" ? touch.clientY : touch.clientX };
        if (!still) {
          for (const running of viewerPhotoRef.current?.getAnimations() ?? []) {
            running.cancel();
          }
        }
      }
      const pos = mode === "pull" ? touch.clientY : touch.clientX;
      const dt = e.timeStamp - last.at;
      if (dt > 0) {
        speed = 0.6 * speed + 0.4 * ((pos - last.pos) / dt);
        last = { at: e.timeStamp, pos };
      }
      dx = across;
      if (mode === "pull") {
        dy = Math.max(0, down);
        placePull();
      } else {
        placeSwipe();
      }
    };
    const onEnd = () => {
      if (!start || !mode) return reset();
      if (mode === "pull") {
        if (dy > 110 || (dy > 40 && speed > 0.5)) closeFrom(transform);
        else putBack();
      } else if (Math.abs(dx) > 70 || (Math.abs(dx) > 30 && Math.abs(speed) > 0.5 && speed * dx > 0)) {
        // A swipe to the left brings the next year, as in the carousel.
        stepViewer(dx < 0 ? 1 : -1, still ? undefined : dx);
      } else {
        putBack();
      }
      reset();
    };

    box.addEventListener("touchstart", onStart, { passive: true });
    box.addEventListener("touchmove", onMove, { passive: false });
    box.addEventListener("touchend", onEnd);
    box.addEventListener("touchcancel", onEnd);
    return () => {
      box.removeEventListener("touchstart", onStart);
      box.removeEventListener("touchmove", onMove);
      box.removeEventListener("touchend", onEnd);
      box.removeEventListener("touchcancel", onEnd);
    };
  }, [viewerUp, closeFrom, stepViewer]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
      if (e.key === "ArrowRight") stepViewer(1);
      if (e.key === "ArrowLeft") stepViewer(-1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Already set by openViewer; kept here so it always leaves with the viewer.
    document.documentElement.classList.add("story-open");
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      document.documentElement.classList.remove("story-open");
    };
  }, [open, stepViewer, closeViewer]);

  /**
   * The viewer is laid out to fit the screen by itself: the photo's place
   * gives up height until the year, caption and buttons all fit (see the
   * markup below). Only if that isn't enough (a phone on its side, say) does
   * the viewer scroll. A viewer that can scroll is one iPhone Safari won't
   * carry under its own bars, which leaves a band of the page showing below
   * it — so it stays unscrollable whenever it can.
   */
  const fitViewer = useCallback(() => {
    const box = viewerRef.current;
    if (!box) return;
    box.style.overflowY = "";
    box.style.overflowY = box.scrollHeight > box.clientHeight ? "auto" : "";
  }, []);

  useLayoutEffect(() => {
    if (open === null) return;
    fitViewer();
    // The lift, as the viewer opens — or when its photo arrives (onLoad).
    if (liftOwed.current && viewerPhotoRef.current?.complete) {
      liftOwed.current = false;
      playLift(open);
    }
    // The next year's photo and caption arrive, from the side the row is
    // travelling towards.
    const dir = arriving.current;
    arriving.current = 0;
    const photo = viewerPhotoRef.current;
    if (dir && photo) {
      const caption = viewerRef.current?.querySelector("[data-viewer-caption]");
      for (const running of photo.getAnimations()) running.cancel();
      for (const running of caption?.getAnimations() ?? []) running.cancel();
      photo.animate(
        [{ opacity: 0, transform: `translateX(${dir * GLIDE_PX}px)` }, { opacity: 1, transform: "none" }],
        { duration: GLIDE_IN_MS, easing: LIFT_EASE },
      );
      caption?.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: GLIDE_IN_MS,
        delay: 60,
        easing: "ease-out",
        fill: "backwards",
      });
    }
    window.addEventListener("resize", fitViewer);
    return () => window.removeEventListener("resize", fitViewer);
  }, [open, fitViewer, playLift]);

  const text = story[shown];
  const label = labelFor(shown);
  const viewing = open === null ? null : story[open];

  return (
    <section
      ref={sectionRef}
      id="our-story"
      className={`py-24 sm:py-28 md:py-36 ${BURGUNDY_PANEL} ${refined ? "story-refined" : ""}`}
    >
      <div className="story-page">
        {/* Measures 100svh for the carousel; clipped so it takes no room. */}
        <div aria-hidden="true" className="story-ruler">
          <div ref={rulerRef} />
        </div>
        <header ref={headerRef} className="story-header reveal reveal-seq px-6 pb-2 pt-0 text-center">
          <h2 className="font-display text-[clamp(1.75rem,3.6vw,2.75rem)] font-medium uppercase leading-[1.1] tracking-[0.14em]">
            Our Story
          </h2>
          <div className="hairline mt-4" />
          <p className="mt-4 font-display text-xl font-normal italic">
            Twelve years together.
          </p>
        </header>

        <div
          ref={stageRef}
          className={`story-stage ${active !== shown ? "is-swapping" : ""}`}
          tabIndex={0}
          role="group"
          aria-roledescription="carousel"
          aria-label="Our story, year by year"
          onKeyDown={onStageKeyDown}
        >
          {/* Year to the left of the centre photo, caption to its right. */}
          <div className="story-text" aria-live="polite">
            <div className="story-flank story-flank-left">
              <h3 className="font-display text-[clamp(1.75rem,2.6vw,2.5rem)] lining-nums leading-none tracking-[0.12em]">
                {/* Refined: the year follows the carousel at once and rolls
                    to the new one, instead of fading out and in with the
                    caption. */}
                {refined ? <RollingYear year={story[active].year} /> : text.year}
              </h3>
              {label && <span className="eyebrow mt-2 block">{label}</span>}
            </div>
            <div className="story-flank story-flank-right">
              <p className="font-description text-[0.9375rem] font-light leading-snug">
                {text.caption}
              </p>
            </div>
          </div>

          <div className="story-photos">
            {/* The photos, placed on the arc from how far the scroller over
                them has scrolled. */}
            <div ref={areaRef} className="story-area">
              {story.map((moment, i) => (
                <button
                  key={moment.year}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  type="button"
                  className={`story-card ${i === open && lift ? "is-lifted" : ""}`}
                  style={arcStyle(offsetFrom(i, 0), FALLBACK_UNIT, refined)}
                  tabIndex={i === active ? 0 : -1}
                  aria-label={
                    i === active
                      ? `${moment.year}: view larger photo`
                      : `Go to ${moment.year}`
                  }
                  onClick={() => onCardClick(i)}
                >
                  <span className="story-art">
                    {moment.photo && (
                      <>
                        <img
                          src={near ? moment.photo : undefined}
                          alt=""
                          draggable={false}
                          decoding="async"
                          // The centre photo and its neighbours first.
                          fetchPriority={
                            Math.abs(offsetFrom(i, active)) <= 1 ? "auto" : "low"
                          }
                          onLoad={(e) => e.currentTarget.classList.add("is-loaded")}
                          style={
                            moment.focus
                              ? { objectPosition: moment.focus }
                              : undefined
                          }
                        />
                        {/* Without JavaScript nothing asks for the photo
                            above, so it is given outright here. */}
                        <noscript>
                          <img
                            src={moment.photo}
                            alt=""
                            style={
                              moment.focus
                                ? { objectPosition: moment.focus }
                                : undefined
                            }
                          />
                        </noscript>
                      </>
                    )}
                  </span>
                </button>
              ))}
            </div>
            {/* Lies over the photos and scrolls sideways, so a swipe that starts
                on a photo moves the carousel; a tap goes to the photo under it.
                (The photos are not inside it: see the note in app.css.) */}
            <div
              ref={scrollerRef}
              className="story-scroller"
              onClick={(e) => {
                const i = cardAt(cardRefs.current, e.clientX, e.clientY);
                if (i >= 0) onCardClick(i);
              }}
            >
              <div
                className="story-rail"
                style={{ "--count": N * 3 } as CSSProperties}
              >
                {/* One snap point per photo, three laps of them, a card's worth
                    of scroll apart (see the carousel effect). */}
                {Array.from({ length: N * 3 }, (_, j) => (
                  <span
                    key={j}
                    aria-hidden="true"
                    className="story-snap"
                    style={{ "--i": j } as CSSProperties}
                  />
                ))}
              </div>
            </div>
          </div>

          <span className="sr-only">
            Swipe or scroll sideways, drag, or use the left and right arrow
            keys to move between years. Select the centre photo to see it
            larger.
          </span>
          <div className="story-counter eyebrow">
            <button
              type="button"
              className="story-arrow"
              aria-label="Previous year"
              onClick={() => stepCarousel(-1)}
            >
              Prev
            </button>
            <span aria-hidden="true">
              {pad(active + 1)} / {pad(N)}
            </span>
            <button
              type="button"
              className="story-arrow"
              aria-label="Next year"
              onClick={() => stepCarousel(1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* iPhone Safari only (app.css): gives the strip under Safari's toolbar the
          viewer's colour. Hidden everywhere else. */}
      <div aria-hidden className="story-foot hidden" />
      {viewing && open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Our story, ${viewing.year}`}
          ref={viewerRef}
          className={`story-lightbox fixed inset-0 z-[1000] flex overflow-hidden bg-[rgb(18_6_10/0.94)] p-4 ${lift ? "is-lifting" : ""}`}
          onClick={closeViewer}
        >
          {/* Nothing in the viewer moves as the years go by: the photo has a
              place of one size whatever its shape (upright or on its side, it
              sits in the middle of that place), and the caption has the room
              the longest caption needs. So the year, the caption and the
              buttons stay exactly where they are from one photo to the next.
              On a short screen the photo's place is what gives way. */}
          <div
            className="relative m-auto flex max-h-full w-full max-w-2xl flex-col text-center text-[rgb(224_213_205)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative w-full flex-[0_1_58vh]"
              style={{ minHeight: VIEWER_MIN_PHOTO }}
            >
              {viewing.photo ? (
                <img
                  ref={viewerPhotoRef}
                  src={viewing.photo}
                  alt={`Sophia and Rohit, ${viewing.year}`}
                  onLoad={() => {
                    fitViewer();
                    if (liftOwed.current) {
                      liftOwed.current = false;
                      playLift(open);
                    }
                  }}
                  className="absolute inset-0 m-auto block max-h-full max-w-full origin-top-left object-contain"
                />
              ) : (
                <div className="absolute inset-0 m-auto flex aspect-[4/3] max-h-full max-w-full items-center justify-center bg-[rgb(238_231_231)] font-description text-xs font-light uppercase tracking-[0.18em] text-black/60">
                  Photo
                </div>
              )}
            </div>

            {/* Caption plate: engraved year, hairline, then the story. */}
            <h3 data-viewer-text className="mt-6 flex-none font-display text-base uppercase tracking-[0.3em]">
              {/* The year rolls over from one photo to the next, as it does
                  beside the carousel. */}
              <RollingYear year={viewing.year} />
            </h3>
            <div aria-hidden data-viewer-text className="mx-auto mt-3 h-px w-10 flex-none bg-[rgb(224_213_205/0.5)]" />
            {/* Every caption lies in the one cell, unseen, so the cell is as
                tall as the longest of them; the caption showing lies over
                them. */}
            <div className="mx-auto mt-4 grid max-w-[50ch] flex-none font-description font-light">
              {story.map((moment) => (
                <p key={moment.year} aria-hidden className="invisible [grid-area:1/1]">
                  {moment.caption}
                </p>
              ))}
              <p data-viewer-text data-viewer-caption className="[grid-area:1/1]">
                {viewing.caption}
              </p>
            </div>

            <div data-viewer-text className="mt-8 flex flex-none items-center justify-center gap-6 font-display text-xs uppercase tracking-[0.3em]">
              <button type="button" onClick={() => stepViewer(-1)} aria-label="Previous year" className="px-2 py-2 hover:opacity-70">
                Prev
              </button>
              <span aria-hidden className="opacity-50">·</span>
              <button type="button" onClick={closeViewer} className="px-2 py-2 hover:opacity-70">
                Close
              </button>
              <span aria-hidden className="opacity-50">·</span>
              <button type="button" onClick={() => stepViewer(1)} aria-label="Next year" className="px-2 py-2 hover:opacity-70">
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
