import { test, expect, type Page } from "@playwright/test";

const log = (page: Page) => page.getByRole("log");
const lines = (page: Page) => page.locator("[data-line]");

async function startIncoming(page: Page) {
  await page.getByRole("button", { name: /ফোনে কল আসুক/ }).click();
  await page.getByRole("button", { name: /^উত্তর দিন$/ }).click();
}

test("confirm call: press 1 on the keyboard, answer the welfare questions, shift verified at 11:32", async ({ page }) => {
  await page.goto("/partner/hotline");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("১৬XXX").first()).toBeVisible();
  await page.getByRole("radio", { name: /কাজ শেষ/ }).check();
  await startIncoming(page);

  await expect(log(page)).toContainText("আজকের কাজ শেষ হয়ে থাকলে ১ চাপুন");
  await page.keyboard.press("1");
  await expect(log(page)).toContainText("লগ করা হয়েছে");

  await expect(log(page)).toContainText("পুরো টাকা পেয়েছেন");
  await page.keyboard.press("1");
  await expect(log(page)).toContainText("নিরাপদ মনে হয়েছে");
  await page.keyboard.press("1");

  const outcome = page.getByRole("region", { name: /হটলাইনে শিফট যাচাই হয়েছে/ });
  await expect(outcome).toBeVisible({ timeout: 6000 });
  await expect(outcome).toContainText("১১:৩২");
  await expect(outcome.locator('a[href="/app/attendance"]')).toBeVisible();
});

test("problem call: press 2, speak after the beep, AI flags and Shirin takes over", async ({ page }) => {
  await page.goto("/partner/hotline");
  await page.getByRole("radio", { name: /সমস্যা/ }).check();
  await startIncoming(page);

  await expect(log(page)).toContainText("কোনো সমস্যা থাকলে ২ চাপুন");
  await page.getByRole("button", { name: /বোতাম ২/ }).click();
  await expect(log(page)).toContainText("২ চাপলেন");
  await page.getByRole("button", { name: /বিপের পর কথা বলুন/ }).click();

  await expect(log(page)).toContainText("আজ দুই ঘণ্টা বেশি কাজ করেছি", { timeout: 4000 });
  const analysis = page.getByRole("group", { name: /এআই বিশ্লেষণ/ });
  await expect(analysis).toBeVisible({ timeout: 4000 });
  await expect(analysis).toContainText("এআই চিহ্নিত করে, সিদ্ধান্ত নেন মানুষ");

  const agent = page.getByRole("region", { name: /শিরিন/ });
  await expect(agent).toBeVisible({ timeout: 8000 });
  await expect(agent).toContainText("শিরিন");
  const kase = page.getByRole("region", { name: /C-১০৪২/ });
  await expect(kase).toBeVisible({ timeout: 8000 });
  await expect(kase.locator('a[href="/support?case=C-1042"]')).toBeVisible();
});

test("restart mid-call clears the transcript and no stray lines arrive later", async ({ page }) => {
  await page.goto("/partner/hotline");
  await page.getByRole("radio", { name: /কাজ শেষ/ }).check();
  await startIncoming(page);
  await expect(lines(page).first()).toBeVisible();
  await page.keyboard.press("1");
  await expect(log(page)).toContainText("লগ করা হয়েছে");

  await page.getByRole("button", { name: /আবার শুরু করুন/ }).click();
  await expect(lines(page)).toHaveCount(0);
  await page.waitForTimeout(1500);
  await expect(lines(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /ফোনে কল আসুক/ })).toBeVisible();
});

test("SOS call: dial the hotline and press 9 for the emergency flow", async ({ page }) => {
  await page.goto("/partner/hotline");
  await page.getByRole("radio", { name: /এসওএস/ }).check();
  await page.getByRole("button", { name: /১৬XXX-এ কল করুন/ }).click();
  await expect(log(page)).toContainText("৯ চাপুন", { timeout: 4000 });
  await page.keyboard.press("9");
  await expect(log(page)).toContainText("৯ চাপলেন");
  await expect(page.getByText(/এসওএস পাঠানো হয়েছে/).first()).toBeVisible({ timeout: 4000 });
  await expect(page.getByRole("region", { name: /শিরিন/ })).toBeVisible({ timeout: 6000 });
});

test("missed-call check-in is confirmed at 07:58", async ({ page }) => {
  await page.goto("/partner/hotline");
  await page.getByRole("radio", { name: /চেক ইন/ }).check();
  await page.getByRole("button", { name: /মিসড কল দিন/ }).click();
  await expect(page.getByRole("region", { name: /চেক ইন নিশ্চিত/ })).toContainText("৭:৫৮", { timeout: 6000 });
});

test("digits typed into a text field elsewhere never press the keypad", async ({ page }) => {
  await page.goto("/partner/hotline");
  await page.getByRole("radio", { name: /কাজ শেষ/ }).check();
  await startIncoming(page);
  await expect(log(page)).toContainText("আজকের কাজ শেষ হয়ে থাকলে ১ চাপুন");

  await page.evaluate(() => {
    const input = document.createElement("input");
    input.type = "text";
    input.id = "elsewhere";
    input.setAttribute("aria-label", "elsewhere");
    document.querySelector("main")!.prepend(input);
  });
  await page.locator("#elsewhere").focus();
  await page.keyboard.type("1121");
  await expect(page.locator("#elsewhere")).toHaveValue("1121");
  await page.waitForTimeout(800);
  await expect(log(page)).not.toContainText("১ চাপলেন");
  await expect(log(page)).not.toContainText("লগ করা হয়েছে");

  await page.locator("#elsewhere").blur();
  await page.keyboard.press("1");
  await expect(log(page)).toContainText("লগ করা হয়েছে");
});
