import { rcompare, satisfies, validRange } from "semver";

const GRACE_DAYS = 30;
const MS_PER_DAY = 86_400_000;

/**
 * Whether a range has excluded the latest Starlight version for at least 30 days, counted from the release that broke
 * it, so that neither a new minor nor a patch changes many entries at once.
 */
export function isIncompatible(
  range: string,
  releases: Release[],
  now: Date,
): boolean {
  if (validRange(range) === null) return false;

  const newestFirst = releases.toSorted((a, b) =>
    rcompare(a.version, b.version),
  );
  const supported = newestFirst.findIndex(({ version }) =>
    satisfies(version, range),
  );
  const breaking = newestFirst.at(supported === -1 ? -1 : supported - 1);
  if (supported === 0 || !breaking) return false;

  return getDaysBetween(new Date(breaking.date), now) >= GRACE_DAYS;
}

function getDaysBetween(from: Date, to: Date) {
  return (toDay(to) - toDay(from)) / MS_PER_DAY;
}

function toDay(date: Date) {
  return Date.parse(date.toISOString().slice(0, 10));
}

export interface Release {
  /** ISO date. */
  date: string;
  version: string;
}
