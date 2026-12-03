import { test, expect, type Page } from "@playwright/test";

test("join: Fill all by voice fills the form and Continue leads to verification", async ({ page }) => {
  await page.goto("/partner/join");
  const name = page.getByRole("textbox", { name: "নাম", exact: true });
  await expect(name).toHaveValue("");

  await page.getByRole("button", { name: /সব ভয়েসে পূরণ করুন|Fill all by voice/ }).click();
  await expect(page.getByText("শুনছি…").first()).toBeVisible();
  await expect(name).toHaveValue("রেহানা আক্তার");
  await expect(page.getByRole("textbox", { name: "বয়স", exact: true })).toHaveValue("২৯");
  await expect(page.getByRole("radio", { name: /মোহাম্মদপুর/ })).toBeChecked();

  await page.getByRole("link", { name: /যাচাইয়ে এগিয়ে যান|Continue to verification/ }).click();
  await expect(page).toHaveURL(/\/partner\/verify\/?$/);
});

test("join: one field's mic listens for a moment, then fills that field only", async ({ page }) => {
  await page.goto("/partner/join");
  await page.getByRole("button", { name: "বলুন: বয়স" }).click();
  await expect(page.getByText("শুনছি…").first()).toBeVisible();
  await expect(page.getByRole("textbox", { name: "বয়স", exact: true })).toHaveValue("২৯");
  await expect(page.getByRole("textbox", { name: "নাম", exact: true })).toHaveValue("");
});

test("join: phone-call and assisted-centre options are offered", async ({ page }) => {
  await page.goto("/partner/join");
  await expect(page.getByText("১৬XXX").first()).toBeVisible();
  await expect(page.getByText(/পার্টনার এনজিও কেন্দ্র, মোহাম্মদপুর/)).toBeVisible();
});

async function next(page: Page) {
  const primary = page.getByTestId("verify-primary");
  await expect(primary).toBeEnabled({ timeout: 8000 });
  await primary.click();
}

async function expectStep(page: Page, n: string) {
  await expect(page.getByTestId("verify-step-count")).toHaveText(new RegExp(`ধাপ ${n}/১০`));
}

test("verify: clicking through every step earns Silver, a gate pass and the police form", async ({ page }) => {
  await page.goto("/partner/verify");
  await expectStep(page, "১");

  await next(page); // take the NID photo
  await next(page); // continue
  await expectStep(page, "২");
  await next(page); // take the selfie, blink twice
  await expect(page.getByText(/পলক ২\/২/)).toBeVisible();
  await next(page);
  await expectStep(page, "৩");
  await next(page); // emergency contact by voice
  await next(page);
  await expectStep(page, "৪");
  await expect(page.getByText("রেহানা আক্তার").first()).toBeVisible();
  await next(page); // OCR read
  await expectStep(page, "৫");
  await expect(page.getByText("০.৯৪").first()).toBeVisible();
  await next(page); // face match
  await expectStep(page, "৬");
  await expect(page.getByText("১৮+").first()).toBeVisible();
  await expect(page.getByText(/এআই চিহ্নিত করে, সিদ্ধান্ত নেন মানুষ/).first()).toBeVisible();
  await next(page); // tamper, NID database, age, duplicate
  await expectStep(page, "৭");
  await next(page); // add the local reference
  await next(page);
  await expectStep(page, "৮");
  await expect(page.getByText("সিলভার").first()).toBeVisible();
  await expect(page.getByTestId("trust-plate")).toBeVisible();
  await next(page);
  await expectStep(page, "৯");
  await expect(page.getByTestId("gate-pass")).toBeVisible();
  await expect(page.getByText(/ভবনের গেটে স্ক্যান করুন/)).toBeVisible();
  await next(page);
  await expectStep(page, "১০");
  await expect(page.getByRole("heading", { name: /পুলিশ নিবন্ধন ফরম/ }).first()).toBeVisible();
  await expect(page.getByText(/সরকারি জমা নয়/).first()).toBeVisible();
});

test("verify: Back returns to the previous step and keeps its result", async ({ page }) => {
  await page.goto("/partner/verify");
  for (let i = 0; i < 2; i++) await next(page);
  await expectStep(page, "২");
  await page.getByRole("button", { name: /পেছনে|Back/ }).click();
  await expectStep(page, "১");
  await expect(page.getByTestId("verify-primary")).toHaveText(/এগিয়ে যান|Continue/);
});
