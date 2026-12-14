import { expect, test as setup, type Page } from "@playwright/test";
import { PEOPLE, adminAccount, english, requestCode, signIn, smsCode, state, totp, typeCode, type Person } from "./helpers";

// Each demo person signs in once, the way a person does, and the session is saved for the
// tests. The API allows 10 sign-in codes per address per 10 minutes, and every browser in
// this run reaches it from the same address.

/** Saves the session without the English choice, so each test starts in the site's own default. */
async function save(page: Page, who: Person) {
  await page.evaluate(() => window.localStorage.removeItem("shohayok.lang"));
  await page.context().storageState({ path: state(who) });
}

for (const [who, person] of Object.entries(PEOPLE) as [Exclude<Person, "admin">, (typeof PEOPLE)[keyof typeof PEOPLE]][]) {
  setup(`sign in ${who}`, async ({ page }) => {
    await english(page);
    await signIn(page, person.phone);
    await page.waitForURL((u) => u.pathname.startsWith(person.home));
    await save(page, who);
  });
}

setup("sign in the admin: SMS code, then the authenticator", async ({ page }) => {
  const admin = adminAccount();
  await english(page);
  await requestCode(page, admin.phone);
  // An admin's code never shows on screen, even in demo mode.
  await expect(page.getByText("Demo code filled in")).toHaveCount(0);
  await typeCode(page, "One-time password", await smsCode(admin.phone));
  await page.getByRole("button", { name: "Verify", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Authenticator code" })).toBeVisible();
  await typeCode(page, "Authenticator code", totp(admin.secret));
  await page.getByRole("button", { name: "Verify", exact: true }).click();
  await page.waitForURL((u) => u.pathname.startsWith("/admin"));
  await save(page, "admin");
});
