import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, type Page, test } from "@playwright/test";
import { createUser, deleteUser } from "./users";

/*
 * The AI call itself is never made here: results are seeded or the endpoint is
 * stubbed. Live generation is checked by hand with a real key.
 */
let alice: Awaited<ReturnType<typeof createUser>>;
let bob: Awaited<ReturnType<typeof createUser>>;

test.beforeAll(async () => {
  [alice, bob] = await Promise.all([createUser(), createUser()]);
});
test.afterAll(async () => {
  await Promise.all([alice, bob].map((u) => u && deleteUser(u.id)));
});

async function logIn(page: Page, user: typeof alice, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

test("the generation endpoint requires a signed-in user", async ({
  request,
}) => {
  const response = await request.post("/api/generate", { data: {} });
  expect(response.status()).toBe(401);
});

test("shows progress errors, and keeps saved components private", async ({
  page,
  browser,
}) => {
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  await logIn(page, alice, "/app/new");
  await page.route("**/api/generate", (route) =>
    route.fulfill({
      contentType: "application/x-ndjson",
      body: `${JSON.stringify({ type: "error", code: "rate_limited", message: "The AI service is busy." })}\n`,
    }),
  );
  await page.getByLabel("Describe your component").fill("A small blue button");
  await page.getByRole("button", { name: "Generate" }).click();
  await expect(page.getByRole("alert").first()).toContainText("busy");
  await expect(page.getByRole("button", { name: "Generate" })).toBeEnabled();

  const id = randomUUID();
  const { error } = await admin.from("generations").insert({
    id,
    userId: alice.id,
    requestId: randomUUID(),
    status: "SUCCEEDED",
    prompt: "A small blue button",
    language: "ts",
    name: "BlueButton",
    spec: {
      specVersion: "1.0",
      name: "BlueButton",
      description: "A button.",
      dependencies: [],
      props: [],
      variants: [],
      states: [],
      interactions: [],
      accessibility: [],
      keyboard: [],
    },
    files: [{ path: "BlueButton.tsx", content: "export default 1;" }],
  });
  expect(error).toBeNull();

  await page.goto(`/app/components/${id}`);
  await expect(page.getByRole("heading", { name: "BlueButton" })).toBeVisible();
  await expect(page.getByText("export default 1;")).toBeVisible();

  const other = await browser.newPage();
  await logIn(other, bob, `/app/components/${id}`);
  await expect(other).toHaveURL(new RegExp(id));
  await expect(other.getByText("export default 1;")).toHaveCount(0);
  await other.close();
});
