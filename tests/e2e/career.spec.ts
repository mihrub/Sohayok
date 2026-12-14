import { expect, test } from "@playwright/test";
import { apiAs, english, json, state } from "./helpers";

// Rehana's career pages, from her records: the score the API computes, the training she has
// done, her wallet and her benefits. What the pages show is checked against the API's own answer.
test.use({ storageState: state("rehana") });
test.beforeEach(async ({ page }) => {
  await english(page);
});

test("score: the plate shows the Trust Score the API computes, with the tier ladder and the target note", async ({ page }) => {
  const api = await apiAs("rehana");
  const me = await json<{ trustScore: number }>(await api.get("/api/worker/me"));
  await api.dispose();

  await page.goto("/partner/score");
  await expect(page.getByRole("heading", { level: 1, name: /^Rehana.s Trust Score$/ })).toBeVisible();
  await expect(page.getByTestId("trust-plate")).toBeVisible();
  await expect(page.locator("main")).toContainText(String(me.trustScore));
  await expect(page.getByRole("heading", { name: "Your career path" })).toBeVisible();
  await expect(page.getByText("Target, not a guarantee").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "How your score is made" })).toBeVisible();
});

test("score: reduced motion shows every section at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/partner/score");
  for (const el of await page.locator("[data-reveal]").all()) await expect(el).toHaveCSS("opacity", "1");
});

test("score: the review the AI held back is with a person, and her appeal is already in", async ({ page }) => {
  await page.goto("/partner/score");
  const flagged = page.getByTestId("flagged-review");
  await expect(flagged).toContainText("AI flagged a possible unfair review; a person will check");
  await expect(flagged).toContainText("A person is checking");
  // The seed records her appeal (case C-1029), so she cannot send a second one.
  await expect(flagged.getByRole("status")).toContainText("Appeal sent. A person will call you.");
  await expect(flagged.getByRole("button", { name: "Appeal this review" })).toHaveCount(0);
});

test("training: the elder-care quiz earns a certificate that stays after a reload", async ({ page }) => {
  await page.goto("/partner/score");
  const elder = page.getByTestId("lesson").filter({ hasText: /Elder care/ });
  await expect(elder).toContainText("Not done yet");
  await elder.getByRole("button", { name: "Start quiz" }).click();

  const sheet = page.getByRole("dialog");
  for (let i = 0; i < 3; i++) {
    await sheet.locator("[data-answer][data-right]").click();
    await expect(sheet.getByText("Right answer!")).toBeVisible();
    await sheet.getByRole("button", { name: /Next question|See my result/ }).click();
  }
  await expect(sheet.getByText("3 of 3 right")).toBeVisible();
  await expect(sheet.getByText("You earned a certificate")).toBeVisible();
  await sheet.getByRole("button", { name: "OK" }).click();
  await expect(elder).toContainText("Done · 100%");

  await page.reload();
  await expect(page.getByTestId("lesson").filter({ hasText: /Elder care/ })).toContainText("Done · 100%");
});

test("wallet: pay that arrived, pay slips, and a salary advance sent for a person to approve", async ({ page }) => {
  await page.goto("/partner/wallet");
  await expect(page.getByRole("heading", { level: 1, name: "My wallet" })).toBeVisible();
  await expect(page.getByText("Salary paid through a licensed partner")).toBeVisible();
  await expect(page.getByText("Limits grow with your Trust Score")).toBeVisible();

  await page.getByRole("button", { name: "Ask for a salary advance" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Raise the amount" }).click();
  await sheet.getByRole("button", { name: "Send request" }).click();
  await expect(sheet.getByText("Sent for approval").first()).toBeVisible();
  await sheet.getByRole("button", { name: "OK" }).click();
  await expect(page.getByTestId("advance-status")).toContainText("Waiting for approval");

  // Stored: after a reload the request is still waiting, and she cannot send another.
  await page.reload();
  await expect(page.getByTestId("advance-status")).toContainText("Waiting for approval");
  await expect(page.getByRole("button", { name: "Advance requested" })).toBeDisabled();
});

test("benefits: one card per benefit the API lists, health insurance active, links to wallet and score", async ({ page }) => {
  const api = await apiAs("rehana");
  const benefits = await json<{ id: string; status: string }[]>(await api.get("/api/worker/benefits"));
  await api.dispose();
  expect(benefits.find((b) => b.id === "insurance")?.status).toBe("active");

  await page.goto("/partner/benefits");
  await expect(page.getByRole("heading", { level: 1, name: "Your benefits" })).toBeVisible();
  await expect(page.getByTestId("benefit-card")).toHaveCount(benefits.length);
  await expect(page.getByTestId("benefit-card").filter({ hasText: "Health insurance" })).toContainText("Active");
  await expect(page.locator('main a[href="/partner/wallet"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/partner/score"]').first()).toBeVisible();
});

test("worker home links to the benefits page", async ({ page }) => {
  await page.goto("/partner");
  await page.locator('main a[href="/partner/benefits"]').first().click();
  await expect(page).toHaveURL(/\/partner\/benefits/);
  await expect(page.getByRole("heading", { level: 1, name: "Your benefits" })).toBeVisible();
});
