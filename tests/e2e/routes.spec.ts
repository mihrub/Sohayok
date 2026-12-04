import { test, expect } from "@playwright/test";

const routes = [
  "/",
  "/about",
  "/how-it-works",
  "/services",
  "/pricing",
  "/why-join-us",
  "/login",
  "/app",
  "/app/book",
  "/app/matches",
  "/app/workers/w-rehana",
  "/app/contract/w-rehana",
  "/app/attendance",
  "/app/profile",
  "/partner",
  "/partner/join",
  "/partner/verify",
  "/partner/hotline",
  "/partner/score",
  "/partner/wallet",
  "/partner/benefits",
  "/support",
  "/admin",
  "/admin/verification",
  "/admin/hotline",
  "/impact",
];

const removed = [
  "/app/request",
  "/app/care",
  "/app/book/w-rehana",
  "/admin/ai/w-rehana",
  "/partner/jobs",
  "/partner/earnings",
  "/app/contract/nope",
  "/app/workers/nope",
];

for (const route of routes) {
  test(`route ${route} renders a heading`, async ({ page }) => {
    const res = await page.goto(route);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  });
}

for (const route of removed) {
  test(`removed route ${route} shows the not-found page`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/পাতাটি পাওয়া যায়নি|Page not found/);
    await expect(page.getByRole("link", { name: /হোমে|Home/ }).first()).toBeVisible();
  });
}

test("shell navigation matches the plan", async ({ page }) => {
  await page.goto("/app");
  const nav = page.getByRole("navigation", { name: /প্রধান মেনু|Main navigation/ });
  await expect(nav.locator("a")).toHaveCount(4);
  await expect(nav.locator('a[href="/app/book"]')).toBeVisible();
  await expect(nav.locator('a[href="/app/attendance"]')).toBeVisible();
  // Desktop (the test viewport) carries help in the side rail; phones carry it in the top bar
  await expect(page.locator('aside a[href="/support"]')).toBeVisible();

  await page.goto("/partner");
  const pnav = page.getByRole("navigation", { name: /প্রধান মেনু|Main navigation/ });
  for (const h of ["/partner/hotline", "/partner/score", "/partner/wallet", "/partner/benefits"]) {
    await expect(pnav.locator(`a[href="${h}"]`)).toBeVisible();
  }
  await pnav.locator('a[href="/partner/benefits"]').click();
  await expect(page).toHaveURL(/\/partner\/benefits/);

  await page.goto("/admin");
  const anav = page.getByRole("navigation", { name: /প্রধান মেনু|Main navigation/ });
  for (const h of ["/admin/verification", "/admin/hotline", "/impact"]) {
    await expect(anav.locator(`a[href="${h}"]`)).toBeVisible();
  }
  await expect(page.locator('aside a[href="/support"]')).toBeVisible();
});

test("demo switcher opens, lists roles and the six-step path, closes on Escape", async ({ page }) => {
  await page.goto("/");
  const pill = page.getByRole("button", { name: /ডেমো|Demo/ });
  await expect(pill).toHaveAttribute("aria-expanded", "false");
  await pill.click();
  await expect(pill).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator('[data-demo-menu] ul a[href="/app"]')).toBeVisible();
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

  const actual = await navLinks.evaluateAll((els) =>
    els.map((el) => ({ href: el.getAttribute("href"), label: el.textContent?.trim() })),
  );
  expect(actual).toEqual(expected.map(({ href, label }) => ({ href, label })));

  for (const item of expected) {
    await page.locator(`header nav[aria-label="Main"]:visible a[href="${item.href}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${item.href}/?$`));
    await expect(page.getByRole("heading", { level: 1 }).first()).toHaveText(item.heading);
  }
});
