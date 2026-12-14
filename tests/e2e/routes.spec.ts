import { expect, test } from "@playwright/test";
import { english, state, type Person } from "./helpers";

// Every page renders for the person it belongs to; each area is closed to everyone else.

const pages: { who: Person | null; routes: string[] }[] = [
  { who: null, routes: ["/", "/about", "/how-it-works", "/services", "/pricing", "/why-join-us", "/login", "/impact"] },
  { who: "farhana", routes: ["/app", "/app/book", "/app/attendance", "/app/profile", "/app/workers/w-rehana", "/support"] },
  { who: "rehana", routes: ["/partner", "/partner/join", "/partner/verify", "/partner/hotline", "/partner/score", "/partner/wallet", "/partner/benefits"] },
  { who: "admin", routes: ["/admin", "/admin/verification", "/admin/hotline"] },
];

for (const { who, routes } of pages) {
  test.describe(`as ${who ?? "a visitor"}`, () => {
    if (who) test.use({ storageState: state(who) });
    for (const route of routes) {
      test(`route ${route} renders a heading`, async ({ page }) => {
        const res = await page.goto(route);
        expect(res?.status()).toBe(200);
        expect(new URL(page.url()).pathname).toBe(route);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      });
    }
  });
}

const removed: { who: Person; routes: string[] }[] = [
  { who: "tanvir", routes: ["/app/request", "/app/care", "/app/book/w-rehana", "/app/contract/nope", "/app/workers/nope"] },
  { who: "rehana", routes: ["/partner/jobs", "/partner/earnings"] },
  { who: "admin", routes: ["/admin/ai/w-rehana"] },
];

for (const { who, routes } of removed) {
  test.describe(`missing pages as ${who}`, () => {
    test.use({ storageState: state(who) });
    for (const route of routes) {
      test(`${route} shows the not-found page`, async ({ page }) => {
        await english(page);
        await page.goto(route);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
        await expect(page.getByRole("link", { name: "Go to the home page" })).toBeVisible();
      });
    }
  });
}

test.describe("each area is closed to the other side", () => {
  test.use({ storageState: state("farhana") });

  test("a household sent to a worker page is asked to log in, and the console does not exist", async ({ page }) => {
    await page.goto("/partner/wallet");
    await expect(page).toHaveURL(/\/login\?next=%2Fpartner%2Fwallet/);
    const res = await page.goto("/admin");
    expect(res?.status()).toBe(404);
  });
});

test.describe("shell navigation", () => {
  test("household", async ({ browser }) => {
    const context = await browser.newContext({ storageState: state("farhana") });
    const page = await context.newPage();
    await page.goto("/app");
    const nav = page.getByRole("navigation", { name: /প্রধান মেনু|Main navigation/ });
    await expect(nav.locator("a")).toHaveCount(4);
    await expect(nav.locator('a[href="/app/book"]')).toBeVisible();
    await expect(nav.locator('a[href="/app/attendance"]')).toBeVisible();
    // Desktop (the test viewport) carries help in the side rail; phones carry it in the top bar
    await expect(page.locator('aside a[href="/support"]')).toBeVisible();
    await context.close();
  });

  test("worker", async ({ browser }) => {
    const context = await browser.newContext({ storageState: state("rehana") });
    const page = await context.newPage();
    await page.goto("/partner");
    const nav = page.getByRole("navigation", { name: /প্রধান মেনু|Main navigation/ });
    for (const h of ["/partner/hotline", "/partner/score", "/partner/wallet", "/partner/benefits"]) await expect(nav.locator(`a[href="${h}"]`)).toBeVisible();
    await nav.locator('a[href="/partner/benefits"]').click();
    await expect(page).toHaveURL(/\/partner\/benefits/);
    await context.close();
  });

  test("admin", async ({ browser }) => {
    const context = await browser.newContext({ storageState: state("admin") });
    const page = await context.newPage();
    await page.goto("/admin");
    const nav = page.getByRole("navigation", { name: /প্রধান মেনু|Main navigation/ });
    for (const h of ["/admin/verification", "/admin/hotline", "/impact"]) await expect(nav.locator(`a[href="${h}"]`)).toBeVisible();
    await expect(page.locator('aside a[href="/support"]')).toBeVisible();
    await context.close();
  });
});

test("demo switcher logs in as a demo person and lists the six-step path; Escape closes it", async ({ page }) => {
  await page.goto("/");
  const pill = page.getByRole("button", { name: /ডেমো|Demo/ });
  await expect(pill).toHaveAttribute("aria-expanded", "false");
  await pill.click();
  await expect(pill).toHaveAttribute("aria-expanded", "true");
  // Each persona is a login link with the demo number filled in and the page to land on.
  await expect(page.locator('[data-demo-menu] ul a[href="/login?phone=01710000001&next=%2Fapp%2Fbook"]')).toBeVisible();
  await expect(page.locator('[data-demo-menu] ul a[href="/login?phone=01710000010&next=%2Fpartner"]')).toBeVisible();
  const steps = page.locator("[data-demo-menu] ol a");
  await expect(steps).toHaveCount(6);
  const hrefs = await steps.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(hrefs).toEqual(["/", "/partner/join", "/app/book", "/partner/hotline", "/partner/score", "/impact"]);
  await expect(page.locator('[data-demo-menu] a[href="/login"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(pill).toHaveAttribute("aria-expanded", "false");
});

test("public navbar has only logo, five ordered links, and language toggle, and redirects to each page", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  const header = page.locator("header").first();
  await expect(header.locator('a[href="#hotline"]')).toHaveCount(0);
  await expect(header.locator('a[href="/"]')).toBeVisible();

  await header.getByRole("button", { name: "EN", exact: true }).click();

  const navLinks = header.locator('nav[aria-label="Main"]:visible a');
  await expect(navLinks).toHaveCount(5);

  const expected = [
    { href: "/about", label: "About Us", heading: /About Us/i },
    { href: "/how-it-works", label: "How it works", heading: /How Shohayok works/i },
    { href: "/services", label: "Services", heading: /Care & household services/i },
    { href: "/pricing", label: "Pricing", heading: /Transparent pricing/i },
    { href: "/why-join-us", label: "Why Join Us", heading: /Why join Shohayok/i },
  ];

  const actual = await navLinks.evaluateAll((els) => els.map((el) => ({ href: el.getAttribute("href"), label: el.textContent?.trim() })));
  expect(actual).toEqual(expected.map(({ href, label }) => ({ href, label })));

  for (const item of expected) {
    await page.locator(`header nav[aria-label="Main"]:visible a[href="${item.href}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${item.href}/?$`));
    await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(item.heading);
  }
});
