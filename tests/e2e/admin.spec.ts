import { test, expect } from "@playwright/test";

test("admin overview: SOS alert can be assigned, welfare fund and the human-decides banner show", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("ডেমো তথ্য").first()).toBeVisible();
  await expect(page.getByText("এআই চিহ্নিত করে, সিদ্ধান্ত নেন মানুষ").first()).toBeVisible();

  const sos = page.getByTestId("sos-item").filter({ hasText: "জাহানারা বেগম" });
  await expect(sos).toBeVisible();
  await sos.getByRole("button", { name: /আমাকে দিন/ }).click();
  await expect(sos).toContainText(/আপনাকে দেওয়া হয়েছে/);

  await expect(page.getByText(/কল্যাণ তহবিল/).first()).toBeVisible();
  await expect(page.getByTestId("call-preview")).toHaveCount(3);
  await expect(page.locator('main a[href="/admin/hotline"]').first()).toBeVisible();
});

test("verification: needs-review filter, the under-age row, and a human approval", async ({ page }) => {
  await page.goto("/admin/verification");
  await expect(page.getByText("এআই চিহ্নিত করে, সিদ্ধান্ত নেন মানুষ").first()).toBeVisible();

  const minor = page.getByTestId("queue-row").filter({ hasText: "মিম আক্তার" });
  await expect(minor).toContainText("১৬");
  await expect(minor).toContainText(/মানুষের পর্যালোচনা/);

  await page.getByRole("tab", { name: /পর্যালোচনা দরকার/ }).click();
  const rows = page.getByTestId("queue-row");
  const n = await rows.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) await expect(rows.nth(i)).toHaveAttribute("data-ai", "needs-review");

  const first = rows.first();
  await first.click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("button", { name: /বাতিল/ })).toHaveCount(1);
  await drawer.getByRole("button", { name: /অনুমোদন করুন/ }).click();
  await expect(drawer).toBeHidden();
  await expect(first.getByTestId("row-status")).toContainText(/অনুমোদিত/);
});

test("verification: the under-age case cannot be approved", async ({ page }) => {
  await page.goto("/admin/verification");
  await page.getByRole("tab", { name: /আটকানো/ }).click();
  const row = page.getByTestId("queue-row");
  await expect(row).toHaveCount(1);
  await row.getByRole("button").first().press("Enter");
  const drawer = page.getByRole("dialog");
  await expect(drawer).toContainText("স্বয়ংক্রিয়ভাবে আটকানো, মানুষের পর্যালোচনা দরকার");
  await expect(drawer.getByRole("button", { name: /অনুমোদন করুন/ })).toHaveCount(0);
});

test("hotline log: 8 calls with an expandable transcript", async ({ page }) => {
  await page.goto("/admin/hotline");
  const rows = page.getByTestId("call-row");
  await expect(rows).toHaveCount(8);
  const toggle = rows.filter({ hasText: "আব্দুল করিম" }).getByRole("button");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("টাকা এখনো পাইনি, দুই দিন হয়ে গেছে").first()).toBeVisible();
});

test("impact: SDG groups, zero commission and the subscription model, in both languages", async ({ page }) => {
  await page.goto("/impact");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/লাইভ এসডিজি প্রভাব \(ডেমো তথ্য\)/);
  await expect(page.getByTestId("sdg-group")).toHaveCount(6);
  await expect(page.getByText("এসডিজি ৮").first()).toBeVisible();
  await expect(page.getByText("০%").first()).toBeVisible();
  await expect(page.getByText(/৳১,৮০০/).first()).toBeVisible();

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Live SDG impact \(demo data\)/);
  await expect(page.getByText("SDG 8").first()).toBeVisible();
  await expect(page.getByText("0%").first()).toBeVisible();
});

test("impact: the public header fits on one row at 390", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/impact");
  const header = page.locator("header").first();
  const box = await header.boundingBox();
  expect(box!.height).toBeLessThan(70);
});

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
