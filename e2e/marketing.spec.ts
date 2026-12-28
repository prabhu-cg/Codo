import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/features",
  "/how-it-works",
  "/pricing",
  "/examples",
  "/about",
  "/privacy",
  "/terms",
];
const AUTH = ["/login", "/signup", "/forgot-password", "/verify-email"];

for (const theme of ["light", "dark"]) {
  test(`public pages are accessible in ${theme}`, async ({ page }) => {
    test.setTimeout(120_000);
    if (theme === "dark") {
      await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    }
    const failures: string[] = [];
    for (const path of [...PAGES, ...AUTH]) {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      for (const v of violations) {
        failures.push(`${path} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
      }
    }
    expect(failures).toEqual([]);
  });
}

test("public pages have SEO basics, live links and fit a phone", async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 360, height: 740 });
  const links = new Set<string>();
  const titles = new Set<string>();

  for (const path of PAGES) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("h1"), path).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]'), path).toHaveCount(1);
    await expect(page.locator('meta[name="description"]'), path).toHaveCount(1);
    titles.add(await page.title());
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
      `${path} overflows`,
    ).toBeLessThanOrEqual(0);
    for (const href of await page
      .locator('a[href^="/"]')
      .evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) {
      links.add(href);
    }
  }
  expect(titles.size).toBe(PAGES.length);

  for (const href of links) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
  }
  for (const file of ["/sitemap.xml", "/robots.txt"]) {
    expect((await request.get(file)).status()).toBe(200);
  }
});

test("examples can be searched, filtered and built from", async ({ page }) => {
  await page.goto("/examples");
  await page.getByRole("searchbox", { name: "Search examples" }).fill("sort");
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByRole("button", { name: "Cards", exact: true }).click();
  await expect(page.getByText("No examples match")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.locator("article")).toHaveCount(12);
  await page
    .getByRole("link", { name: "Build something like this: Content tabs" })
    .click();
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Fnew%3Fexample%3Dtabs/);
});

test("the bench and the contact form work", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Sign-up form" }).click();
  await expect(page.getByLabel("Source of SignUpForm.tsx")).toContainText(
    "export function SignUpForm",
  );
  await page.getByLabel("Describe a component").fill("A small blue button");
  await page.getByRole("button", { name: "Generate free" }).click();
  await expect(page).toHaveURL(/\/signup\?next=%2Fapp%2Fnew%3Fprompt%3D/);
  // The old address still works, and opens the drawer over the home page.
  await page.goto("/contact");
  await expect(page).toHaveURL(/\/#contact$/);
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Enter your name")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).not.toHaveURL(/#contact/);
  await page.getByRole("link", { name: "Contact", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Contact" })).toBeVisible();
});

test("prices are in pounds", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page.getByRole("main").getByText("£10")).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText("₹");
});
