import { describe, expect, it } from "vitest";
import { publicFeedbackUrl } from "@/lib/feedback-share";

describe("public feedback link", () => {
  it("uses the public feedback path on the current origin", () => {
    expect(publicFeedbackUrl()).toBe(`${window.location.origin}/feedback/public`);
  });
});
