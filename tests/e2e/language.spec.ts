import { test, expect, type Browser, type Page } from "@playwright/test";
import { english, state, type Person } from "./helpers";

test.describe("signed in as Farhana", () => {
  test.use({ storageState: state("farhana") });

  test("language toggle switches, persists across routes and reload", async ({ page }) => {
    await page.goto("/app");
    await expect(page.locator("html")).toHaveAttribute("lang", "bn");

    await page.getByRole("button", { name: "EN", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    // Her name comes from the database in both languages.
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Hello, Farhana/);

    await page.goto("/app/attendance");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("saved EN preference never paints the Bangla state on load", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("shohayok.lang", "en");
      // Record every visible frame in which the toggle is not showing EN as pressed.
      const w = window as unknown as { __badFrames: string[] };
      w.__badFrames = [];
      const check = () => {
        if (!document.body || getComputedStyle(document.body).visibility === "hidden") return;
        const en = [...document.querySelectorAll<HTMLElement>('[role=group] button[lang="en"]')].find((b) => b.offsetWidth > 0);
        if (en && en.getAttribute("aria-pressed") !== "true") w.__badFrames.push(document.querySelector("h1")?.textContent ?? "");
      };
      const tick = () => {
        check();
        if (performance.now() < 3000) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    await page.goto("/app");
    await expect(page.getByRole("button", { name: "EN", exact: true }).first()).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(500);
    const badFrames = await page.evaluate(() => (window as unknown as { __badFrames: string[] }).__badFrames);
    expect(badFrames, "Bangla state was painted before switching to EN").toEqual([]);
    await expect(page.locator("html")).not.toHaveAttribute("data-lang-pending");
  });
});

test("clicking বাংলা from EN switches back to Bangla", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "বাংলা", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");
  await expect(page.getByRole("button", { name: "বাংলা", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");
});

const publicRoutes = ["/", "/about", "/how-it-works", "/services", "/pricing", "/why-join-us", "/impact", "/login"];
const signedInRoutes: { who: Person; routes: string[] }[] = [
  { who: "farhana", routes: ["/app", "/app/book", "/app/attendance", "/support"] },
  { who: "rehana", routes: ["/partner", "/partner/join", "/partner/wallet"] },
  { who: "admin", routes: ["/admin"] },
];

async function expectEnglish(page: Page, route: string) {
  await page.goto(route);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("button", { name: "EN", exact: true }).first()).toHaveAttribute("aria-pressed", "true");
  const mainText = await page.locator("main").innerText();
  expect(mainText, `Unexpected Bangla text on ${route}`).not.toMatch(/[\u0980-\u09FF]/);
}

test("EN toggle translates every public page cleanly without stray Bangla copy", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("button", { name: "EN", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "বাংলা", exact: true })).toHaveAttribute("aria-pressed", "false");

  for (const route of publicRoutes) await expectEnglish(page, route);

  // Trust plate brand text also translates to English
  await page.goto("/how-it-works");
  await expect(page.getByTestId("trust-plate").first()).toContainText("Shohayok");
  await expect(page.getByTestId("trust-plate").first()).not.toContainText("সহায়ক");

  // 404 page includes navbar and translates to English
  await page.goto("/does-not-exist");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await expect(page.locator("header").getByRole("button", { name: "EN", exact: true })).toHaveAttribute("aria-pressed", "true");
});

async function signedIn(browser: Browser, who: Person) {
  const context = await browser.newContext({ storageState: state(who) });
  const page = await context.newPage();
  await english(page);
  return page;
}

for (const { who, routes } of signedInRoutes) {
  test(`EN translates ${who}'s pages, records from the database included`, async ({ browser }) => {
    const page = await signedIn(browser, who);
    for (const route of routes) await expectEnglish(page, route);
    // The join form's currency prefix translates to Tk
    if (who === "rehana") {
      await page.goto("/partner/join");
      await expect(page.locator("main")).not.toContainText("৳");
    }
    await page.context().close();
  });
}
