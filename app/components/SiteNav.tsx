import { useEffect, useState } from "react";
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
 */
export function SiteNav({ showRegistry = false }: { showRegistry?: boolean }) {
  const links = showRegistry
    ? ALL_LINKS
    : ALL_LINKS.filter((link) => link.hash !== "#registry");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const inverted = scrolled || open || !isHome;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const sectionTo = (hash: string) => (isHome ? hash : `/${hash}`);

  return (
    <header
      // Pages run edge to edge (viewport-fit=cover): keep the nav clear of a
      // phone's status bar / notch.
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      className={`fixed inset-x-0 top-0 z-[900] transition-colors duration-300 ${
        inverted
          ? "border-b border-hairline bg-page"
          : "border-b border-transparent"
      }`}
    >
      <nav className="hero-in mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 py-5">
        {/* Mobile toggle */}
        <button
          type="button"
          className="col-start-1 justify-self-start md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label="Toggle navigation menu"
          onClick={() => setOpen((v) => !v)}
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
