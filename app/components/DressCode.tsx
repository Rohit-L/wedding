import { dressCodeNotes, events } from "~/data/wedding";
import { FadeIn } from "./FadeIn";
import { Section } from "./Section";

/** Dress codes in the order they first appear on the Schedule. */
function uniqueDressCodes(list: typeof events) {
  const codes: string[] = [];
  for (const event of list) {
    if (!codes.includes(event.dressCode)) codes.push(event.dressCode);
  }
  return codes;
}

export function DressCode() {
  const codes = uniqueDressCodes(events);

  return (
    <Section
      id="dress-code"
      title="Dress Code"
      intro="Each day has its own dress code. We kindly ask you to refrain from wearing white, or colors like white, and red to wedding events. When in doubt, dress to impress!"
    >
      <div className="grid gap-14 md:grid-cols-2 md:gap-10 lg:grid-cols-3">
        {codes.map((code) => (
          <FadeIn key={code}>
            <div className="text-center">
              <h3 className="font-display text-2xl">{code}</h3>
              {dressCodeNotes[code] && (
                <p className="mx-auto mt-3 max-w-[45ch] font-description font-extralight text-muted">
                  {dressCodeNotes[code]}
                </p>
              )}
            </div>
          </FadeIn>
        ))}
      </div>
    </Section>
  );
}
