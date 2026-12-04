import { test, expect, type Locator, type Page } from "@playwright/test";

async function findHelpers(page: Page) {
  await page.getByRole("button", { name: /সহায়ক খুঁজুন|Find helpers/ }).click();
  await expect(page).toHaveURL(/\/app\/matches\/?$/);
}

test("household home shows the helper, today's hotline-verified shift and quick actions", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("রেহানা আক্তার").first()).toBeVisible();
  await expect(page.getByTestId("trust-plate").first()).toBeVisible();
  await expect(page.getByText(/সকাল ১১:৩২/).first()).toBeVisible();
  await expect(page.getByText(/সকাল ৭:৫৮/).first()).toBeVisible();
  await expect(page.locator('main a[href="/app/book"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/app/attendance"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/support"]').first()).toBeVisible();
});

test("book: query params prefill the form and the fair-wage preview; bad params fall back", async ({ page }) => {
  await page.goto("/app/book?area=gulshan&flat=3bhk&tasks=cooking&hours=6&service=daily-cook");
  // 6 h x 26 days x 90 Tk x 1.15 x 1.10 = 17,760 -> 17,800
  await expect(page.getByTestId("wage-preview")).toContainText("৳১৭,৮০০");
  await expect(page.getByRole("combobox", { name: /এলাকা|Area/ })).toHaveValue("gulshan");

  await page.goto("/app/book?area=nowhere&hours=99&tasks=juggling");
  await expect(page.getByTestId("wage-preview")).toContainText("৳৮,৩০০");
  await expect(page.getByTestId("wage-preview")).toContainText("৳৭,৫০০");
});

test("book -> matches -> contract -> OTP -> worker accepts -> bKash -> contract complete", async ({ page }) => {
  await page.goto("/app/book");
  await expect(page.getByTestId("wage-preview")).toContainText("৳৮,৩০০");
  await findHelpers(page);

  const cards = page.getByTestId("match-card");
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText("রেহানা");
  await expect(page.getByTestId("fair-wage-guide")).toContainText("৳৭,৫০০");
  await expect(page.getByTestId("fair-wage-guide")).toContainText(/এআই প্রস্তাব দেয়, চূড়ান্ত মজুরি ঠিক করেন আপনারা দুজন/);

  // Why this match: contribution bars that add up to the score
  await cards.first().getByRole("button", { name: /কেন এই মিল|Why this match/ }).click();
  await expect(cards.first().getByTestId("why-bars").locator("li")).toHaveCount(6);

  await cards.first().getByRole("link", { name: /বেছে নিন|Choose/ }).click();
  await expect(page).toHaveURL(/\/app\/contract\/w-rehana\/?$/);
  await expect(page.getByText("৳৮,৩০০").first()).toBeVisible();
  await expect(page.getByText(/ডেমো শর্ত/).first()).toBeVisible();
  await expect(page.getByText(/শিগগির আসছে/).first()).toBeVisible();

  await page.getByRole("button", { name: /ওটিপি দিয়ে গ্রহণ করুন|Accept with OTP/ }).click();
  const boxes = page.locator("[data-otp] input");
  await expect(boxes).toHaveCount(6);
  await expect(boxes.last()).toHaveValue(/^[3৩]$/);
  await page.getByRole("button", { name: /চুক্তিতে সই করুন|Sign the contract/ }).click();

  await expect(page.getByText(/কর্মীর অপেক্ষায়/).first()).toBeVisible();
  await expect(page.getByText(/রেহানা গ্রহণ করেছেন \(সিমুলেটেড\)/).first()).toBeVisible({ timeout: 4000 });
  await page.getByRole("button", { name: /সাবস্ক্রিপশনে যান|Continue to subscription/ }).click();

  await expect(page.getByText("৳১,৮০০").first()).toBeVisible();
  await page.getByRole("button", { name: /কীভাবে পরিশোধ করবেন|Choose how to pay/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("SANDBOX")).toBeVisible();
  await sheet.getByRole("radio", { name: /bKash/ }).check();
  await sheet.getByRole("button", { name: /পরিশোধ করুন|Pay/ }).click();

  await expect(page.getByRole("heading", { name: "চুক্তি সম্পন্ন" })).toBeVisible({ timeout: 5000 });
  await expect(page.getByText("SH-2026-0412")).toBeVisible();
  await expect(page.locator('main a[href="/app/attendance"]')).toBeVisible();
});

test("contract: a wage below the floor shows an error and disables accept", async ({ page }) => {
  await page.goto("/app/contract/w-rehana");
  const accept = page.getByRole("button", { name: /ওটিপি দিয়ে গ্রহণ করুন|Accept with OTP/ });
  await expect(accept).toBeEnabled();
  const wage = page.getByRole("textbox", { name: /মাসিক মজুরি|Monthly wage/ });
  await wage.fill("5000");
  await expect(page.getByRole("alert").filter({ hasText: /৬,২৪০/ })).toBeVisible();
  await expect(accept).toBeDisabled();

  await page.getByRole("button", { name: /১০০ টাকা বেশি|100 taka more/ }).click();
  await expect(accept).toBeEnabled();
});

test("a cold visit to the contract renders it from the demo booking", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/app/contract/w-rehana");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("৳৮,৩০০").first()).toBeVisible();
  await expect(page.getByText("রেহানা আক্তার").first()).toBeVisible();
  await context.close();
});

test("matches: a padded shortlist marks the partial match and explains it", async ({ page }) => {
  await page.goto("/app/book?service=japa");
  await findHelpers(page);
  const cards = page.getByTestId("match-card");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(2)).toContainText("আংশিক মিল");
});

test("worker profile reads as a CV with the worker's chosen details and reviews", async ({ page }) => {
  await page.goto("/app/workers/w-rehana");
  await expect(page.getByRole("heading", { level: 1, name: /রেহানা আক্তার/ })).toBeVisible();
  await expect(page.getByTestId("trust-plate")).toBeVisible();
  await expect(page.getByText(/কর্মীর পছন্দে দেখানো/).first()).toBeVisible();
  await expect(page.getByText(/স্বাস্থ্যবিধি ও পরিচ্ছন্নতা/).first()).toBeVisible();
  await expect(page.getByTestId("review")).toHaveCount(3);
  await page.getByRole("link", { name: /রেহানা.*বেছে নিন|Choose Rehana/ }).click();
  await expect(page).toHaveURL(/\/app\/contract\/w-rehana\/?$/);
});

const card = (input: Locator) => input.locator("xpath=ancestor::label[1]");

test("book: several services can be ticked, each with a tick, and their work is merged", async ({ page }) => {
  await page.goto("/app/book");
  const services = page.getByRole("group", { name: /^(সেবা|Service)$/ });
  const cook = services.getByRole("checkbox", { name: /দৈনিক রাঁধুনি|Daily cook/ });
  const partTime = services.getByRole("checkbox", { name: /খণ্ডকালীন গৃহকর্মী|Part-time domestic help/ });

  await expect(partTime).toBeChecked();
  await card(cook).click();
  await expect(partTime).toBeChecked();
  await expect(cook).toBeChecked();
  // Each ticked card draws its tick; unticked ones do not.
  await expect(card(cook).locator("svg.lucide-check")).toBeVisible();
  await expect(card(partTime).locator("svg.lucide-check")).toBeVisible();
  await expect(card(services.getByRole("checkbox", { name: /জাপা|Japa/ })).locator("svg.lucide-check")).toHaveCount(0);
  await expect(page.getByRole("group", { name: /^(কী কী কাজ|Work to do)$/ }).getByRole("checkbox", { name: /রান্না|Cooking/ })).toBeChecked();

  // Unticking every service is flagged and blocks the search.
  await card(cook).click();
  await card(partTime).click();
  await expect(partTime).not.toBeChecked();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /সহায়ক খুঁজুন|Find helpers/ })).toBeDisabled();

  await card(partTime).click();
  await card(cook).click();
  await findHelpers(page);
  await expect(page.locator("main")).toContainText(/খণ্ডকালীন গৃহকর্মী[\s\S]*দৈনিক রাঁধুনি|Part-time domestic help[\s\S]*Daily cook/);
});

test("book: a one-choice control moves its colour and tick to the new choice", async ({ page }) => {
  await page.goto("/app/book");
  const options = page.getByRole("group", { name: /^(সহায়ক|Helper)$/ }).getByRole("radio");
  const label = (i: number) => card(options.nth(i));
  const text = (i: number) => label(i).locator(":scope > span").first();

  await expect(options.nth(0)).toBeChecked();
  await expect(label(0).locator("[data-tick]")).toBeVisible();
  const chosenColour = await text(0).evaluate((s) => getComputedStyle(s).color);

  await label(1).click();
  await expect(options.nth(1)).toBeChecked();
  await expect(label(1).locator("[data-tick]")).toBeVisible();
  await expect(label(0).locator("[data-tick]")).toHaveCount(0);
  await expect(text(1)).toHaveCSS("color", chosenColour);
  await expect(text(0)).not.toHaveCSS("color", chosenColour);
});
