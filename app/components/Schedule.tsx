import { events, type WeddingEvent } from "~/data/wedding";
import { BURGUNDY_PANEL } from "~/lib/panels";
import { FadeIn } from "./FadeIn";
import { Section } from "./Section";

/** Group events by day, preserving their order in the data file. */
function groupByDay(list: WeddingEvent[]) {
  const groups: { heading: string; sub: string; items: WeddingEvent[] }[] = [];
  for (const event of list) {
    const last = groups[groups.length - 1];
    if (last && last.heading === event.day && last.sub === event.date) {
      last.items.push(event);
    } else {
      groups.push({ heading: event.day, sub: event.date, items: [event] });
    }
  }
  return groups;
}

export function Schedule() {
  const groups = groupByDay(events);

  return (
    <Section
      id="events"
      title="Events"
      intro="We can't wait to welcome you to Lake Como! Join us for welcome cocktails on Thursday, followed by two days of multi-cultural wedding celebrations. Exact timing of events and details to come."
      className={BURGUNDY_PANEL}
    >
      <div className="grid gap-14 md:grid-cols-3 md:gap-8 lg:gap-10">
        {groups.map((group, i) => (
          <FadeIn key={`${group.heading}-${group.sub}`} delay={i * 120}>
            <div>
              <h3 className="font-heroInitial text-3xl">
                {group.heading}
                <span className="ml-2 font-display text-base text-muted">· {group.sub}</span>
              </h3>
              {/* Venue and attire are uniform within a day, shown once. */}
              {group.items[0].venue && (
                <p className="mt-2 text-muted">{group.items[0].venue}</p>
              )}
              <p className="mt-2 font-description text-xs font-medium uppercase tracking-[0.14em] text-ink">
                Attire · {group.items[0].dressCode}
              </p>

              {/* The rule down the left draws itself and the events follow
                  one by one (`.draw-line`, `.reveal-kids` in app.css). */}
              <ol className="draw-line reveal-kids mt-8 space-y-8 pl-8">
                {group.items.map((event) => (
                  <li key={event.id}>
                    <h4 className="font-display text-xl">
                      {event.name}
                      {event.optional && (
                        <span className="ml-2 whitespace-nowrap align-middle font-description text-xs font-medium uppercase tracking-[0.14em] text-muted">
                          · Optional
                        </span>
                      )}
                    </h4>
                    {event.description && (
                      <p className="mt-2 font-description font-extralight text-muted">
                        {event.description}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </FadeIn>
        ))}
      </div>
    </Section>
  );
}
