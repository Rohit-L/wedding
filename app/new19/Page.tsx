import { useEffect, useState, type ReactNode } from "react";

import { AddToCalendar } from "~/components/AddToCalendar";
import { FadeIn } from "~/components/FadeIn";
import { Roll } from "~/components/Roll";
import { RsvpForm } from "~/components/RsvpForm";
import { openingPhotoLayers } from "~/data/openingPhotoPreview";
import { venmoQr } from "~/data/venmoQr";
import {
  couple,
  dressCodeNotes,
  dressCodeShopping,
  events,
  faqs,
  heroImage,
  hotels,
  rsvpDeadline,
  story,
  venmoHandle,
  venues,
  wedding,
  type WeddingEvent,
} from "~/data/wedding";
import { weddingEntry } from "~/lib/calendar";
import { closingLine, type ClosingLine } from "~/lib/countdown";

/* The nineteenth new version of the site, whole (new19.css has the idea of
   it): the formal one. The whole site is the invitation card carried on
   down the page. One cream card lies on a darker ground; everything on it
   is centred and set the way the emailed invitation is set: spaced
   capitals, the names in script, a short rule between parts. It begins
   with the invitation's own words. It opens on the home page's own
   photograph, and the card lies over the foot of it. */

const COMO = "/images/como";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

/* ── The card's parts ───────────────────────────────────────────────────── */

/** The short rule the invitation has between its parts. */
function Rule() {
  return <i aria-hidden className="n19-rule" />;
}

/**
 * One part of the card. Its lines arrive one after another the first time
 * it is seen.
 */
function Part({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <section id={id} className="n19-part">
      <FadeIn className="reveal-kids n19-lines">{children}</FadeIn>
    </section>
  );
}

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  // White over the photograph; a strip of the ground once the card is up.
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const read = () => {
      const card = document.getElementById("card");
      setSolid(!!card && card.getBoundingClientRect().top <= 56);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);
  return (
    <header className={`n19-bar ${solid ? "is-solid" : ""}`}>
      <a href="#top" className="n19-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <nav aria-label="Sections" className="n19-bar-links">
        <a href="#thursday" className="n19-bar-far">
          The weekend
        </a>
        <a href="#stay" className="n19-bar-far">
          Stay
        </a>
        <a href="#story" className="n19-bar-far">
          Our story
        </a>
        <a href="#questions" className="n19-bar-far">
          Questions
        </a>
        <a href="#rsvp">RSVP</a>
      </nav>
    </header>
  );
}

/* ── The opening: the home page's own photograph ────────────────────────── */

function Opening() {
  return (
    <section id="top" className="n19-open" aria-label={couple.combined}>
      {/* Held where the home page holds it, over its small blurred copy
          until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n19-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
    </section>
  );
}

/* ── The invitation, in its own words ───────────────────────────────────── */

function Invitation() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  return (
    <Part id="invitation">
      <p className="n19-caps">
        <span>Together with</span> <span>their families</span>
      </p>
      <h1 className="n19-script n19-name">Sophia Zheng</h1>
      <p className="n19-caps">and</p>
      <p className="n19-script n19-name">Rohit Lalchandani</p>
      <Rule />
      <p className="n19-caps">
        <span>request the pleasure</span> <span>of your company</span>
      </p>
      <p className="n19-caps">
        <span>at the celebration</span> <span>of their marriage</span>
      </p>
      <p className="n19-caps n19-quiet n19-gap">Friday &amp; Saturday</p>
      <p className="n19-strong">
        <span>the seventeenth</span> <span>and eighteenth</span>
      </p>
      <p className="n19-strong">of September</p>
      <p className="n19-strong">
        <span>two thousand</span> <span>twenty-seven</span>
      </p>
      <p className="n19-caps n19-quiet n19-gap">Friday</p>
      <p className="n19-script n19-place">Villa Pizzo</p>
      <p className="n19-caps n19-quiet">Saturday</p>
      <p className="n19-script n19-place">Castello Durini</p>
      <p className="n19-caps n19-ink n19-gap">{wedding.city}</p>
      <Rule />
      <p>
        <a href="#rsvp" className="n19-button">
          Reply
        </a>
      </p>
      <p className="n19-caps n19-quiet n19-count">
        {line && (
          <span>
            <Roll value={days} />
            {line.text.replace(/^\d+/, "")}
          </span>
        )}
        {!line?.over && <AddToCalendar className="n19-link" />}
      </p>
    </Part>
  );
}

/* ── The days ───────────────────────────────────────────────────────────── */

type Day = {
  day: string;
  /** The date as the invitation says dates. */
  date: string;
  place: string;
  photo: { src: string; alt: string; at?: string };
};

const DAYS: Day[] = [
  {
    day: "Thursday",
    date: "the sixteenth of September",
    place: "Venue to be announced",
    photo: {
      src: `${COMO}/evening-lake.jpg`,
      alt: "The sun going down behind the mountains of Lake Como",
      at: "50% 34%",
    },
  },
  {
    day: "Friday",
    date: "the seventeenth of September",
    place: "Villa Pizzo",
    photo: { src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo from above the lake", at: "58% 55%" },
  },
  {
    day: "Saturday",
    date: "the eighteenth of September",
    place: "Castello Durini",
    photo: {
      src: "/images/castello%20durini.webp",
      alt: "Castello Durini and its grounds, from the air",
      at: "62% 60%",
    },
  },
];

const programmeOf = (day: string): WeddingEvent[] => events.filter((event) => event.day === day);

function DayPart({ day }: { day: Day }) {
  const programme = programmeOf(day.day);
  const only = programme.length === 1 ? programme[0] : null;
  const code = programme[0]?.dressCode ?? "";
  const shop = dressCodeShopping[code];
  const venue = venues.find((v) => v.day === day.day);
  return (
    <>
      <Part id={day.day.toLowerCase()}>
        <Rule />
        <p className="n19-caps n19-quiet">{day.day}</p>
        <p className="n19-strong">{day.date}</p>
        {/* A day with one event is named for it; the others for their place. */}
        <h2 className="n19-script n19-title">{only ? only.name : day.place}</h2>
        {only && <p className="n19-caps">{day.place}</p>}
        {only?.optional && <p className="n19-caps n19-quiet">Optional</p>}
        {venue && (
          <p>
            <a href={mapOf(venue.mapsQuery)} {...outward} className="n19-caps n19-link">
              Get directions
            </a>
          </p>
        )}
        <figure className="n19-plate">
          <img
            src={day.photo.src}
            alt={day.photo.alt}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: day.photo.at }}
          />
        </figure>
        {only?.description && <p className="n19-body">{only.description}</p>}
      </Part>
      {!only && (
        <ol className="n19-run">
          {programme.map((event) => (
            <li key={event.id}>
              <FadeIn className="reveal-kids n19-lines">
                <h3 className="n19-strong">{event.name}</h3>
                {event.description && <p className="n19-body">{event.description}</p>}
              </FadeIn>
            </li>
          ))}
        </ol>
      )}
      <Part>
        <p className="n19-caps n19-quiet">Attire</p>
        <h3 className="n19-strong">{code}</h3>
        <p className="n19-body">{dressCodeNotes[code]}</p>
        {shop?.groups.map((group) => (
          <p key={group.heading} className="n19-body">
            <span className="n19-caps n19-quiet n19-block">
              Where to {group.heading.toLowerCase()}
            </span>
            {group.links.map((link, i) => (
              <span key={link.name}>
                {i > 0 && ", "}
                <a href={link.url} {...outward} className="n19-plain-link">
                  {link.name}
                </a>
              </span>
            ))}
          </p>
        ))}
      </Part>
    </>
  );
}

/* ── Getting there, and staying ─────────────────────────────────────────── */

function Stay() {
  return (
    <>
      <Part id="stay">
        <Rule />
        <p className="n19-caps n19-quiet">Getting there</p>
        <h2 className="n19-script n19-title">Travel</h2>
        <p className="n19-body">
          Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
          taking a taxi from Milan to Lake Como.
        </p>
      </Part>
      <Part>
        <p className="n19-caps n19-quiet">Staying</p>
        <h2 className="n19-script n19-title">Stay</h2>
        <p className="n19-body">
          The wedding party and family will be staying at Hotel Como and The Padel Resort. We
          suggest booking accommodations in the vicinity of these hotels, as shuttle service will
          be provided back to them at the end of each wedding day. We’ve included some nearby
          hotels for your convenience.
        </p>
      </Part>
      <ul className="n19-run n19-hotels">
        {hotels.map((hotel) => (
          <li key={hotel.name}>
            <FadeIn className="reveal-kids n19-lines">
              <h3 className="n19-strong">{hotel.name}</h3>
              <p className="n19-body">{hotel.address}</p>
              <p className="n19-pair">
                <a href={hotel.website} {...outward} className="n19-caps n19-link">
                  Website
                </a>
                <a
                  href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)}
                  {...outward}
                  className="n19-caps n19-link"
                >
                  Map
                </a>
              </p>
            </FadeIn>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ── RSVP and registry ──────────────────────────────────────────────────── */

function Rsvp() {
  return (
    <>
      <Part id="rsvp">
        <Rule />
        <p className="n19-caps n19-quiet">Reply by {rsvpDeadline}</p>
        <h2 className="n19-script n19-title">RSVP</h2>
        <p className="n19-body">
          We’d be honored to have you celebrate with us. Please respond for each guest in your
          party by {rsvpDeadline}.
        </p>
      </Part>
      {/* The home page's own form, in the home page's own colours. */}
      <div className="n19-form text-ink">
        <RsvpForm />
      </div>
    </>
  );
}

const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

function Registry() {
  const venmoUrl = `https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`;
  // The scan code is drawn ahead of time for one exact link (venmoQr.ts).
  const showCode = venmoQr.url === venmoUrl;
  return (
    <Part id="registry">
      <Rule />
      <p className="n19-caps n19-quiet">Registry</p>
      <h2 className="n19-script n19-title">Gifts</h2>
      <p className="n19-body">
        We don’t have a registry, as celebrating with our family and closest friends is the
        greatest gift we could ask for. Should you wish to give something, we’d be grateful for a
        contribution to our honeymoon fund.
      </p>
      {showCode && (
        <svg
          viewBox={`0 0 ${venmoQr.size} ${venmoQr.size}`}
          role="img"
          aria-label="Scan code that opens Venmo on your phone"
          shapeRendering="crispEdges"
          className="mx-auto hidden h-32 w-32 [@media(hover:hover)_and_(pointer:fine)]:block"
        >
          <path d={venmoQr.path} fill="currentColor" />
        </svg>
      )}
      <p className="n19-caps n19-quiet">Venmo</p>
      <p className="n19-strong">@{venmoHandle}</p>
      <p>
        <a href={venmoUrl} {...outward} className="n19-caps n19-link">
          Open Venmo
        </a>
      </p>
    </Part>
  );
}

/* ── The years ──────────────────────────────────────────────────────────── */

function Story() {
  return (
    <>
      <Part id="story">
        <Rule />
        <p className="n19-caps n19-quiet">
          {story[0]?.year}–{story[story.length - 1]?.year}
        </p>
        <h2 className="n19-script n19-title">Our Story</h2>
      </Part>
      <ul className="n19-years">
        {story.map((moment) => (
          <li key={moment.year}>
            <FadeIn className="reveal-kids n19-lines">
              {moment.photo && (
                <img
                  src={moment.photo}
                  alt={`Sophia and Rohit in ${moment.year}`}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: moment.focus }}
                />
              )}
              <h3 className="n19-strong">{moment.year}</h3>
              <p className="n19-body">{moment.caption}</p>
            </FadeIn>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ── Questions ──────────────────────────────────────────────────────────── */

function Questions() {
  return (
    <>
      <Part id="questions">
        <Rule />
        <p className="n19-caps n19-quiet">FAQ</p>
        <h2 className="n19-script n19-title">Questions</h2>
      </Part>
      <div className="n19-asks">
        {faqs.map((faq) => (
          <FadeIn key={faq.question}>
            <details className="n19-ask">
              <summary>
                <span className="n19-strong">{faq.question}</span>
              </summary>
              <p className="n19-body">{faq.answer}</p>
            </details>
          </FadeIn>
        ))}
      </div>
    </>
  );
}

/* ── The close ──────────────────────────────────────────────────────────── */

function Close() {
  return (
    <Part id="closing">
      <Rule />
      <figure className="n19-plate">
        <img
          src={`${COMO}/sail.webp`}
          alt="A sailing boat alone on Lake Como, mountains behind it"
          loading="lazy"
          decoding="async"
          style={{ objectPosition: "32% 55%" }}
        />
      </figure>
      <p className="n19-script n19-title">See you in Como</p>
      <p className="n19-strong">{wedding.dateLong}</p>
      <p className="n19-caps n19-ink">{wedding.city}</p>
    </Part>
  );
}

/** The lake photographs are free to use; the page says where they are from. */
function Credits() {
  return <footer className="n19-credits">Photographs of the lake from Unsplash.</footer>;
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  return (
    <div className="n19">
      <Bar />
      <main id="main">
        <Opening />
        <div id="card" className="n19-card">
          <Invitation />
          {DAYS.map((day) => (
            <DayPart key={day.day} day={day} />
          ))}
          <Stay />
          <Rsvp />
          {showRegistry && <Registry />}
          <Story />
          <Questions />
          <Close />
        </div>
      </main>
      <Credits />
    </div>
  );
}
