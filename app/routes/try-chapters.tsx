import { useEffect, useRef, useState } from "react";
import { data, useLocation } from "react-router";

import type { Route } from "./+types/try-chapters";

import { Closing } from "~/components/Closing";
import { DressCode } from "~/components/DressCode";
import { Faq } from "~/components/Faq";
import { Hero } from "~/components/Hero";
import { OurStory } from "~/components/OurStory";
import { PhotoBand } from "~/components/PhotoBand";
import { Registry } from "~/components/Registry";
import { Rsvp } from "~/components/Rsvp";
import { Schedule } from "~/components/Schedule";
import { SiteNav } from "~/components/SiteNav";
import { Travel } from "~/components/Travel";
import { requireGuestForPage } from "~/lib/auth.server";
import { useSectionInAddress } from "~/lib/sectionInAddress";

// Everything that makes this layout what it is.
import "./try-layouts.css";

/*
 * A LAYOUT BEING TRIED, at /try/chapters, to compare with the home page. It
 * is not linked from anywhere, and the home page is untouched.
 *
 * "Chapters": the same sections as the home page, but each one fills the
 * screen and the page settles on a chapter whenever it comes to rest, like
 * turning pages. On a phone, Events and Dress Code are further divided: a
 * title screen, then a screen for each day and each dress code. A chapter
 * taller than the screen (the RSVP form, the FAQ) scrolls as usual inside
 * itself. The layout is all in try-layouts.css; the sections are the home
 * page's own, so anything changed there shows here too.
 */

export async function loader({ request }: Route.LoaderArgs) {
  const { guest, setCookie } = await requireGuestForPage(request);
  return data(
    { showRegistry: guest.showRegistry },
    setCookie ? { headers: { "Set-Cookie": setCookie } } : undefined,
  );
}

export function meta() {
  return [{ title: "Chapters (a layout being tried)" }];
}

/**
 * A menu link glides the page to its section (root.tsx). The page must not
 * also be pulled towards each chapter it passes on the way, so settling is
 * switched off for as long as a glide can last.
 */
function useNoSettlingWhileGliding() {
  const { key } = useLocation();
  const arrived = useRef(key);
  useEffect(() => {
    // Not on arrival: nothing glides then, and the page should settle.
    if (key === arrived.current) return;
    const page = document.documentElement;
    page.classList.add("try-gliding");
    const timer = window.setTimeout(() => page.classList.remove("try-gliding"), 1800);
    return () => {
      window.clearTimeout(timer);
      page.classList.remove("try-gliding");
    };
  }, [key]);
}

/**
 * iPhone Safari shows whatever is just above the screen behind the clock: at
 * rest on a chapter, that is the foot of the chapter before, in the wrong
 * colour. But where a solid bar is fixed to the top of the screen, Safari
 * colours that strip from the bar instead. So a thin bar in the current
 * chapter's own colour sits there (invisible against the chapter itself),
 * and the strip behind the clock follows the chapter. Safari only
 * looks at such a bar when it first appears, hence a new one (`key`) for
 * each colour. The opening photo has none: it runs under the clock itself.
 */
const PHOTO_DARK = "rgb(24, 22, 20)";

function ClockStripTint() {
  const [tint, setTint] = useState<string | null>(null);
  useEffect(() => {
    const colourOf = (chapter: Element): string | null => {
      if (chapter.matches(".hero-screen")) return null;
      const style = getComputedStyle(chapter);
      // A chapter over a photo: the dark the photos share.
      if (chapter.matches("figure, #closing") || style.backgroundImage !== "none") {
        return PHOTO_DARK;
      }
      const own = style.backgroundColor;
      return own && own !== "rgba(0, 0, 0, 0)" && own !== "transparent"
        ? own
        : getComputedStyle(document.body).backgroundColor;
    };
    let frame = 0;
    const update = () => {
      frame = 0;
      let current: Element | null = null;
      for (const chapter of document.querySelectorAll(".try-chapters main > *")) {
        if (chapter.getBoundingClientRect().top > 1) break;
        current = chapter;
      }
      setTint(current ? colourOf(current) : null);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  if (!tint) return null;
  return (
    <div key={tint} aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-30">
      {/* Safari ignores a bar only a pixel tall; this is the least it takes. */}
      <div className="h-3" style={{ backgroundColor: tint }} />
      {/* Over a photo, the bar's dark fades away down the photo's top edge,
          as it does on the opening screen (`.ios-edge` in app.css). */}
      {tint === PHOTO_DARK && (
        <div
          className="h-20"
          style={{ backgroundImage: `linear-gradient(${PHOTO_DARK}, transparent)` }}
        />
      )}
    </div>
  );
}

export default function TryChapters({ loaderData }: Route.ComponentProps) {
  const { showRegistry } = loaderData;
  useSectionInAddress();
  useNoSettlingWhileGliding();
  return (
    <div className="try-chapters">
      <ClockStripTint />
      <SiteNav showRegistry={showRegistry} home returnAfter={140} />
      <main id="main">
        <Hero />
        <Schedule />
        <DressCode />
        <Travel />
        <Rsvp light={!showRegistry} />
        <PhotoBand
          src="/images/terrace_steps.webp"
          alt="The couple walking hand in hand down the wide stone steps of a terrace, in black and white"
          position="58% center"
        />
        {showRegistry && <Registry />}
        <OurStory refined />
        <Faq />
        <Closing />
      </main>
    </div>
  );
}
