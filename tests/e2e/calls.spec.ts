import { expect, test } from "@playwright/test";
import { english, state, WEB } from "./helpers";

// Farhana asks her matches by phone who is free. Demo calls: they end as yes, no and no answer
// within ten seconds, and no phone rings.
test.use({ storageState: state("farhana") });

const HEADERS = { "X-Requested-With": "shohayok", Origin: WEB };
const BOOKING = { services: ["part-time"], schedule: "part-time", area: "dhanmondi", flat: "2bhk", tasks: ["sweep-mop"], hoursPerDay: 3, startTime: "09:00", specialNeeds: null, language: "any", genderPreference: "any" };

async function newBooking(request: import("@playwright/test").APIRequestContext): Promise<string> {
  const r = await request.post(`${WEB}/api/bookings`, { headers: HEADERS, data: BOOKING });
  expect(r.status()).toBe(201);
  return (await r.json()).id;
}

test("ask by phone: every answer lands on its card, and survives a reload", async ({ page }) => {
  await english(page);
  const id = await newBooking(page.request);
  await page.goto(`/app/matches?booking=${id}`);
  const panel = page.getByTestId("ask-by-phone");
  await expect(panel.getByText("Demo call, no phone rings")).toBeVisible();
  await expect(page.getByTestId("call-answer")).toHaveCount(0);

  await panel.getByRole("button", { name: "Ask by phone" }).click();
  await expect(page.getByTestId("call-answer")).toHaveCount(3);
  await expect(panel.getByRole("button", { name: "Calling…" })).toBeDisabled();

  await expect(panel.getByRole("status")).toHaveText("1 free for this work", { timeout: 25_000 });
  const cards = page.getByTestId("match-card");
  await expect(cards.nth(0).getByTestId("call-answer")).toHaveText("Free for this work");
  await expect(cards.nth(1).getByTestId("call-answer")).toHaveText("Not free");
  await expect(cards.nth(2).getByTestId("call-answer")).toHaveText("No answer");
  await expect(page.getByRole("button", { name: /^Free now: choose / })).toBeVisible();
  // Finished calls are not made twice.
  await expect(panel.getByRole("button")).toHaveCount(0);

  await page.reload();
  await expect(page.getByTestId("call-answer")).toHaveCount(3);
  await expect(panel.getByRole("status")).toHaveText("1 free for this work");
});

test("another family cannot see or start the calls of this booking", async ({ page, browser }) => {
  const id = await newBooking(page.request);
  const other = await browser.newContext({ storageState: state("tanvir") });
  expect((await other.request.get(`${WEB}/api/bookings/${id}/calls`)).status()).toBe(404);
  expect((await other.request.post(`${WEB}/api/bookings/${id}/calls`, { headers: HEADERS })).status()).toBe(404);
  const worker = await browser.newContext({ storageState: state("rehana") });
  expect((await worker.request.get(`${WEB}/api/bookings/${id}/calls`)).status()).toBe(403);
  await other.close();
  await worker.close();
});

test("in Bangla the panel fits a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const id = await newBooking(page.request);
  await page.goto(`/app/matches?booking=${id}`);
  await page.getByRole("button", { name: "ফোনে জিজ্ঞেস করুন" }).click();
  await expect(page.getByTestId("call-answer").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test("a helper turns work calls off and on in her profile", async ({ browser }) => {
  const context = await browser.newContext({ storageState: state("jahanara") });
  const page = await context.newPage();
  await english(page);
  const box = page.getByRole("checkbox", { name: "Yes, call me about new work" });
  const card = box.locator("xpath=ancestor::label[1]");
  await page.goto("/partner/join");
  await expect(box).toBeChecked();
  // Her saved day (7 to 19) is none of the four choices, so the form asks for one.
  await page.getByRole("radio", { name: "Full day (full-time)" }).locator("xpath=ancestor::label[1]").click();
  await card.click();
  await page.getByRole("button", { name: "Save my profile" }).click();
  await expect(page).toHaveURL(/\/partner$/);
  await page.goto("/partner/join");
  await expect(box).not.toBeChecked();
  await card.click();
  await page.getByRole("button", { name: "Save my profile" }).click();
  await expect(page).toHaveURL(/\/partner$/);
  await context.close();
});
