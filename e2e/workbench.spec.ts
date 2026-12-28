import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { seedGeneration } from "./seed";
import { createUser, deleteUser } from "./users";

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
  await page.waitForURL((url) => url.pathname === next);
}

const frame = (page: Page) =>
  page.frameLocator('iframe[title="Component preview"]');

const state = (page: Page, name: string) =>
  page
    .getByRole("group", { name: "State" })
    .getByRole("button", { name, exact: true });

/** Sets the editor's text without fighting its auto-closing brackets. */
async function setCode(page: Page, code: string) {
  await expect(page.locator(".monaco-editor .view-lines")).toBeVisible();
  await page.evaluate((next) => {
    type Monaco = {
      editor: { getModels(): { setValue(value: string): void }[] };
    };
    (window as unknown as { monaco: Monaco }).monaco.editor
      .getModels()[0]
      .setValue(next);
  }, code);
}

test("the preview frame is locked down", async ({ request }) => {
  for (const stack of [
    "tailwind-none",
    "bootstrap-none",
    "none-mui",
    "none-chakra",
    "tailwind-mui",
  ]) {
    const response = await request.get(`/preview/${stack}.html`);
    const policy = response.headers()["content-security-policy"];
    expect(policy).toContain("sandbox allow-scripts");
    expect(policy).not.toContain("allow-same-origin");
    expect(policy).toContain("connect-src 'none'");
  }
});

test("configure, preview, edit and version a component", async ({
  page,
  browser,
}) => {
  test.setTimeout(150_000);
  const id = await seedGeneration(alice.id);
  const url = `/app/components/${id}`;
  await logIn(page, alice, url);
  const preview = frame(page);

  await test.step("preview renders and interacts", async () => {
    await expect(preview.getByText("Basic", { exact: true })).toBeVisible();
    await preview.getByRole("button", { name: "Annual" }).click();
    await expect(preview.getByText("$120 / year")).toBeVisible();
    await preview.getByRole("button", { name: "Choose Pro" }).click();
    await expect(
      page.getByRole("list", { name: "Events from the preview" }),
    ).toContainText("onSelect(Pro)");
  });

  await test.step("accessibility", async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .exclude("iframe")
      .analyze();
    expect(
      violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`),
    ).toEqual([]);
  });

  await test.step("states and viewports", async () => {
    await state(page, "Loading").click();
    await expect(preview.getByText("Loading plans")).toBeVisible();
    await state(page, "Disabled").click();
    await expect(
      preview.getByRole("button", { name: "Annual" }),
    ).toBeDisabled();
    await state(page, "Empty").click();
    await expect(preview.getByText("Basic", { exact: true })).toHaveCount(0);
    await expect(state(page, "Success")).toHaveCount(0);
    await state(page, "Default").click();
    await page.getByRole("button", { name: "Mobile", exact: true }).click();
    await expect(page.locator("iframe")).toHaveCSS("width", "390px");
    await page.getByRole("button", { name: "Custom", exact: true }).click();
    await page.getByLabel("Viewport width").fill("640");
    await expect(page.locator("iframe")).toHaveCSS("width", "640px");
    await page.getByRole("button", { name: "Desktop", exact: true }).click();
  });

  await test.step("properties update the preview", async () => {
    // "loading" has one control, the state button.
    await expect(page.getByRole("checkbox", { name: "loading" })).toHaveCount(
      0,
    );
    await page.getByRole("checkbox", { name: "showNote" }).check();
    await expect(preview.getByText("Prices exclude tax")).toBeVisible();
    await expect(page.getByText("with autosaved edits")).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("checkbox", { name: "showNote" }),
    ).toBeChecked();
  });

  await test.step("hand edits preview, autosave and save", async () => {
    await page.getByRole("button", { name: "Split", exact: true }).click();
    await setCode(
      page,
      "export default function Mine() { return <p>Edited by hand</p>; }",
    );
    await expect(preview.getByText("Edited by hand")).toBeVisible();
    await page.getByRole("button", { name: "Save version" }).click();
    await expect(page.getByText("Version 2", { exact: true })).toBeVisible();
  });

  await test.step("generated code cannot reach Codo", async () => {
    for (const attempt of [
      "window.parent.document.cookie",
      "document.cookie",
      "window.localStorage.length",
    ]) {
      await setCode(
        page,
        `export default function X() { return <p>{String(${attempt})}</p>; }`,
      );
      await expect(
        page.getByRole("alert").filter({ hasText: /./ }),
      ).toContainText(/sandbox|cross-origin|Blocked|denied/i);
      await setCode(page, "export default function Y() { return <p>ok</p>; }");
      await expect(preview.getByText("ok", { exact: true })).toBeVisible();
    }
    await setCode(
      page,
      `export default function Z() {
        fetch("/api/generate").catch(() => { document.body.append("no network"); });
        return <p>fetching</p>;
      }`,
    );
    await expect(preview.getByText("no network")).toBeVisible();
  });

  await test.step("history: restore, compare, reset", async () => {
    await page.getByRole("tab", { name: "History" }).click();
    await page.getByRole("button", { name: "Restore version 1" }).click();
    // The unsaved edits above were kept as version 3, not lost.
    await expect(page.getByText("Unsaved edits, kept")).toBeVisible();
    await expect(page.getByRole("status").first()).toContainText("Version 1");
    await expect(preview.getByText("Basic", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Compare version 2" }).click();
    await expect(page.locator(".monaco-diff-editor")).toBeVisible();
    await page.getByRole("button", { name: "Close comparison" }).click();
    await page.getByRole("button", { name: "Restore version 2" }).click();
    await expect(preview.getByText("Edited by hand")).toBeVisible();
    await page.getByRole("button", { name: "Reset to generated" }).click();
    await expect(preview.getByText("Basic", { exact: true })).toBeVisible();
  });

  await test.step("new defaults recompile the component", async () => {
    await page.getByRole("tab", { name: "Properties" }).click();
    await page.getByRole("checkbox", { name: "showNote" }).check();
    await page.getByRole("button", { name: "Make these the defaults" }).click();
    await page.getByRole("tab", { name: "History" }).click();
    await expect(page.getByText(/\d+\. New defaults/)).toBeVisible();
    await expect(preview.getByText("Prices exclude tax")).toBeVisible();
  });

  await test.step("duplicate, and stay private", async () => {
    await page.getByRole("button", { name: "Duplicate" }).click();
    await expect(
      page.getByRole("heading", { name: "PricingTable copy" }),
      // Copying and then opening the copy is several database round trips.
    ).toBeVisible({ timeout: 20_000 });
    const other = await browser.newPage();
    await logIn(other, bob, url);
    await expect(other.locator("iframe")).toHaveCount(0);
    await other.close();
  });
});
