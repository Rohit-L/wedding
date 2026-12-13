import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

import { PLACING } from "~/lib/glide";
import { Monogram } from "./Monogram";
// The word in the phone's bar rolling between Menu and Close (`.nav-roll`)
// and the line under the desktop links (`.nav-marker`).
import "./motion.css";

/** How long the phone menu takes to fade out, in ms; matches `menu-out` in
 *  app.css. */
const MENU_OUT_MS = 320;

/** How long the bar takes to slide away, in ms; matches `.site-nav` in
 *  app.css. */
const NAV_OUT_MS = 450;

const ALL_LINKS = [
  { hash: "#events", label: "Events" },
  { hash: "#dress-code", label: "Dress Code" },
  { hash: "#logistics", label: "Logistics" },
  { hash: "#rsvp", label: "RSVP" },
  { hash: "#registry", label: "Registry" },
  { hash: "#our-story", label: "Our Story" },
  { hash: "#faq", label: "FAQ" },
];

/**
 * Sticky nav: links centered. On the home page it is transparent with light
 * text for as long as the hero photo is behind it, and a solid page-colored
 * bar with dark text below that (or when the mobile menu is open). On every
 * other page — which has no dark hero behind it — it always uses the solid
 * style.
 *
 * Section links target the home page's anchors, so from other pages they
 * navigate to `/#section`.
 *
 * The Registry link only appears for guests who are shown that section.
 *
 * Once past the top of the page, the bar slides away while the page is being
 * scrolled down and comes back as soon as it is scrolled up (`.nav-hidden`
 * in app.css). It stays for a moment after one of its links is used, so it
 * is there when the section arrives, and comes back if a link in it is
 * reached with the keyboard. So on the way down the page the bar is never
 * seen turning from transparent to solid: it has already gone by the time
 * the hero has passed, and it is the solid bar that comes back.
 *
 * iPhone Safari paints the strip behind the clock in the colour of the fixed
 * bar at the top of the screen, and goes on using the last colour it saw for
 * as long as that same element exists — even once it is transparent again. So
 * on an iPhone the header is a new element (`key`) each time it switches
 * between transparent and solid: with the solid one gone, the hero photo runs
 * under the clock again after the page has been scrolled and brought back.
 *
 * The same goes for the solid bar once it has slid away further down the
 * page: left in place, it kept a cream strip behind the clock over the dark
 * sections. So on an iPhone, once the bar has finished sliding away it too is
 * swapped for the bare one (`tucked`), and the page runs under the clock
 * again; a new solid bar slides back in when the page is scrolled up.
 */
export function SiteNav({
  showRegistry = false,
  home,
  returnAfter = 8,
  pages,
}: {
  showRegistry?: boolean;
  /** Whether this page is laid out like the home page (hero photo first,
   *  sections on the same page). Worked out from the address when not given;
   *  the layouts being tried under /try say so themselves. */
  home?: boolean;
  /** How far the page must be scrolled back up, in pixels, before the bar
   *  returns. A few by default; a layout that settles the page by itself
   *  (under /try) asks for more, so that settling doesn't bring the bar back. */
  returnAfter?: number;
  /** Links to separate pages, in place of the links to this page's sections
   *  (a layout under /try). The one for the page being read is marked. */
  pages?: { to: string; label: string }[];
}) {
  const links = pages
    ? // `hash` holds the page's address here: it is what marks a link.
      pages.map((page) => ({ hash: page.to, label: page.label }))
    : showRegistry
      ? ALL_LINKS
      : ALL_LINKS.filter((link) => link.hash !== "#registry");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // The menu's own screen, which on an iPhone opens a moment after the bar has
  // turned dark (see the menu below).
  const [layer, setLayer] = useState(false);
  const layerTimer = useRef<number | undefined>(undefined);
  // On the way out the menu's screen stays a moment to fade (`.is-closing`
  // in app.css) before it is taken away.
  const [closing, setClosing] = useState(false);
  // The nav eases in with the hero when the page opens — but not again each
  // time an iPhone swaps the header.
  const [intro, setIntro] = useState(true);
  // Only used for the key, so it is safe for it to differ from the server's
  // render.
  const [ios] = useState(
    () =>
      typeof CSS !== "undefined" && CSS.supports("-webkit-touch-callout", "none"),
  );
  // Tucked away while scrolling down (see the note above).
  const bar = useRef<HTMLElement>(null);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const holdUntil = useRef(0);
  /** Keeps the bar in view while the page travels to a section. */
  const hold = (ms = 1500) => {
    holdUntil.current = performance.now() + ms;
    setHidden(false);
  };
  // On an iPhone: the bar has finished sliding away and has been swapped for
  // the bare one (see the note above).
  const [tucked, setTucked] = useState(false);
  // It also stays whenever the page is put at a section by something other
  // than the guest's own scrolling — arriving from the sign-in page at
  // /#rsvp, say — for long enough to cover the glide there (lib/glide.ts).
  useEffect(() => {
    const keep = () => hold(2500);
    window.addEventListener(PLACING, keep);
    return () => window.removeEventListener(PLACING, keep);
    // `hold` only touches a ref and a state setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { pathname } = useLocation();
  const isHome = home ?? pathname === "/";
  const inverted = scrolled || open || !isHome;
  // Whether the header is the solid bar or the bare one.
  const solid = inverted && !(tucked && hidden);

  useLayoutEffect(() => {
    if (!ios) return;
    if (!hidden) {
      // Coming back: the new solid bar starts off the screen (it still has
      // `nav-hidden` on this render, from `tucked`). Safari takes note of
      // that, and then it is let go to slide in.
      if (tucked) {
        bar.current?.getBoundingClientRect();
        setTucked(false);
      }
      return;
    }
    if (tucked) return;
    const timer = window.setTimeout(() => setTucked(true), NAV_OUT_MS);
    return () => window.clearTimeout(timer);
  }, [hidden, tucked, ios]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      // Solid once the hero photo is no longer behind the bar. (Pages
      // without a hero are always solid; see `inverted`.)
      const hero = document.getElementById("top");
      const height = bar.current?.offsetHeight ?? 72;
      setScrolled(hero ? hero.getBoundingClientRect().bottom <= height : y > 24);
      if (y > 24) setIntro(false);

      // Near the top the bar always shows. Further down it follows the
      // direction of travel, once that has gone a few pixels one way.
      const moved = y - lastY.current;
      if (y < 120) {
        setHidden(false);
        lastY.current = y;
      } else if (moved > 8 || moved < -returnAfter) {
        if (performance.now() > holdUntil.current) setHidden(moved > 0);
        lastY.current = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Opening or closing the menu over the photo swaps the header on an iPhone,
  // and the new Menu button would lose focus: hand it back. Safari also leaves
  // a faint band behind the clock, where the solid bar was, until the page
  // next moves — so once the menu has closed over the photo, the page is
  // nudged a pixel and back.
  const toggle = useRef<HTMLButtonElement>(null);
  const toggled = useRef(false);
  useEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    if (!ios) return;
    toggle.current?.focus({ preventScroll: true });
    if (inverted) return;
    const y = window.scrollY;
    requestAnimationFrame(() => {
      window.scrollTo({ top: y + 1, behavior: "instant" });
      window.setTimeout(() => window.scrollTo({ top: y, behavior: "instant" }), 150);
    });
    // Follows a tap on the Menu button only, so `inverted` is read as it stood
    // on that render and isn't a dependency.
  }, [open, ios]);

  // Which section is being read, for the desktop links and the phone menu:
  // the one crossing a line two fifths of the way down the screen (none over
  // the hero, the photo band or the closing screen).
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (pages) {
      // Separate pages: the page itself is what is being read.
      setActive(pages.find((page) => page.to === pathname)?.to ?? null);
      return;
    }
    if (!isHome || !("IntersectionObserver" in window)) {
      setActive(null);
      return;
    }
    const ids = ALL_LINKS.map((link) => link.hash.slice(1));
    const crossing = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target.id);
          else crossing.delete(entry.target.id);
        }
        const current = ids.find((id) => crossing.has(id));
        setActive(current ? `#${current}` : null);
      },
      { rootMargin: "-40% 0px -59% 0px" },
    );
    for (const id of ids) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
    // The Registry section comes and goes with `showRegistry`. `pages` is
    // the same list on every render of a page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHome, showRegistry, pathname]);

  const setMenu = (next: boolean) => {
    window.clearTimeout(layerTimer.current);
    setOpen(next);
    if (next) {
      setClosing(false);
      if (ios) layerTimer.current = window.setTimeout(() => setLayer(true), 100);
      else setLayer(true);
    } else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLayer(false);
    } else {
      setClosing(true);
      layerTimer.current = window.setTimeout(() => {
        setLayer(false);
        setClosing(false);
      }, MENU_OUT_MS);
    }
  };
  useEffect(() => () => window.clearTimeout(layerTimer.current), []);

  // The word in the phone's bar rolls from Menu to Close and back, like the
  // year in Our Story (`.nav-roll` in motion.css). It follows `open` a frame
  // behind: an iPhone swaps the header when the menu opens over the photo,
  // and the new one has to be seen with the old word before it can roll.
  const [word, setWord] = useState(open);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setWord(open));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  // Escape closes the open menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      toggled.current = true;
      setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // One line under the desktop links marks the section being read, and
  // slides from link to link as the page moves on (`.nav-marker` in
  // motion.css). Where no section is being read it draws back; the next one
  // is then drawn in under its own link, without sliding there.
  const list = useRef<HTMLUListElement>(null);
  const marker = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const line = marker.current;
      const row = list.current;
      if (!line || !row) return;
      const link = active
        ? row.querySelector<HTMLElement>(`[data-hash="${active}"]`)
        : null;
      const box = link?.getBoundingClientRect();
      if (!link || !box || !box.width) {
        line.classList.remove("is-on");
        return;
      }
      const from = row.getBoundingClientRect();
      // Not under the tracking after the last letter.
      const tracking = parseFloat(getComputedStyle(link).letterSpacing) || 0;
      const put = () => {
        line.style.transform = `translate(${box.left - from.left}px, ${box.bottom - from.top - 1}px)`;
        line.style.width = `${box.width - tracking}px`;
      };
      if (line.classList.contains("is-on")) put();
      else {
        line.style.transition = "none";
        put();
        line.getBoundingClientRect();
        line.style.transition = "";
        line.classList.add("is-on");
      }
    };
    place();
    window.addEventListener("resize", place);
    let live = true;
    document.fonts?.ready.then(() => live && place());
    return () => {
      live = false;
      window.removeEventListener("resize", place);
    };
    // `solid`: an iPhone or iPad swaps the header, and the line with it.
  }, [active, links.length, solid]);

  const sectionTo = (hash: string) => (pages ? hash : isHome ? hash : `/${hash}`);

  return (
    <>
    <header
      ref={bar}
      key={ios && !solid ? "over-photo" : "bar"}
      // Pages run edge to edge (viewport-fit=cover): keep the nav clear of a
      // phone's status bar / notch.
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      // `menu-open`: on a phone the bar turns near-black with the menu, which
      // fills the screen behind it (`.menu-layer` below and in app.css); wider
      // screens never open it.
      // A link reached with the keyboard brings the bar back.
      onFocus={() => setHidden(false)}
      className={`site-nav fixed inset-x-0 top-0 z-[900] ${
        open ? "menu-open " : ""
      }${(hidden && !open) || tucked ? "nav-hidden " : ""}${
        solid
          ? "border-b border-hairline bg-page"
          : "border-b border-transparent"
      }`}
    >
      <nav className={`${intro || !ios ? "hero-in " : ""}mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 py-5`}>
        {/* Mobile toggle */}
        <button
          ref={toggle}
          type="button"
          className="col-start-1 justify-self-start md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label="Toggle navigation menu"
          onClick={() => {
            toggled.current = true;
            setMenu(!open);
            setIntro(false);
            setHidden(false);
          }}
        >
          <span
            className={`text-sm font-medium uppercase tracking-[0.14em] ${
              open
                ? "text-ivory"
                : inverted
                  ? "text-ink"
                  : "text-ivory [text-shadow:0_1px_10px_rgb(0_0_0/45%)]"
            }`}
          >
            <span aria-hidden className={`nav-roll ${word ? "is-close" : ""}`}>
              <span className="nav-roll-strip">
                <span>Menu</span>
                <span>Close</span>
              </span>
            </span>
          </span>
        </button>

        {/* Desktop links, centered */}
        <ul
          ref={list}
          // The colour here is the travelling line's (it is drawn in the
          // current colour); the links set their own.
          className={`nav-marked relative col-start-2 hidden items-center gap-6 whitespace-nowrap transition-colors md:flex ${
            inverted ? "text-ink" : "text-ivory"
          }`}
        >
          {links.map((link) => (
            <li key={link.hash}>
              <Link
                to={sectionTo(link.hash)}
                // Between separate pages, the browser carries what the two
                // pages share (the photo) across.
                viewTransition={Boolean(pages)}
                onClick={() => hold()}
                // `.nav-link` (app.css): a thin line draws under the link on
                // hover. The section being read is marked by the one line
                // below, which travels between the links.
                aria-current={active === link.hash ? "true" : undefined}
                data-hash={link.hash}
                className={`nav-link text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                  inverted ? "text-ink hover:text-accent" : "text-ivory hover:text-page"
                }`}
              >
                {link.label}
              </Link>
            </li>
          ))}
          <li ref={marker} aria-hidden className="nav-marker" />
        </ul>
      </nav>
    </header>
      {/* Mobile menu: a near-black screen with the section names in large
          serif capitals, arriving one after another with a short rule between
          them (`.menu-layer`, `.menu-list` in app.css; `--i` staggers them).
          It is its own fixed layer behind the bar, and on an iPhone it follows
          the dark bar and foot by a moment, as the Our Story photo viewer
          does: Safari colours the strips behind the clock and under its
          toolbar from those two bars, and stops looking once a full-screen
          layer is up. */}
      {open && <div aria-hidden className="menu-foot md:hidden" />}
      {layer && (
        <div className={`menu-layer md:hidden ${closing ? "is-closing" : ""}`}>
          <ul id="mobile-menu" className="menu-list">
            {links.map((link, i) => (
              <li key={link.hash} style={{ "--i": i } as React.CSSProperties}>
                <Link
                  to={sectionTo(link.hash)}
                  viewTransition={Boolean(pages)}
                  className="menu-link font-display"
                  // The section being read keeps its full ivory and the
                  // others step back, so the menu shows where you are. Over
                  // the opening and closing screens every name is full.
                  aria-current={active === link.hash ? "true" : undefined}
                  style={
                    active && active !== link.hash
                      ? { color: "rgb(var(--color-ivory) / 0.6)" }
                      : undefined
                  }
                  onClick={() => {
                    setMenu(false);
                    hold();
                  }}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          {/* The couple's monogram at the foot, written in after the names
              have arrived. */}
          <div className="menu-mark">
            <Monogram id="menu-monogram" wait={550} className="text-[1.4rem] text-ivory/60" />
          </div>
        </div>
      )}
    </>
  );
}
