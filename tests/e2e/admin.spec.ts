import { test, expect } from "@playwright/test";

test("support: chat chips answer, a grievance creates a case, and C-1042 is highlighted", async ({ page }) => {
  await page.goto("/support?case=C-1042");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("case-row").filter({ hasText: "C-১০৪২" })).toHaveAttribute("data-highlight", "true");
  await expect(page.getByRole("button", { name: /একজন মানুষের সঙ্গে কথা বলুন/ }).first()).toBeVisible();

  await page.getByRole("button", { name: /বুকিংয়ের অবস্থা/ }).click();
  await expect(page.getByRole("log")).toContainText(/১১:৩২/, { timeout: 4000 });

  const before = await page.getByTestId("case-row").count();
  await page.getByRole("radio", { name: /মজুরি পাইনি/ }).check();
  await page.getByLabel(/কী হয়েছে/).fill("দুই মাসের বেতন পাইনি");
  await page.getByRole("button", { name: /অভিযোগ জমা দিন/ }).click();
  const rows = page.getByTestId("case-row");
  await expect(rows).toHaveCount(before + 1);
  await expect(rows.first()).toContainText(/খোলা/);
  await expect(rows.first()).toContainText(/৫ ডিসেম্বর/);
});
