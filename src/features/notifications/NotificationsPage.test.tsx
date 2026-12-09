import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotificationsPage } from "@/features/notifications/NotificationsPage";
import {
  markAllNotificationsRead,
  useNotifications,
} from "@/lib/api";
import type { AppNotification } from "@/types/db";

vi.mock("@/lib/api", () => ({
  useNotifications: vi.fn(),
  markNotificationsRead: vi.fn(() => Promise.resolve(1)),
  markAllNotificationsRead: vi.fn(() => Promise.resolve(1)),
  invalidateNotifications: vi.fn(),
}));

const row: AppNotification = {
  id: "notification-1",
  profile_id: "profile-1",
  kind: "release",
  season_id: null,
  dedupe_key: "release:0.9.0",
  payload: { version: "0.9.0" },
  read_at: null,
  created_at: "2026-12-09T09:00:00Z",
  expires_at: null,
};

describe("NotificationsPage", () => {
  beforeEach(() => {
    vi.mocked(useNotifications).mockReturnValue({
      data: { rows: [row], unreadCount: 1, total: 1 },
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useNotifications>);
    vi.mocked(markAllNotificationsRead).mockClear();
  });

  it("renders notifications and marks all as read", async () => {
    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.getByText("Community Quest v0.9.0 is here")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    await waitFor(() => expect(markAllNotificationsRead).toHaveBeenCalledTimes(1));
  });

  it("shows the unread empty state", () => {
    vi.mocked(useNotifications).mockReturnValue({
      data: { rows: [], unreadCount: 0, total: 0 },
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useNotifications>);

    render(
      <MemoryRouter>
        <NotificationsPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Unread" }));
    expect(screen.getByText("No unread notifications")).toBeInTheDocument();
  });
});
