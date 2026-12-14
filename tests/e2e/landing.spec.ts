import { test, expect } from "@playwright/test";

test("hero shows the pitch and the two doors", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "আমার সাহায্য দরকার" })).toHaveAttribute(
    "href",
    "/login?role=household",
  );
  await expect(page.getByRole("link", { name: "আমি কাজ করতে চাই" })).toHaveAttribute("href", "/partner/join");
});

test("calculator shows the demo defaults and reacts to baby care", async ({ page }) => {
  await page.goto("/pricing");
  const salary = page.getByTestId("calc-salary");
  await expect(salary).toContainText("৳৭,৫০০");
  await expect(salary).toContainText("৳৯,২০০");
  await expect(page.getByTestId("calc-mid")).toContainText("৳৮,৩০০");
  await expect(page.getByTestId("calc-subscription")).toContainText("৳১,৮০০");

  await page.getByRole("checkbox", { name: /শিশুর যত্ন/ }).check();
  await expect(page.getByTestId("calc-mid")).toContainText("১০,৪০০");
  await expect(page.getByRole("link", { name: /এই হিসাবে বুক করুন/ })).toHaveAttribute(
    "href",
    "/app/book?area=dhanmondi&flat=2bhk&tasks=sweep-mop,dishes,baby-care&hours=4&service=part-time",
  );
});

test("call me back: a bad number is refused, a good one (typed in Bangla digits) reaches the API", async ({ page }) => {
  await page.goto("/how-it-works");
  const form = page.getByTestId("callback-form");
  await form.getByLabel(/মোবাইল নম্বর/).fill("১২৩");
  await form.getByRole("button", { name: /কল ব্যাক চাই/ }).click();
  await expect(form.getByRole("alert")).toBeVisible();

  await form.getByLabel(/মোবাইল নম্বর/).fill("০১৭১১০০০৪৪৪");
  const sent = page.waitForResponse((r) => r.url().endsWith("/api/callbacks") && r.request().method() === "POST");
  await form.getByRole("button", { name: /কল ব্যাক চাই/ }).click();
  expect((await sent).status()).toBe(202);
  // The confirmation repeats the number, in Bangla digits; a person sees it in the ops console.
  await expect(page.getByRole("status").filter({ hasText: "০১৭১১০০০৪৪৪" })).toBeVisible();
  await expect(form).toHaveCount(0);
});

test("EN toggle makes the hero English", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "EN", exact: true }).first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/household work/i);
  await expect(page.getByRole("link", { name: "I need help" })).toBeVisible();
  await expect(page.getByRole("link", { name: "I want to work" })).toBeVisible();

  await page.goto("/pricing");
  await expect(page.getByTestId("calc-mid")).toContainText("Tk 8,300");
});
