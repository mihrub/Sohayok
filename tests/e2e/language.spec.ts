import { test, expect } from "@playwright/test";

test("language toggle switches, persists across routes and reload", async ({ page }) => {
  await page.goto("/app");
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Hello, Tanvir/);

  await page.goto("/app/matches");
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

const translatedRoutes = [
  "/",
  "/about",
  "/how-it-works",
  "/services",
  "/pricing",
  "/why-join-us",
  "/impact",
  "/app",
  "/app/book",
  "/partner",
  "/partner/join",
  "/admin",
  "/support",
  "/login",
];

test("EN toggle translates every page cleanly without stray Bangla copy", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.getByRole("button", { name: "EN", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "বাংলা", exact: true })).toHaveAttribute("aria-pressed", "false");

  for (const route of translatedRoutes) {
    await page.goto(route);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("button", { name: "EN", exact: true })).toHaveAttribute("aria-pressed", "true");
    const mainText = await page.locator("main").innerText();
    expect(mainText, `Unexpected Bangla text on ${route}`).not.toMatch(/[\u0980-\u09FF]/);
  }

  // Trust plate brand text also translates to English
  await page.goto("/how-it-works");
  await expect(page.getByTestId("trust-plate").first()).toContainText("Shohayok");
  await expect(page.getByTestId("trust-plate").first()).not.toContainText("সহায়ক");

  // Join form currency prefix translates to Tk
  await page.goto("/partner/join");
  await expect(page.locator("main")).not.toContainText("৳");

  // 404 page includes navbar and translates to English
  await page.goto("/does-not-exist");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await expect(page.locator("header").getByRole("button", { name: "EN", exact: true })).toHaveAttribute("aria-pressed", "true");
});
