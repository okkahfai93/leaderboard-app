import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canUseNativeShare,
  emailShareUrl,
  shareLink,
  telegramShareUrl,
  whatsAppShareUrl,
} from "@/lib/share";

function removeNativeShare() {
  delete (navigator as unknown as { share?: unknown }).share;
}

function setNativeShare(impl: (data: ShareData) => Promise<void>) {
  Object.defineProperty(navigator, "share", {
    configurable: true,
    writable: true,
    value: impl,
  });
}

afterEach(() => {
  removeNativeShare();
  vi.restoreAllMocks();
});

describe("share URL builders", () => {
  it("builds an encoded WhatsApp share URL", () => {
    const url = whatsAppShareUrl("Join the guild & earn points", "https://example.com/join?x=1&y=2");
    expect(url).toBe(
      `https://wa.me/?text=${encodeURIComponent(
        "Join the guild & earn points https://example.com/join?x=1&y=2",
      )}`,
    );
  });

  it("builds a Telegram share URL with url and text", () => {
    const url = telegramShareUrl("Join now", "https://example.com/join?x=1&y=2");
    const params = new URLSearchParams(url.split("?")[1]);
    expect(url.startsWith("https://t.me/share/url?")).toBe(true);
    expect(params.get("url")).toBe("https://example.com/join?x=1&y=2");
    expect(params.get("text")).toBe("Join now");
  });

  it("builds an email share URL with subject and body", () => {
    const url = emailShareUrl("Join the guild", "Come join us", "https://example.com/join");
    const params = new URLSearchParams(url.replace(/^mailto:\?/, ""));
    expect(url.startsWith("mailto:?")).toBe(true);
    expect(params.get("subject")).toBe("Join the guild");
    expect(params.get("body")).toBe("Come join us\nhttps://example.com/join");
  });
});

describe("native share", () => {
  it("reports native share as unavailable when navigator.share is missing", () => {
    removeNativeShare();
    expect(canUseNativeShare()).toBe(false);
  });

  it("returns unsupported when native share is missing", async () => {
    removeNativeShare();
    await expect(shareLink({ url: "https://example.com" })).resolves.toBe("unsupported");
  });

  it("returns shared when the native sheet completes", async () => {
    setNativeShare(vi.fn().mockResolvedValue(undefined));
    expect(canUseNativeShare()).toBe(true);
    await expect(shareLink({ title: "Join", url: "https://example.com" })).resolves.toBe("shared");
  });

  it("returns cancelled when the native sheet is aborted", async () => {
    setNativeShare(vi.fn().mockRejectedValue(new DOMException("Aborted", "AbortError")));
    await expect(shareLink({ url: "https://example.com" })).resolves.toBe("cancelled");
  });

  it("returns failed for other native share errors", async () => {
    setNativeShare(vi.fn().mockRejectedValue(new Error("boom")));
    await expect(shareLink({ url: "https://example.com" })).resolves.toBe("failed");
  });
});
