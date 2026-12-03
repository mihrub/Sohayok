import { test, expect } from "@playwright/test";

test("language toggle switches, persists across routes and reload", async ({ page }) => {
  await page.goto("/app");
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Hello, Tanvir/);

  await page.goto("/app/matches");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});
