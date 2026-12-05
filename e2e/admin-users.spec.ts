import { expect, test } from "@playwright/test";

test.describe("admin user routes", () => {
  test("user directory requires sign-in", async ({ page }) => {
    await page.goto("/organizer/admin/users");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("user detail requires sign-in", async ({ page }) => {
    await page.goto("/organizer/admin/users/00000000-0000-0000-0000-000000000000");
    await expect(page).toHaveURL(/\/login$/);
  });
});
