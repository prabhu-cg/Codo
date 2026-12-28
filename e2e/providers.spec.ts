import { createCipheriv, randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { admin } from "./seed";
import { createUser, deleteUser } from "./users";

/*
 * Real Groq, real database. Only free calls are made: listing models, and a
 * generation with a key Groq rejects. Uses GROQ_API_KEY as "the user's" key.
 */
const KEY = process.env.GROQ_API_KEY ?? "";
/** For steps that wait on Groq and several database round trips. */
const SLOW = { timeout: 20_000 };

let alice: Awaited<ReturnType<typeof createUser>>;
let bob: Awaited<ReturnType<typeof createUser>>;

test.describe.configure({ mode: "serial" });
test.skip(!KEY || !process.env.AI_ENCRYPTION_KEYS, "needs keys in .env.local");

test.beforeAll(async () => {
  [alice, bob] = await Promise.all([createUser(), createUser()]);
});
test.afterAll(async () => {
  await Promise.all([alice, bob].map((u) => u && deleteUser(u.id)));
});

async function logIn(page: Page, user: typeof alice) {
  await page.goto("/login?next=%2Fapp%2Fproviders");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL("**/app/providers");
}

const groq = (page: Page) => page.getByRole("region", { name: "Groq" });

async function connect(page: Page, key: string) {
  await groq(page)
    .getByRole("button", { name: /Connect Groq|Replace key/ })
    .click();
  await page.getByLabel("API key").fill(key);
  await page.getByRole("button", { name: "Test and save" }).click();
}

const connections = async (userId: string) => {
  const { data, error } = await admin()
    .from("provider_connections")
    .select()
    .eq("userId", userId);
  if (error) throw error;
  return data;
};

test("connect, use, fail and disconnect an own key", async ({ page }) => {
  test.setTimeout(120_000);
  // Everything the server sends back, to prove the key is never in it.
  const received: Promise<string>[] = [];
  page.on("response", (r) => received.push(r.text().catch(() => "")));

  await logIn(page, alice);

  await connect(page, "gsk_not_a_real_key_000000000000");
  await expect(page.getByText("The provider rejected this key.")).toBeVisible(
    SLOW,
  );
  expect(await connections(alice.id)).toEqual([]);

  await page.getByLabel("API key").fill(KEY);
  await page.getByRole("button", { name: "Test and save" }).click();
  await expect(groq(page).getByText(`••••••••${KEY.slice(-4)}`)).toBeVisible();

  const [row] = await connections(alice.id);
  expect(JSON.stringify(row)).not.toContain(KEY.slice(4, -4));
  expect(row.keyVersion).toBeGreaterThan(0);

  await groq(page).getByRole("button", { name: "Test connection" }).click();
  await expect(page.getByText("The connection works")).toBeVisible(SLOW);
  await groq(page).getByRole("button", { name: "Use as default" }).click();
  await expect(groq(page).getByText("Default", { exact: true })).toBeVisible();

  const axe = await new AxeBuilder({ page })
    .exclude("[data-sonner-toaster]")
    .analyze();
  expect(axe.violations).toEqual([]);

  await page.reload();
  expect(await page.content()).not.toContain(KEY);
  for (const body of await Promise.all(received)) {
    expect(body).not.toContain(KEY);
    expect(body).not.toContain(row.ciphertext);
  }

  await page.goto("/app/new");
  await expect(page.getByText("Using your Groq key")).toBeVisible();

  // A key that stops working: sealed as the server would, rejected by Groq.
  const [version, encoded] = process.env
    .AI_ENCRYPTION_KEYS!.split(",")[0]
    .split(":");
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    "aes-256-gcm",
    Buffer.from(encoded, "base64"),
    iv,
  );
  cipher.setAAD(Buffer.from(`${alice.id}:groq`));
  const sealed = Buffer.concat([
    cipher.update("gsk_revoked_key_00000000000000"),
    cipher.final(),
  ]);
  await admin()
    .from("provider_connections")
    .update({
      ciphertext: sealed.toString("base64"),
      iv: iv.toString("base64"),
      tag: cipher.getAuthTag().toString("base64"),
      keyVersion: Number(version),
    })
    .eq("userId", alice.id);

  await page.getByLabel("Project name").fill("Badges");
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByLabel("Describe your component").fill("A status badge");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await expect(
    page.getByText("Your provider rejected your API key."),
  ).toBeVisible(SLOW);

  const { data: usage } = await admin()
    .from("generations")
    .select()
    .eq("userId", alice.id);
  expect(usage).toHaveLength(1);
  expect(usage![0]).toMatchObject({
    status: "FAILED",
    errorCode: "byok_invalid_key",
    mode: "BYOK",
    provider: "groq",
    model: "openai/gpt-oss-120b",
  });
  expect(usage![0].durationMs).toBeGreaterThan(0);
  expect(JSON.stringify(usage)).not.toContain("gsk_");

  await page.goto("/app/providers");
  await expect(groq(page).getByText("Key rejected")).toBeVisible();

  // Bob sees nothing of Alice's.
  const other = await (await page.context().browser()!.newContext()).newPage();
  await logIn(other, bob);
  await expect(
    groq(other).getByRole("button", { name: "Connect Groq" }),
  ).toBeVisible();
  expect(await other.content()).not.toContain(KEY.slice(-4));
  await other.context().close();

  await groq(page).getByRole("button", { name: "Disconnect" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Disconnect" })
    .click();
  await expect(
    groq(page).getByRole("button", { name: "Connect Groq" }),
  ).toBeVisible();
  expect(await connections(alice.id)).toEqual([]);
});

test("the Data API exposes no connections", async ({ request }) => {
  const response = await request.get(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/provider_connections`,
    { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! } },
  );
  expect(response.ok()).toBe(false);
});
