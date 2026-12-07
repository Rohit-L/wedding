import { dressCodeNotes, dressCodeShopping, events } from "~/data/wedding";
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
      <div className="mx-auto max-w-2xl space-y-14 md:space-y-16">
        {codes.map((code) => (
          <FadeIn key={code}>
            <div className="text-center">
              <h3 className="font-heroInitial text-3xl">{code}</h3>
              {dressCodeNotes[code] && (
                <p className="mx-auto mt-3 max-w-[45ch] font-description font-extralight text-muted">
                  {dressCodeNotes[code]}
                </p>
              )}
              {dressCodeShopping[code] && (
                <div className="mx-auto mt-6 max-w-[45ch]">
                  <p className="font-description font-extralight text-muted">
                    {dressCodeShopping[code].intro}
                  </p>
                  {dressCodeShopping[code].groups.map((group) => (
                    <div key={group.heading} className="mt-5">
                      <p className="eyebrow">{group.heading}</p>
                      <ul className="mt-2 space-y-1">
                        {group.links.map((link) => (
                          <li key={link.url}>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noreferrer"
                              className="font-description font-extralight text-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-accent"
                            >
                              {link.name}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </FadeIn>
        ))}
      </div>
    </Section>
  );
}
