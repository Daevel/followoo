import { normalizeUsername } from "@/lib";
import type {
  InstagramAnalysisResult,
  InstagramUser,
} from "@/types/instagram.types";
import { calculateFollowBackRate } from "./followBackRateService";

export type SnapshotForComparison = {
  createdAt: string;
  analysis: InstagramAnalysisResult;
};

export type ComparisonDiff = {
  count: number;
  users: InstagramUser[];
};

export type SnapshotPeriodSummary = {
  createdAt: string;
  /** When Instagram created this export (ISO), if it was recorded. */
  exportedAt: string | null;
  /** The date this side is ordered and labeled by: `exportedAt ?? createdAt`. */
  date: string;
  /**
   * Latest relationship timestamp in the export (Unix seconds), i.e. how
   * recent the data itself is. `null` when the export carries no
   * timestamps.
   */
  dataUntil: number | null;
  followersCount: number;
  followingCount: number;
  mutualsCount: number;
  /** Following minus mutuals: you follow them, they don't follow you back. */
  notFollowingBackCount: number;
  /**
   * Follow-back rate in %, computed exactly like the results page
   * (calculateFollowBackRate). `null` when the export follows nobody.
   */
  followBackRate: number | null;
};

/** The same account under a new username, in the older and newer export. */
export type RenamedAccount = {
  from: InstagramUser;
  to: InstagramUser;
};

export type AnalysisComparison = {
  older: SnapshotPeriodSummary;
  newer: SnapshotPeriodSummary;
  newFollowers: ComparisonDiff;
  lostFollowers: ComparisonDiff;
  newMutuals: ComparisonDiff;
  lostMutuals: ComparisonDiff;
  newFollowing: ComparisonDiff;
  lostFollowing: ComparisonDiff;
  /**
   * Followers who changed username between the two exports (see
   * `pairRenamed`). They are taken out of `lostFollowers`/`newFollowers`
   * (and of the mutual diffs): nobody actually left or arrived.
   */
  renamedFollowers: RenamedAccount[];
  /** Same, for accounts the user follows: out of new/lost following. */
  renamedFollowing: RenamedAccount[];
  /**
   * True when `older.dataUntil` is actually more recent (by day) than
   * `newer.dataUntil` - i.e. the export saved first contains data that
   * outdates the one saved second. Purely informational: the UI should
   * surface it as a non-blocking warning, never change which side is
   * "older"/"newer" because of it. See `compareAnalysisSnapshots`'s
   * own comment for why a single anomalous timestamp makes `dataUntil`
   * unsafe as an ordering criterion. Only set when at least one side has
   * no export date: with both, the order is Instagram's own.
   */
  dataOrderMismatch: boolean;
};

// normalizeUsername (trim+lowercase, @/lib) before comparing - see
// project-context's "Relationship Semantics" - never compare raw
// usernames, even though display keeps the original casing.
function dedupeByUsername(users: InstagramUser[]): InstagramUser[] {
  const map = new Map<string, InstagramUser>();

  for (const user of users) {
    const key = normalizeUsername(user.username);

    if (!map.has(key)) {
      map.set(key, user);
    }
  }

  return Array.from(map.values());
}

/**
 * Reconstructs the three sets a comparison needs from one analysis.
 *
 * `unfollowers` is a legacy field name, not "people who unfollowed you" -
 * see instagramAnalysisService.ts's own comment on it. It means
 * "following-only" (you follow them, they don't follow you back), which
 * is exactly the complement needed to rebuild `following` here. Using it
 * for anything resembling an actual unfollow event would be wrong.
 */
function buildRelationshipSets(analysis: InstagramAnalysisResult) {
  return {
    followers: dedupeByUsername([
      ...analysis.mutual,
      ...analysis.followersOnly,
    ]),
    following: dedupeByUsername([...analysis.mutual, ...analysis.unfollowers]),
    mutuals: dedupeByUsername(analysis.mutual),
  };
}

function summarize(
  snapshot: SnapshotForComparison & { dataUntil: number | null },
  sets: ReturnType<typeof buildRelationshipSets>
): SnapshotPeriodSummary {
  const rate = calculateFollowBackRate(snapshot.analysis);

  const exportedAt = snapshot.analysis.exportedAt ?? null;

  return {
    createdAt: snapshot.createdAt,
    exportedAt,
    date: exportedAt ?? snapshot.createdAt,
    dataUntil: snapshot.dataUntil,
    followersCount: sets.followers.length,
    followingCount: sets.following.length,
    mutualsCount: sets.mutuals.length,
    notFollowingBackCount: sets.following.length - sets.mutuals.length,
    followBackRate: rate.level === "noData" ? null : rate.rate,
  };
}

/**
 * Instagram's export has no stable account id, only usernames, so a
 * follower who renames looks like one follower lost and one gained. But
 * the follow itself keeps its timestamp (to the second) across a rename:
 * a lost and a new entry with the same timestamp are the same account.
 * Only unambiguous one-to-one matches are paired; entries without a
 * timestamp, or sharing it with others, stay where they are.
 */
function pairRenamed(
  lost: InstagramUser[],
  gained: InstagramUser[]
): { pairs: RenamedAccount[]; lost: InstagramUser[]; gained: InstagramUser[] } {
  const byTimestamp = (users: InstagramUser[]) => {
    const map = new Map<number, InstagramUser[]>();
    for (const user of users) {
      if (typeof user.timestamp !== "number" || user.timestamp <= 0) continue;
      map.set(user.timestamp, [...(map.get(user.timestamp) ?? []), user]);
    }
    return map;
  };
  const lostByTime = byTimestamp(lost);
  const gainedByTime = byTimestamp(gained);
  const pairs: RenamedAccount[] = [];

  for (const [timestamp, lostUsers] of lostByTime) {
    const gainedUsers = gainedByTime.get(timestamp);
    if (lostUsers.length === 1 && gainedUsers?.length === 1) {
      pairs.push({ from: lostUsers[0], to: gainedUsers[0] });
    }
  }

  const paired = new Set(pairs.flatMap((pair) => [pair.from, pair.to]));
  return {
    pairs,
    lost: lost.filter((user) => !paired.has(user)),
    gained: gained.filter((user) => !paired.has(user)),
  };
}

function toDiff(users: InstagramUser[]): ComparisonDiff {
  return { count: users.length, users };
}

/** Drops renamed accounts (either name) from a diff. */
function withoutRenamed(
  diff: ComparisonDiff,
  renamed: RenamedAccount[]
): ComparisonDiff {
  const names = new Set(
    renamed.flatMap((pair) => [
      normalizeUsername(pair.from.username),
      normalizeUsername(pair.to.username),
    ])
  );
  return toDiff(
    diff.users.filter((user) => !names.has(normalizeUsername(user.username)))
  );
}

/** `a` minus `b`, by normalized username - users present in `a` but not `b`. */
function diffUsers(a: InstagramUser[], b: InstagramUser[]): ComparisonDiff {
  const bUsernames = new Set(b.map((user) => normalizeUsername(user.username)));
  const users = a.filter(
    (user) => !bUsernames.has(normalizeUsername(user.username))
  );

  return { count: users.length, users };
}

/**
 * How recent an export's data is: the latest follow/unfollow/request
 * timestamp it contains, in Unix seconds, or `null` if it has none.
 *
 * Informational only - shown to the user as "data up to X", and used to
 * flag a mismatch when it disagrees with save order (`dataOrderMismatch`
 * on `AnalysisComparison`). Not used to decide which snapshot is
 * "older"/"newer": a single per-relationship timestamp from one export
 * (e.g. someone about to be unfollowed, timestamped after everything in
 * the other export) is enough to flip this value for the whole export,
 * which is not a reliable enough signal to order a comparison by - see
 * `compareAnalysisSnapshots`'s own comment.
 */
export function getAnalysisDataUntil(
  analysis: InstagramAnalysisResult
): number | null {
  let latest: number | null = null;

  for (const value of Object.values(analysis)) {
    if (!Array.isArray(value)) continue;

    for (const user of value as InstagramUser[]) {
      if (typeof user.timestamp === "number" && user.timestamp > 0) {
        latest =
          latest === null ? user.timestamp : Math.max(latest, user.timestamp);
      }
    }
  }

  return latest;
}

/**
 * Diffs two history snapshots. "Older" and "newer" follow when Instagram
 * created each export (`analysis.exportedAt`, read from the ZIP's file
 * times), so the order no longer depends on when the user uploaded them.
 * Analyses saved before export dates were recorded fall back to
 * `createdAt`, the date the app saved them. Before that, the order
 * followed `createdAt` only. It used to
 * follow the date of the data instead (`getAnalysisDataUntil`), on the
 * reasoning that an export covering up to August can be saved after one
 * covering up to October. That broke on real exports: a single
 * per-relationship timestamp (one `following` entry about to be
 * unfollowed, timestamped days after everything else in the *other*
 * export) is enough to flip `getAnalysisDataUntil`'s verdict for the
 * whole export, which silently swapped every category - newly gained
 * followers showing up as "lost", newly mutual accounts showing up as
 * "lost mutuals". `createdAt` can't be wrong that way: the app writes it
 * at save time, it never depends on what's inside the export.
 *
 * `dataUntil` stays on the result as description only (see
 * `SnapshotPeriodSummary`) - never consulted here to decide order. When
 * it still disagrees with the `createdAt` order (the side saved second
 * has older data than the side saved first), `dataOrderMismatch` is set
 * so the UI can flag it non-blockingly instead of silently trusting
 * either signal. The result never depends on argument order.
 */
export function compareAnalysisSnapshots(
  a: SnapshotForComparison,
  b: SnapshotForComparison
): AnalysisComparison {
  const withDates = [a, b].map((snapshot) => ({
    ...snapshot,
    dataUntil: getAnalysisDataUntil(snapshot.analysis),
  }));
  const orderDate = (snapshot: SnapshotForComparison) =>
    new Date(snapshot.analysis.exportedAt ?? snapshot.createdAt).getTime();
  const [older, newer] = withDates.sort((x, y) => orderDate(x) - orderDate(y));
  const bothHaveExportDates = Boolean(
    older.analysis.exportedAt && newer.analysis.exportedAt
  );

  // With both export dates the order is Instagram's own: nothing to flag.
  const dataOrderMismatch =
    !bothHaveExportDates &&
    older.dataUntil !== null &&
    newer.dataUntil !== null &&
    Math.floor(older.dataUntil / 86_400) > Math.floor(newer.dataUntil / 86_400);

  const olderSets = buildRelationshipSets(older.analysis);
  const newerSets = buildRelationshipSets(newer.analysis);
  const followers = pairRenamed(
    diffUsers(olderSets.followers, newerSets.followers).users,
    diffUsers(newerSets.followers, olderSets.followers).users
  );
  const following = pairRenamed(
    diffUsers(olderSets.following, newerSets.following).users,
    diffUsers(newerSets.following, olderSets.following).users
  );
  const renamed = [...followers.pairs, ...following.pairs];

  return {
    older: summarize(older, olderSets),
    newer: summarize(newer, newerSets),
    newFollowers: toDiff(followers.gained),
    lostFollowers: toDiff(followers.lost),
    newMutuals: withoutRenamed(
      diffUsers(newerSets.mutuals, olderSets.mutuals),
      renamed
    ),
    lostMutuals: withoutRenamed(
      diffUsers(olderSets.mutuals, newerSets.mutuals),
      renamed
    ),
    newFollowing: toDiff(following.gained),
    lostFollowing: toDiff(following.lost),
    renamedFollowers: followers.pairs,
    renamedFollowing: following.pairs,
    dataOrderMismatch,
  };
}
