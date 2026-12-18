/**
 * Another way the Logistics section could be shown, to compare with the one
 * on the home page (components/Travel.tsx). The home page shows it in place
 * of its own when the address asks for it: /?logistics=band (anything else,
 * or nothing, shows the home page's own). While `logistics` is in the
 * address, a small bar at the foot of the screen switches between the two.
 * Guests never see any of this.
 */
import type { ComponentType } from "react";

import { LogisticsBand } from "./LogisticsBand";
import "./logistics.css";

const VERSIONS: { key: string; name: string; Component?: ComponentType }[] = [
  { key: "current", name: "Current" },
  { key: "band", name: "Photo band", Component: LogisticsBand },
];

/** The version the address asks for, if it names the alternative. */
export function logisticsVersion(asked: string | null): ComponentType | undefined {
  return VERSIONS.find((v) => v.key === asked)?.Component;
}

/** The bar for moving between the versions (shown only while comparing). */
export function LogisticsSwitcher({ asked }: { asked: string }) {
  const current = VERSIONS.some((v) => v.key === asked && v.Component) ? asked : "current";
  return (
    <nav className="lg-switch" aria-label="Versions of the Logistics section">
      {VERSIONS.map((v) => (
        <a
          key={v.key}
          href={`/?logistics=${v.key}#logistics`}
          aria-current={v.key === current ? "true" : undefined}
        >
          {v.name}
        </a>
      ))}
    </nav>
  );
}
