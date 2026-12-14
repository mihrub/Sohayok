import { expect, test } from "@playwright/test";
import { apiAs, english, state } from "./helpers";

// The ops console, as an admin who passed the SMS code and the authenticator (auth.setup.ts).
// It acts only on seeded items that are not Rehana's, so the worker tests keep theirs.
test.use({ storageState: state("admin") });
test.beforeEach(async ({ page }) => {
  await english(page);
});

test("overview: live numbers, and a person handles SOS, complaints, money, reviews and call-backs", async ({ page }) => {
  // A visitor asks the public site for a call back.
  const guest = await apiAs(null);
  expect((await guest.post("/api/callbacks", { data: { phone: "01711000321", preferredTime: "evening" } })).status()).toBe(202);

  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Operations overview" })).toBeVisible();
  await expect(page.getByText("AI flags, a person decides").first()).toBeVisible();

  // The seed leaves one SOS open.
  const handle = page.getByRole("button", { name: "Mark handled" });
  const openSos = await handle.count();
  expect(openSos).toBeGreaterThan(0);
  await handle.first().click();
  await expect(handle).toHaveCount(openSos - 1);

  // A complaint: start work on it, then resolve it.
  const start = page.getByRole("button", { name: "Start work" });
  const waiting = await start.count();
  expect(waiting).toBeGreaterThan(0);
  await start.first().click();
  await expect(start).toHaveCount(waiting - 1);
  const resolve = page.getByRole("button", { name: "Mark resolved" });
  const inProgress = await resolve.count();
  await resolve.first().click();
  await expect(resolve).toHaveCount(inProgress - 1);

  // The call-back: the number is a tap-to-call link; once called it leaves the list.
  const callback = page.getByTestId("callback-request").filter({ hasText: "01711000321" });
  await expect(callback.getByRole("link", { name: "01711000321" })).toHaveAttribute("href", "tel:01711000321");
  await expect(callback).toContainText("Evening, 5 to 8 PM");
  await callback.getByRole("button", { name: "Called" }).click();
  await expect(page.getByText("01711000321: marked as called")).toBeVisible();
  await expect(callback).toHaveCount(0);

  // Money: approving pays it out at once.
  const requests = page.getByTestId("finance-request");
  const pending = await requests.count();
  expect(pending).toBeGreaterThan(0);
  await requests.first().getByRole("button", { name: "Approve and pay" }).click();
  await expect(page.getByText(/: paid$/)).toBeVisible();
  await expect(requests).toHaveCount(pending - 1);

  // A burst of low reviews from one household the AI held back (not Rehana's): a person removes one.
  const burst = page.getByTestId("flagged-review-row").filter({ hasText: "Not good." });
  const held = await burst.count();
  expect(held).toBeGreaterThan(0);
  await burst.first().getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Review removed")).toBeVisible();
  await expect(burst).toHaveCount(held - 1);

  // The numbers survive a reload: they come from the database.
  await page.reload();
  await expect(page.getByRole("button", { name: "Mark handled" })).toHaveCount(openSos - 1);
  await expect(page.getByTestId("callback-request").filter({ hasText: "01711000321" })).toHaveCount(0);
});

test("verification: a person decides, and must say why to send someone back", async ({ page }) => {
  await page.goto("/admin/verification");
  await expect(page.getByRole("heading", { level: 1, name: "Verification queue" })).toBeVisible();
  await page.getByRole("tab", { name: /Needs review/ }).click();

  // Seeded today with a low OCR reading, so the AI asks a person.
  const name = "Ayesha Siddika";
  await page.getByTestId("queue-row").filter({ hasText: name }).getByRole("button").first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("heading", { name })).toBeVisible();
  await expect(drawer.getByText("Why the AI flagged this")).toBeVisible();

  // No reason, no decision.
  await drawer.getByRole("button", { name: "Send back for a new document" }).click();
  await expect(drawer.getByText("Write a reason of at least 5 characters.")).toBeVisible();
  await drawer.getByLabel("Reason, for the worker and the record").fill("The NID photo is blurred. Please send a sharper one.");
  await drawer.getByRole("button", { name: "Send back for a new document" }).click();
  await expect(page.getByText(`Asked ${name} for a new document`)).toBeVisible();

  await page.reload();
  await page.getByRole("tab", { name: /^All/ }).click();
  await page.getByTestId("queue-row").filter({ hasText: name }).getByRole("button").first().click();
  await expect(page.getByRole("dialog").getByText("Decided: Sent back for a new document")).toBeVisible();
});

test("verification: an under-18 case cannot be approved", async ({ page }) => {
  await page.goto("/admin/verification");
  await page.getByRole("tab", { name: /Blocked/ }).click();
  // Seeded today with a 2010 date of birth. (Earlier under-age cases here were already refused by a person.)
  await page.getByTestId("queue-row").filter({ hasText: "Mim Akter" }).getByRole("button").first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText(/cannot be approved for work/)).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Send back for a new document" })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
});

test("hotline log lists today's calls from the database", async ({ page }) => {
  await page.goto("/admin/hotline");
  await expect(page.getByRole("heading", { level: 1, name: "Hotline call log" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Hotline calls" }).or(page.getByText("No calls yet today."))).toBeVisible();
});
