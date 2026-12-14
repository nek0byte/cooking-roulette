import {
  test as base,
  expect,
  type Page,
  type Route,
} from "@playwright/test";

export const TEST_USER = {
  id: "00000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "e2e@example.test",
  email_confirmed_at: "2024-01-01T00:00:00.000Z",
  phone: "",
  confirmed_at: "2024-01-01T00:00:00.000Z",
  last_sign_in_at: "2024-01-01T00:00:00.000Z",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: {},
  identities: [],
  created_at: "2024-01-01T00:00:00.000Z",
  updated_at: "2024-01-01T00:00:00.000Z",
};

function base64Url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function createAccessToken(now: number): string {
  return [
    base64Url({ alg: "HS256", typ: "JWT" }),
    base64Url({
      sub: TEST_USER.id,
      email: TEST_USER.email,
      role: "authenticated",
      aud: "authenticated",
      iat: now,
      exp: now + 3600,
    }),
    "e2e-signature",
  ].join(".");
}

function supabaseStorageKey(): string {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  let ref = "placeholder";
  if (rawUrl) {
    try {
      ref = new URL(rawUrl).hostname.split(".")[0] || ref;
    } catch {}
  }
  return `sb-${ref}-auth-token`;
}

async function fulfillJson(route: Route, body: unknown): Promise<void> {
  await route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

export async function mockSupabaseAuth(page: Page): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const accessToken = createAccessToken(now);
  const session = {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: "e2e-refresh-token",
    user: TEST_USER,
  };

  await page.route("**/auth/v1/**", async (route) => {
    const url = route.request().url();
    if (url.includes("/auth/v1/user")) {
      return fulfillJson(route, TEST_USER);
    }
    if (url.includes("/auth/v1/token") || url.includes("/auth/v1/signup")) {
      return fulfillJson(route, session);
    }
    if (url.includes("/auth/v1/logout")) {
      return route.fulfill({ status: 204, body: "" });
    }
    return fulfillJson(route, {});
  });

  await page.addInitScript(
    ({ key, value }) => {
      window.localStorage.setItem(key, value);
    },
    { key: supabaseStorageKey(), value: JSON.stringify(session) }
  );
}

type AuthFixtures = {
  authenticatedPage: Page;
};

export const test = base.extend<AuthFixtures>({
  authenticatedPage: async ({ page }, applyFixture) => {
    await mockSupabaseAuth(page);
    await applyFixture(page);
  },
});

export { expect };
