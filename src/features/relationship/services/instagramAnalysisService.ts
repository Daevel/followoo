import type {
  InstagramAnalysisResult,
  InstagramExportData,
  InstagramUser,
} from "@/types/instagram.types";

function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function dedupeUsers(users: InstagramUser[]): InstagramUser[] {
  const map = new Map<string, InstagramUser>();

  for (const user of users) {
    const normalized = normalizeUsername(user.username);

    if (!normalized) continue;

    if (!map.has(normalized)) {
      map.set(normalized, user);
    }
  }

  return Array.from(map.values());
}

export function analyzeInstagramExport(
  data: InstagramExportData
): InstagramAnalysisResult {
  const followers = dedupeUsers(data.followers);
  const following = dedupeUsers(data.following);
  const recentUnfollowers = dedupeUsers(data.recentlyUnfollowed);
  const blocked = dedupeUsers(data.blocked);
  const restricted = dedupeUsers(data.restricted);
  const closeFriends = dedupeUsers(data.closeFriends);
  const hideStoriesFrom = dedupeUsers(data.hideStoriesFrom);
  const pendingFollowRequests = dedupeUsers(data.pendingFollowRequests);
  const recentFollowRequests = dedupeUsers(data.recentFollowRequests);

  const followerMap = new Map(
    followers.map((user) => [normalizeUsername(user.username), user])
  );

  const followingMap = new Map(
    following.map((user) => [normalizeUsername(user.username), user])
  );

  const mutual = followers.filter((user) =>
    followingMap.has(normalizeUsername(user.username))
  );

  const followersOnly = followers.filter(
    (user) => !followingMap.has(normalizeUsername(user.username))
  );

  // Legacy field name: this is the FOLLOWING-only category, not actual unfollow events.
  const unfollowers = following.filter(
    (user) => !followerMap.has(normalizeUsername(user.username))
  );

  return {
    mutual,
    followersOnly,
    unfollowers,
    recentUnfollowers,
    blocked,
    restricted,
    closeFriends,
    hideStoriesFrom,
    pendingFollowRequests,
    recentFollowRequests,
    sourceCounts: {
      followers: followers.length,
      following: following.length,
    },
    ...(data.exportedAt ? { exportedAt: data.exportedAt } : {}),
  };
}
