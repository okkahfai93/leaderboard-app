import { describe, expect, it } from "vitest";
import { avatarStageValue } from "@/features/profile/Avatar";

describe("avatarStageValue", () => {
  it("maps the four progression stages in order", () => {
    expect(avatarStageValue("novice")).toBe(0);
    expect(avatarStageValue("adept")).toBe(1);
    expect(avatarStageValue("champion")).toBe(2);
    expect(avatarStageValue("awakened")).toBe(3);
  });

  it("maps legacy retired stage names to the nearest costume", () => {
    expect(avatarStageValue("apprentice")).toBe(0);
    expect(avatarStageValue("veteran")).toBe(1);
  });

  it("falls back to the first costume for unknown stages", () => {
    expect(avatarStageValue(null)).toBe(0);
    expect(avatarStageValue(undefined)).toBe(0);
    expect(avatarStageValue("unknown")).toBe(0);
  });
});
