import { describe, expect, it } from "vitest";
import { resolveExportedAt, zipWallTimeToInstant } from "./exportDate";

// JSZip hands the ZIP's wall clock back as the UTC fields of a Date.
const wall = (iso: string) => new Date(`${iso}Z`);

describe("zipWallTimeToInstant", () => {
  it("reads the wall clock as Pacific daylight time in summer", () => {
    expect(
      zipWallTimeToInstant(wall("2026-10-15T22:51:20")).toISOString()
    ).toBe("2026-10-16T05:51:20.000Z");
  });

  it("reads the wall clock as Pacific standard time in winter", () => {
    expect(
      zipWallTimeToInstant(wall("2026-11-23T10:51:46")).toISOString()
    ).toBe("2026-11-23T18:51:46.000Z");
  });
});

describe("resolveExportedAt", () => {
  it("is undefined when the ZIP has no usable times", () => {
    expect(resolveExportedAt([], [])).toBeUndefined();
    expect(
      resolveExportedAt([wall("1980-01-01T00:00:00")], [])
    ).toBeUndefined();
  });

  it("takes the latest file time", () => {
    expect(
      resolveExportedAt(
        [wall("2026-11-23T10:50:00"), wall("2026-11-23T10:51:46")],
        []
      )
    ).toBe("2026-11-23T18:51:46.000Z");
  });

  it("is never earlier than the newest follow in the data", () => {
    const newestFollow = Date.parse("2026-11-23T20:00:00Z") / 1000;
    expect(
      resolveExportedAt(
        [wall("2026-11-23T10:51:46")],
        [{ username: "someone", timestamp: newestFollow }]
      )
    ).toBe("2026-11-23T20:00:00.000Z");
  });
});
