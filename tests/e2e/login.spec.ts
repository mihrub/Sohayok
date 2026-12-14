import { expect, test } from "@playwright/test";
import { english, requestCode, typeCode } from "./helpers";

// Signing up with a number the API has never seen. Demo mode puts its code on screen too (only
// an admin's code goes by SMS alone; auth.setup.ts covers that). These tests spend 2 of the 10
// codes the API allows one address in 10 minutes (auth.setup.ts spends 5, verify.spec.ts 1).

test.beforeEach(async ({ page }) => {
  await english(page);
});

test("a new number: a wrong code is refused, then role, consent and the worker join page", async ({ page }) => {
  await requestCode(page, "01722000041");
  // Demo mode shows any non-admin's code on screen and fills it in, as an SMS would.
  await expect(page.getByText("Demo code filled in")).toBeVisible();
  const boxes = page.getByRole("group", { name: "One-time password" }).getByRole("textbox");
  const code = (await boxes.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value))).join("");
  expect(code).toMatch(/^\d{6}$/);

  // Backspace in the first box clears the code; a wrong one is refused and cleared.
  await boxes.first().click();
  await page.keyboard.press("Backspace");
  const verify = page.getByRole("button", { name: "Verify", exact: true });
  await expect(verify).toBeDisabled();
  await typeCode(page, "One-time password", code === "000000" ? "111111" : "000000");
  await verify.click();
  await expect(page.getByRole("alert").filter({ hasText: "That code is wrong or has expired." })).toBeVisible();

  await typeCode(page, "One-time password", code);
  await verify.click();
  await expect(page.getByRole("heading", { level: 1, name: "Who is using Shohayok?" })).toBeVisible();
  const cont = page.getByRole("button", { name: "Continue", exact: true });
  await expect(cont).toBeDisabled();
  await page.getByRole("radio", { name: /Worker/ }).check();
  await cont.click();

  await expect(page.getByRole("heading", { level: 1, name: "Before you start" })).toBeVisible();
  // A worker is told about the NID check; the chosen language is saved with the consent.
  await expect(page.getByText("Your NID (workers only)")).toBeVisible();
  await expect(page.getByText("Language saved: English")).toBeVisible();
  await page.getByRole("button", { name: "I agree" }).click();
  // A worker with no profile yet goes to the join form.
  await expect(page).toHaveURL(/\/partner\/join\/?$/);
});

test("an invalid phone shows an error and stays on the phone step", async ({ page }) => {
  await page.goto("/login");
  const input = page.getByLabel("Phone number");
  await input.fill("123");
  await page.getByRole("button", { name: "Send OTP" }).click();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Enter 11 digits starting with 01, for example 01711000000.")).toBeVisible();
  await expect(page.getByRole("group", { name: "One-time password" })).toHaveCount(0);
});

test("?role= preselects the role, a half-done sign-up resumes at consent, and Not now signs out", async ({ page }) => {
  await page.goto("/login?role=household");
  // Spaces and dashes in the number are fine.
  await page.getByLabel("Phone number").fill("01722 000-052");
  await page.getByRole("button", { name: "Send OTP" }).click();
  await expect(page.getByText("We sent a 6-digit code to")).toContainText("01722000052");
  const verify = page.getByRole("button", { name: "Verify", exact: true });
  await expect(verify).toBeEnabled();
  await verify.click();

  await expect(page.getByRole("radio", { name: /Household/ })).toBeChecked();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Before you start" })).toBeVisible();
  // Households never share an NID.
  await expect(page.getByText("Your NID (workers only)")).toHaveCount(0);

  // The server remembers where this person stopped.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Before you start" })).toBeVisible();

  // The household pages stay closed until consent is given.
  await page.goto("/app");
  await expect(page).toHaveURL(/\/login\?next=%2Fapp/);
  await expect(page.getByRole("heading", { level: 1, name: "Before you start" })).toBeVisible();

  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page).toHaveURL(/localhost:3100\/?$/);
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Your phone number" })).toBeVisible();
});

test("a signed-out visitor to a household page is sent to log in, and the console does not exist", async ({ page }) => {
  await page.goto("/app/attendance");
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Fattendance/);
  await expect(page.getByRole("heading", { level: 1, name: "Your phone number" })).toBeVisible();

  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
});
