import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { MemberDeleteCard } from "@/features/admin/MemberDeleteCard";
import { deleteMember, invalidateAll } from "@/lib/api";
import type { AdminUserIdentity, Profile } from "@/types/db";

vi.mock("@/lib/api", () => ({
  deleteMember: vi.fn(),
  invalidateAll: vi.fn(async () => undefined),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const baseProfile: Profile = {
  id: "member-1",
  display_name: "Delete Member",
  role: "member",
  adventure_mode: false,
  joined_as_guest: false,
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
};

const identity: AdminUserIdentity = {
  email: "delete-member@example.invalid",
  email_confirmed_at: "2026-12-01T00:00:00.000Z",
  is_anonymous: false,
  providers: ["email"],
  last_sign_in_at: "2026-12-01T00:00:00.000Z",
  account_created_at: "2026-12-01T00:00:00.000Z",
};

function renderCard(profile: Profile, onDeleted?: () => void) {
  return render(
    <MemoryRouter>
      <MemberDeleteCard profile={profile} identity={identity} onDeleted={onDeleted} />
    </MemoryRouter>,
  );
}

describe("MemberDeleteCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(deleteMember).mockResolvedValue({ profileId: "member-1" });
  });

  it("protects admin accounts", () => {
    renderCard({ ...baseProfile, role: "admin" });

    expect(screen.getByText("Admin accounts are protected")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete user" })).not.toBeInTheDocument();
  });

  it("requires the DELETE confirmation before enabling the action", () => {
    renderCard(baseProfile);

    fireEvent.click(screen.getByRole("button", { name: "Delete user" }));

    const confirm = screen.getByRole("button", { name: "Delete permanently" });
    expect(confirm).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), {
      target: { value: "delete" },
    });
    expect(confirm).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), {
      target: { value: "DELETE" },
    });
    expect(confirm).toBeEnabled();
  });

  it("deletes the member and notifies the caller", async () => {
    const onDeleted = vi.fn();
    renderCard(baseProfile, onDeleted);

    fireEvent.click(screen.getByRole("button", { name: "Delete user" }));
    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), {
      target: { value: "DELETE" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete permanently" }));

    await waitFor(() => expect(deleteMember).toHaveBeenCalledWith("member-1"));
    await waitFor(() => expect(invalidateAll).toHaveBeenCalled());
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(vi.mocked(toast.success)).toHaveBeenCalled();
  });

  it("shows an error and keeps the member when deletion fails", async () => {
    vi.mocked(deleteMember).mockRejectedValue(new Error("delete failed"));
    const onDeleted = vi.fn();
    renderCard(baseProfile, onDeleted);

    fireEvent.click(screen.getByRole("button", { name: "Delete user" }));
    fireEvent.change(screen.getByLabelText("Type DELETE to confirm"), {
      target: { value: "DELETE" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete permanently" }));

    await waitFor(() => expect(vi.mocked(toast.error)).toHaveBeenCalled());
    expect(onDeleted).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
