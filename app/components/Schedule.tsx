import { events, type WeddingEvent } from "~/data/wedding";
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
      id="schedule"
      title="Schedule"
      divider={false}
      intro="We are having a two-day wedding, which means double the celebration! Exact timing of events and details to come."
      // Burgundy panel. Re-pointing the theme variables inside this section
      // flips all of its text, borders, and accent to light-on-dark.
      className="bg-[rgb(72_17_30)] text-ink [--color-accent:214_190_150] [--color-border:170_100_112] [--color-ink:var(--color-ivory)] [--color-muted:var(--color-ivory)]"
    >
      <div className="grid gap-14 md:grid-cols-3 md:gap-8 lg:gap-10">
        {groups.map((group) => (
          <FadeIn key={`${group.heading}-${group.sub}`}>
            <div>
              <h3 className="font-display text-2xl">
                {group.heading}
                <span className="ml-2 text-base text-muted">· {group.sub}</span>
              </h3>
              {/* Venue and attire are uniform within a day, shown once. */}
              {group.items[0].venue && (
                <p className="mt-2 text-muted">{group.items[0].venue}</p>
              )}
              <p className="mt-2 text-xs font-medium uppercase tracking-[0.14em] text-ink">
                Attire · {group.items[0].dressCode}
              </p>

              <ol className="mt-8 space-y-8 border-l border-hairline pl-8">
                {group.items.map((event) => (
                  <li key={event.id}>
                    <h4 className="font-display text-xl">{event.name}</h4>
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
