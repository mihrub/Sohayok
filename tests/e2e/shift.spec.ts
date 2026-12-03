import { test, expect } from "@playwright/test";

test("worker home: OTP check-in, check out, press Green -> confirmed", async ({ page }) => {
  await page.goto("/partner");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/লোকেশন দেখা হয় শুধু এখন, আপনার সম্মতিতে/)).toBeVisible();

  await page.getByRole("radio", { name: /ওটিপি/ }).check();
  const boxes = page.locator("[data-otp] input");
  await expect(boxes).toHaveCount(4);
  await boxes.first().click();
  await page.keyboard.type("4821");
  await page.getByRole("button", { name: /^চেক ইন করুন$/ }).click();

  await expect(page.getByText(/চেক ইন হয়েছে/).first()).toBeVisible({ timeout: 4000 });
  await page.getByRole("button", { name: /চেক আউট করুন/ }).click();

  await expect(page.getByText(/কাজ শেষ হলে সবুজ বোতাম চাপুন/)).toBeVisible();
  await page.getByRole("button", { name: /কাজ শেষ/ }).click();
  await expect(page.getByRole("heading", { name: /নিশ্চিত হয়েছে/ })).toBeVisible();
});

test("worker home: QR and missed-call check-in methods", async ({ page }) => {
  await page.goto("/partner");
  await page.getByRole("radio", { name: /মিসড কল/ }).check();
  await expect(page.getByText("১৬XXX").first()).toBeVisible();
  await page.getByRole("button", { name: /মিসড কল সিমুলেট করুন/ }).click();
  await expect(page.getByText(/মিসড কল পাওয়া গেছে ✓/).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /চেক আউট করুন/ })).toBeVisible({ timeout: 4000 });
});

test("worker home: Yellow sends the worker to a support agent", async ({ page }) => {
  await page.goto("/partner");
  await page.getByRole("radio", { name: /কিউআর/ }).check();
  await page.getByRole("button", { name: /স্ক্যান করুন \(ডেমো\)/ }).click();
  await page.getByRole("button", { name: /চেক আউট করুন/ }).click({ timeout: 4000 });
  await page.getByRole("button", { name: /সমস্যা বা বাড়তি কাজ/ }).click();
  await expect(page.getByText(/একজন সহায়তাকর্মী আপনাকে ফোন করবেন/).first()).toBeVisible();
  await expect(page.locator('main a[href="/support"]')).toBeVisible();
});

test("SOS: holding for 1.5 seconds alerts the emergency team", async ({ page }) => {
  await page.goto("/partner");
  await page.getByRole("button", { name: /SOS/ }).first().click();
  const hold = page.getByTestId("sos-hold");
  await expect(hold).toHaveAttribute("aria-describedby", /.+/);
  await hold.hover();
  await page.mouse.down();
  await expect(page.getByText(/জরুরি দলকে জানানো হয়েছে/)).toBeVisible({ timeout: 4000 });
  await page.mouse.up();
  await expect(page.getByText(/আপনার শেষ যাচাই করা কর্মস্থল আপনার জরুরি যোগাযোগকে পাঠানো হয়েছে/)).toBeVisible();
});

test("SOS stays reachable at 390 when the worker scrolls to the end of the confirm step", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/partner");
  await page.getByRole("radio", { name: /কিউআর/ }).check();
  await page.getByRole("button", { name: /স্ক্যান করুন \(ডেমো\)/ }).click();
  await page.getByRole("button", { name: /চেক আউট করুন/ }).click({ timeout: 4000 });
  await expect(page.getByRole("button", { name: /কাজ শেষ/ })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const sos = page.getByRole("button", { name: /SOS/ }).first();
  await expect(sos).toBeInViewport({ ratio: 1 });
  await sos.click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect(page.getByTestId("sos-hold")).toBeVisible();
});

test("SOS: releasing early cancels", async ({ page }) => {
  await page.goto("/partner");
  await page.getByRole("button", { name: /SOS/ }).first().click();
  const hold = page.getByTestId("sos-hold");
  await hold.hover();
  await page.mouse.down();
  await page.waitForTimeout(400);
  await page.mouse.up();
  await page.waitForTimeout(1600);
  await expect(page.getByText(/জরুরি দলকে জানানো হয়েছে/)).toHaveCount(0);
});

test("overtime demo toggle shows the safety-desk banner", async ({ page }) => {
  await page.goto("/partner");
  await page.getByText(/ডেমো নিয়ন্ত্রণ/).click();
  await page.getByRole("switch", { name: /ওভারটাইম সিমুলেট করুন/ }).click();
  await expect(page.getByText(/নিরাপত্তা ডেস্ককে জানানো হয়েছে; একজন মানুষ খোঁজ নেবেন/)).toBeVisible();
});

test("voice prompt falls back to text without speechSynthesis and throws nothing", async ({ page }) => {
  await page.addInitScript(() => {
    // @ts-expect-error simulating a browser without the Web Speech API
    delete window.speechSynthesis;
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/partner");
  await page.getByRole("radio", { name: /কিউআর/ }).check();
  await page.getByRole("button", { name: /স্ক্যান করুন \(ডেমো\)/ }).click();
  await page.getByRole("button", { name: /চেক আউট করুন/ }).click({ timeout: 4000 });
  await expect(page.getByText(/কাজ শেষ হলে সবুজ বোতাম চাপুন/)).toBeVisible();
  await page.getByRole("button", { name: /শুনুন/ }).click();
  await expect(page.getByText(/কাজ শেষ হলে সবুজ বোতাম চাপুন/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("attendance: hotline-verified row, emoji rating and the salary pay slip", async ({ page }) => {
  await page.goto("/app/attendance");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "১১:৩২" })).toHaveCount(1);
  await expect(page.getByText(/হটলাইনে শিফট যাচাই হয়েছে, সময় সকাল ১১:৩২/).first()).toBeVisible();

  await page.getByRole("button", { name: "ভালো", exact: true }).click();
  await expect(page.getByText(/ধন্যবাদ, রেটিং সংরক্ষিত হয়েছে/)).toBeVisible();

  await expect(page.getByText("৳৮,৩০০").first()).toBeVisible();
  await page.getByRole("button", { name: /এখনই বেতন দিন/ }).click();
  const slip = page.getByRole("dialog");
  await expect(slip.getByText(/পে স্লিপ/).first()).toBeVisible({ timeout: 4000 });
  await expect(slip.getByText("৳৮,৩০০").first()).toBeVisible();
});

test("account: verified phone and address, subscription and help", async ({ page }) => {
  await page.goto("/app/profile");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/পরিবারও যাচাই করা হয়/)).toBeVisible();
  await expect(page.getByText(/৩১ মার্চ ২০২৭/)).toBeVisible();
  await expect(page.locator('main a[href="/support"]')).toBeVisible();
});
