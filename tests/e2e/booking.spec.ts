import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { english, state } from "./helpers";

// The household side, as Tanvir: a family that has just signed up, so the booking starts clean.
// The last test hires Jahanara, who accepts on her own phone; later files do not rely on Tanvir.
test.use({ storageState: state("tanvir") });
test.beforeEach(async ({ page }) => {
  await english(page);
});

async function findHelpers(page: Page) {
  await page.getByRole("button", { name: "Find helpers" }).click();
  await expect(page).toHaveURL(/\/app\/matches\?booking=[^&]+$/);
}

const bookingId = (page: Page) => new URL(page.url()).searchParams.get("booking")!;
const card = (input: Locator) => input.locator("xpath=ancestor::label[1]");

test("household home: a new family has no helper yet and can book from the top", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Tanvir" })).toBeVisible();
  const quick = page.getByRole("navigation", { name: "Quick actions" });
  for (const href of ["/app/book", "/app/attendance", "/support"]) await expect(quick.locator(`a[href="${href}"]`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "No helper yet" })).toBeVisible();
  await expect(page.locator('main a[href="/app/book"]').filter({ hasText: "Book a helper" }).last()).toBeVisible();
});

test("book: query params prefill the form and the fair-wage preview; bad params fall back", async ({ page }) => {
  await page.goto("/app/book?area=gulshan&flat=3bhk&tasks=cooking&hours=6&service=daily-cook");
  await expect(page.getByText("Filled in from your earlier choices. Change anything.")).toBeVisible();
  // 6 h x 26 days x 90 Tk x 1.15 x 1.10 = 17,760 -> 17,800
  await expect(page.getByTestId("wage-preview")).toContainText("Tk 17,800");
  await expect(page.getByRole("combobox", { name: "Area" })).toHaveValue("gulshan");

  await page.goto("/app/book?area=nowhere&hours=99&tasks=juggling");
  await expect(page.getByTestId("wage-preview")).toContainText("Tk 8,300");
  await expect(page.getByTestId("wage-preview")).toContainText("Tk 7,500");
});

test("book: several services can be ticked, each with a tick, and unticking them all blocks the search", async ({ page }) => {
  await page.goto("/app/book");
  const services = page.getByRole("group", { name: "Service", exact: true });
  const cook = services.getByRole("checkbox", { name: /Daily cook/ });
  const partTime = services.getByRole("checkbox", { name: /Part-time domestic help/ });

  await expect(partTime).toBeChecked();
  await card(cook).click();
  await expect(partTime).toBeChecked();
  await expect(cook).toBeChecked();
  // Each ticked card draws its tick; unticked ones do not.
  await expect(card(cook).locator("svg.lucide-check")).toBeVisible();
  await expect(card(partTime).locator("svg.lucide-check")).toBeVisible();
  await expect(card(services.getByRole("checkbox", { name: /Japa/ })).locator("svg.lucide-check")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Work to do", exact: true }).getByRole("checkbox", { name: /Cooking/ })).toBeChecked();

  await card(cook).click();
  await card(partTime).click();
  await expect(partTime).not.toBeChecked();
  await expect(page.getByText("Choose at least one service.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Find helpers" })).toBeDisabled();
});

test("book: a one-choice control moves its colour and tick to the new choice", async ({ page }) => {
  await page.goto("/app/book");
  const options = page.getByRole("group", { name: "Helper", exact: true }).getByRole("radio");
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

test("worker profile reads as a CV with the worker's chosen details and reviews", async ({ page }) => {
  await page.goto("/app/workers/w-rehana");
  await expect(page.getByRole("heading", { level: 1, name: /Rehana Akter/ })).toBeVisible();
  await expect(page.getByTestId("trust-plate")).toBeVisible();
  await expect(page.getByText("Shown by worker’s choice")).toBeVisible();
  await expect(page.getByTestId("review").first()).toBeVisible();
  // Without a booking there is nothing to choose her for.
  await expect(page.getByRole("button", { name: /Choose Rehana/ })).toHaveCount(0);
});

/** Jahanara's phone: she opens the offer on her home screen and accepts with her own code. */
async function jahanaraAccepts(browser: Browser) {
  const context = await browser.newContext({ storageState: state("jahanara") });
  const phone = await context.newPage();
  await english(phone);
  await phone.goto("/partner");
  const offer = phone.getByTestId("job-offer");
  await expect(offer).toContainText("Tanvir Ahmed");
  await offer.getByRole("button", { name: "Accept this job" }).click();
  // A demo account: the code fills itself in, as an SMS would.
  await expect(offer.getByText("Demo: the code is filled in for you.")).toBeVisible();
  await offer.getByRole("button", { name: "Accept with code" }).click();
  await expect(phone.getByText("You accepted the job.").first()).toBeVisible();
  await context.close();
}

test("book -> matches -> contract -> OTP -> the worker accepts on her phone -> sandbox payment -> complete", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await page.goto("/app/book");
  await expect(page.getByTestId("wage-preview")).toContainText("Tk 8,300");
  await findHelpers(page);
  const booking = bookingId(page);

  // Three ranked helpers, the fair-wage guide, and why each one matched.
  await expect(page.getByRole("heading", { level: 1, name: "Your matches" })).toBeVisible();
  const cards = page.getByTestId("match-card");
  await expect(cards).toHaveCount(3);
  await expect(page.getByTestId("fair-wage-guide")).toContainText("AI suggests, you both agree the final wage.");
  await cards.first().getByRole("button", { name: "Why this match" }).click();
  await expect(cards.first().getByTestId("why-bars").locator("li").first()).toBeVisible();

  // Tanvir chooses Jahanara from her profile.
  await page.goto(`/app/workers/w-jahanara?booking=${encodeURIComponent(booking)}`);
  await page.getByRole("button", { name: /Choose Jahanara/ }).click();
  await expect(page).toHaveURL(/\/app\/contract\/[^/]+$/);
  await expect(page.getByTestId("contract-step-count")).toContainText("Step 1/4");

  // A wage under the floor cannot be accepted.
  const accept = page.getByRole("button", { name: "Accept with OTP" });
  const wage = page.getByRole("textbox", { name: "Monthly wage in taka" });
  const agreed = await wage.inputValue();
  await expect(accept).toBeEnabled();
  await wage.fill("5000");
  await expect(page.getByText(/is below the wage floor of/)).toBeVisible();
  await expect(accept).toBeDisabled();
  await wage.fill(agreed);
  await expect(accept).toBeEnabled();

  // The household signs with its own code (a demo account: it fills itself in).
  await accept.click();
  await expect(page.getByRole("heading", { name: "Accept with your OTP" })).toBeVisible();
  const sign = page.getByRole("button", { name: "Sign the contract" });
  await expect(sign).toBeEnabled();
  await sign.click();
  await expect(page.getByText("Waiting for Jahanara to accept")).toBeVisible();

  await jahanaraAccepts(browser);
  // The waiting step asks the API every few seconds.
  await expect(page.getByText("Jahanara accepted")).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Continue to subscription" }).click();

  await page.getByRole("button", { name: "Choose how to pay" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("SANDBOX")).toBeVisible();
  await sheet.getByRole("radio", { name: /bKash/ }).check();
  await sheet.getByRole("button", { name: /^Pay / }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Contract complete" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Signed by both of you with OTP")).toBeVisible();
  await expect(page.locator('main a[href="/app/attendance"]')).toBeVisible();

  // Home now shows her as the family's helper, from the database.
  await page.goto("/app");
  const helper = page.getByRole("region", { name: "Your helper" });
  await expect(helper).toContainText("Jahanara Begum");
});
