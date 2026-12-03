import { test, expect } from "@playwright/test";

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
