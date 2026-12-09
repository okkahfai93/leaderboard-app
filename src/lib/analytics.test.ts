import { StrictMode, createElement } from "react";
import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));

async function loadAnalytics(configured = true) {
  vi.resetModules();
  vi.doMock("@/i18n", () => ({
    default: { resolvedLanguage: "en", language: "en" },
  }));
  vi.doMock("@/lib/config", () => ({
    config: { appVersion: "1.2.3" },
    isSupabaseConfigured: configured,
  }));
  vi.doMock("@/lib/supabase", () => ({
    supabase: { rpc },
  }));
  return import("@/lib/analytics");
}

describe("analytics client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    try {
      window.sessionStorage.clear();
    } catch {
      // Storage may be unavailable in some test environments.
    }
  });

  it("persists one session id per tab session", async () => {
    const analytics = await loadAnalytics();
    const first = analytics.getAnalyticsSessionId();
    const second = analytics.getAnalyticsSessionId();

    expect(second).toBe(first);
    expect(window.sessionStorage.getItem(analytics.ANALYTICS_SESSION_KEY)).toBe(first);
  });

  it("sends typed event payloads through the RPC", async () => {
    const analytics = await loadAnalytics();
    rpc.mockResolvedValue({ data: 1, error: null });

    await analytics.track(
      "app_opened",
      { mode: "adventure", language: "en" },
      { seasonId: "season-1", eventId: "event-1" },
    );

    expect(rpc).toHaveBeenCalledTimes(1);
    const [fn, args] = rpc.mock.calls[0];
    expect(fn).toBe("track_event");
    expect(args).toMatchObject({
      p_event_name: "app_opened",
      p_event_id: "event-1",
      p_season_id: "season-1",
      p_app_version: "1.2.3",
      p_properties: { mode: "adventure", language: "en" },
    });
    expect(typeof args.p_session_id).toBe("string");
  });

  it("is a no-op when Supabase is unconfigured", async () => {
    const analytics = await loadAnalytics(false);

    await analytics.track("app_opened", { mode: "standard", language: "en" });

    expect(rpc).not.toHaveBeenCalled();
  });

  it("swallows RPC errors", async () => {
    const analytics = await loadAnalytics();
    rpc.mockRejectedValueOnce(new Error("boom"));

    await expect(
      analytics.track("app_opened", { mode: "standard", language: "en" }),
    ).resolves.toBeUndefined();
  });

  it("dedupes trackOnce calls", async () => {
    const analytics = await loadAnalytics();
    rpc.mockResolvedValue({ data: 1, error: null });

    analytics.trackOnce("app_opened:member-1", "app_opened", {
      mode: "standard",
      language: "en",
    });
    analytics.trackOnce("app_opened:member-1", "app_opened", {
      mode: "standard",
      language: "en",
    });

    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("honours the sessionStorage once key across reloads", async () => {
    const first = await loadAnalytics();
    rpc.mockResolvedValue({ data: 1, error: null });
    first.trackOnce(
      "leaderboard_viewed:standard",
      "leaderboard_viewed",
      { mode: "standard" },
      { sessionKey: "analytics:leaderboard_viewed:standard" },
    );

    const second = await loadAnalytics();
    second.trackOnce(
      "leaderboard_viewed:standard",
      "leaderboard_viewed",
      { mode: "standard" },
      { sessionKey: "analytics:leaderboard_viewed:standard" },
    );

    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("does not double-count page views under StrictMode", async () => {
    const analytics = await loadAnalytics();
    rpc.mockResolvedValue({ data: 1, error: null });

    function Probe() {
      analytics.usePageView(
        "event_viewed",
        { surface: "member_event", status: "published" },
        { key: "event-1" },
      );
      return null;
    }

    render(createElement(StrictMode, null, createElement(Probe)));

    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it("lists every typed event name", async () => {
    const analytics = await loadAnalytics();

    expect([...analytics.ANALYTICS_EVENT_NAMES].sort()).toEqual([
      "adventure_mode_toggled",
      "app_opened",
      "event_viewed",
      "leaderboard_help_opened",
      "leaderboard_searched",
      "leaderboard_viewed",
      "notification_opened",
      "retired_character_viewed",
      "share_started",
      "whats_new_viewed",
    ]);
  });
});
