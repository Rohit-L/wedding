import { useLayoutEffect } from "react";
import { useNavigationType } from "react-router";

/**
 * iPhone Safari leaves a strip behind the clock that only ever shows the flat
 * page colour while a page sits at the very top, so a full-screen photo there
 * looks letterboxed. Once the page has moved up by that strip's height, Safari
 * draws the page itself there. So the full-screen photos (the email gate, the
 * home hero) are a little taller on iPhones — `--ios-lift` in app.css — and the
 * page starts scrolled up by that much: the photo then fills the screen from
 * the first moment. Elsewhere `--ios-lift` is unset and this does nothing.
 *
 * It has to be in place before the first paint: Safari decides how to fill the
 * strip from the first frame it sees, and keeps that choice. So this runs
 * inline as the page is parsed, and — for arrivals by client-side navigation —
 * in a layout effect.
 *
 * On such an arrival the page is still scrolled wherever the last one was, so
 * it jumps straight to the head start (otherwise the home nav sees a scrolled
 * page, turns solid for a moment, and Safari fills the strip with a flat
 * colour for good). The router then resets the scroll to the top, and Safari
 * can do the same a moment later as its toolbar re-opens, so the head start is
 * re-applied on the next frame and held for a second and a half, or until the
 * guest touches the page. Back/forward and reloads ("POP") keep the scroll
 * position they restore.
 *
 * A pull-to-refresh is the exception to holding on: Safari slides its toolbar
 * back afterwards and pins the page to the top while it does (the window is
 * shorter than the layout for that second). Pushing back made the page shake,
 * so on a page load the head start gives way until the toolbar has settled.
 */
function liftPage(arriving = false) {
  const photo = document.querySelector(".gate-page, .hero-screen");
  const lift = photo
    ? parseFloat(getComputedStyle(photo).getPropertyValue("--ios-lift"))
    : 0;
  if (!(lift > 0)) return;

  const toolbarMoving = () =>
    !arriving &&
    window.innerHeight < document.documentElement.clientHeight - 1;
  const apply = () => {
    if (window.scrollY < lift && !toolbarMoving()) {
      window.scrollTo({ top: lift, behavior: "instant" });
    }
  };
  const stop = () => {
    window.removeEventListener("scroll", apply);
    window.removeEventListener("touchstart", stop);
    window.clearTimeout(timer);
  };
  const timer = window.setTimeout(stop, 1500);
  window.addEventListener("scroll", apply, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  if (arriving) window.scrollTo({ top: lift, behavior: "instant" });
  apply();
  requestAnimationFrame(apply);
  return stop;
}

export function IosLift() {
  const arriving = useNavigationType() !== "POP";
  useLayoutEffect(() => liftPage(arriving), []);
  return (
    <script
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: `(${liftPage.toString()})()` }}
    />
  );
}
