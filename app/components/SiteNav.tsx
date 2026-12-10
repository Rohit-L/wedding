import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";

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
 * Sticky nav: links centered. On the home page it starts transparent with
 * light text over the hero photo, then flips to a solid page-colored bar
 * with dark text once scrolled (or when the mobile menu is open). On every
 * other page — which has no dark hero behind it — it always uses the solid
 * style.
 *
 * Section links target the home page's anchors, so from other pages they
 * navigate to `/#section`.
 *
 * The Registry link only appears for guests who are shown that section.
 *
 * iPhone Safari paints the strip behind the clock in the colour of the fixed
 * bar at the top of the screen, and goes on using the last colour it saw for
 * as long as that same element exists — even once it is transparent again. So
 * on an iPhone the header is a new element (`key`) each time it switches
 * between transparent and solid: with the solid one gone, the hero photo runs
 * under the clock again after the page has been scrolled and brought back.
 */
export function SiteNav({ showRegistry = false }: { showRegistry?: boolean }) {
  const links = showRegistry
    ? ALL_LINKS
    : ALL_LINKS.filter((link) => link.hash !== "#registry");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // The nav eases in with the hero when the page opens — but not again each
  // time an iPhone swaps the header.
  const [intro, setIntro] = useState(true);
  // Only used for the key, so it is safe for it to differ from the server's
  // render.
  const [ios] = useState(
    () =>
      typeof CSS !== "undefined" && CSS.supports("-webkit-touch-callout", "none"),
  );
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const inverted = scrolled || open || !isHome;

  useEffect(() => {
    // On an iPhone the home page starts scrolled up a little, so its photo
    // runs under the clock (see IosLift): that head start doesn't count.
    const hero = document.querySelector(".hero-screen");
    const lift =
      (hero && parseFloat(getComputedStyle(hero).getPropertyValue("--ios-lift"))) || 0;
    const onScroll = () => {
      const past = window.scrollY > lift + 24;
      setScrolled(past);
      if (past) setIntro(false);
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

  const sectionTo = (hash: string) => (isHome ? hash : `/${hash}`);

  return (
    <header
      key={ios && !inverted ? "over-photo" : "bar"}
      // Pages run edge to edge (viewport-fit=cover): keep the nav clear of a
      // phone's status bar / notch.
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      className={`site-nav fixed inset-x-0 top-0 z-[900] transition-colors duration-300 ${
        inverted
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
            setOpen((v) => !v);
            setIntro(false);
          }}
        >
          <span
            className={`text-xs font-medium uppercase tracking-[0.14em] ${
              inverted ? "text-ink" : "text-ivory"
            }`}
          >
            {open ? "Close" : "Menu"}
          </span>
        </button>

        {/* Desktop links, centered */}
        <ul className="col-start-2 hidden items-center gap-6 whitespace-nowrap md:flex">
          {links.map((link) => (
            <li key={link.hash}>
              <Link
                to={sectionTo(link.hash)}
                className={`text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                  inverted ? "text-ink hover:text-accent" : "text-ivory hover:text-page"
                }`}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Mobile menu */}
      {open && (
        <ul
          id="mobile-menu"
          className="border-t border-hairline bg-page px-6 py-4 md:hidden"
        >
          {links.map((link) => (
            <li key={link.hash}>
              <Link
                to={sectionTo(link.hash)}
                className="block py-3 text-sm font-medium uppercase tracking-[0.14em] text-ink"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
