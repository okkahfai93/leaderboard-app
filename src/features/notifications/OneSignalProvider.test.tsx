import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  isOneSignalConfigured: vi.fn(() => true),
  getPushPermission: vi.fn(() => "default"),
  loginOneSignal: vi.fn(async () => {}),
  logoutOneSignal: vi.fn(async () => {}),
  setOneSignalLanguage: vi.fn(async () => {}),
  readOneSignalState: vi.fn(async () => ({
    supported: true,
    optedIn: false,
    permission: "default",
  })),
  subscribeOneSignal: vi.fn(() => () => {}),
  enableOneSignalPush: vi.fn(async () => true),
}));

vi.mock("@/features/auth/AuthProvider", () => ({ useAuth: mocks.useAuth }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ i18n: { language: "en" } }) }));
vi.mock("@/lib/onesignal", () => ({ ...mocks }));

import { OneSignalProvider, useOneSignal } from "@/features/notifications/OneSignalProvider";

function Probe() {
  const value = useOneSignal();
  return (
    <div>
      <span>{value.ready ? (value.supported ? "ready" : "unsupported") : "loading"}</span>
      <button type="button" onClick={() => void value.enablePush()}>
        enable
      </button>
    </div>
  );
}

describe("OneSignalProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({ profile: { id: "profile-1" } });
    mocks.readOneSignalState.mockResolvedValue({
      supported: true,
      optedIn: false,
      permission: "default",
    });
  });

  it("links the profile and exposes state", async () => {
    render(
      <OneSignalProvider>
        <Probe />
      </OneSignalProvider>,
    );

    await waitFor(() => expect(mocks.loginOneSignal).toHaveBeenCalledWith("profile-1"));
    expect(mocks.setOneSignalLanguage).toHaveBeenCalledWith("en");
    await waitFor(() => expect(screen.getByText("ready")).toBeInTheDocument());
    expect(mocks.subscribeOneSignal).toHaveBeenCalled();
  });

  it("enables push and refreshes state", async () => {
    render(
      <OneSignalProvider>
        <Probe />
      </OneSignalProvider>,
    );

    await waitFor(() => expect(screen.getByText("ready")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "enable" }));

    await waitFor(() => expect(mocks.enableOneSignalPush).toHaveBeenCalledTimes(1));
    expect(mocks.readOneSignalState).toHaveBeenCalledTimes(2);
  });

  it("logs out when the profile clears", async () => {
    const { rerender } = render(
      <OneSignalProvider>
        <Probe />
      </OneSignalProvider>,
    );

    await waitFor(() => expect(mocks.loginOneSignal).toHaveBeenCalled());
    mocks.useAuth.mockReturnValue({ profile: null });
    rerender(
      <OneSignalProvider>
        <Probe />
      </OneSignalProvider>,
    );

    await waitFor(() => expect(mocks.logoutOneSignal).toHaveBeenCalled());
  });

  it("refreshes state when the window regains focus", async () => {
    render(
      <OneSignalProvider>
        <Probe />
      </OneSignalProvider>,
    );

    await waitFor(() => expect(screen.getByText("ready")).toBeInTheDocument());
    const calls = mocks.readOneSignalState.mock.calls.length;

    window.dispatchEvent(new Event("focus"));

    await waitFor(() =>
      expect(mocks.readOneSignalState.mock.calls.length).toBeGreaterThan(calls),
    );
  });
});
