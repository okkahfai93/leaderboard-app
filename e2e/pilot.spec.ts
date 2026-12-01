import { expect, test } from "@playwright/test";

test.describe("public shell", () => {
  test("join page defaults to name-only guest join and still offers email", async ({ page }) => {
    await page.goto("/join/community-quest");
    await expect(page.getByRole("heading", { name: /Join Community Quest/i })).toBeVisible();
    await expect(page.getByLabel("Your name")).toBeVisible();
    await expect(page.getByRole("button", { name: /Join with my name/i })).toBeVisible();
    await page.getByRole("tab", { name: /Email link/i }).click();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByRole("button", { name: /Join and send link/i })).toBeVisible();
  });

  test("login page explains magic links", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /Enter the quest/i })).toBeVisible();
    await expect(page.getByText(/No password needed/i)).toBeVisible();
  });

  test("unknown route renders a recoverable not-found page", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");
    await expect(page.getByRole("heading", { name: /not on the map/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Back to the leaderboard/i })).toBeVisible();
  });
});

test.describe("authenticated pilot flow", () => {
  test.skip(
    !process.env.E2E_MEMBER_EMAIL || !process.env.E2E_ORGANIZER_EMAIL,
    "Requires local Supabase, Inbucket, E2E_MEMBER_EMAIL, and E2E_ORGANIZER_EMAIL.",
  );

  test("join, RSVP, award, toggle, and season close", async ({ page }) => {
    // This is intentionally gated: it mutates the database and should run against
    // a disposable local stack, never the pilot project. The integration SQL
    // suite (supabase/tests/progression_integration.sql) covers the same domain
    // rules inside a rolled-back transaction.
    test.skip(true, "Run the documented manual dry-run against a disposable local project.");
    await page.goto("/join/community-quest");
  });
});
