import { useEffect, useRef, type ReactNode, type RefObject } from "react";

/**
 * Marks an element `is-visible` the first time it scrolls into view, for the
 * `.reveal` styles in app.css (the element carries the `reveal` class
 * itself). Respects `prefers-reduced-motion`.
 *
 * Normally an eighth of the element has to be on screen. `eager` reveals it
 * as soon as any of it is: for blocks that can be several screens tall (the
 * RSVP form), an eighth of which may never fit on screen at once.
 *
 * `mark` puts the class on another element instead (and `as` names it), for
 * an element whose own class list React rewrites as it re-renders.
 */
/*
 * Blocks that come into view in the same moment (the questions of the FAQ
 * after a jump from the menu, a day's events on a tall screen) arrive one
 * after another, a step apart, from the top of the screen down, not all at
 * once. A block that comes into view alone starts at once. Blocks that bring
 * their own children in one by one (`reveal-kids`, `reveal-seq`,
 * `reveal-pen`) keep their own timing and take no place in the order.
 *
 * Each block has its own observer, and the browser does not tell them in the
 * order they sit on the page, nor always in the same frame. So those told
 * within a moment of one another are gathered and put in order first.
 */
const STEP_MS = 70;
/** The longest any block waits, however many arrive together. */
const MOST_MS = 420;
/** How long blocks are gathered for before they are revealed. */
const GATHER_MS = 40;
const OWN_TIMING = /\breveal-(kids|seq|pen)\b/;

let gathered: { el: HTMLElement; as: string }[] = [];
let timer = 0;

function reveal(el: HTMLElement, as: string) {
  gathered.push({ el, as });
  if (timer) return;
  timer = window.setTimeout(() => {
    timer = 0;
    const batch = gathered;
    gathered = [];
    const at = new Map(batch.map(({ el }) => [el, el.getBoundingClientRect()]));
    batch.sort((a, b) => {
      const ra = at.get(a.el)!;
      const rb = at.get(b.el)!;
      return ra.top - rb.top || ra.left - rb.left;
    });
    let place = 0;
    for (const { el, as } of batch) {
      if (!OWN_TIMING.test(el.className) && !el.style.transitionDelay) {
        const wait = Math.min(place * STEP_MS, MOST_MS);
        if (wait > 0) el.style.transitionDelay = `${wait}ms`;
        place += 1;
      }
      el.classList.add(as);
    }
  }, GATHER_MS);
}

export function useReveal(
  ref: RefObject<HTMLElement | null>,
  {
    eager = false,
    mark,
    as = "is-visible",
  }: { eager?: boolean; mark?: (el: HTMLElement) => HTMLElement | null; as?: string } = {},
) {
  useEffect(() => {
    const el = ref.current;
    const marked = el && mark ? mark(el) : el;
    if (!el || !marked) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) {
      marked.classList.add(as);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            // In its turn among those arriving now (see `reveal`).
            reveal(marked, as);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: eager ? 0 : 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
    // `mark` is a fixed lookup, not something that changes between renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, eager, as]);
}

/**
 * Wraps content in a scroll-reveal container. The element starts hidden
 * (see `.reveal` in app.css) and fades up when it enters the viewport.
 * Respects `prefers-reduced-motion` and stays visible without JS.
 */
export function FadeIn({
  children,
  className = "",
  delay = 0,
  eager = false,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** Reveal as soon as any of it is on screen (see `useReveal`). */
  eager?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref, { eager });

  return (
    <div
      ref={ref}
      className={`reveal ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
