import { describe, expect, it } from "vitest";
import type { TFunction } from "i18next";
import i18n from "@/i18n";
import {
  buildNotificationContent,
  buildNotificationHref,
} from "@/features/notifications/notificationPresentation";
import type { AppNotification, Json, NotificationKind } from "@/types/db";

const t = i18n.t.bind(i18n) as TFunction;

function notification(kind: NotificationKind, payload: Json = {}): AppNotification {
  return {
    id: "notification-1",
    profile_id: "profile-1",
    kind,
    season_id: null,
    dedupe_key: `${kind}:1`,
    payload,
    read_at: null,
    created_at: "2026-12-09T09:00:00Z",
    expires_at: null,
  };
}

describe("notification presentation", () => {
  it("renders a release notification and links to release notes", () => {
    const row = notification("release", { version: "0.9.0" });
    const content = buildNotificationContent(row, t);

    expect(content.title).toBe("Community Quest v0.9.0 is here");
    expect(content.body).toBe("See what changed in the latest update.");
    expect(content.href).toBe("/whats-new");
  });

  it("renders a tier-up notification with localized stage names", () => {
    const row = notification("tier_up", { from_stage: "novice", to_stage: "adept" });
    const content = buildNotificationContent(row, t);

    expect(content.title).toBe("Tier up: Adept");
    expect(content.body).toBe("You advanced from Novice to Adept.");
    expect(content.href).toBe("/me");
  });

  it("renders event titles and auto achievements differently", () => {
    const eventTitle = buildNotificationContent(
      notification("title", {
        title_code: "helper",
        title_name: "Helper",
        title_kind: "event",
        event_title: "Game Night",
        points: 2,
      }),
      t,
    );
    expect(eventTitle.title).toBe("Title awarded: Helper");
    expect(eventTitle.body).toBe("2 bonus points for Game Night.");

    const achievement = buildNotificationContent(
      notification("title", {
        title_code: "first_event",
        title_name: "First Step",
        title_kind: "auto",
        points: 0,
      }),
      t,
    );
    expect(achievement.title).toBe("Achievement unlocked: First Step");
    expect(achievement.body).toBe("A new achievement is now on your character.");
  });

  it("links event notifications to the event detail page", () => {
    const row = notification("event_reminder", {
      event_id: "event-1",
      event_title: "Game Night",
      starts_at: "2026-12-10T18:00:00Z",
      ends_at: "2026-12-10T20:00:00Z",
    });

    expect(buildNotificationHref(row)).toBe("/events/event-1");
    expect(buildNotificationContent(row, t).title).toBe("Coming up: Game Night");
  });

  it("renders season results and falls back safely when payload data is missing", () => {
    const ended = buildNotificationContent(
      notification("season_ended", {
        season_label: "S2",
        rank_final: 3,
        points_final: 120,
      }),
      t,
    );
    expect(ended.title).toBe("S2 has ended");
    expect(ended.body).toBe("You finished 3rd with 120 points.");

    const missing = buildNotificationContent(notification("release"), t);
    expect(missing.title).toContain("Community Quest");
    expect(missing.href).toBe("/whats-new");
  });
});
