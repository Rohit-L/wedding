import { PhotoBand } from "../PhotoBand";
import { Travel } from "../Travel";

/**
 * Logistics with its photograph taken out from behind the words: Castello
 * Durini is a wide band of its own above the section, sliding slowly as the
 * page passes (as the photograph of the steps does further down), and the
 * section itself is on the page's cream, in ink, as Events and the FAQ are.
 */
export function LogisticsBand() {
  return (
    <>
      <PhotoBand
        src="/images/castello%20durini.webp"
        alt="Castello Durini seen from the air, among fields and woods"
      />
      <Travel plain />
    </>
  );
}
