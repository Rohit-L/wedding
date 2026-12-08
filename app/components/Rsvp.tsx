import { BURGUNDY_PANEL } from "~/lib/panels";
import { rsvpDeadline } from "~/data/wedding";
import { RsvpForm } from "./RsvpForm";
import { Section } from "./Section";

export function Rsvp() {
  return (
    <Section
      id="rsvp"
      title="RSVP"
      intro={`We'd be honored to have you celebrate with us. Enter the email your invitation was sent to in order to RSVP for each guest in your party. We kindly ask you to respond by ${rsvpDeadline}.`}
      className={BURGUNDY_PANEL}
    >
      <RsvpForm />
    </Section>
  );
}
