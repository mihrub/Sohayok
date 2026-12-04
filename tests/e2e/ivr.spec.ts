import { test, expect } from "@playwright/test";

test("partner hotline: renders minimal check-in card without scenario tabs or transcript", async ({ page }) => {
  await page.goto("/partner/hotline");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("১৬XXX").first()).toBeVisible();
  await expect(page.getByText("ডেমো হটলাইন").first()).toBeVisible();
  await expect(page.getByText("চেক ইন নিশ্চিত").first()).toBeVisible();
  await expect(page.getByText("সমস্যা আছে").first()).toBeVisible();
  await expect(page.getByText("বিপদ, সাহায্য পাঠান").first()).toBeVisible();
  await expect(page.getByText(/লোকেশন দেখা হয় শুধু এখন, আপনার সম্মতিতে/)).toBeVisible();

  await expect(page.locator('input[name="ivr-scenario"]')).toHaveCount(0);
  await expect(page.getByRole("radio", { name: /কাজ শেষের কল|সমস্যা জানানো|মিসড কলে চেক ইন|এসওএস/ })).toHaveCount(0);
  await expect(page.getByRole("log")).toHaveCount(0);
});

test("partner hotline: check-in and check-out verification flow, reset and EN translation", async ({ page }) => {
  await page.goto("/partner/hotline");

  await page.getByRole("button", { name: /হটলাইনে চেক ইন করুন/ }).click();
  await expect(page.getByText(/হটলাইনে চেক ইন যাচাই হয়েছে/).first()).toBeVisible({ timeout: 4000 });

  await expect(page.getByRole("button", { name: /হটলাইনে চেক আউট করুন/ })).toBeVisible({ timeout: 4000 });
  await expect(page.getByText("কাজ শেষ").first()).toBeVisible();
  await expect(page.getByText("সমস্যা আছে").first()).toBeVisible();
  await expect(page.getByText("বিপদ, সাহায্য পাঠান").first()).toBeVisible();

  await page.getByRole("button", { name: /হটলাইনে চেক আউট করুন/ }).click();
  await expect(page.getByText(/হটলাইনে চেক আউট যাচাই হয়েছে/).first()).toBeVisible({ timeout: 4000 });

  await expect(page.locator('main a[href="/partner"]')).toBeVisible({ timeout: 4000 });
  await page.getByRole("button", { name: /আবার কল করুন/ }).click();
  await expect(page.getByRole("button", { name: /হটলাইনে চেক ইন করুন/ })).toBeVisible();

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const mainText = await page.locator("main").innerText();
  expect(mainText).not.toMatch(/[\u0980-\u09FF]/);
});
