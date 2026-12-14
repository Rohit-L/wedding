import {
  dressCodeNotes,
  dressCodeShopping,
  events,
  venues,
  type WeddingEvent,
} from "~/data/wedding";
import { Lines, Plate, Reveal } from "./parts";

/**
 * The photograph each day opens on. A venue's own, where the day has one;
 * the welcome evening, whose place is still to come, gets a town on the
 * lake at dusk.
 */
const DAY_PHOTOS: Record<string, { src: string; position?: string }> = {
  Thursday: { src: "/images/como/dusk-town.webp", position: "50% 70%" },
  Friday: { src: "/images/villa_pizzo.jpeg", position: "50% 58%" },
  Saturday: { src: "/images/castello%20durini.webp", position: "50% 55%" },
};

/** More of Villa Pizzo, under Friday's details. */
const PIZZO = [
  { file: "pizzo-sign", alt: "The name Villa Pizzo cut into a stone at its gate", position: "50% 35%" },
  { file: "pizzo-facade", alt: "The front of Villa Pizzo across its lawn", position: "50% 50%" },
  { file: "pizzo-garden", alt: "The gardens of Villa Pizzo, with the lake beyond", position: "50% 50%" },
];

type Day = {
  name: string;
  date: string;
  venue?: string;
  dressCode: string;
  events: WeddingEvent[];
};

/** The events as days, in the order the data file gives them. */
const DAYS = events.reduce<Day[]>((days, event) => {
  const last = days[days.length - 1];
  if (last && last.name === event.day) last.events.push(event);
  else {
    days.push({
      name: event.day,
      date: event.date,
      venue: event.venue,
      dressCode: event.dressCode,
      events: [event],
    });
  }
  return days;
}, []);

const outward = { target: "_blank", rel: "noreferrer" } as const;

/**
 * The weekend, a day at a time. Each day opens on a photograph the width of
 * the page with the day's name on it; under it, where it is and what to wear
 * (with the note for that dress code and where to find it) on one side, and
 * what happens on the other.
 */
export function Weekend() {
  return (
    <section id="events">
      <div className="nv-sec pb-[clamp(3rem,6vw,5rem)]">
        <div className="nv-wrap grid items-end gap-x-16 gap-y-10 md:grid-cols-2">
          <div>
            <Reveal as="p" className="nv-label nv-rise opacity-70">
              Events
            </Reveal>
            <Lines
              className="nv-display mt-6"
              label="The weekend"
              lines={[
                "The",
                <>
                  <em>weekend</em>
                </>,
              ]}
            />
          </div>
          <Reveal as="p" className="nv-body nv-rise max-w-[46ch] md:pb-3" delay={0.25}>
            Each day has its own dress code. We kindly ask you to refrain from wearing white (or
            colors like white) and red to wedding events. When in doubt, dress to impress!
          </Reveal>
        </div>
      </div>

      {DAYS.map((day) => {
        const photo = DAY_PHOTOS[day.name];
        const venue = venues.find((v) => v.name === day.venue);
        const shopping = dressCodeShopping[day.dressCode];
        const words = (
          <>
            <p className="nv-label opacity-85">{day.date}</p>
            <h3 className="nv-display mt-4">{day.name}</h3>
          </>
        );
        return (
          <article key={day.name}>
            {photo ? (
              <Plate src={photo.src} position={photo.position}>
                {words}
              </Plate>
            ) : (
              <div className="px-[clamp(1.5rem,6vw,6rem)]">{words}</div>
            )}

            <div className="nv-day-grid">
              <div>
                <Reveal className="nv-rise">
                  <p className="nv-label opacity-70">Where</p>
                  <p className="nv-title mt-4">{day.venue}</p>
                  {venue && (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue.mapsQuery)}`}
                      {...outward}
                      className="nv-label nv-link mt-5"
                    >
                      Get Directions
                    </a>
                  )}
                </Reveal>

                <Reveal className="nv-rise mt-12" delay={0.1}>
                  <p className="nv-label opacity-70">Attire</p>
                  <p className="nv-title mt-4">{day.dressCode}</p>
                  {dressCodeNotes[day.dressCode] && (
                    <p className="nv-body mt-5 max-w-[50ch]">{dressCodeNotes[day.dressCode]}</p>
                  )}
                  {shopping && (
                    <div className="mt-6">
                      <p className="nv-body max-w-[50ch]">{shopping.intro}</p>
                      <div className="mt-6 flex flex-wrap gap-x-14 gap-y-6">
                        {shopping.groups.map((group) => (
                          <div key={group.heading}>
                            <p className="nv-label opacity-70">{group.heading}</p>
                            <ul className="mt-3 space-y-2">
                              {group.links.map((link) => (
                                <li key={link.url}>
                                  <a href={link.url} {...outward} className="nv-serif nv-link text-xl">
                                    {link.name}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </Reveal>
              </div>

              <ol className="nv-events">
                {day.events.map((event, i) => (
                  <Reveal as="li" key={event.id} className="nv-rise" delay={0.1 + i * 0.08}>
                    <h4 className="nv-serif text-[clamp(1.6rem,2.8vw,2.25rem)] leading-tight">
                      {event.name}
                      {event.optional && (
                        <span className="nv-label ml-4 align-middle opacity-70">Optional</span>
                      )}
                    </h4>
                    {event.description && (
                      <p className="nv-body mt-3 max-w-[52ch]">{event.description}</p>
                    )}
                  </Reveal>
                ))}
              </ol>

              {day.venue === "Villa Pizzo" && (
                <Reveal className="nv-trio nv-rise">
                  {PIZZO.map((p) => (
                    <div key={p.file} className="nv-photo">
                      <img
                        src={`/images/como/${p.file}.webp`}
                        alt={p.alt}
                        loading="lazy"
                        decoding="async"
                        style={{ objectPosition: p.position }}
                      />
                    </div>
                  ))}
                </Reveal>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
