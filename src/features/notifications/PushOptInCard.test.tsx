import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  state: {
    configured: true,
    ready: true,
    supported: true,
    optedIn: false,
    permission: "default" as string,
    enablePush: vi.fn(async () => true),
    refresh: vi.fn(async () => undefined),
  },
  getPushPermission: vi.fn(() => "default"),
}));

vi.mock("@/features/notifications/OneSignalProvider", () => ({
  useOneSignal: () => mocks.state,
}));
vi.mock("@/lib/onesignal", () => ({ getPushPermission: mocks.getPushPermission }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { PushOptInCard } from "@/features/notifications/PushOptInCard";

describe("PushOptInCard", () => {
  beforeEach(() => {
    Object.assign(mocks.state, {
      configured: true,
      ready: true,
      supported: true,
      optedIn: false,
      permission: "default",
    });
    mocks.state.enablePush.mockReset();
    mocks.state.enablePush.mockResolvedValue(true);
    mocks.getPushPermission.mockReset();
    mocks.getPushPermission.mockReturnValue("default");
    vi.mocked(toast.success).mockClear();
    vi.mocked(toast.error).mockClear();
  });

  it("turns on reminders from the prompt", async () => {
    render(<PushOptInCard />);

    fireEvent.click(screen.getByRole("button", { name: "Turn on reminders" }));

    await waitFor(() => expect(mocks.state.enablePush).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("explains blocked notifications", () => {
    Object.assign(mocks.state, { permission: "denied" });
    render(<PushOptInCard />);

    expect(screen.getByText("Notifications are blocked")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Turn on reminders" })).not.toBeInTheDocument();
  });

  it("shows blocked when the browser permission is denied even if opted in", () => {
    Object.assign(mocks.state, { optedIn: true, permission: "granted" });
    mocks.getPushPermission.mockReturnValue("denied");
    render(<PushOptInCard />);

    expect(screen.getByText("Notifications are blocked")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "On" })).not.toBeInTheDocument();
  });

  it("explains unsupported browsers", () => {
    Object.assign(mocks.state, { supported: false });
    render(<PushOptInCard />);

    expect(screen.getByText("Add to Home Screen to get push")).toBeInTheDocument();
  });

  it("shows an enabled state once opted in", () => {
    Object.assign(mocks.state, { optedIn: true });
    render(<PushOptInCard />);

    expect(screen.getByText("Event reminders")).toBeInTheDocument();
    expect(screen.getByText(/Push reminders are on/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "On" })).toBeDisabled();
  });
});
