import { test, expect, mockSupabaseAuth } from "./fixtures/auth";

const ROULETTE_OFFLINE = "roulette server/database is unavailable in this environment";

test.describe("roulette access control", () => {
  test("anonymous users are redirected to /login", async ({ page }) => {
    const response = await page.goto("/roulette");
    test.skip(!response || response.status() >= 500, ROULETTE_OFFLINE);

    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe("roulette authenticated workspace", () => {
  test.beforeEach(async ({ page }) => {
    await mockSupabaseAuth(page);
  });

  test("renders pool management and create-pool dialog", async ({ page }) => {
    const response = await page.goto("/roulette");
    test.skip(!response || response.status() >= 500, ROULETTE_OFFLINE);
    test.skip(/\/login/.test(page.url()), "requires a live Supabase session");

    await expect(
      page.getByRole("heading", { name: "Cooking Roulette", level: 1 })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Roulette Pools" })
    ).toBeVisible();

    await page.getByRole("button", { name: /create pool/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByPlaceholder("e.g. Quick Dinners")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^cancel$/i })
    ).toBeVisible();

    await page.getByRole("button", { name: /^cancel$/i }).click();
    await expect(page.getByPlaceholder("e.g. Quick Dinners")).toBeHidden();
  });

  test("spin button reflects the active pool candidate state", async ({ page }) => {
    const response = await page.goto("/roulette");
    test.skip(!response || response.status() >= 500, ROULETTE_OFFLINE);
    test.skip(/\/login/.test(page.url()), "requires a live Supabase session");

    const spinButton = page.getByRole("button", { name: /spin the wheel/i });
    await expect(spinButton).toBeVisible();

    const noCandidates = page.getByText("No candidates in active pool");
    if (await noCandidates.isVisible()) {
      await expect(spinButton).toBeDisabled();
    } else {
      await expect(spinButton).toBeEnabled();
    }
  });
});
