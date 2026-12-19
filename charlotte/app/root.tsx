import { useEffect, useRef } from "react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useNavigationType,
} from "react-router";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/react";

import type { Route } from "./+types/root";
import stylesheet from "./app.css?url";
import { couple, siteUrl, wedding } from "./data/wedding";
import { OPENING_PHOTO } from "./site/OpeningPhoto";
import { announcePlacing, glideTo } from "./lib/glide";

export const links: Route.LinksFunction = () => [
  // Every typeface is served from this site (see the @font-face rules at the
  // top of app.css): Cormorant Garamond (display), Nunito Sans (everything
  // else), and the script the couple's names use.
  { rel: "stylesheet", href: stylesheet },
  // The headings' typeface: fetch it alongside the stylesheet instead of
  // after it, since the home page's headings are set in it. (The body
  // typeface used to be fetched here; the home page no longer uses it.)
  {
    rel: "preload",
    href: "/fonts/cormorant-garamond-latin.woff2",
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  },
  // The names' font: fetch it straight away (the email gate does this too,
  // so it is already cached when the home page opens) instead of waiting for
  // the stylesheet to say the hero needs it.
  {
    rel: "preload",
    href: "/fonts/Manstein.woff2",
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  },
  // Tab icon: the couple's monogram (as Monogram.tsx draws it), white on the
  // site's deep green.
  { rel: "icon", href: "/favicon.ico?v=5", sizes: "32x32" },
  { rel: "icon", type: "image/png", href: "/favicon-48.png?v=5", sizes: "48x48" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=5" },
  // Lets a guest save the site to their phone's home screen, where it opens
  // full screen under the couple's monogram (public/site.webmanifest).
  { rel: "manifest", href: "/site.webmanifest" },
];

export const meta: Route.MetaFunction = () => [
  { title: couple.combined },
  {
    name: "description",
    content: `Join us to celebrate the wedding of ${couple.combined} on ${wedding.dateLong} in ${wedding.city}.`,
  },
  { name: "theme-color", content: "#f6f1e6" },
  // The name under the icon when the site is saved to an iPhone's home screen.
  { name: "apple-mobile-web-app-title", content: couple.combined },
];

export function Layout({ children }: { children: React.ReactNode }) {
  // The sign-in page and the home page both open on a full-screen photo.
  const { pathname } = useLocation();
  const opensOnPhoto = pathname === "/enter" || pathname === "/";
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        {/* The site has one palette. Without this, Safari's Adaptive Dark Mode
            (iOS 27.3) recolours the cream sections dark gray on a phone in
            dark mode. Also declared in app.css. */}
        <meta name="color-scheme" content="light only" />
        {/* A private site: search engines are asked not to list any page of
            it, nor to follow its links. Here, not in a route's own `meta`,
            so that it is on every page; vercel.json sends the same as a
            header, which also covers the photos and other files. There is
            deliberately no robots.txt forbidding crawlers: one that cannot
            read a page never sees this, and may list the bare address. */}
        <meta name="robots" content="noindex, nofollow" />
        <Meta />
        {/* The card shown when the link is shared by text or chat: the
            opening photo of the two of them, the same one as on the sign-in and
            landing pages, cropped to 1200x630 (public/og-bridge.jpg). It says
            no more than the page title does, since anyone can see it. */}
        <meta property="og:type" content="website" />
        <meta property="og:title" content={couple.combined} />
        <meta property="og:image" content={`${siteUrl}/og-bridge.jpg`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        {/* Fetch the opening photo straight away, ahead of everything else on
            the page: the tall cut for a screen held upright, the wide one
            otherwise (as OpeningPhoto.tsx chooses). */}
        {opensOnPhoto && (
          <>
            <link
              rel="preload"
              as="image"
              href={OPENING_PHOTO.tall}
              media={OPENING_PHOTO.tallWhen}
              fetchPriority="high"
            />
            <link
              rel="preload"
              as="image"
              href={OPENING_PHOTO.wide}
              media={`not all and ${OPENING_PHOTO.tallWhen}`}
              fetchPriority="high"
            />
          </>
        )}
        <Links />
        {/* Without JS, scroll-reveal elements must still be visible. */}
        <noscript>
          <style>{`.reveal,.reveal-seq>*,.reveal-kids>*,.grow-line,.draw-line::before,.closing-rule,.closing-after,.rise-word,.story-stage,.story-art img{opacity:1 !important;transform:none !important}.reveal .pen path,.reveal .pen-done{animation:none !important}`}</style>
        </noscript>
      </head>
      <body className="min-h-screen antialiased">
        {/* In the device's own typeface: set in the body typeface, this one
            hidden link was all that made the home page fetch it. */}
        <a
          href="#main"
          className="sr-only font-sans focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-sm focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:text-page"
        >
          Skip to content
        </a>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/**
 * Runs `realign` each time the page's height changes, until the guest touches
 * the page or ten seconds pass. The RSVP form opens a moment after the page
 * does and grows by a screen or more, moving everything below it; this is how
 * the page is kept where it should be meanwhile. Returns a function that
 * stops it early.
 */
function whilePageSettles(realign: () => void) {
  let height = document.body.offsetHeight;
  const observer = new ResizeObserver(() => {
    const now = document.body.offsetHeight;
    if (now === height) return;
    height = now;
    realign();
  });
  observer.observe(document.body);

  // touchmove too: a finger can already be down when this starts.
  const inputs = ["touchstart", "touchmove", "wheel", "keydown", "pointerdown"] as const;
  const stop = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    for (const type of inputs) window.removeEventListener(type, stop, true);
  };
  for (const type of inputs) {
    window.addEventListener(type, stop, { capture: true, passive: true });
  }
  const timer = window.setTimeout(stop, 10000);
  return stop;
}

/** How this document was reached: a fresh visit, a reload, or back/forward. */
function arrivalType() {
  const entry = performance.getEntriesByType("navigation")[0] as
    | PerformanceNavigationTiming
    | undefined;
  return entry?.type;
}

/**
 * Scrolls to the `#section` element after cross-page navigations (e.g.
 * signing in at /enter and landing on /#rsvp). ScrollRestoration
 * handles same-page hash links but not hashes on a new pathname.
 *
 * It then keeps that section in place while the page above it settles: the
 * RSVP form opens a moment after the page does and grows by a screen or more,
 * which left a link to a later section (/#our-story) showing the RSVP form
 * instead. Some browsers correct for that themselves; this does it for the
 * rest, until the guest touches the page.
 */
function ScrollToHash() {
  const { hash, key } = useLocation();
  const navigationType = useNavigationType();
  // True until the guest has moved on from the page they arrived at.
  const arrivedAt = useRef(key);
  const movedOn = useRef(false);
  useEffect(() => {
    if (key !== arrivedAt.current) movedOn.current = true;
    const first = !movedOn.current;
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;

    if (navigationType === "POP") {
      // Back/forward and reloads: ScrollRestoration puts the page back where
      // it was. Only a fresh visit to a link with a #section goes to it.
      if (!first || arrivalType() !== "navigate") return;
      target.scrollIntoView({ behavior: "instant" });
    }

    // The menu bar stays in view for this (SiteNav.tsx): the page is going
    // to a section, whose top is left clear for the bar.
    announcePlacing();

    // Only when the section itself has moved: one above the RSVP form stays
    // where it is, and is left alone.
    const top = () => target.getBoundingClientRect().top + window.scrollY;
    let was = top();
    // A link in the page (the menu's, say) glides there (lib/glide.ts), and
    // the glide follows the section itself; the page is held to it only once
    // the glide is over.
    let gliding = navigationType !== "POP";
    const stopGlide = gliding ? glideTo(target, () => (gliding = false)) : () => {};
    const stopHolding = whilePageSettles(() => {
      const now = top();
      if (Math.abs(now - was) < 1) return;
      was = now;
      announcePlacing();
      if (!gliding) target.scrollIntoView({ behavior: "instant" });
    });
    return () => {
      stopGlide();
      stopHolding();
    };
  }, [hash, key, navigationType]);
  return null;
}

const LEFT_AT = "left-at";

/**
 * Keeps a reloaded page where the guest left it. ScrollRestoration puts the
 * page back before the RSVP form has opened; when it then opens, a browser
 * that keeps the same content in view moves the page down by the form's
 * height, a screen or more past where the guest was. So the position is noted
 * on the way out and held on the way back in.
 */
function KeepPlaceOnReload() {
  const { key } = useLocation();
  const keyRef = useRef(key);
  keyRef.current = key;
  useEffect(() => {
    const note = () => {
      try {
        sessionStorage.setItem(
          LEFT_AT,
          JSON.stringify({ key: keyRef.current, href: location.href, y: window.scrollY }),
        );
      } catch {
        // Private browsing can refuse storage; the page just isn't held.
      }
    };
    window.addEventListener("pagehide", note);

    let stop: (() => void) | undefined;
    const arrival = arrivalType();
    if (arrival === "reload" || arrival === "back_forward") {
      try {
        const left = JSON.parse(sessionStorage.getItem(LEFT_AT) ?? "null");
        // The first screen has nothing above it that grows.
        if (
          left?.key === keyRef.current &&
          left.href === location.href &&
          left.y >= window.innerHeight
        ) {
          stop = whilePageSettles(() => {
            if (Math.abs(window.scrollY - left.y) > 1) {
              window.scrollTo({ top: left.y, behavior: "instant" });
            }
          });
        }
      } catch {
        // Unreadable note: leave the page where the browser put it.
      }
    }
    return () => {
      window.removeEventListener("pagehide", note);
      stop?.();
    };
  }, []);
  return null;
}

/**
 * While a guest is on the sign-in page, fetches the home page's code, so the
 * page opens sooner once they enter. It waits for the sign-in page to finish
 * loading and for the browser to be idle, so it never competes with that
 * page's own photo and fonts. Only the code: the home page's data needs the
 * guest to be signed in.
 */
function WarmHomePage() {
  const onSignIn = useLocation().pathname === "/enter";
  useEffect(() => {
    if (!onSignIn) return;
    let timer = 0;
    let idle = 0;
    const warm = () => {
      // The same file the router asks for, so it is already there when it does.
      import("./routes/home").catch(() => {});
    };
    const whenIdle = () => {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(warm, { timeout: 4000 });
      } else {
        // Safari has no requestIdleCallback.
        timer = window.setTimeout(warm, 1500);
      }
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
    return () => {
      window.removeEventListener("load", whenIdle);
      window.clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, [onSignIn]);
  return null;
}

/**
 * Vercel Web Analytics reports each page view's address. Nothing after the
 * "?" goes with it, so anything a link ever carries there (a sign-in
 * destination today) stays on this site. The counts are anonymous: Vercel is
 * never told which guest is looking.
 */
function withoutQuery(event: BeforeSendEvent): BeforeSendEvent {
  const url = new URL(event.url);
  url.search = "";
  return { ...event, url: url.toString() };
}

export default function App() {
  // Anchor links scroll smoothly (`html.smooth-scroll` in app.css), but not
  // until the first page has loaded and its scroll position is restored.
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      document.documentElement.classList.add("smooth-scroll"),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  // iPhone Safari only shows a pressed (:active) style while a finger is down
  // if the page listens for touches at all. This listener does nothing else;
  // the pressed styles themselves are in app.css ("Touch feedback").
  useEffect(() => {
    const noop = () => {};
    document.addEventListener("touchstart", noop, { passive: true });
    return () => document.removeEventListener("touchstart", noop);
  }, []);

  // Keeps a copy of the site on the guest's device, so it still opens with
  // poor signal (public/sw.js). Not in development, where it would get
  // between the page and the dev server.
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  return (
    <>
      <ScrollToHash />
      <KeepPlaceOnReload />
      <WarmHomePage />
      {/* Page views, devices and countries, in the Vercel dashboard. In
          development it only logs to the console. */}
      <Analytics beforeSend={withoutQuery} />
      <Outlet />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    // Set as the home page sets a section's head: a small label, the title
    // in spaced capitals, plain words under it, an outlined button.
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="font-description text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-ink/75">
        {couple.combined}
      </p>
      <h1 className="font-display text-[clamp(1.9rem,4.2vw,3.4rem)] font-medium uppercase lining-nums leading-[1.1] tracking-[0.16em]">
        {message}
      </h1>
      <p className="font-description font-light text-ink/80">{details}</p>
      <a href="/" className="btn btn-ghost mt-4">
        Back home
      </a>
      {stack && (
        <pre className="mt-6 w-full overflow-x-auto rounded-sm bg-surface p-4 text-left text-xs">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
