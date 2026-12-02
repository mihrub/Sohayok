import { test, expect } from "@playwright/test";

test("OTP login, role choice and consent lead to the worker join page", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/ফোন নম্বর|Phone number/).fill("01711000000");
  await page.getByRole("button", { name: /ওটিপি পাঠান|Send OTP/ }).click();

  const boxes = page.locator("[data-otp] input");
  await expect(boxes).toHaveCount(6);
  await expect(boxes.first()).toHaveValue(/^[4৪]$/);
  await expect(boxes.last()).toHaveValue(/^[3৩]$/);
  await page.getByRole("button", { name: /যাচাই করুন|Verify/ }).click();

  await page.getByRole("radio", { name: /কর্মী|Worker/ }).click();
  await page.getByRole("button", { name: /এগিয়ে যান|Continue/ }).click();

  await expect(page.getByText(/ভাষা সংরক্ষিত: বাংলা|Language saved: বাংলা/)).toBeVisible();
  await page.getByRole("button", { name: /আমি রাজি|I agree/ }).click();
  await expect(page).toHaveURL(/\/partner\/join\/?$/);
});

test("an invalid phone shows an error and stays on the phone step", async ({ page }) => {
  await page.goto("/login");
  const input = page.getByLabel(/ফোন নম্বর|Phone number/);
  await input.fill("123");
  await page.getByRole("button", { name: /ওটিপি পাঠান|Send OTP/ }).click();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("alert").filter({ hasText: /০১|01/ })).toBeVisible();
  await expect(page.locator("[data-otp]")).toHaveCount(0);
});

test("?role= preselects the role and Not now returns home", async ({ page }) => {
  await page.goto("/login?role=household");
  await page.getByLabel(/ফোন নম্বর|Phone number/).fill("01711 000-000");
  await page.getByRole("button", { name: /ওটিপি পাঠান|Send OTP/ }).click();
  await page.getByRole("button", { name: /যাচাই করুন|Verify/ }).click();
  await expect(page.getByRole("radio", { name: /গ্রাহক|Household|পরিবার/ })).toBeChecked();
  await page.getByRole("button", { name: /এগিয়ে যান|Continue/ }).click();
  await page.getByRole("button", { name: /এখন না|Not now/ }).click();
  await expect(page).toHaveURL(/localhost:3100\/?$/);
});

test("Back on the consent step returns to the role step", async ({ page }) => {
  await page.goto("/login?role=worker");
  await page.getByLabel(/ফোন নম্বর|Phone number/).fill("01711000000");
  await page.getByRole("button", { name: /ওটিপি পাঠান|Send OTP/ }).click();
  await page.getByRole("button", { name: /যাচাই করুন|Verify/ }).click();
  await page.getByRole("button", { name: /এগিয়ে যান|Continue/ }).click();
  await page.getByRole("button", { name: /পেছনে|Back/ }).click();
  await expect(page.getByRole("radio", { name: /কর্মী|Worker/ })).toBeChecked();
  await expect(page.getByRole("button", { name: /আমি রাজি|I agree/ })).toHaveCount(0);
});
