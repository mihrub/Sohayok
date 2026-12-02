import { test, expect } from "@playwright/test";

const routes = [
  "/",
  "/login",
  "/app",
  "/app/book",
  "/app/matches",
  "/app/workers/w-rehana",
  "/app/contract/w-rehana",
  "/app/attendance",
  "/app/profile",
  "/partner",
  "/partner/join",
  "/partner/verify",
  "/partner/hotline",
  "/partner/score",
  "/partner/wallet",
  "/partner/benefits",
  "/support",
  "/admin",
  "/admin/verification",
  "/admin/hotline",
  "/impact",
];

const removed = [
  "/app/request",
  "/app/care",
  "/app/book/w-rehana",
  "/admin/ai/w-rehana",
  "/partner/jobs",
  "/partner/earnings",
  "/app/contract/nope",
  "/app/workers/nope",
];

for (const route of routes) {
  test(`route ${route} renders a heading`, async ({ page }) => {
    const res = await page.goto(route);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  });
}

for (const route of removed) {
  test(`removed route ${route} shows the not-found page`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/পাতাটি পাওয়া যায়নি|Page not found/);
    await expect(page.getByRole("link", { name: /হোমে|Home/ }).first()).toBeVisible();
  });
}

test("shell navigation matches the plan", async ({ page }) => {
  await page.goto("/app");
  const nav = page.getByRole("navigation", { name: /প্রধান মেনু|Main navigation/ });
  await expect(nav.locator("a")).toHaveCount(4);
  await expect(nav.locator('a[href="/app/book"]')).toBeVisible();
  await expect(nav.locator('a[href="/app/attendance"]')).toBeVisible();
  await expect(page.locator('header a[href="/support"]')).toBeVisible();

  await page.goto("/partner");
  const pnav = page.getByRole("navigation", { name: /প্রধান মেনু|Main navigation/ });
  for (const h of ["/partner/hotline", "/partner/score", "/partner/wallet"]) {
    await expect(pnav.locator(`a[href="${h}"]`)).toBeVisible();
  }

  await page.goto("/admin");
  const anav = page.getByRole("navigation", { name: /প্রধান মেনু|Main navigation/ });
  for (const h of ["/admin/verification", "/admin/hotline", "/impact"]) {
    await expect(anav.locator(`a[href="${h}"]`)).toBeVisible();
  }
  await expect(page.locator('aside a[href="/support"]')).toBeVisible();
});

test("demo switcher opens, lists roles and the six-step path, closes on Escape", async ({ page }) => {
  await page.goto("/");
  const pill = page.getByRole("button", { name: /ডেমো|Demo/ });
  await expect(pill).toHaveAttribute("aria-expanded", "false");
  await pill.click();
  await expect(pill).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('[data-demo-menu] ul a[href="/app"]')).toBeVisible();
  const steps = page.locator("[data-demo-menu] ol a");
  await expect(steps).toHaveCount(6);
  const hrefs = await steps.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(hrefs).toEqual(["/", "/partner/join", "/app/book", "/partner/hotline", "/partner/score", "/impact"]);
  await expect(page.locator('[data-demo-menu] a[href="/login"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(pill).toHaveAttribute("aria-expanded", "false");
});
