import { test, expect } from "@playwright/test";

test("score: the plate reaches 86 at Tier 2 Trusted Pro, with the next step to Tier 3", async ({ page }) => {
  await page.goto("/partner/score");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("trust-plate")).toHaveAttribute("aria-label", /৮৬/, { timeout: 4000 });
  await expect(page.getByText("৮৬").first()).toBeVisible();
  await expect(page.getByText(/টিয়ার ২/).first()).toBeVisible();
  await expect(page.getByText(/বিশ্বস্ত প্রো/).first()).toBeVisible();
  await expect(page.getByText(/\+৫ এই মাসে/)).toBeVisible();
  await expect(page.getByText(/বয়স্কের সেবা কোর্সটি শেষ করলে টিয়ার ৩/)).toBeVisible();
  await expect(page.getByText(/লক্ষ্য, নিশ্চয়তা নয়/).first()).toBeVisible();
  await expect(page.locator('main a[href="/partner/benefits"]').first()).toBeVisible();
});

test("score: reduced motion shows 86 without the roll", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/partner/score");
  await expect(page.getByTestId("trust-plate")).toHaveAttribute("aria-label", /৮৬/);
  for (const el of await page.locator("[data-reveal]").all()) {
    await expect(el).toHaveCSS("opacity", "1");
  }
});

test("score: appeal the AI-flagged review and see the confirmation", async ({ page }) => {
  await page.goto("/partner/score");
  const flagged = page.getByTestId("flagged-review");
  await expect(flagged).toContainText("এআই একটি সম্ভাব্য অন্যায্য রিভিউ চিহ্নিত করেছে; একজন মানুষ যাচাই করবেন");
  await flagged.getByRole("button", { name: /আপিল করুন/ }).click();

  const sheet = page.getByRole("dialog");
  const send = sheet.getByRole("button", { name: /আপিল পাঠান/ });
  await expect(send).toBeDisabled();
  await sheet.getByRole("radio", { name: /সেদিন আমি সময়মতো ছিলাম/ }).check();
  await send.click();
  await expect(sheet.getByText(/আপিল পাঠানো হয়েছে/).first()).toBeVisible({ timeout: 4000 });
  await sheet.getByRole("button", { name: /ঠিক আছে/ }).click();
  await expect(flagged.getByRole("status")).toContainText(/আপিল পাঠানো হয়েছে/);
});

test("training: the Elder Care quiz earns a certificate and ticks the Tier 3 course", async ({ page }) => {
  await page.goto("/partner/score");
  await expect(page.getByTestId("lesson")).toHaveCount(5);
  const elder = page.getByTestId("lesson").filter({ hasText: /বয়স্কের সেবা/ });
  await elder.getByRole("button", { name: /কুইজ শুরু করুন/ }).click();

  const sheet = page.getByRole("dialog");
  for (let i = 0; i < 3; i++) {
    await sheet.locator("[data-answer][data-right]").click();
    await expect(sheet.getByText(/ঠিক উত্তর/)).toBeVisible();
    await sheet.getByRole("button", { name: /পরের প্রশ্ন|ফল দেখুন/ }).click();
  }
  await expect(sheet.getByText(/৩টির মধ্যে ৩টি ঠিক/)).toBeVisible();
  await expect(sheet.getByText(/সনদ পেয়েছেন/)).toBeVisible();
  await sheet.getByRole("button", { name: /ঠিক আছে/ }).click();
  await expect(elder).toContainText(/সম্পন্ন/);
});

test("wallet: balance, payouts, voice receipt fallback and an advance request status", async ({ page }) => {
  await page.addInitScript(() => {
    // @ts-expect-error simulating a browser without the Web Speech API
    delete window.speechSynthesis;
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/partner/wallet");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("৳৮,৩০০").first()).toBeVisible();
  for (const mark of ["bKash", "Nagad", "DBBL"]) await expect(page.getByText(mark, { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/লাইসেন্সপ্রাপ্ত অংশীদারের মাধ্যমে বেতন দেওয়া হয়/)).toBeVisible();
  await expect(page.getByText(/ট্রাস্ট স্কোর বাড়লে সীমাও বাড়ে/)).toBeVisible();
  await expect(page.getByText(/৳১০,০০০/).first()).toBeVisible();

  await page.getByRole("button", { name: /শুনুন/ }).first().click();
  await expect(page.getByText(/কোনো টাকা কাটা হয়নি/).first()).toBeVisible();

  await page.getByRole("button", { name: /বেতন অগ্রিম চান/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("৳৩,০০০").first()).toBeVisible();
  await sheet.getByRole("button", { name: /বাড়ান/ }).click();
  await sheet.getByRole("button", { name: /অনুরোধ পাঠান/ }).click();
  await expect(sheet.getByRole("status")).toContainText(/অনুমোদনের জন্য পাঠানো হয়েছে/, { timeout: 4000 });
  await sheet.getByRole("button", { name: /ঠিক আছে/ }).click();
  await expect(page.getByTestId("advance-status")).toContainText(/অনুমোদনের জন্য পাঠানো হয়েছে/);
  expect(errors).toEqual([]);
});

test("benefits: seven cards with status chips, health insurance first, links to wallet and score", async ({ page }) => {
  await page.goto("/partner/benefits");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const cards = page.getByTestId("benefit-card");
  await expect(cards).toHaveCount(7);
  await expect(cards.first()).toContainText("স্বাস্থ্য বীমা");
  await expect(cards.filter({ hasText: "স্বাস্থ্য বীমা" })).toContainText("চালু");
  await expect(page.getByText(/লক্ষ্য, নিশ্চয়তা নয়/).first()).toBeVisible();
  await expect(page.locator('main a[href="/partner/wallet"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/partner/score"]').first()).toBeVisible();
});

test("worker home links to the benefits page", async ({ page }) => {
  await page.goto("/partner");
  await page.locator('main a[href="/partner/benefits"]').click();
  await expect(page).toHaveURL(/\/partner\/benefits/);
  await expect(page.getByTestId("benefit-card")).toHaveCount(7);
});
