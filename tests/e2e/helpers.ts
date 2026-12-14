import { createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { expect, request, type APIRequestContext, type Page } from "@playwright/test";

/** The labelled synthetic demo people the seed makes (backend/prisma/seed.ts, seed/named.ts). */
export const PEOPLE = {
  /** Household that has just signed up: no booking yet. */
  tanvir: { phone: "01710000001", home: "/app" },
  /** Household; Rehana works for her today, 14:00 to 18:00. */
  farhana: { phone: "01710000002", home: "/app" },
  /** Worker with today's shift at Farhana's. */
  rehana: { phone: "01710000010", home: "/partner" },
  /** Verified worker with no current job: Tanvir hires her. */
  jahanara: { phone: "01710000016", home: "/partner" },
} as const;
export type Person = keyof typeof PEOPLE | "admin";

export const WEB = "http://localhost:3100";
/** Each person's saved session, written by auth.setup.ts. */
export const state = (who: Person) => `playwright/.auth/${who}.json`;
/** Written by backend/scripts/e2e-stack.mjs. */
const STACK = "backend/.data/e2e";

/** English for the page and every page after it (the toggle saves the choice in localStorage). */
export async function english(page: Page) {
  await page.addInitScript(() => window.localStorage.setItem("shohayok.lang", "en"));
}

/** Types a code into the six boxes of a code field; each digit moves to the next box. */
export async function typeCode(page: Page, group: string, code: string) {
  await page.getByRole("group", { name: group }).getByRole("textbox").first().click();
  await page.keyboard.type(code);
}

export async function requestCode(page: Page, phone: string) {
  await page.goto("/login");
  await page.getByLabel("Phone number").fill(phone);
  await page.getByRole("button", { name: "Send OTP" }).click();
  await expect(page.getByRole("heading", { name: "Enter the OTP" })).toBeVisible();
}

/** In demo mode a demo account's code shows on screen and fills itself in, as an SMS would on a phone. */
export async function signIn(page: Page, phone: string) {
  await requestCode(page, phone);
  const verify = page.getByRole("button", { name: "Verify", exact: true });
  await expect(verify).toBeEnabled();
  await verify.click();
}

export function adminAccount(): { phone: string; secret: string } {
  return JSON.parse(readFileSync(`${STACK}/admin.json`, "utf8"));
}

/** The newest code the API "sent" to this number. The console SMS provider logs it with the number masked. */
export async function smsCode(phone: string): Promise<string> {
  const masked = `${phone.slice(0, 3)}${"*".repeat(phone.length - 5)}${phone.slice(-2)}`;
  let code: string | undefined;
  await expect
    .poll(() => {
      const log = existsSync(`${STACK}/sms.log`) ? readFileSync(`${STACK}/sms.log`, "utf8") : "";
      const line = log.split("\n").filter((l) => l.includes(`to ${masked}:`)).at(-1) ?? "";
      code = /code: (\d{6})/.exec(line)?.[1];
      return code;
    })
    .toBeTruthy();
  return code!;
}

function base32(input: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of input.toUpperCase().replace(/=+$/, "")) {
    value = (value << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** The authenticator app's code (RFC 6238: HMAC-SHA1, 30-second steps, 6 digits). */
export function totp(secret: string, now = Date.now()): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(Math.floor(now / 30_000)));
  const h = createHmac("sha1", base32(secret)).update(msg).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/**
 * Calls the API through the website, as this person (or as a visitor), with the header and
 * Origin a browser page sends. For setting up a test's starting point, never for what it checks.
 */
export async function apiAs(who: Person | null): Promise<APIRequestContext> {
  return request.newContext({
    baseURL: WEB,
    storageState: who ? state(who) : undefined,
    extraHTTPHeaders: { "X-Requested-With": "shohayok", Origin: WEB },
  });
}

/** The ids the API hands back as JSON. */
export async function json<T>(res: { ok(): boolean; status(): number; json(): Promise<unknown>; url(): string }): Promise<T> {
  expect(res.ok(), `${res.url()} answered ${res.status()}`).toBe(true);
  return (await res.json()) as T;
}
