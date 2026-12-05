const PUBLIC_FEEDBACK_PATH = "/feedback/public";

export function publicFeedbackUrl(): string {
  if (typeof window === "undefined") return PUBLIC_FEEDBACK_PATH;
  return `${window.location.origin}${PUBLIC_FEEDBACK_PATH}`;
}
