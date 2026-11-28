import { describe, expect, it } from "vitest";
import { generateMasterKey } from "@/features/sync/crypto";
import type { SnapshotListItem } from "./historyService";
import { encryptSnapshotMeta, toHistoryEntries } from "./snapshotMeta";

describe("toHistoryEntries", () => {
  it("decrypts export dates and orders newest export first", async () => {
    const masterKey = generateMasterKey();
    const older = await encryptSnapshotMeta(masterKey, {
      exportedAt: "2026-10-15T13:39:00Z",
    });
    const newer = await encryptSnapshotMeta(masterKey, {
      exportedAt: "2026-10-16T05:51:00Z",
    });
    const items: SnapshotListItem[] = [
      // Saved after the newer export, but older data.
      { id: "a", createdAt: "2026-10-19T09:05:00Z", ...older },
      { id: "b", createdAt: "2026-10-19T09:00:00Z", ...newer },
    ];

    const entries = await toHistoryEntries(masterKey, items);

    expect(entries.map((entry) => entry.id)).toEqual(["b", "a"]);
    expect(entries[0].exportedAt).toBe("2026-10-16T05:51:00Z");
  });

  it("treats a missing or unreadable label as an unknown export date", async () => {
    const masterKey = generateMasterKey();
    const otherKey = generateMasterKey();
    const foreign = await encryptSnapshotMeta(otherKey, {
      exportedAt: "2026-10-16T05:51:00Z",
    });
    const items: SnapshotListItem[] = [
      {
        id: "legacy",
        createdAt: "2026-06-02T00:00:00Z",
        encryptedMeta: null,
        metaIv: null,
      },
      { id: "broken", createdAt: "2026-06-01T00:00:00Z", ...foreign },
    ];

    const entries = await toHistoryEntries(masterKey, items);

    expect(entries.map((entry) => entry.exportedAt)).toEqual([null, null]);
  });
});
