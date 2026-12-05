import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useAuth } = vi.hoisted(() => ({ useAuth: vi.fn() }));

vi.mock("@/features/auth/AuthProvider", () => ({ useAuth }));

import { FeedbackComposer } from "@/features/feedback/FeedbackComposer";

function renderComposer(mode: "member" | "public") {
  return render(
    <MemoryRouter>
      <FeedbackComposer mode={mode} />
    </MemoryRouter>,
  );
}

function setSession(anonymous: boolean) {
  useAuth.mockReturnValue({
    session: {
      user: {
        id: "00000000-0000-0000-0000-000000000001",
        is_anonymous: anonymous,
        email: anonymous ? undefined : "member@example.invalid",
      },
    },
    profile: { display_name: anonymous ? "Guest" : "Member" },
  });
}

describe("FeedbackComposer contact email", () => {
  beforeEach(() => {
    useAuth.mockReset();
  });

  it("hides the optional email field for signed-in members", () => {
    setSession(false);

    renderComposer("member");

    expect(screen.queryByLabelText("Contact email (optional)")).not.toBeInTheDocument();
  });

  it("shows the optional email field for guest sessions", () => {
    setSession(true);

    renderComposer("member");

    expect(screen.getByLabelText("Contact email (optional)")).toBeInTheDocument();
  });

  it("shows the optional email field for signed-out public visitors", () => {
    useAuth.mockReturnValue({ session: null, profile: null });

    renderComposer("public");

    expect(screen.getByLabelText("Contact email (optional)")).toBeInTheDocument();
  });
});
