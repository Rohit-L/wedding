import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { AddToCalendar } from "~/components/AddToCalendar";
import { FadeIn } from "~/components/FadeIn";
import { PenText, penTimeline } from "~/components/Pen";
import { RiseLines } from "~/components/RiseLines";
import { Roll } from "~/components/Roll";
import { RsvpForm } from "~/components/RsvpForm";
import { heroPen } from "~/data/heroPen";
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
} from "~/data/wedding";
import { weddingEntry } from "~/lib/calendar";
import { closingLine, type ClosingLine } from "~/lib/countdown";

/* The eleventh new version of the site, whole (new11.css has the idea of
   it): the site as one letter from the two of them. It opens on the home
   page's own photograph; under it is a sheet of paper, set like a letter,
   with what a guest needs to look up (the day, the place, what to wear, the
   links) as notes in its margin, photographs laid in between the paragraphs,
   and the two names signed by a pen where the letter ends. The words are the
   site's own. */

const SHOOT = "/images/engagement";
const outward = { target: "_blank", rel: "noreferrer" } as const;
const mapOf = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const NAMES = `${couple.partnerOne} & ${couple.partnerTwo}`;
// The signature: the pen that writes the names on the home page, slower.
const SIGN = penTimeline(heroPen, { start: 500, msPerUnit: 0.9, pauseScale: 0.4 });

/* ── The bar ────────────────────────────────────────────────────────────── */

function Bar() {
  // White over the photograph; ink once the paper is under it.
  const [onPaper, setOnPaper] = useState(false);
  useEffect(() => {
    const read = () => {
      const sheet = document.getElementById("letter");
      setOnPaper(!!sheet && sheet.getBoundingClientRect().top <= 56);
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
    <header className={`n11-bar ${onPaper ? "is-on-paper" : ""}`}>
      <a href="#top" className="n11-bar-mark" aria-label={`${couple.combined}, to the top`}>
        S <span aria-hidden>&amp;</span> R
      </a>
      <a href="#rsvp" className="n11-label">
        RSVP
      </a>
    </header>
  );
}

/* ── The opening: the home page's own photograph ────────────────────────── */

function Opening() {
  return (
    <section id="top" className="n11-open" aria-label={couple.combined}>
      {/* Held where the home page holds it, over its small blurred copy
          until it has arrived. */}
      <div
        role="img"
        aria-label="Sophia and Rohit crossing a street in New York, hand in hand, a yellow taxi behind them"
        className="n11-open-photo"
        style={{ backgroundImage: openingPhotoLayers(heroImage) }}
      />
      <div className="n11-open-words">
        <h1 className="n11-names n11-rise" style={{ "--i": 0 } as CSSProperties}>
          {couple.partnerOne} <span>&amp;</span> {couple.partnerTwo}
        </h1>
        <p className="n11-label n11-rise" style={{ "--i": 1 } as CSSProperties}>
          <span>{wedding.dateLong}</span>
          <span>{wedding.city}</span>
        </p>
      </div>
    </section>
  );
}

/* ── The parts of the sheet ─────────────────────────────────────────────── */

/**
 * One passage of the letter: a note in the margin (beside it on a wide
 * screen, over it on a phone) and the words. They arrive together as the
 * passage is reached.
 */
function Passage({
  note,
  children,
  id,
  className = "",
}: {
  note?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <FadeIn className={`n11-passage ${className}`}>
      <div id={id} className="n11-row">
        <aside className="n11-margin">{note}</aside>
        <div className="n11-text">{children}</div>
      </div>
    </FadeIn>
  );
}

/** A note's small heading and the lines under it. */
function Note({ head, children }: { head: string; children?: ReactNode }) {
  return (
    <>
      <p className="n11-label n11-note-head">{head}</p>
      {children && <div className="n11-note">{children}</div>}
    </>
  );
}

/** A photograph laid into the letter, its caption in the margin. */
function Plate({
  photos,
  caption,
}: {
  photos: { src: string; alt: string; at?: string }[];
  caption: string;
}) {
  return (
    <Passage className="n11-plate" note={<p className="n11-caption">{caption}</p>}>
      <div className={photos.length > 1 ? "n11-pair" : "n11-single"}>
        {photos.map((photo) => (
          <img
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: photo.at }}
          />
        ))}
      </div>
    </Passage>
  );
}

/** What to wear on a day, for the margin. */
function Attire({ code }: { code: string }) {
  const shop = dressCodeShopping[code];
  return (
    <>
      <p className="mt-4">
        <span className="n11-label">Attire</span>
        <br />
        {code}
      </p>
      <p className="mt-2">{dressCodeNotes[code]}</p>
      {shop?.groups.map((group) => (
        <p key={group.heading} className="mt-2">
          <span className="n11-label">Where to {group.heading.toLowerCase()}</span>
          <br />
          {group.links.map((link, i) => (
            <span key={link.name}>
              {i > 0 && ", "}
              <a href={link.url} {...outward} className="n11-link">
                {link.name}
              </a>
            </span>
          ))}
        </p>
      ))}
    </>
  );
}

/** One day: its facts in the margin, its events in the words of the site. */
function Day({ day, date, lead }: { day: string; date: string; lead: string }) {
  const programme = events.filter((event) => event.day === day);
  const first = programme[0];
  const venue = venues.find((v) => v.day === day);
  if (!first) return null;
  return (
    <Passage
      note={
        <Note head={day}>
          <p>{date}</p>
          <p>{venue ? venue.name : `Venue ${first.venue?.toLowerCase() ?? "to be announced"}`}</p>
          {venue && (
            <p>
              <a href={mapOf(venue.mapsQuery)} {...outward} className="n11-link">
                Get directions
              </a>
            </p>
          )}
          <Attire code={first.dressCode} />
        </Note>
      }
    >
      <p>
        {lead}{" "}
        {programme.map((event) => (
          <span key={event.id}>
            <em>
              {event.name}
              {event.optional ? " (optional)" : ""}.
            </em>{" "}
            {event.description}{" "}
          </span>
        ))}
      </p>
    </Passage>
  );
}

/* ── The letter ─────────────────────────────────────────────────────────── */

const VENMO_NOTE = "Sophia and Rohit Honeymoon Fund";

function Letter({ showRegistry }: { showRegistry: boolean }) {
  const venmoUrl = `https://venmo.com/u/${venmoHandle}?txn=pay&note=${encodeURIComponent(VENMO_NOTE)}`;
  // The scan code is drawn ahead of time for one exact link (venmoQr.ts).
  const showCode = venmoQr.url === venmoUrl;
  return (
    <article id="letter" className="n11-sheet">
      <FadeIn className="n11-head reveal-kids">
        <p className="n11-label n11-place">
          <span>{wedding.city}</span>
          <span aria-hidden> · </span>
          <span>{wedding.dateLong}</span>
        </p>
      </FadeIn>

      <Passage className="n11-first">
        <p className="n11-dear">Dear family and friends,</p>
        <FadeIn eager className="reveal-kids">
          <RiseLines
            text={`We’re getting married on Lake Como on ${wedding.dateLong}, and we would love for you to be there.`}
            className="n11-large"
          />
        </FadeIn>
      </Passage>

      <Plate
        caption="Central Park, New York"
        photos={[
          {
            src: `${SHOOT}/066.webp`,
            alt: "Sophia looks back, smiling, as she and Rohit walk hand in hand across Bethesda Terrace",
            at: "42% 60%",
          },
          { src: `${SHOOT}/082.webp`, alt: "The two of them leaning on the rail of Bow Bridge" },
        ]}
      />

      <Passage>
        <p>
          The celebration is over three days. Here is how they will go, with the place and what to
          wear beside each.
        </p>
      </Passage>

      <Day day="Thursday" date="September 16" lead="The weekend begins on Thursday evening." />
      <Day day="Friday" date="September 17" lead="On Friday, we marry at Villa Pizzo." />
      <Plate
        caption="Villa Pizzo, from above the lake"
        photos={[{ src: "/images/villa_pizzo.jpeg", alt: "Villa Pizzo from above the lake", at: "58% 55%" }]}
      />
      <Day day="Saturday" date="September 18" lead="On Saturday, we celebrate at Castello Durini." />
      <Plate
        caption="Castello Durini and its grounds"
        photos={[
          {
            src: "/images/castello%20durini.webp",
            alt: "Castello Durini and its grounds, from the air",
            at: "62% 60%",
          },
        ]}
      />

      <Passage id="stay" note={<Note head="Getting there" />}>
        <p>
          Lake Como is about a 30 minute car ride from Milan. We recommend flying into Milan and
          taking a taxi from Milan to Lake Como.
        </p>
      </Passage>

      <Passage note={<Note head="Staying" />}>
        <p>
          The wedding party and family will be staying at Hotel Como and The Padel Resort. We
          suggest booking accommodations in the vicinity of these hotels, as shuttle service will
          be provided back to them at the end of each wedding day. We’ve included some nearby
          hotels for your convenience.
        </p>
        <ul className="n11-hotels">
          {hotels.map((hotel) => (
            <li key={hotel.name}>
              <h3 className="n11-name">{hotel.name}</h3>
              <p className="n11-fine">{hotel.address}</p>
              <p className="n11-fine mt-1 flex gap-5">
                <a href={hotel.website} {...outward} className="n11-link">
                  Website
                </a>
                <a href={hotel.mapsUrl ?? mapOf(hotel.mapsQuery)} {...outward} className="n11-link">
                  Map
                </a>
              </p>
            </li>
          ))}
        </ul>
      </Passage>

      <Passage id="rsvp" note={<Note head="Your reply"><p>By {rsvpDeadline}</p></Note>}>
        <p>
          We’d be honored to have you celebrate with us. Please respond for each guest in your
          party by {rsvpDeadline}.
        </p>
        {/* The home page's own form, on this page's paper. */}
        <div className="n11-reply">
          <RsvpForm />
        </div>
      </Passage>

      {showRegistry && (
        <Passage id="registry" note={<Note head="Gifts" />}>
          <p>
            We don’t have a registry, as celebrating with our family and closest friends is the
            greatest gift we could ask for. Should you wish to give something, we’d be grateful for
            a contribution to our honeymoon fund.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-8">
            {showCode && (
              <svg
                viewBox={`0 0 ${venmoQr.size} ${venmoQr.size}`}
                role="img"
                aria-label="Scan code that opens Venmo on your phone"
                shapeRendering="crispEdges"
                className="hidden h-28 w-28 [@media(hover:hover)_and_(pointer:fine)]:block"
              >
                <path d={venmoQr.path} fill="currentColor" />
              </svg>
            )}
            <p className="n11-fine">
              <span className="n11-label">Venmo</span>
              <br />
              <span className="n11-name">@{venmoHandle}</span>
              <br />
              <a href={venmoUrl} {...outward} className="n11-link">
                Open Venmo
              </a>
            </p>
          </div>
        </Passage>
      )}

      {/* The names, signed where the letter ends (the pen waits until this is
          reached: `.reveal:not(.is-visible) .pen` in app.css). */}
      <Passage className="n11-sign">
        <p>With love,</p>
        <p className="n11-signature" aria-label={NAMES}>
          <PenText id="n11-sign-pen" pen={heroPen} timeline={SIGN}>
            {NAMES}
          </PenText>
        </p>
      </Passage>

      <Passage id="story" className="n11-ps">
        <p>
          <em>P.S.</em> For anyone wondering how we got here:
        </p>
      </Passage>
      {story.map((moment) => (
        <Passage
          key={moment.year}
          className="n11-year"
          note={
            <>
              <p className="n11-year-number">{moment.year}</p>
              {moment.photo && (
                <img
                  src={moment.photo}
                  alt={`Sophia and Rohit in ${moment.year}`}
                  loading="lazy"
                  decoding="async"
                  style={{ objectPosition: moment.focus }}
                />
              )}
            </>
          }
        >
          <p>{moment.caption}</p>
        </Passage>
      ))}

      <Passage id="questions" className="n11-ps">
        <p>
          <em>P.P.S.</em> A few answers, in case you were about to ask:
        </p>
        <div className="n11-asks">
          {faqs.map((faq) => (
            <details key={faq.question} className="n11-ask">
              <summary>
                <span>{faq.question}</span>
                <span aria-hidden className="n11-ask-mark" />
              </summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </Passage>

      <Foot />
    </article>
  );
}

/** Under the letter: how long there is to go, and the calendar. */
function Foot() {
  // Depends on the guest's own date, so it is worked out in the browser.
  const [line, setLine] = useState<ClosingLine | null>(null);
  useEffect(() => {
    setLine(closingLine(new Date(), weddingEntry.start, weddingEntry.end));
  }, []);
  const days = line ? (/^\d+/.exec(line.text)?.[0] ?? "") : "";
  return (
    <FadeIn className="n11-foot">
      <p className="n11-label n11-place">
        <span>{wedding.city}</span>
        <span aria-hidden> · </span>
        <span>{wedding.dateLong}</span>
      </p>
      {line && (
        <p className="n11-label mt-3">
          <Roll value={days} />
          {line.text.replace(/^\d+/, "")}
        </p>
      )}
      {!line?.over && (
        <p className="n11-label mt-3">
          <AddToCalendar className="n11-link" />
        </p>
      )}
    </FadeIn>
  );
}

/* ── The page ───────────────────────────────────────────────────────────── */

export function Page({ showRegistry }: { showRegistry: boolean }) {
  return (
    <div className="n11">
      <Bar />
      <main id="main">
        <Opening />
        <Letter showRegistry={showRegistry} />
      </main>
    </div>
  );
}
