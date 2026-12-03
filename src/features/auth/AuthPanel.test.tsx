import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { signInAnonymously, signInWithOtp } = vi.hoisted(() => ({
  signInAnonymously: vi.fn(),
  signInWithOtp: vi.fn(),
}));

vi.mock("@/lib/config", () => ({
  config: { turnstileSiteKey: "test-site-key" },
  authCallbackUrl: () => "http://localhost/auth/callback",
}));

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      signInAnonymously,
      signInWithOtp,
      signInWithOAuth: vi.fn(),
    },
  },
}));

vi.mock("@marsidev/react-turnstile", async () => {
  const React = await import("react");
  const MockTurnstile = React.forwardRef(function MockTurnstile(
    { onSuccess }: { onSuccess?: (token: string) => void },
    ref,
  ) {
    React.useImperativeHandle(ref, () => ({ reset: vi.fn() }));
    React.useEffect(() => {
      onSuccess?.("test-token");
    }, [onSuccess]);
    return React.createElement("div", { "data-testid": "turnstile" });
  });
  return { Turnstile: MockTurnstile };
});

import { AuthPanel } from "@/features/auth/AuthPanel";
import { isCaptchaError } from "@/features/auth/useCaptcha";

describe("AuthPanel captcha", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  it("keeps a single widget when the email form is expanded", () => {
    render(<AuthPanel order="guest-first" emailCollapsed />);

    expect(screen.getAllByTestId("turnstile")).toHaveLength(1);
    expect(screen.getByLabelText("Your name")).toBeInTheDocument();
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Use email instead/i }));

    expect(screen.getAllByTestId("turnstile")).toHaveLength(1);
    expect(screen.getByLabelText("Your name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });

  it("mounts one widget only after a gated method opens", () => {
    render(<AuthPanel order="google-first" guestCollapsed emailCollapsed />);

    expect(screen.queryByTestId("turnstile")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Join with a name/i }));
    expect(screen.getAllByTestId("turnstile")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /Use email instead/i }));
    expect(screen.getAllByTestId("turnstile")).toHaveLength(1);
  });

  it("passes the shared token to the guest auth call", async () => {
    signInAnonymously.mockResolvedValue({ error: null });
    render(<AuthPanel order="guest-first" emailCollapsed />);

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Ada" } });
    fireEvent.click(screen.getByRole("button", { name: /Join with my name/i }));

    await waitFor(() => expect(signInAnonymously).toHaveBeenCalledTimes(1));
    expect(signInAnonymously).toHaveBeenCalledWith({
      options: { captchaToken: "test-token", data: { display_name: "Ada" } },
    });
  });

  it("shows a clear message when Supabase rejects the captcha", async () => {
    signInAnonymously.mockResolvedValue({
      error: new Error("no captcha token found"),
    });
    render(<AuthPanel order="guest-first" emailCollapsed />);

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Ada" } });
    fireEvent.click(screen.getByRole("button", { name: /Join with my name/i }));

    expect(await screen.findByText(/bot check could not be verified/i)).toBeInTheDocument();
    expect(screen.queryByText(/no captcha token found/i)).not.toBeInTheDocument();
  });
});

describe("isCaptchaError", () => {
  it("matches Supabase captcha messages", () => {
    expect(isCaptchaError("no captcha token found")).toBe(true);
    expect(isCaptchaError("captcha verification failed")).toBe(true);
    expect(isCaptchaError("Anonymous sign-ins are disabled")).toBe(false);
  });
});
