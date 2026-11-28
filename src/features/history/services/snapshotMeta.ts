import {
  decryptWithMasterKey,
  encryptWithMasterKey,
} from "@/features/sync/crypto";
import { listSnapshots, type SnapshotListItem } from "./historyService";

/**
 * The small label saved next to each history entry, encrypted with the
 * same master key as the analysis. It lets the list show and order
 * entries by export date without downloading every full analysis; the
 * server only ever stores its ciphertext. Add fields here, never remove
 * or rename them: old labels must keep decrypting.
 */
export type SnapshotMeta = {
  /** When Instagram created the export (ISO), see exportDate.ts. */
  exportedAt: string | null;
};

/** A history entry with its label decrypted. */
export type HistoryEntry = {
  id: string;
  createdAt: string;
  /** `null` for entries saved before export dates were recorded. */
  exportedAt: string | null;
};

export async function encryptSnapshotMeta(
  masterKey: Uint8Array<ArrayBuffer>,
  meta: SnapshotMeta
): Promise<{ encryptedMeta: string; metaIv: string }> {
  const { ciphertext, iv } = await encryptWithMasterKey(
    masterKey,
    JSON.stringify(meta)
  );
  return { encryptedMeta: ciphertext, metaIv: iv };
}

async function readExportedAt(
  masterKey: Uint8Array<ArrayBuffer>,
  item: SnapshotListItem
): Promise<string | null> {
  if (!item.encryptedMeta || !item.metaIv) return null;

  try {
    const meta = JSON.parse(
      await decryptWithMasterKey(masterKey, {
        ciphertext: item.encryptedMeta,
        iv: item.metaIv,
      })
    ) as Partial<SnapshotMeta>;
    return typeof meta.exportedAt === "string" ? meta.exportedAt : null;
  } catch {
    // A label that can't be read just means "date unknown": the entry
    // itself is still listed and opens normally.
    return null;
  }
}

/** The date an entry is ordered by: its export date, else when it was saved. */
export function entryDate(
  entry: Pick<HistoryEntry, "createdAt" | "exportedAt">
) {
  return entry.exportedAt ?? entry.createdAt;
}

/** Decrypts each entry's label and orders them newest export first. */
export async function toHistoryEntries(
  masterKey: Uint8Array<ArrayBuffer>,
  items: SnapshotListItem[]
): Promise<HistoryEntry[]> {
  const entries = await Promise.all(
    items.map(async (item) => ({
      id: item.id,
      createdAt: item.createdAt,
      exportedAt: await readExportedAt(masterKey, item),
    }))
  );

  return entries.sort(
    (a, b) =>
      new Date(entryDate(b)).getTime() - new Date(entryDate(a)).getTime()
  );
}

/** Lists the user's entries with their export dates, newest first. */
export async function loadHistoryEntries(
  token: string,
  masterKey: Uint8Array<ArrayBuffer>
): Promise<HistoryEntry[]> {
  return toHistoryEntries(masterKey, await listSnapshots(token));
}
