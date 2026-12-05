export type ShareOutcome = "shared" | "cancelled" | "unsupported" | "failed";

export interface ShareLinkData {
  title?: string;
  text?: string;
  url: string;
}

export function canUseNativeShare(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

export async function shareLink(data: ShareLinkData): Promise<ShareOutcome> {
  if (!canUseNativeShare()) return "unsupported";
  try {
    await navigator.share(data);
    return "shared";
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") return "cancelled";
    return "failed";
  }
}

function shareText(text: string, url: string): string {
  return text ? `${text} ${url}` : url;
}

export function whatsAppShareUrl(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(shareText(text, url))}`;
}

export function telegramShareUrl(text: string, url: string): string {
  const params = new URLSearchParams({ url });
  if (text) params.set("text", text);
  return `https://t.me/share/url?${params.toString()}`;
}

export function emailShareUrl(subject: string, body: string, url: string): string {
  const params = new URLSearchParams({ subject });
  params.set("body", body ? `${body}\n${url}` : url);
  return `mailto:?${params.toString()}`;
}
