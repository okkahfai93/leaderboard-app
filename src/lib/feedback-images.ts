export const FEEDBACK_IMAGE_MAX_COUNT = 3;
export const FEEDBACK_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const FEEDBACK_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const FEEDBACK_IMAGE_ACCEPT = FEEDBACK_IMAGE_TYPES.join(",");

export type FeedbackImageError = "too_many" | "too_large" | "unsupported";

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function feedbackImageExtension(file: File): string {
  return EXTENSIONS[file.type] ?? "bin";
}

export function validateFeedbackImageFiles(files: File[]): FeedbackImageError | null {
  if (files.length > FEEDBACK_IMAGE_MAX_COUNT) return "too_many";
  for (const file of files) {
    if (!(FEEDBACK_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      return "unsupported";
    }
    if (file.size > FEEDBACK_IMAGE_MAX_BYTES) return "too_large";
  }
  return null;
}
