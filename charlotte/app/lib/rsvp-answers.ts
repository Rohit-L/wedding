import { events } from "~/data/wedding";

/** An answer for one event: coming, not coming, or not answered yet. */
export type Answer = "" | "yes" | "no";

/** One guest's response, as shown in the form and written to the sheet. */
export type GuestEntry = {
  name: string;
  /** An answer for each event, by the event's id (data/wedding.ts). */
  attending: Record<string, Answer>;
};

/** Is this guest coming to anything at all? */
export const comesToAny = (guest: GuestEntry) =>
  events.some((event) => guest.attending[event.id] === "yes");
