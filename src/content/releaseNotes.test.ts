import { describe, expect, it } from "vitest";
import { LATEST_RELEASE_ID, RELEASE_NOTES } from "@/content/releaseNotes";

const BANNED_TERMS = [/admin/i, /\bRLS\b/, /migration/i, /service role/i, /security\b/i];

describe("release notes content", () => {
  it("starts with the latest group", () => {
    expect(RELEASE_NOTES[0]?.id).toBe(LATEST_RELEASE_ID);
    expect(RELEASE_NOTES[0]?.version).toBe("0.9.3");
  });

  it("uses unique group ids and versions", () => {
    const ids = RELEASE_NOTES.map((group) => group.id);
    expect(new Set(ids).size).toBe(ids.length);

    const versions = RELEASE_NOTES.flatMap((group) => (group.version ? [group.version] : []));
    expect(new Set(versions).size).toBe(versions.length);
  });

  it("has English copy for every entry", () => {
    for (const group of RELEASE_NOTES) {
      expect(group.entries.length).toBeGreaterThan(0);
      for (const entry of group.entries) {
        expect(entry.en.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("keeps versioned groups valid and newest first", () => {
    const versioned = RELEASE_NOTES.filter((group) => group.version !== null);
    for (const group of versioned) {
      expect(group.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(group.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    const dates = versioned.map((group) => group.date as string);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("backfills the planned releases", () => {
    const versions = RELEASE_NOTES.flatMap((group) => (group.version ? [group.version] : []));
    for (const version of [
      "0.9.3",
      "0.9.2",
      "0.9.1",
      "0.9.0",
      "0.8.1",
      "0.8.0",
      "0.7.1",
      "0.7.0",
      "0.6.4",
      "0.6.3",
      "0.6.2",
      "0.6.1",
      "0.6.0",
    ]) {
      expect(versions).toContain(version);
    }
  });

  it("does not leak admin or implementation terminology", () => {
    const copy = RELEASE_NOTES.flatMap((group) => group.entries.map((entry) => entry.en)).join(
      "\n",
    );
    for (const term of BANNED_TERMS) {
      expect(copy).not.toMatch(term);
    }
  });
});
