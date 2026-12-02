import { test, expect } from "@playwright/test";

const routes = [
  "/",
  "/app",
  "/app/request",
  "/app/matches",
  "/app/workers/w-rehana",
  "/app/book/w-rehana",
  "/app/care",
  "/app/profile",
  "/partner",
  "/partner/verify",
  "/partner/jobs",
  "/partner/earnings",
  "/admin",
  "/admin/verification",
  "/admin/ai/w-rehana",
];

for (const route of routes) {
  test(`route ${route} renders a heading`, async ({ page }) => {
    const res = await page.goto(route);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  });
}

test("unknown worker shows the not-found page", async ({ page }) => {
  await page.goto("/app/workers/nope");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /হোমে|Home/ }).first()).toBeVisible();
});

test("demo switcher opens, lists roles and golden path, closes on Escape", async ({ page }) => {
  await page.goto("/");
  const pill = page.getByRole("button", { name: /ডেমো|Demo/ });
  await expect(pill).toHaveAttribute("aria-expanded", "false");
  await pill.click();
  await expect(pill).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("link", { name: /Customer|গ্রাহক/ })).toBeVisible();
  await expect(page.locator('[data-demo-menu] ol a')).toHaveCount(8);
  await page.keyboard.press("Escape");
  await expect(pill).toHaveAttribute("aria-expanded", "false");
});
