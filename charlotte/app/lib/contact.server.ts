/**
 * Who a guest may reach on the day itself, for the last of the home page's
 * questions.
 *
 * Neither the name nor the number is written in this repository, which anyone
 * can read. Both come from the environment (see .env.example):
 *
 *   DAY_CONTACT_NAME   the person's name, as guests should read it
 *   DAY_CONTACT_PHONE  their phone number
 *
 * With either one unset the question is left off the page. Only a guest who
 * has signed in is sent them (routes/home.tsx).
 */

export type DayContact = {
  name: string;
  /** As guests read it, e.g. "(555) 010-0199". */
  phone: string;
  /** For the link that dials it, e.g. "+15550100199". */
  dial: string;
};

export function dayContact(): DayContact | null {
  const name = process.env.DAY_CONTACT_NAME?.trim();
  const written = process.env.DAY_CONTACT_PHONE?.trim();
  if (!name || !written) return null;

  const digits = written.replace(/\D/g, "");
  if (!digits) return null;
  // A United States number, with or without the 1 in front, is set out the
  // usual way; any other is shown as it was written.
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  if (ten.length === 10) {
    return {
      name,
      phone: `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`,
      dial: `+1${ten}`,
    };
  }
  return { name, phone: written, dial: `${written.startsWith("+") ? "+" : ""}${digits}` };
}
