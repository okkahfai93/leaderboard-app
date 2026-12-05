import { describe, expect, it } from "vitest";
import {
  FEEDBACK_IMAGE_MAX_BYTES,
  FEEDBACK_IMAGE_MAX_COUNT,
  feedbackImageExtension,
  validateFeedbackImageFiles,
} from "@/lib/feedback-images";

function imageFile(name: string, type: string, size: number): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe("feedback image validation", () => {
  it("accepts supported images within the limits", () => {
    expect(
      validateFeedbackImageFiles([
        imageFile("one.png", "image/png", 100),
        imageFile("two.jpg", "image/jpeg", 100),
      ]),
    ).toBeNull();
  });

  it("rejects too many images", () => {
    const files = Array.from({ length: FEEDBACK_IMAGE_MAX_COUNT + 1 }, (_, index) =>
      imageFile(`${index}.png`, "image/png", 10),
    );
    expect(validateFeedbackImageFiles(files)).toBe("too_many");
  });

  it("rejects oversized images", () => {
    expect(
      validateFeedbackImageFiles([
        imageFile("large.png", "image/png", FEEDBACK_IMAGE_MAX_BYTES + 1),
      ]),
    ).toBe("too_large");
  });

  it("rejects unsupported file types", () => {
    expect(
      validateFeedbackImageFiles([imageFile("notes.pdf", "application/pdf", 10)]),
    ).toBe("unsupported");
  });

  it("maps MIME types to storage extensions", () => {
    expect(feedbackImageExtension(imageFile("one.png", "image/png", 1))).toBe("png");
    expect(feedbackImageExtension(imageFile("one.jpg", "image/jpeg", 1))).toBe("jpg");
    expect(feedbackImageExtension(imageFile("one.webp", "image/webp", 1))).toBe("webp");
  });
});
