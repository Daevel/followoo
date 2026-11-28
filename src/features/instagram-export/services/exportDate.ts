import type { InstagramUser } from "@/types/instagram.types";

/**
 * Instagram's export JSON carries no export date, but every file in the
 * ZIP has the time Instagram wrote it. That time has no time zone; in
 * real exports it is Pacific time (a follow at 12:33 UTC sits in a file
 * stamped 10:51), so it is read as America/Los_Angeles.
 */
const ZIP_TIME_ZONE = "America/Los_Angeles";

/** Older than this, a ZIP time is a placeholder (e.g. 1980), not a date. */
const EARLIEST_PLAUSIBLE = Date.UTC(2010, 0, 1);

function zoneOffsetMs(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant));
  const get = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  const wallAsUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second")
  );
  return wallAsUtc - instant;
}

/**
 * JSZip returns a ZIP entry time as a Date whose UTC fields are the wall
 * clock written in the file. This turns that wall clock, read in
 * `timeZone`, into the real instant.
 */
export function zipWallTimeToInstant(
  wall: Date,
  timeZone: string = ZIP_TIME_ZONE
): Date {
  const wallMs = wall.getTime();
  const first = wallMs - zoneOffsetMs(wallMs, timeZone);
  // Second pass so a date next to a daylight-saving change lands right.
  return new Date(wallMs - zoneOffsetMs(first, timeZone));
}

/**
 * When Instagram created the export, as ISO, or `undefined` when the ZIP
 * has no usable times. Never earlier than the newest follow in the data:
 * an export can't predate what it contains.
 */
export function resolveExportedAt(
  zipWallTimes: Date[],
  users: InstagramUser[]
): string | undefined {
  const instants = zipWallTimes
    .map((wall) => zipWallTimeToInstant(wall).getTime())
    .filter((time) => Number.isFinite(time) && time >= EARLIEST_PLAUSIBLE);

  if (instants.length === 0) return undefined;

  let latest = Math.max(...instants);
  for (const user of users) {
    if (typeof user.timestamp === "number") {
      latest = Math.max(latest, user.timestamp * 1000);
    }
  }
  return new Date(latest).toISOString();
}
