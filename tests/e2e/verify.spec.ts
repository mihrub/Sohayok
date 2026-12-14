import { expect, test, type Page } from "@playwright/test";
import { english, signIn } from "./helpers";

// A new worker joins and gets verified from start to end, as a person would: sign up with a
// number the API has never seen, fill the join form by (simulated) voice, then the ten
// verification steps with the demo's sample photos. The perception models are simulated
// stand-ins; the rules that decide on their output are the real ones. Spends 1 sign-in code.

const PHONE = "01722000063";
// Each run is a fresh database, but a unique NID keeps the duplicate check out of the story.
const NID = `19950${String(Date.now()).slice(-5)}`;

async function primary(page: Page, label: string | RegExp) {
  const button = page.getByTestId("verify-primary");
  await expect(button).toHaveText(label);
  await expect(button).toBeEnabled();
  await button.click();
}

async function expectStep(page: Page, n: number) {
  await expect(page.getByTestId("verify-step-count")).toContainText(`Step ${n}/10`);
}

test("a new worker signs up, joins by voice, and is verified to a gate pass and the police form", async ({ page }) => {
  test.setTimeout(120_000);
  await english(page);

  // Sign up (demo mode fills the code in), then the worker role and consent.
  await signIn(page, PHONE);
  await page.getByRole("radio", { name: /Worker/ }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "I agree" }).click();
  await expect(page).toHaveURL(/\/partner\/join\/?$/);

  // Join: other ways to register are offered; the voice fills every answer.
  await expect(page.getByRole("heading", { level: 1, name: "Join as a worker" })).toBeVisible();
  await expect(page.getByText("16XXX").first()).toBeVisible();
  await expect(page.getByText("Partner NGO point, Mohammadpur")).toBeVisible();
  const name = page.getByRole("textbox", { name: "Name", exact: true });
  await expect(name).toHaveValue("");
  await page.getByRole("button", { name: "Fill all by voice" }).click();
  await expect(name).toHaveValue("Rehana Akter");
  await expect(page.getByRole("textbox", { name: "Age", exact: true })).toHaveValue("29");
  await expect(page.getByRole("radio", { name: /Mohammadpur/ })).toBeChecked();
  // The voice paints the answers one by one; the wage is the last.
  await expect(page.getByRole("textbox", { name: "Expected wage" })).toHaveValue("8,300");
  // The radio is visually hidden inside its label: tap the label, as a person does.
  await page.getByText("A woman", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "A woman" })).toBeChecked();
  await page.getByRole("button", { name: "Continue to verification" }).click();
  await expect(page).toHaveURL(/\/partner\/verify\/?$/);

  // 1-2: the card and the selfie (sample photos stand in for the camera).
  await expectStep(page, 1);
  await page.getByRole("button", { name: "Use a sample photo (demo)" }).click();
  await primary(page, "Continue");
  await expectStep(page, 2);
  await page.getByRole("button", { name: "Use a sample photo (demo)" }).click();
  await primary(page, "Continue");

  // 3: the emergency contact, by voice, saved to her profile.
  await expectStep(page, 3);
  await primary(page, "Say it all by voice");
  await primary(page, "Continue");
  await expect(page.getByText("Emergency contact saved")).toBeVisible();

  // 4: the card details, sent with both photos.
  await expectStep(page, 4);
  await page.getByLabel("Name on the card").fill("Rehana Akter");
  await page.getByLabel("NID number").fill(NID);
  await page.getByLabel("Date of birth").fill("1995-06-12");
  await page.getByLabel("Father’s name").fill("Abdul Jabbar");
  await primary(page, "Send for checking");

  // 5-6: face match and the safety checks pass, so the profile is approved without a wait.
  await expectStep(page, 5);
  await primary(page, "Continue");
  await expectStep(page, 6);
  await expect(page.getByText("Age 18 or over")).toBeVisible();
  await expect(page.getByText("Human in the loop")).toBeVisible();
  await primary(page, "Continue");

  // 7: a local reference raises the badge.
  await expectStep(page, 7);
  await page.getByLabel("Their name").fill("Shahana Parvin");
  await page.getByLabel("Their phone number").fill("01722000071");
  await page.getByLabel("Who they are to you").fill("Neighbour");
  await primary(page, "Add reference");
  await primary(page, "Continue");

  // 8-10: the badge, the gate pass from the API, and the police form.
  await expectStep(page, 8);
  await expect(page.getByTestId("trust-plate")).toBeVisible();
  await expect(page.getByText(/Silver/).first()).toBeVisible();
  await primary(page, "Get my gate pass");
  await expectStep(page, 9);
  await expect(page.getByRole("heading", { name: "Your gate pass" })).toBeVisible();
  await primary(page, "See the police form");
  await expectStep(page, 10);
  await expect(page.getByRole("heading", { name: "Police registration form" }).first()).toBeVisible();
  await expect(page.getByTestId("verify-primary")).toBeEnabled();

  // Verified: her home now shows the ID check as done.
  await page.goto("/partner");
  await expect(page.getByTestId("worker-basic-info")).toContainText("Verified");
});

test("verify: a signed-out visitor is sent to log in first", async ({ page }) => {
  await english(page);
  await page.goto("/partner/verify");
  await expect(page).toHaveURL(/\/login\?next=%2Fpartner%2Fverify/);
});
