import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { NotificationItem } from "@/features/notifications/NotificationItem";
import type { AppNotification } from "@/types/db";

const row: AppNotification = {
  id: "notification-1",
  profile_id: "profile-1",
  kind: "event_reminder",
  season_id: null,
  dedupe_key: "event_reminder:event-1",
  payload: {
    event_id: "event-1",
    event_title: "Game Night",
    starts_at: "2026-12-10T18:00:00Z",
    ends_at: "2026-12-10T20:00:00Z",
  },
  read_at: null,
  created_at: "2026-12-09T09:00:00Z",
  expires_at: null,
};

describe("NotificationItem", () => {
  it("renders an unread notification and links to its target", () => {
    render(
      <MemoryRouter>
        <NotificationItem notification={row} />
      </MemoryRouter>,
    );

    expect(screen.getByText("Coming up: Game Night")).toBeInTheDocument();
    expect(screen.getByText("Unread")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/events/event-1");
  });

  it("calls onOpen when the row is clicked", () => {
    const onOpen = vi.fn();
    render(
      <MemoryRouter>
        <NotificationItem notification={row} onOpen={onOpen} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("link"));
    expect(onOpen).toHaveBeenCalledWith(row);
  });
});
