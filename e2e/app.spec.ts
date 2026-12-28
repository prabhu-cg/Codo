import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { createUser, deleteUser } from "./users";

let alice: Awaited<ReturnType<typeof createUser>>;
let bob: Awaited<ReturnType<typeof createUser>>;

test.beforeAll(async () => {
  [alice, bob] = await Promise.all([createUser(), createUser()]);
});
test.afterAll(async () => {
  await Promise.all([alice, bob].map((u) => u && deleteUser(u.id)));
});

async function logIn(page: Page, user: typeof alice) {
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`),
  ).toEqual([]);
}

test("sign in, onboard, manage projects, stay isolated, sign out", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);

  // The intended destination survives the trip through log-in.
  await page.goto("/app/new?example=tabs");
  await expect(page).toHaveURL(/\/login\?next=/);
  await logIn(page, alice);
  // With no project yet, the wizard asks for one before anything else.
  await expect(page).toHaveURL(/\/app\/components\?new=1&example=tabs/);
  await expect(
    page.getByRole("dialog").getByLabel("Project name"),
  ).toBeVisible();

  // First dashboard visit offers onboarding; optional answers can be left.
  await page.goto("/app/dashboard");
  await expect(page).toHaveURL(/\/app\/onboarding/);
  await accessible(page);
  await page.getByLabel("Display name").fill("Alice");
  await page.getByLabel(/Your experience/).selectOption("ADVANCED");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome, Alice" }),
  ).toBeVisible();
  await accessible(page);

  // New component stays unavailable until there is a project.
  await expect(
    page.getByRole("button", { name: "New component" }),
  ).toBeDisabled();

  await page.goto("/app/projects");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Project name").fill("Design kit");
  await page.getByLabel("Description (optional)").fill("Shared pieces");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByRole("link", { name: "Design kit" })).toBeVisible();

  const menu = (name: string) =>
    page.getByRole("button", { name: `Actions for ${name}`, exact: true });
  const choose = async (name: string, item: string) => {
    await menu(name).click();
    await page.getByRole("menuitem", { name: item }).click();
  };

  await expect(page.getByText("Shared pieces")).toBeVisible();

  await choose("Design kit", "Edit");
  await page.getByLabel("Project name").fill("Billing kit");
  await page.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("link", { name: "Billing kit" })).toBeVisible();

  await choose("Billing kit", "Duplicate");
  await expect(
    page.getByRole("link", { name: "Billing kit (copy)" }),
  ).toBeVisible();

  await page.getByRole("searchbox").fill("copy");
  await page.getByRole("searchbox").press("Enter");
  await expect(page).toHaveURL(/q=copy/);
  await expect(menu("Billing kit")).toHaveCount(0);

  await page.goto("/app/projects?sort=name");
  await choose("Billing kit (copy)", "Archive");
  await expect(menu("Billing kit (copy)")).toHaveCount(0);
  await page.getByRole("link", { name: "Archived" }).click();
  await choose("Billing kit (copy)", "Delete");
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByText("Nothing archived")).toBeVisible();

  await page.goto("/app/projects");
  await accessible(page);
  await page.getByRole("link", { name: "Billing kit" }).click();
  await expect(
    page.getByRole("heading", { name: "Billing kit" }),
  ).toBeVisible();
  // The list has a heading with the same name, so wait for the address too.
  await expect(page).toHaveURL(/\/app\/projects\/[0-9a-f-]{36}$/);
  const projectUrl = page.url();

  // Another account cannot see it, by list or by address.
  const other = await (await browser.newContext()).newPage();
  await other.goto("/login");
  await logIn(other, bob);
  await expect(other).toHaveURL(/\/app\//);
  await other.goto(projectUrl);
  await expect(
    other.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await other.goto("/app/projects");
  await expect(other.getByText("No projects yet")).toBeVisible();

  // Phone width: no sideways scrolling, and navigation is in the menu.
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/app/dashboard", "/app/projects", "/app/settings"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  }
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("link", { name: "Billing" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/app/projects");
  await expect(page).toHaveURL(/\/login\?next=/);
});

test("wrong password is refused and Google sign-in starts", async ({
  page,
}) => {
  await page.goto("/login");
  await logIn(page, { ...alice, password: "not-the-password" });
  await expect(page.getByRole("alert").first()).toContainText(
    "Invalid email or password",
  );
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.waitForURL(/accounts\.google\.com/);
});
