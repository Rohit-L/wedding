/** A space that a line may not break at. */
const NBSP = " ";

const MONTHS =
  "January|February|March|April|May|June|July|August|September|October|November|December";

/**
 * Keeps a date, a time or a length of time on one line: "March 1, 2027",
 * "5:30 pm" and "30 minute" never have a line break in the middle. Everything
 * else in the text is left as it was. (Where the lines of a paragraph break is
 * otherwise the browser's business; see "Line breaks" in app.css.)
 */
export function keepTogether(text: string): string {
  return (
    text
      // "March 1, 2027" and "September 17–18, 2027"
      .replace(
        new RegExp(`\\b(${MONTHS}) (\\d{1,2}(?:[–-]\\d{1,2})?)(,?) (\\d{4})\\b`, "g"),
        `$1${NBSP}$2$3${NBSP}$4`,
      )
      // "March 1" and "1 March"
      .replace(new RegExp(`\\b(${MONTHS}) (\\d{1,2})\\b`, "g"), `$1${NBSP}$2`)
      .replace(new RegExp(`\\b(\\d{1,2}) (${MONTHS})\\b`, "g"), `$1${NBSP}$2`)
      // "5:30 pm"
      .replace(/\b(\d{1,2}(?::\d{2})?) ([ap]\.?m\b\.?)/gi, `$1${NBSP}$2`)
      // "30 minute"
      .replace(/\b(\d+) (minutes?|hours?)\b/gi, `$1${NBSP}$2`)
  );
}
