import {
  createElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link } from "react-router";

import { AddToCalendar } from "~/components/AddToCalendar";
import { FadeIn } from "~/components/FadeIn";
import { Monogram } from "~/components/Monogram";
import { PenText, penTimeline } from "~/components/Pen";
import { RsvpForm } from "~/components/RsvpForm";
import { closingPen } from "~/data/closingPen";
import { venmoQr } from "~/data/venmoQr";
import { faqs, heroImage, hotels, rsvpDeadline, venmoHandle, venues } from "~/data/wedding";
import { weddingEntry } from "~/lib/calendar";
import { closingLine, type ClosingLine } from "~/lib/countdown";

/* The pieces of the new version other than its opening, the weekend and Our
   Story (see new.css for the idea of it). The photographs of the lake are in
   public/images/como; where each came from is in Credits, at the foot. */

const COMO = "/images/como";

/* ── Arriving ───────────────────────────────────────────────────────────── */

/**
 * Marks its element `nv-in` the first time it comes into view, which is what
 * the arriving styles in new.css wait for (`nv-rise`, `nv-lines`, `nv-plate`).
 */
export function Reveal({
  as = "div",
  className = "",
  delay,
  style,
  children,
  ...rest
}: {
  as?: string;
  className?: string;
  /** Seconds to hold back, for things that arrive after their neighbours. */
  delay?: number;
  style?: CSSProperties;
  children?: ReactNode;
  id?: string;
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("nv-in");
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add("nv-in");
        observer.disconnect();
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return createElement(
    as,
    {
      ref,
      className,
      style: delay ? ({ ...style, "--d": `${delay}s` } as CSSProperties) : style,
      ...rest,
    },
    children,
  );
}

/** A heading set as separate lines, each of which comes up from behind its
 *  own baseline in turn. A line may hold markup (an italic word, say). */
export function Lines({
  as = "h2",
  lines,
  label,
  className = "",
  delay,
}: {
  as?: string;
  lines: ReactNode[];
  /** What a screen reader says, when the lines aren't plain words. */
  label?: string;
  className?: string;
  delay?: number;
}) {
  return (
    <Reveal
      as={as}
      className={`nv-lines ${className}`}
      delay={delay}
      aria-label={label ?? lines.join(" ")}
    >
      {lines.map((line, i) => (
        <span key={i} aria-hidden>
          <span style={{ "--i": i } as CSSProperties}>{line}</span>
        </span>
      ))}
    </Reveal>
  );
}

/**
 * A photograph the width of the page, opening a day or a section, with its
 * words set on it at the foot. It arrives by widening out of a smaller frame
 * and drifts a little against the page as it passes.
 */
export function Plate({
  src,
  position,
  children,
}: {
  src: string;
  position?: string;
  children: ReactNode;
}) {
  return (
    <Reveal className="nv-plate nv-drift">
      <img src={src} alt="" loading="lazy" decoding="async" style={{ objectPosition: position }} />
      <div className="nv-plate-words">{children}</div>
    </Reveal>
  );
}

const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/* ── The bar ────────────────────────────────────────────────────────────── */

export function Nav({ showRegistry }: { showRegistry: boolean }) {
  const links = [
    { to: "#events", label: "The Weekend" },
    { to: "#logistics", label: "Travel" },
    { to: "#rsvp", label: "RSVP" },
    ...(showRegistry ? [{ to: "#registry", label: "Registry" }] : []),
    { to: "#our-story", label: "Our Story" },
    { to: "#faq", label: "Questions" },
  ];

  // Away on the way down the page, back on the way up, always there at the top.
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 80) setAway(false);
      else if (y - last > 8) setAway(true);
      else if (last - y > 8) setAway(false);
      else return;
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header className={`nv-nav ${away && !open ? "is-away" : ""}`}>
        <Link to="#top" aria-label="Back to the top" className="nv-mark">
          S <span className="mx-0.5 text-[0.8em]">&amp;</span> R
        </Link>
        <nav aria-label="Sections" className="nv-nav-links">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="nv-label nv-link">
              {link.label}
            </Link>
          ))}
        </nav>
        <button
          type="button"
          className="nv-label nv-nav-menu"
          aria-expanded={open}
          aria-controls="nv-menu"
          onClick={() => setOpen(true)}
        >
          Menu
        </button>
      </header>

      <div id="nv-menu" className={`nv-menu ${open ? "is-open" : ""}`} aria-hidden={!open}>
        <button type="button" className="nv-label nv-menu-close" onClick={() => setOpen(false)}>
          Close
        </button>
        {links.map((link, i) => (
          <Link
            key={link.to}
            to={link.to}
            tabIndex={open ? undefined : -1}
            className="nv-title py-1"
            onClick={() => setOpen(false)}
          >
            <span style={{ "--i": i } as CSSProperties}>{link.label}</span>
          </Link>
        ))}
      </div>
    </>
  );
}

/* ── A word of welcome ──────────────────────────────────────────────────── */

const WELCOME =
  "We can't wait to see you in Lake Como. Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding celebrations. Exact timing of events and details to come.";

/**
 * A paragraph whose words light one after another as it is read down the
 * screen: the first as its top comes two thirds of the way up, the last by
 * the time it is a third of the way up.
 */
function Lit({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spans = Array.from(el.children);
    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const through = (vh * 0.78 - rect.top) / (rect.height + vh * 0.38);
      const lit = Math.round(Math.min(1, Math.max(0, through)) * spans.length);
      spans.forEach((span, i) => span.classList.toggle("is-lit", i < lit));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <p ref={ref} className="nv-lit" aria-label={text}>
      {words.map((word, i) => (
        <span key={i} aria-hidden>
          {word}{" "}
        </span>
      ))}
    </p>
  );
}

export function Welcome() {
  return (
    <section className="nv-sec">
      <div className="nv-wrap">
        <Lit text={WELCOME} />
        <div className="nv-pair">
          <Reveal className="nv-photo nv-pair-wide nv-drift nv-rise">
            <img
              src={`${COMO}/loggia.webp`}
              alt="Lake Como seen through the stone arches of a villa's loggia"
              loading="lazy"
              decoding="async"
            />
          </Reveal>
          <Reveal className="nv-photo nv-pair-tall nv-rise" delay={0.2}>
            <img
              src={heroImage}
              alt="Sophia and Rohit crossing a city street hand in hand, smiling"
              loading="lazy"
              decoding="async"
              style={{ objectPosition: "44% 50%" }}
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ── The lake, in a row ─────────────────────────────────────────────────── */

const LAKE: { file: string; alt: string; ratio: string }[] = [
  { file: "boat-flag", alt: "A boat's wake on the lake, an Italian flag at its stern", ratio: "3 / 2" },
  { file: "varenna-dusk", alt: "A lakeside village at dusk, its lamps lit", ratio: "2 / 3" },
  { file: "balustrade", alt: "Flower pots on a stone balustrade above the lake", ratio: "3 / 2" },
  { file: "speedboat", alt: "A wooden motorboat crossing the lake", ratio: "3 / 2" },
  { file: "statue", alt: "A statue on a terrace over the water", ratio: "3 / 2" },
  { file: "street", alt: "A narrow street in a lake town", ratio: "2 / 3" },
  { file: "varenna-aerial", alt: "A village on the shore, from the air", ratio: "3 / 2" },
  { file: "sail", alt: "A sailing boat on the lake in morning haze", ratio: "3 / 2" },
];

/**
 * Photographs of the lake in a row wider than the screen. The row slides
 * across as the page moves down past it, from its first photograph to its
 * last, so scrolling shows them all.
 */
export function Strip() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const row = el?.firstElementChild as HTMLElement | null;
    if (!el || !row) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.overflowX = "auto";
      return;
    }
    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 as the row comes in at the foot of the screen, 1 as it leaves.
      const through = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      const travel = Math.max(0, row.scrollWidth - el.clientWidth);
      row.style.setProperty("--x", `${-travel * through}px`);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <section aria-label="Lake Como" className="nv-dark">
      <div className="px-[clamp(1.5rem,6vw,6rem)] pt-[clamp(6rem,13vw,11rem)]">
        <Reveal as="p" className="nv-label nv-rise opacity-70">
          Italy
        </Reveal>
        <Lines
          className="nv-display mt-6"
          label="Lake Como"
          lines={[
            <>
              Lake <em>Como</em>
            </>,
          ]}
        />
      </div>
      <div ref={ref} className="nv-strip">
        <div className="nv-strip-row">
          {LAKE.map((photo) => (
            <div key={photo.file} className="nv-photo" style={{ aspectRatio: photo.ratio }}>
              <img src={`${COMO}/${photo.file}.webp`} alt={photo.alt} loading="lazy" decoding="async" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Travel and stay ────────────────────────────────────────────────────── */

export function Logistics() {
  return (
    <section id="logistics">
      <Plate src={`${COMO}/boat-bow.webp`} position="50% 60%">
        <p className="nv-label opacity-85">Logistics</p>
        <h2 className="nv-display mt-4">
          Getting <em>there</em>
        </h2>
      </Plate>
      <div className="nv-sec">
        <div className="nv-wrap">
          <div className="grid gap-x-16 gap-y-8 md:grid-cols-2">
            <Lines as="h3" className="nv-title" lines={["Travel"]} />
            <Reveal as="p" className="nv-body nv-rise max-w-[48ch]" delay={0.15}>
              Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
              taking a taxi or train from Milan to Lake Como.
            </Reveal>
          </div>

          <div className="mt-24 grid gap-x-16 gap-y-8 md:mt-32 md:grid-cols-2">
            <Lines as="h3" className="nv-title" lines={["Stay"]} />
            <Reveal as="p" className="nv-body nv-rise max-w-[48ch]" delay={0.15}>
              The wedding party and family will be staying at Hotel Como and The Padel Resort. We
              suggest booking accommodations in the vicinity of these hotels, as shuttle service
              will be provided back to them at the end of each wedding day. We've included some
              nearby hotels for your convenience.
            </Reveal>
          </div>
          <ul className="nv-rows mt-14">
            {hotels.map((hotel, i) => (
              <Reveal as="li" key={hotel.name} className="nv-rise" delay={i * 0.08}>
                <div>
                  <h4 className="nv-serif text-[clamp(1.75rem,3.4vw,2.5rem)] leading-tight">
                    {hotel.name}
                  </h4>
                  <p className="mt-1 text-[0.9375rem] opacity-70">{hotel.address}</p>
                </div>
                <p className="nv-label flex gap-7">
                  <a href={hotel.website} {...outward} className="nv-link">
                    Website
                  </a>
                  <a href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)} {...outward} className="nv-link">
                    Map
                  </a>
                </p>
              </Reveal>
            ))}
          </ul>

          <div className="mt-24 md:mt-32">
            <Lines as="h3" className="nv-title" lines={["Celebrate"]} />
          </div>
          <ul className="nv-rows mt-14">
            {venues.map((venue, i) => (
              <Reveal as="li" key={venue.name} className="nv-rise" delay={i * 0.08}>
                <div>
                  <p className="nv-label opacity-70">{venue.day}</p>
                  <h4 className="nv-serif mt-2 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-tight">
                    {venue.name}
                  </h4>
                </div>
                <p className="nv-label">
                  <a href={mapOf(venue.mapsQuery)} {...outward} className="nv-link">
                    Get Directions
                  </a>
                </p>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ── RSVP ───────────────────────────────────────────────────────────────── */

export function RsvpPanel() {
  return (
    <section id="rsvp" className="nv-sec nv-dark">
      <div className="nv-wrap">
        <div className="mx-auto max-w-xl text-center">
          <Lines className="nv-display" lines={["RSVP"]} />
          <Reveal as="p" className="nv-body nv-rise mx-auto mt-8 max-w-[44ch]" delay={0.2}>
            We'd be honored to have you celebrate with us. Please respond for each guest in your
            party by {rsvpDeadline}.
          </Reveal>
        </div>
        {/* The home page's own form: it takes this panel's colours. */}
        <div className="mt-14 text-ink">
          <RsvpForm />
        </div>
      </div>
    </section>
  );
}

/* ── Registry ───────────────────────────────────────────────────────────── */

const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

export function RegistryPanel() {
  const venmoUrl = `https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`;
  // The scan code is drawn ahead of time for one exact link (venmoQr.ts).
  const showCode = venmoQr.url === venmoUrl;
  return (
    <section id="registry" className="nv-sec">
      <div className="nv-wrap grid gap-x-16 gap-y-12 md:grid-cols-2">
        <div>
          <Reveal as="p" className="nv-label nv-rise opacity-70">
            Registry
          </Reveal>
          <Lines
            className="nv-title mt-6"
            label="Your presence is the gift"
            lines={[
              "Your presence",
              <>
                is the <em>gift</em>
              </>,
            ]}
          />
        </div>
        <div className="md:pt-10">
          <Reveal as="p" className="nv-body nv-rise max-w-[48ch]">
            We don't have a registry, as celebrating with our family and closest friends is the
            greatest gift we could ask for. Should you wish to give something, we'd be grateful for
            a contribution to our honeymoon fund.
          </Reveal>
          <Reveal className="nv-rise mt-10 flex flex-wrap items-center gap-8" delay={0.15}>
            {/* On a computer the link only leads to Venmo's website, so there
                is a code to scan with a phone as well. */}
            {showCode && (
              <svg
                viewBox={`0 0 ${venmoQr.size} ${venmoQr.size}`}
                role="img"
                aria-label="Scan code that opens Venmo on your phone"
                shapeRendering="crispEdges"
                className="hidden h-32 w-32 [@media(hover:hover)_and_(pointer:fine)]:block"
              >
                <path d={venmoQr.path} fill="currentColor" />
              </svg>
            )}
            <div>
              <p className="nv-label opacity-70">Venmo</p>
              <p className="nv-serif mt-2 text-3xl">@{venmoHandle}</p>
              <a href={venmoUrl} {...outward} className="nv-label nv-link mt-5">
                Open Venmo
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Question({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`nv-q ${open ? "is-open" : ""}`}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between gap-8 py-6 text-left"
        >
          <span className="nv-serif text-[clamp(1.375rem,2.4vw,1.875rem)] leading-snug">
            {question}
          </span>
          <span aria-hidden className="nv-q-sign" />
        </button>
      </h3>
      <div className="nv-q-panel">
        <div>
          <p className="nv-body max-w-[60ch] pb-8">{answer}</p>
        </div>
      </div>
    </div>
  );
}

export function Questions() {
  return (
    <section id="faq" className="nv-sec">
      <div className="nv-wrap grid gap-x-16 gap-y-12 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <div className="md:sticky md:top-28 md:self-start">
          <Reveal as="p" className="nv-label nv-rise opacity-70">
            FAQ
          </Reveal>
          <Lines className="nv-title mt-6" lines={["Questions"]} />
          <Reveal as="p" className="nv-body nv-rise mt-8 max-w-[34ch]" delay={0.2}>
            Still have a question? Reach out to us any time — we're happy to help.
          </Reveal>
        </div>
        <Reveal className="nv-rise" delay={0.1}>
          {faqs.map((faq) => (
            <Question key={faq.question} {...faq} />
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* ── The close ──────────────────────────────────────────────────────────── */

const SIGN_OFF = "See you in Como";
const PEN = penTimeline(closingPen, { start: 300, msPerUnit: 0.75, pauseScale: 0.35 });

export function Close() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  return (
    <Reveal as="section" id="closing" className="nv-close" aria-label={SIGN_OFF}>
      <img src={`${COMO}/sunset.webp`} alt="" loading="lazy" decoding="async" />
      {/* The sign-off is written in by the pen, as on the home page. */}
      <FadeIn className="reveal-pen relative">
        <p className="text-[clamp(2.5rem,10.5vw,5.5rem)]" aria-hidden>
          <PenText id="nv-closing-pen" pen={closingPen} timeline={PEN}>
            {SIGN_OFF}
          </PenText>
        </p>
      </FadeIn>
      <div className="relative mt-8 flex flex-col items-center gap-3">
        {line && (
          <Reveal as="p" className="nv-label nv-rise" delay={1.6}>
            {line.text}
          </Reveal>
        )}
        {!line?.over && (
          <Reveal as="p" className="nv-label nv-rise" delay={1.9}>
            <AddToCalendar className="nv-link" />
          </Reveal>
        )}
      </div>
      <FadeIn className="reveal-pen absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5rem)] flex justify-center md:bottom-10">
        <Monogram id="nv-closing-monogram" className="text-[1.75rem] opacity-85" />
      </FadeIn>
    </Reveal>
  );
}

/* ── Where the film and photographs came from ───────────────────────────── */

/**
 * The film and three of the Villa Pizzo photographs are under Creative
 * Commons licences that ask for their makers to be named, which this does.
 * The other photographs of the lake are from Unsplash, whose licence asks
 * for nothing; their makers are named in public/images/como/CREDITS.md.
 */
export function Credits() {
  const commons = "https://commons.wikimedia.org/wiki/";
  return (
    <footer className="nv-credits">
      Opening film from{" "}
      <a href={`${commons}File:Lake_Como_Drone_Views_-_DJI_Inspire_2_%26_Zenmuse_X5S.webm`} {...outward}>
        Lake Como Drone Views
      </a>{" "}
      by Electric Life (CC BY 3.0), cut and slowed. Villa Pizzo details by{" "}
      <a href={`${commons}File:Cernobbio_-_Villa_Pizzo_-_2026-10-01_00-00-48_001.jpeg`} {...outward}>
        Dstevanato
      </a>{" "}
      and{" "}
      <a href={`${commons}File:Villa_Pizzo_04.jpg`} {...outward}>
        Chiyako92
      </a>{" "}
      (CC BY-SA 4.0), resized. Other photographs of the lake from Unsplash.
    </footer>
  );
}
