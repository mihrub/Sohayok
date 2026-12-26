import { expect, test, type Browser } from "@playwright/test";
import { english, state } from "./helpers";

// One working day, in order, on the seeded shift Rehana works at Farhana's today (14:00 to 18:00).
// Demo mode keeps check-in open all day, so the time of the run does not matter. Each step
// leaves the shift where the next one expects it, so the tests run in order and stop at a failure.
test.describe.configure({ mode: "serial" });

// The seed gives everyone Friday off: there is no shift to work on a Friday.
const friday = new Date().toLocaleDateString("en-US", { timeZone: "Asia/Dhaka", weekday: "short" }) === "Fri";
test.skip(friday, "Rehana has no shift on Fridays (the seeded weekly day off).");

/** Another person's phone, beside this one. */
async function phoneOf(browser: Browser, who: "farhana") {
  const context = await browser.newContext({ storageState: state(who) });
  const p = await context.newPage();
  await english(p);
  return p;
}

test.describe("Rehana's day", () => {
  test.use({ storageState: state("rehana") });
  test.beforeEach(async ({ page }) => {
    await english(page);
  });

  test("worker home: her details, and today's shift at Farhana's, not started yet", async ({ page }) => {
    await page.goto("/partner");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Rehana" })).toBeVisible();
    const info = page.getByTestId("worker-basic-info");
    await expect(info).toContainText("Rehana Akter");
    await expect(info).toContainText("Worker ID");
    await expect(info).toContainText("12345");
    await expect(page.getByTestId("today-shift")).toContainText("Not started");
    await expect(page.getByTestId("today-shift")).toContainText("Farhana");
    await expect(page.getByRole("button", { name: "Check in via hotline" })).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/Dhaka Metro/);
  });

  test("SOS: letting go early cancels", async ({ page }) => {
    await page.goto("/partner");
    await page.getByRole("button", { name: "SOS: emergency help" }).click();
    const hold = page.getByTestId("sos-hold");
    await expect(hold).toHaveAttribute("aria-describedby", /.+/);
    await hold.hover();
    await page.mouse.down();
    await page.waitForTimeout(400);
    await page.mouse.up();
    await page.waitForTimeout(1600);
    await expect(page.getByText("Emergency team alerted")).toHaveCount(0);
  });

  test("hotline page: the missed-call check-in is verified and saved", async ({ page }) => {
    await page.goto("/partner/hotline");
    await expect(page.getByRole("heading", { level: 1, name: "Button-phone hotline" })).toBeVisible();
    await page.getByRole("button", { name: "Check in via hotline" }).click();
    // The page refreshes from the API and moves on to the check-out.
    await expect(page.getByRole("button", { name: "Check out via hotline" })).toBeVisible();
    await expect(page.getByText(/^Checked in at /)).toBeVisible();
    await expect(page.getByText("Verified via hotline ✓").first()).toBeVisible();
  });

  test("Farhana sees the check-in and can rate the day once the work has started", async ({ browser }) => {
    const farhana = await phoneOf(browser, "farhana");
    await farhana.goto("/app/attendance");
    await expect(farhana.getByRole("heading", { level: 1, name: "Attendance" })).toBeVisible();
    await farhana.getByRole("button", { name: "Good", exact: true }).click();
    await expect(farhana.getByText("Thanks, rating saved")).toBeVisible();
    await farhana.reload();
    await expect(farhana.getByRole("button", { name: "Good", exact: true })).toHaveAttribute("aria-pressed", "true");
    await farhana.context().close();
  });

  test("SOS: holding for 1.5 seconds alerts the safety desk with her last verified workplace", async ({ page }) => {
    await page.goto("/partner");
    await page.getByRole("button", { name: "SOS: emergency help" }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await page.getByTestId("sos-hold").hover();
    await page.mouse.down();
    await expect(page.getByText("Emergency team alerted")).toBeVisible({ timeout: 5000 });
    await page.mouse.up();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText(/Alert \S+/);
    await expect(dialog).toContainText("Farhana");
    await dialog.getByRole("button", { name: "Close" }).last().click();
    await expect(dialog).toBeHidden();
  });

  test("worker home: hotline check-out, then the voice prompt works without speech and Green confirms", async ({ page }) => {
    await page.addInitScript(() => {
      // @ts-expect-error simulating a browser without the Web Speech API
      delete window.speechSynthesis;
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/partner");
    await expect(page.getByTestId("today-shift")).toContainText("Working now");
    await page.getByRole("button", { name: "Check out via hotline" }).click();

    await expect(page.getByRole("heading", { name: "How did the work go?" })).toBeVisible();
    await page.getByRole("button", { name: "Listen" }).click();
    await expect(page.getByText(/If the work is done, press green/)).toBeVisible();

    await page.getByRole("group", { name: "Confirm today’s work" }).getByRole("button", { name: /Work done/ }).click();
    await expect(page.getByRole("heading", { name: "Confirmed", exact: true })).toBeVisible();
    await expect(page.locator('main a[href="/partner/score"]').last()).toBeVisible();
    expect(errors).toEqual([]);

    // The confirmation is stored: it is still there after a reload.
    await page.reload();
    await expect(page.getByTestId("today-shift")).toContainText("Confirmed");
  });

  test("SOS stays reachable at 390 when she scrolls to the end", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/partner");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const sos = page.getByRole("button", { name: "SOS: emergency help" });
    await expect(sos).toBeInViewport({ ratio: 1 });
    await sos.click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expect(page.getByTestId("sos-hold")).toBeVisible();
  });
});

test.describe("Farhana's view of the day", () => {
  test.use({ storageState: state("farhana") });
  test.beforeEach(async ({ page }) => {
    await english(page);
  });

  test("household home: Rehana is the helper and today's work is confirmed", async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Farhana" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Your helper" })).toContainText("Rehana Akter");
    await expect(page.getByTestId("shift-verified")).toContainText(/Work confirmed in the app at|Shift verified via hotline at/);
  });

  test("attendance: an earlier pay slip shows the full wage paid to Rehana", async ({ page }) => {
    await page.goto("/app/attendance");
    await expect(page.getByRole("heading", { level: 1, name: "Attendance" })).toBeVisible();
    await page.getByRole("button", { name: /^Open the pay slip for / }).first().click();
    const slip = page.getByRole("dialog");
    await expect(slip.getByText(/^Pay slip · /).first()).toBeVisible();
    // The month's own wage (a short month is paid by the day), with nothing taken from it.
    await expect(slip).toContainText(/Agreed wage(Tk\s[\d,]+)Deductions\s*Tk\s0.*Paid to the helper\1/);
    await expect(slip).toContainText("Full wage paid. Shohayok takes no commission.");
  });

  test("account: phone, subscription and help", async ({ page }) => {
    await page.goto("/app/profile");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('main a[href="/support"]').first()).toBeVisible();
  });
});
