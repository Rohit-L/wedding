/**
 * Sent on the window each time the page itself is put at a section (a link
 * followed, or a section held in place while the page above it settles), as
 * opposed to the guest scrolling. The menu bar listens, and stays in view:
 * the section's top is left clear for it.
 */
export const PLACING = "page-placing";

/** Says so now, and again on the next frame, for a listener that is only
 *  just arriving with the page. */
export function announcePlacing() {
  window.dispatchEvent(new Event(PLACING));
  requestAnimationFrame(() => window.dispatchEvent(new Event(PLACING)));
}

/**
 * Takes the page to a section in one eased movement, in place of the
 * browser's own smooth scroll: it starts and lands gently, and a long jump
 * takes a little longer than a short one without ever dragging. The section
 * is found again on every frame, so it is still reached if the page changes
 * height on the way. The guest touching the page ends it at once.
 *
 * `done` is called when it ends, however it ends. Returns a function that
 * stops it.
 */
export function glideTo(target: HTMLElement, done: () => void = () => {}): () => void {
  const page = document.documentElement;
  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    typeof requestAnimationFrame !== "function"
  ) {
    target.scrollIntoView({ behavior: "instant" });
    done();
    return () => {};
  }

  // Where the section's top should come to rest: under the menu bar (the
  // page's own scroll-padding), or as far as the page goes.
  const pad = parseFloat(getComputedStyle(page).scrollPaddingTop) || 0;
  const goal = () =>
    Math.max(
      0,
      Math.min(
        target.getBoundingClientRect().top + window.scrollY - pad,
        page.scrollHeight - window.innerHeight,
      ),
    );

  const from = window.scrollY;
  const distance = Math.abs(goal() - from);
  if (distance < 2) {
    done();
    return () => {};
  }
  // About 0.85s for one screen, 1.1s for five, 1.3s for the whole page.
  const duration = 700 + 160 * Math.log2(1 + distance / 1000);
  // Slow away, slow to rest.
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let frame = 0;
  let start = 0;
  const inputs = ["touchstart", "wheel", "keydown", "pointerdown"] as const;
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const type of inputs) window.removeEventListener(type, stop, true);
    done();
  };
  const tick = (now: number) => {
    if (!start) start = now;
    const t = Math.min(1, (now - start) / duration);
    window.scrollTo({ top: from + (goal() - from) * ease(t), behavior: "instant" });
    if (t < 1) frame = requestAnimationFrame(tick);
    else stop();
  };
  for (const type of inputs) {
    window.addEventListener(type, stop, { capture: true, passive: true });
  }
  frame = requestAnimationFrame(tick);
  return stop;
}
