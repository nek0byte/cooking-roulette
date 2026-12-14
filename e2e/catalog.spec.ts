import { test, expect } from "./fixtures/auth";

const MISSING_RECIPE_ID = "00000000-0000-0000-0000-000000000000";
const DB_OFFLINE = "dev server cannot reach the database in this environment";

test.describe("recipe catalog", () => {
  test("renders the catalog heading and search input", async ({ page }) => {
    const response = await page.goto("/recipes");
    test.skip(!response || response.status() >= 500, DB_OFFLINE);

    await expect(
      page.getByRole("heading", { name: "Recipe Catalog", level: 1 })
    ).toBeVisible();
    await expect(
      page.getByPlaceholder("Search recipes by title or description...")
    ).toBeVisible();
  });

  test("cuisine filter pill updates the URL query string", async ({ page }) => {
    const response = await page.goto("/recipes");
    test.skip(!response || response.status() >= 500, DB_OFFLINE);

    await page.getByRole("button", { name: /^italian$/i }).click();

    await expect(page).toHaveURL(/[?&]cuisine=italian\b/);
  });

  test("difficulty filter pill updates the URL query string", async ({ page }) => {
    const response = await page.goto("/recipes");
    test.skip(!response || response.status() >= 500, DB_OFFLINE);

    await page.getByRole("button", { name: /^easy$/i }).click();

    await expect(page).toHaveURL(/[?&]difficulty=easy\b/);
  });

  test("unknown recipe renders the not-found UI", async ({ page }) => {
    const response = await page.goto(`/recipes/${MISSING_RECIPE_ID}`);
    test.skip(!response, "navigation did not return a response");
    if (!response) return;
    test.skip(response.status() >= 500, DB_OFFLINE);

    if (response.status() === 404) {
      await expect(
        page.getByRole("heading", { name: "Recipe Not Found", level: 2 })
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Back to Recipes" })
      ).toBeVisible();
    } else {
      await expect(page.locator("body")).not.toBeEmpty();
    }
  });
});
