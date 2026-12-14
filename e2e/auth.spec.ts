import { test, expect } from "./fixtures/auth";

const AUTH_OFFLINE = "auth/proxy is unavailable in this environment";

const authPages = [
  { path: "/login", heading: "Log in", submit: "Log in" },
  { path: "/signup", heading: "Sign up", submit: "Sign up" },
];

test.describe("authentication", () => {
  test("anonymous visit to /roulette redirects to /login", async ({ page }) => {
    const response = await page.goto("/roulette");
    test.skip(!response || response.status() >= 500, AUTH_OFFLINE);

    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Log in", level: 1 })
    ).toBeVisible();
  });

  for (const authPage of authPages) {
    test(`${authPage.path} renders the email/password form`, async ({ page }) => {
      const response = await page.goto(authPage.path);
      test.skip(!response || response.status() >= 500, AUTH_OFFLINE);

      await expect(
        page.getByRole("heading", { name: authPage.heading, level: 1 })
      ).toBeVisible();
      await expect(page.getByLabel("Email")).toBeVisible();
      await expect(page.getByLabel("Password")).toBeVisible();
      await expect(
        page.getByRole("button", { name: authPage.submit })
      ).toBeVisible();
    });
  }
});
