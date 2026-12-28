import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { seedGeneration } from "./seed";
import { createUser, deleteUser } from "./users";

let user: Awaited<ReturnType<typeof createUser>>;
test.beforeAll(async () => {
  user = await createUser();
});
test.afterAll(async () => {
  if (user) await deleteUser(user.id);
});

async function logIn(page: Page, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.waitForURL((url) => url.pathname === next);
}

test("incompatible stacks are explained and blocked", async ({ page }) => {
  await logIn(page, "/app/new");
  await page.getByLabel("Project name").fill("Stacks");
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByLabel("Describe your component").fill("A pricing card");
  await page.getByRole("button", { name: "Next" }).click();
  const generate = page.getByRole("button", { name: "Generate" });
  await expect(generate).toBeEnabled();

  await page.getByRole("radio", { name: "Chakra UI" }).check();
  await expect(page.getByRole("alert").first()).toContainText(
    "Tailwind CSS and Chakra UI",
  );
  await expect(generate).toBeDisabled();
  await page.getByRole("button", { name: "Use Chakra UI" }).click();
  await expect(generate).toBeEnabled();
  await page.getByRole("radio", { name: "Bootstrap" }).check();
  await expect(generate).toBeDisabled();
  await page.getByRole("button", { name: "Use Bootstrap" }).click();
  await expect(page.getByText("Compatible with configuration.")).toBeVisible();
  await expect(generate).toBeEnabled();

  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`),
  ).toEqual([]);
});

const STACKS = [
  ["tailwind", "none"],
  ["bootstrap", "none"],
  ["none", "mui"],
  ["none", "chakra"],
  ["tailwind", "mui"],
] as const;

for (const [css, library] of STACKS) {
  test(`${css} with ${library}: previews, passes checks and exports`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const id = await seedGeneration(user.id, { css, library });
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
    await logIn(page, `/app/components/${id}`);
    const preview = page.frameLocator('iframe[title="Component preview"]');

    await expect(preview.getByText("Basic", { exact: true })).toBeVisible();
    await preview.getByRole("button", { name: "Annual" }).click();
    await expect(preview.getByText("$120 / year")).toBeVisible();

    const state = page.getByRole("group", { name: "State" });
    const choose = preview.getByRole("button", { name: "Choose Pro" });
    const look = () =>
      choose.evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.backgroundColor, s.boxShadow, s.outline].join();
      });
    const rest = await look();
    await state.getByRole("button", { name: "Hover", exact: true }).click();
    await expect.poll(look).not.toBe(rest);
    await state.getByRole("button", { name: "Disabled", exact: true }).click();
    await expect(choose).toBeDisabled();
    await state.getByRole("button", { name: "Default", exact: true }).click();
    await expect(choose).toBeEnabled();
    await page.waitForTimeout(800); // Let colour transitions finish.
    await page.screenshot({ path: `test-results/stack-${css}-${library}.png` });

    await page.getByRole("button", { name: "Run checks" }).click();
    const report = page.getByRole("status").filter({ hasText: "Syntax" });
    await expect(report).toBeVisible({ timeout: 60_000 });
    await expect(report, await report.innerText()).toContainText(
      "All checks passed.",
    );
    await expect(page.getByText("Production-ready")).toBeVisible();

    await page.getByRole("tab", { name: "Export" }).click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download package (.zip)" }).click(),
    ]);
    const files = unzipSync(readFileSync(await download.path()));
    const names = Object.keys(files);
    for (const name of [
      "package.json",
      "README.md",
      "src/PricingTable.tsx",
      "src/index.ts",
      "examples/Usage.tsx",
      "docs/PricingTable.md",
      "tsconfig.json",
    ])
      expect(names).toContain(`PricingTable/${name}`);
    const text = (name: string) => strFromU8(files[`PricingTable/${name}`]);
    expect(
      JSON.parse(text("package.json")).peerDependencies.react,
    ).toBeTruthy();
    expect(text("docs/PricingTable.md")).toContain("Production-ready:");
    expect(problems).toEqual([]);
  });
}
