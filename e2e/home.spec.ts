import { expect, test } from "@playwright/test";

test("home page shows the tagline and keeps the chosen theme", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Build components. Your way.",
  );

  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);
  await page
    .getByRole("button", { name: "Toggle light and dark mode" })
    .click();
  await expect(html).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/);
});
