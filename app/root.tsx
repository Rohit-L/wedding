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

import type { Route } from "./+types/root";
import stylesheet from "./app.css?url";
import { couple, wedding } from "./data/wedding";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  // Urbanist (countdown) + Cormorant Garamond (display) + Libre Baskerville
  // (body).
  // The couple's names (hero and email gate pages) use a self-hosted font
  // (see app.css) since it isn't on Google Fonts.
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Nunito+Sans:wght@200&family=Urbanist:ital,wght@0,100..900;1,100..900&display=swap",
  },
  { rel: "stylesheet", href: stylesheet },
  // The names' font: fetch it straight away (the email gate does this too,
  // so it is already cached when the home page opens) instead of waiting for
  // the stylesheet to say the hero needs it.
  {
    rel: "preload",
    href: "/fonts/Manstein.ttf",
    as: "font",
    type: "font/ttf",
    crossOrigin: "anonymous",
  },
  // Tab icon: a crop of the landing photo.
  { rel: "icon", href: "/favicon.ico?v=2", sizes: "32x32" },
  { rel: "icon", type: "image/png", href: "/favicon-48.png?v=2", sizes: "48x48" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=2" },
];

export const meta: Route.MetaFunction = () => [
  { title: `${couple.combined} · We're Getting Married` },
  {
    name: "description",
    content: `Join us to celebrate the wedding of ${couple.combined} on ${wedding.dateLong} in ${wedding.city}.`,
  },
  { name: "theme-color", content: "#fbfaf8" },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <Meta />
        <Links />
        {/* Without JS, scroll-reveal elements must still be visible. */}
        <noscript>
          <style>{`.reveal{opacity:1 !important;transform:none !important}`}</style>
        </noscript>
      </head>
      <body className="min-h-screen antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-sm focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:text-page"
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
      const entry = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      if (!first || entry?.type !== "navigate") return;
      target.scrollIntoView({ behavior: "instant" });
    } else {
      target.scrollIntoView();
    }

    const top = () => target.getBoundingClientRect().top + window.scrollY;
    let was = top();
    const settle = new ResizeObserver(() => {
      const now = top();
      if (Math.abs(now - was) < 1) return;
      was = now;
      target.scrollIntoView({ behavior: "instant" });
    });
    settle.observe(document.body);

    const inputs = ["touchstart", "wheel", "keydown", "pointerdown"] as const;
    const stop = () => {
      settle.disconnect();
      window.clearTimeout(timer);
      for (const type of inputs) window.removeEventListener(type, stop, true);
    };
    for (const type of inputs) {
      window.addEventListener(type, stop, { capture: true, passive: true });
    }
    const timer = window.setTimeout(stop, 10000);
    return stop;
  }, [hash, key, navigationType]);
  return null;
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

  return (
    <>
      <ScrollToHash />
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
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="eyebrow">Rohit &amp; Sophia</p>
      <h1 className="font-display text-5xl">{message}</h1>
      <p className="text-muted">{details}</p>
      <a href="/" className="btn btn-primary mt-4">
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
