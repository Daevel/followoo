// History dates are in English like the rest of the app (formatDate in
// @/lib uses en-US too), whatever the browser's language.

/** Save date and time of a history entry, e.g. "Nov 24, 2026, 6:42 PM". */
export function formatSnapshotDate(isoDate: string): string {
  return new Date(isoDate).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** Save day of a history entry, e.g. "Nov 24, 2026". */
export function formatSnapshotDay(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function timeOf(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

/** When Instagram created an export, e.g. "Oct 15, 2026 · 10:51 PM". */
export function formatExportDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  return `${formatSnapshotDay(isoDate)} · ${timeOf(date)}`;
}

/** Export date as a sentence, e.g. "Oct 15, 2026 at 10:51 PM". */
export function formatExportDateSentence(isoDate: string): string {
  const date = new Date(isoDate);
  return `${formatSnapshotDay(isoDate)} at ${timeOf(date)}`;
}

/**
 * One side of a comparison: its export date and time, compact ("Oct 15,
 * 6:39 AM", with the year only when it isn't this year), or "Saved Oct
 * 19, 2026" for an analysis saved before export dates were recorded.
 */
export function formatComparisonSide(side: {
  exportedAt: string | null;
  createdAt: string;
}): string {
  if (!side.exportedAt) return `Saved ${formatSnapshotDay(side.createdAt)}`;

  const date = new Date(side.exportedAt);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  const day = date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return `${day}, ${timeOf(date)}`;
}
