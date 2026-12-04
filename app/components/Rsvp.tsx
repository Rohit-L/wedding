import { rsvpDeadline } from "~/data/wedding";
import { RsvpForm } from "./RsvpForm";
import { Section } from "./Section";

export function Rsvp() {
  return (
    <Section
      id="rsvp"
      title="RSVP"
      intro={`We'd be honored to have you celebrate with us. Enter the email your invitation was sent to, and we'll pull up your party so you can respond for each guest. We kindly ask you to respond by ${rsvpDeadline}.`}
      className="bg-surface"
    >
      <RsvpForm />
    </Section>
  );
}
