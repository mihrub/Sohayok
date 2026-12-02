# Shohayok Round 1 Mockup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a clickable, bilingual (Bangla/English) static Next.js mockup of Shohayok covering the full golden path across customer, worker and admin surfaces, ready to deploy on Vercel and push to GitHub.

**Architecture:** One Next.js App Router app exported statically. Four route areas (`/`, `/app`, `/partner`, `/admin`). Every screen is a client component that reads typed synthetic data through getters in `src/data/index.ts`, so those getters become API calls after Dec 11. A `LanguageProvider` gives an instant `bn`/`en` toggle backed by typed dictionaries.

**Tech Stack:** Next.js 16.5.0, React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5, sonner 2.0.8, vaul 1.1.2, lucide-react 1.86.0, @fontsource/galada, @fontsource/shrikhand, @fontsource-variable/anek-bangla 5.3.0, Vitest 5.1.2 (pure logic), @playwright/test 1.63.0 (pinned to the preinstalled browser).

**Spec:** `docs/superpowers/specs/2026-12-02-shohayok-round1-mockup-design.md` · Product truth: `PRODUCT.md` · Landing direction contract: `.impeccable/surfaces/src-app-page-tsx.md`

## Global Constraints

- `next.config.ts`: `output: 'export'`, `images: { unoptimized: true }`. No `app/api`, no route handlers, no server actions, no `"use server"`, no fetches to AI services (rules 3.2/5.3 until Dec 11, 12:00 PM).
- Languages: Bangla and English only. Default `bn`. Toggle labels `বাংলা` / `EN`. Bangla numerals ০১২৩৪৫৬৭৮৯ whenever the language is `bn`.
- Palette tokens (in `src/app/globals.css` `@theme`): `--color-green-900 #0B3B2E` (shell), `--color-green-700 #136049`, `--color-marigold #F2A71B` (primary action), `--color-pink #E0457B`, `--color-sky #3FA7D6`, `--color-tin #F4F6F5` (surfaces), `--color-ink #13201B` (text), `--color-alert #C8312B`, `--color-ok #1F8A4C`. No violet and no cream anywhere.
- Fonts: `--font-display-bn: "Galada"`, `--font-display-en: "Shrikhand"`, `--font-sans: "Anek Bangla Variable"`.
- Motion: UI transitions ≤ 250ms with `cubic-bezier(0.23, 1, 0.32, 1)`. Press is `scale(0.97)`. Never animate from `scale(0)`. No fade-in on scroll. Everything off under `prefers-reduced-motion`.
- Copy: nothing invented. Statistics only from PRODUCT.md "Evidence on Hand", with their sources. Persona stories carry a "Illustrative story" / "উদাহরণমূলক গল্প" label. The footer on every shell says the data is synthetic.
- Tap targets ≥ 44px on `/app` and `/partner`. WCAG AA contrast.
- Commits: author `Mihrub Aziz Bhuiyan <201476647+mihrub@users.noreply.github.com>`, Conventional Commit messages, ending with the Claude co-author trailer from the session instructions.

## Review Focus

1. **Long Bangla strings at 320–390px** overflow buttons, cards or tables. Expected: no horizontal scroll on any route in `bn` at 320 and 390. Pinned in Task 14 `no-overflow.spec.ts`.
2. **Cold deep link or reload mid-flow** (`/app/matches`, `/app/book/w-rehana`, `/app/care` opened directly). Expected: the screen renders with the default demo request, not a crash or blank screen. Pinned in Task 14 `deep-links.spec.ts`.
3. **Language persists** across client navigation and a full reload. Pinned in Task 5 `language.spec.ts`.
4. **Unparseable smart request** (blank, or `"hello"`). Expected: a follow-up question plus the manual form, no invented parse. Pinned in Task 4 (unit) and Task 7 (e2e).
5. **Reduced motion.** Expected: every element visible with no animation stuck at opacity 0. Pinned in Task 14 `reduced-motion.spec.ts`.

---

## File Structure

```
src/
  app/
    layout.tsx                 root: fonts, LanguageProvider, Toaster, DemoSwitcher
    globals.css                Tailwind v4 @theme tokens, base, motion utilities
    page.tsx                   landing (Persuade)
    not-found.tsx
    app/layout.tsx             AppShell (customer)
    app/page.tsx               customer home
    app/request/page.tsx       smart request + fair price
    app/matches/page.tsx       top-3 matches
    app/workers/[id]/page.tsx  worker profile (generateStaticParams)
    app/book/[id]/page.tsx     plan picker + payment + confirmation
    app/care/page.tsx          care log + alert + summary + replace
    partner/layout.tsx         PartnerShell
    partner/page.tsx           partner home
    partner/verify/page.tsx    eKYC stepper
    partner/jobs/page.tsx      job inbox + door OTP
    partner/earnings/page.tsx  earnings + payout + statement
    admin/layout.tsx           AdminShell
    admin/page.tsx             impact + business metrics
    admin/verification/page.tsx
    admin/ai/[workerId]/page.tsx  Behind the AI
  components/
    ui/        Button.tsx Card.tsx Badge.tsx Field.tsx Sheet.tsx Stat.tsx Progress.tsx
    brand/     Logo.tsx PanelBorder.tsx TrustPlate.tsx Ornament.tsx
    shell/     AppShell.tsx PartnerShell.tsx AdminShell.tsx LanguageToggle.tsx DemoSwitcher.tsx SyntheticNote.tsx
    features/  (one folder per screen for its non-trivial pieces)
  i18n/
    messages/en.ts  messages/bn.ts  LanguageProvider.tsx  format.ts  types.ts
  data/
    workers.ts requests.ts matches.ts plans.ts careLog.ts earnings.ts jobs.ts impact.ts verification.ts ai.ts index.ts
  types/
    domain.ts
tests/
  unit/   format.test.ts data.test.ts parse.test.ts
  e2e/    *.spec.ts
```

---

### Task 1: Scaffold, tooling, repo

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `.gitignore`, `LICENSE` (MIT, "2026 Shohayok team"), `src/app/layout.tsx`, `src/app/page.tsx` (placeholder heading "Shohayok"), `src/app/globals.css`
- Test: `tests/e2e/smoke.spec.ts`

**Interfaces:** Produces the npm scripts `dev`, `build`, `lint`, `typecheck` (`tsc --noEmit`), `test` (vitest run), `e2e` (`playwright test`). The Playwright `webServer` runs `npx serve out -l 3100` after the build (devDependency `serve`), with `baseURL` `http://localhost:3100`.

- [ ] **Step 1:** `git init -b main` in `/home/user/shohayok`, then set the repo-local `user.name`/`user.email` to the Global Constraints author.
- [ ] **Step 2:** Scaffold with `create-next-app@16.5.0` (TypeScript, App Router, `src/`, Tailwind, ESLint, no Turbopack flags needed). Pin `typescript@5.9.3`. Add `output: 'export'` and `images.unoptimized`.
- [ ] **Step 3:** Write `tests/e2e/smoke.spec.ts`: `test('home renders brand', …)` visits `/` and expects `getByRole('heading', { level: 1 })` to be visible.
- [ ] **Step 4:** Run `npm run build && npx playwright test smoke --trace off`. Expected: PASS, and `out/index.html` exists. If the pinned Playwright cannot find a browser, set `launchOptions.executablePath: '/opt/pw-browsers/chromium'`.
- [ ] **Step 5:** Commit `chore: scaffold Next.js 16 app with static export` (scaffold, LICENSE, gitignore), then `test: add Playwright e2e and Vitest setup` (configs + smoke test). Also commit the existing docs (PRODUCT.md, spec, plan, .impeccable/surfaces) as `docs: add product brief, design spec and build plan`.

### Task 2: Design tokens, fonts, brand primitives

**Files:**
- Modify: `src/app/globals.css`, `src/app/layout.tsx`
- Create: `src/components/ui/{Button,Card,Badge,Field,Sheet,Stat,Progress}.tsx`, `src/components/brand/{Logo,PanelBorder,TrustPlate,Ornament}.tsx`

**Interfaces (Produces):**
- `Button({ variant: 'primary'|'secondary'|'ghost'|'danger', size?: 'md'|'lg', asChild?: false, href?: string, ...ButtonHTMLAttributes })`: renders `<a>` via `next/link` when `href` is given. Primary = marigold on ink text.
- `Card({ as?, className, children })`, `Badge({ tone: 'ok'|'gold'|'silver'|'bronze'|'info'|'alert', icon?, children })`
- `Field({ label, hint?, children })`, `Stat({ label, value, delta?, history?: number[] })` (sparkline as inline SVG when `history` is given), `Progress({ value: number, max?: number, label })`
- `Sheet({ open, onOpenChange, title, children })` wraps vaul `Drawer`
- `TrustPlate({ district: string, plateId: string, score: number, size?: 'sm'|'lg' })`: the signature move. A licence-plate-shaped block (tin-white plate, ink double rule, rounded 6px corners, two rivets). The top line shows the district and `সহায়ক`, the middle the plate ID, the right side the score /100. Values are formatted through `useLang().fmt`.
- `PanelBorder({ children, tone?: 'green'|'tin' })`: painted double-rule frame with `Ornament` floral SVG corners.
- `Logo({ size })`: a wordmark, `সহায়ক` in Galada + `Shohayok` in Shrikhand.

- [ ] **Step 1:** Install `@fontsource/galada @fontsource/shrikhand @fontsource-variable/anek-bangla sonner vaul lucide-react`. Import the fonts in `layout.tsx`. Define the Global Constraints tokens in `@theme`, plus `.press` (active scale 0.97, 160ms) and the reduced-motion override.
- [ ] **Step 2:** Build the primitives above. `TrustPlate` uses `font-variant-numeric: tabular-nums`.
- [ ] **Step 3:** Run `npm run typecheck && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 4:** Commit `feat(ui): add rickshaw-panel design tokens and brand fonts`, then `feat(ui): add core UI primitives and trust plate`.

### Task 3: Bilingual system

**Files:**
- Create: `src/i18n/messages/en.ts`, `src/i18n/messages/bn.ts`, `src/i18n/types.ts`, `src/i18n/format.ts`, `src/i18n/LanguageProvider.tsx`, `src/components/shell/LanguageToggle.tsx`
- Test: `tests/unit/format.test.ts`

**Interfaces (Produces):**
- `type Lang = 'bn' | 'en'`. `type Localized = { bn: string; en: string }`
- `en.ts` exports `const en = { … } as const`; `types.ts` exports `type Messages = DeepStringify<typeof en>`; `bn.ts` exports `const bn: Messages`. A missing key fails `tsc`.
- `format.ts`: `toBanglaDigits(s: string): string`, `formatNumber(n: number, lang: Lang): string`, `formatTaka(n: number, lang: Lang): string`, `formatPercent(n: number, lang: Lang): string`
- `LanguageProvider`: `useLang(): { lang: Lang; setLang(l: Lang): void; t: Messages; pick(l: Localized): string; fmt: { num(n): string; taka(n): string; pct(n): string } }`. Persists to localStorage key `shohayok.lang` inside try/catch and sets `document.documentElement.lang`. The initial render uses `bn`.
- `LanguageToggle()`: a two-segment control with `aria-pressed`.

- [ ] **Step 1: Write the failing tests**

```ts
expect(toBanglaDigits('2499')).toBe('২৪৯৯')
expect(formatTaka(2499, 'bn')).toBe('৳২,৪৯৯')
expect(formatTaka(2499, 'en')).toBe('Tk 2,499')
expect(formatNumber(1250000, 'en')).toBe('1,250,000')
expect(formatPercent(0.84, 'bn')).toBe('৮৪%')
```

- [ ] **Step 2:** Run `npx vitest run tests/unit/format.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `format.ts` (use `Intl.NumberFormat('en-US')`, then map the digits for `bn`), the provider and the toggle. Start the dictionaries with `common` keys (nav, toggle, synthetic note, CTA verbs). Each later task adds its own namespace.
- [ ] **Step 4:** Run the tests and `npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(i18n): add Bangla/English dictionaries, numerals and language provider`.

### Task 4: Domain types and synthetic data layer

**Files:**
- Create: `src/types/domain.ts`, `src/data/*.ts` (see File Structure), `src/data/index.ts`
- Test: `tests/unit/data.test.ts`, `tests/unit/parse.test.ts`

**Interfaces (Produces, from `src/data/index.ts`):**
- `getWorkers(): Worker[]` (9 workers; `w-rehana` is Rehana Akter, Mirpur, Silver caregiver, 6 yrs, trust 86, plate `ঢাকা মেট্রো-স ১২-৩৪৫` / `Dhaka Metro-S 12-345`)
- `getWorker(id: string): Worker | undefined`
- `parseRequest(text: string): ParseResult`, where `ParseResult = { ok: true; request: ParsedRequest; confidence: number } | { ok: false; followUp: Localized }`. This is a canned, keyword-based mock: Bangla or English text mentioning care, attendant or stroke (`আয়া|অ্যাটেনডেন্ট|স্ট্রোক|caregiver|attendant|stroke|elderly|father|আব্বা`) yields the demo request (patient attendant, 12 h day shift, stroke patient, Dhanmondi, female preferred: no preference). Anything else gives `ok: false`.
- `estimateFairWage(r: ParsedRequest): { low: number; high: number; floor: number; breakdown: { label: Localized; amount: number }[] }`. For the demo request: low 14000, high 18000, floor 12000 Tk/month.
- `getMatches(r: ParsedRequest, excludeIds?: string[]): Match[]`: the top 3 by `score` descending. Each `Match = { worker: Worker; score: number; distanceKm: number; reasons: { feature: FeatureKey; label: Localized; contribution: number }[] }`. Contributions sum to the score within ±1. With no exclusions, Rehana is first.
- `getPlans(): Plan[]`: Care Basic 999, Care Plus 2499 (monthly), with durations `one-off | monthly | 3m | 6m | 12m` and discounts 0/0/5/10/15 %.
- `getCareLog(): CareLogEntry[]`, `getCareSummary(): Localized`, `getAlerts(): Alert[]` (includes BP 165/100, which trips the rule BP > 160/100)
- `checkVitals(e: { systolic: number; diastolic: number } | { sugarMmol: number }): Alert | null`: the rule engine from the spec (BP above 160/100, sugar below 4 mmol/L).
- `getJobs(): JobOffer[]`, `getEarnings(): { daily: {date: string; amount: number}[]; monthly: {month: string; amount: number}[]; digitalIncomeMonths: number; payoutMethod: 'bkash'|'nagad' }`
- `getImpactMetrics(): ImpactMetrics` (workersVerified, womenShare, avgHourlyBefore/After, jobsCompleted, workers3mDigitalIncome, each with `history: number[]`), `getBusinessMetrics()` (GMV, bookings, repeatRate, takeRate, replacementRate)
- `getVerificationQueue(): VerificationCase[]` (status `auto-approved | needs-review | rejected`, ocr fields, faceMatch 0–1, flags)
- `getAiBreakdown(workerId: string): AiBreakdown` (ocr fields + confidences, faceMatch, liveness blink count, duplicate search top distances, trust components with weights, ranker contributions)

- [ ] **Step 1: Write the failing tests**

```ts
const p = parseRequest('আব্বার জন্য দিনে ১২ ঘণ্টার আয়া লাগবে, স্ট্রোক পেশেন্ট, ধানমন্ডি')
expect(p.ok).toBe(true)
expect(parseRequest('hello').ok).toBe(false)
expect(parseRequest('   ').ok).toBe(false)
const m = getMatches((p as any).request)
expect(m).toHaveLength(3)
expect(m[0].worker.id).toBe('w-rehana')
expect(m[0].score).toBeGreaterThanOrEqual(m[1].score)
expect(Math.abs(m[0].reasons.reduce((s, r) => s + r.contribution, 0) - m[0].score)).toBeLessThanOrEqual(1)
expect(getMatches((p as any).request, ['w-rehana']).map(x => x.worker.id)).not.toContain('w-rehana')
expect(checkVitals({ systolic: 165, diastolic: 100 })?.severity).toBe('high')
expect(checkVitals({ systolic: 130, diastolic: 85 })).toBeNull()
expect(estimateFairWage((p as any).request).low).toBeGreaterThanOrEqual(estimateFairWage((p as any).request).floor)
```

- [ ] **Step 2:** Run `npx vitest run`. Expected: FAIL.
- [ ] **Step 3:** Implement the types, data and getters. Every data file opens with `// SYNTHETIC DEMO DATA: generated for the Round 1 mockup; not real people.` Worker photos are initials avatars (no stock faces).
- [ ] **Step 4:** Run `npx vitest run && npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(data): add domain types and typed synthetic data layer`.

### Task 5: Shells, navigation and demo switcher

**Files:**
- Create: `src/components/shell/{AppShell,PartnerShell,AdminShell,DemoSwitcher,SyntheticNote}.tsx`, `src/app/{app,partner,admin}/layout.tsx`, stub `page.tsx` for every route in File Structure (heading only, from the dictionary), `src/app/not-found.tsx`
- Test: `tests/e2e/language.spec.ts`, `tests/e2e/routes.spec.ts`

**Interfaces (Produces):** `AppShell` is a phone-width column (`max-w-[440px]`) centred on green-900 on desktop. Its header holds Logo + LanguageToggle; the bottom tab bar has Home / Request / Care / Profile. `PartnerShell` has the same frame with the tabs Home / Jobs / Earnings / Verify. `AdminShell` has a side rail (Impact, Verification, Behind the AI) that becomes a top bar under 768px. `DemoSwitcher` is a floating bottom-left pill that opens a menu of the 3 roles and "Golden path" step links (1–8 from the spec). It is hidden on print.

- [ ] **Step 1: Write the failing tests.** `language.spec.ts`: visit `/app`, expect the `html[lang="bn"]` attribute, click `EN`, expect `html[lang="en"]` and an English heading, navigate to `/app/matches` (still `en`), reload (still `en`). `routes.spec.ts`: for each route in File Structure, `page.goto` returns 200 and an `h1` is visible; `/app/workers/nope` shows the not-found heading.
- [ ] **Step 2:** Build, then run `npx playwright test language routes --trace off`. Expected: FAIL.
- [ ] **Step 3:** Implement the shells and stubs. `generateStaticParams` for `workers/[id]`, `book/[id]` and `ai/[workerId]` come from `getWorkers()`.
- [ ] **Step 4:** Build and run the same tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat(shell): add customer, partner and admin shells with language toggle`, then `feat(demo): add demo switcher for golden-path walkthrough`.

### Task 6: Landing page (Persuade)

Before writing, load the taste skill references `copy.md` and `copy-voice.md` and impeccable `reference/craft-floor.md`. Follow the direction contract in `.impeccable/surfaces/src-app-page-tsx.md`.

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/components/features/landing/{Hero,ProblemSection,HowItWorks,AppPreview,PlansSection,ImpactSection,CloseSection,LandingNav,LandingFooter}.tsx`. Add a `landing` namespace to both dictionaries.
- Test: `tests/e2e/landing.spec.ts`

**Sections, in order (one idea each):**
1. **Hero:** green ground, a `PanelBorder` panel, the hand-lettered h1, a fact line (about 2.5M domestic workers, 80% women, no registration system), and a working `<form>` with a textarea plus mic button plus a marigold submit. Submitting routes to `/app/request?q=<text>`. A sample `TrustPlate` sits under the panel. On load the hero enters once (panel scales from 0.96 with opacity, 400ms).
2. **Problem:** 4 sourced stats (84% informal; about 2.5M domestic workers; under 1% of elderly in formal care; 13.8M elderly rising to 36M by 2050), each with its source name as a link.
3. **How verification works:** NID OCR → face match + blink → duplicate check → Bangla skill interview → trust plate. This is a horizontal process strip, not a card grid.
4. **The app at work:** a phone frame with a live `MatchCard` rendering of Rehana and her "why this match" reasons.
5. **Plans:** Care Basic Tk 999, Care Plus Tk 2,499, placement Tk 1,000, on-demand 15–20%. Note "No cut from the worker's pay." The prices are labelled starting prices.
6. **SDG 8.3:** one sentence from the plan and three platform-level counters (labelled synthetic demo numbers).
7. **For workers / for business:** two doors: `/partner/verify`, `/admin`.
8. **Close + footer:** the synthetic-data note, "Tools and AI used" link to README, MIT.

- [ ] **Step 1: Write the failing test.** `landing.spec.ts`: the h1 is visible; fill the textarea with the demo Bangla sentence and click submit; expect the URL `/app/request?q=` and the textarea there prefilled. Clicking `EN` turns the h1 English.
- [ ] **Step 2:** Build and run it. Expected: FAIL.
- [ ] **Step 3:** Implement the sections. Taste rules: no captions under visuals, a noun in each heading, buttons as verb + object, hover lift of 2px on linked cards.
- [ ] **Step 4:** Build and run it. Expected: PASS. Run `node /root/.claude/skills/taste-skill/scripts/copy-lint.mjs out/index.html --kind software` and fix the FAILs.
- [ ] **Step 5:** Commit `feat(landing): add rickshaw-panel hero with working smart request`, then `feat(landing): add problem, verification, plans and SDG 8.3 sections`.

### Task 7: Customer home and smart request

**Files:**
- Modify: `src/app/app/page.tsx`, `src/app/app/request/page.tsx`
- Create: `src/components/features/request/{RequestComposer,ParsedForm,FairPriceCard,VoiceButton}.tsx`. Add `home` and `request` namespaces.
- Test: `tests/e2e/request.spec.ts`

**Behaviour:**
- **Home:** greeting, two large entry cards (Care placement, On-demand home help) and a category grid (caregiver, patient attendant, nanny, live-in helper; deep cleaning, cooking help, pest control, appliance repair).
- **Request:** the composer prefills from `?q` (read in a client effect via `useSearchParams` inside `<Suspense>`). "Example" chips insert the demo sentence. The voice button simulates recording for 1.5s, then inserts the demo sentence.
- **Parse:** the "Fill form" button calls `parseRequest`. On `ok`, `ParsedForm` reveals its fields one by one (60ms stagger): service, hours, patient condition, area, start date, gender preference. Each field is editable. A confidence chip and `FairPriceCard` show the range plus breakdown and the floor wage. On `!ok`, show the follow-up question and the empty manual form.
- **CTA** "See matches" → `/app/matches`. The parsed request is saved to sessionStorage `shohayok.request` (try/catch). The matches page falls back to the demo request.

- [ ] **Step 1: Write the failing tests.** Demo sentence → click fill → expect the field "Patient attendant" / "রোগী পরিচর্যাকারী" visible and the fair price containing `১৪,০০০`. "hello" → expect the follow-up text visible and no fair price card. Click "See matches" → URL `/app/matches`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): add customer home with service categories`, then `feat(app): add smart request with parsed form and fair-price estimate`.

### Task 8: Matches and worker profile

**Files:**
- Modify: `src/app/app/matches/page.tsx`, `src/app/app/workers/[id]/page.tsx`
- Create: `src/components/features/match/{MatchCard,WhyThisMatch,VerificationTicks}.tsx`. Add `matches` and `profile` namespaces.
- Test: `tests/e2e/matches.spec.ts`

**Behaviour:**
- **Matches:** a summary of the request at the top and three `MatchCard`s ranked 1–3. Each card has an initials avatar, name, trade + level badge, `TrustPlate sm`, distance, rating, and a "Why this match" disclosure with contribution bars per feature (distance, skill level, rating, reliability, language, availability). The buttons are "View profile" and "Book".
- **Profile:** a header with name, area and years. The verification ticks (NID verified, face matched, police clearance uploaded, references checked) each show a date. Skill badges, languages, `TrustPlate lg` with its components, 3 reviews (synthetic) and a sticky "Book {name}" button.

- [ ] **Step 1: Write the failing tests.** Three match cards are present and the first contains "রেহানা". Expanding "why" shows ≥ 4 reason rows. View profile → the URL `/app/workers/w-rehana` and the text "NID" with the verified tick are visible.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): add ranked matches with why-this-match explanations`, then `feat(app): add verified worker profile`.

### Task 9: Booking, plans, sandbox payment

**Files:**
- Modify: `src/app/app/book/[id]/page.tsx`
- Create: `src/components/features/booking/{PlanPicker,DurationPicker,SchedulePicker,PaymentSheet,BookingConfirmed}.tsx`. Add a `booking` namespace.
- Test: `tests/e2e/booking.spec.ts`

**Behaviour:** This is a three-step page (Plan → Schedule → Pay) with a progress indicator.
- **Plan:** Care Basic or Care Plus, plus a duration with its discount. The total updates live.
- **Schedule:** start date chips (next 7 days), shift (day 12h / night 12h / 24h live-in) and a trial-day toggle.
- **Pay:** a sheet with bKash / Nagad / Card (text wordmarks in brand colours, no logo images) and a "SANDBOX" ribbon. "Pay" simulates 1.2s processing, then `BookingConfirmed` appears with the booking ID, OTP for the door check-in, and the "Open care log" → `/app/care` link.

- [ ] **Step 1: Write the failing test.** Choose Care Plus and 6 months; the total shows `৳১৩,৪৯৫` (2499×6×0.9 = 13,494.6, rounded to 13,495). Continue, pick a date, continue, choose bKash, pay. Expect the text "বুকিং নিশ্চিত" and a link to `/app/care`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The total is `Math.round(price * months * (1 - discount))`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): add plan picker, schedule and sandbox payment flow`.

### Task 10: Care log, alerts, AI summary, replacement

**Files:**
- Modify: `src/app/app/care/page.tsx`
- Create: `src/components/features/care/{CareTimeline,VitalsCard,EveningSummary,ReplaceSheet}.tsx`. Add a `care` namespace.
- Test: `tests/e2e/care.spec.ts`

**Behaviour:**
- **Header:** the patient ("Abba, 72"), the caregiver (Rehana, checked in 08:02 with OTP ✓) and a "Shared with Nusrat (Toronto)" chip.
- **Timeline:** today's entries (meals, medicine given/missed, BP and sugar readings, mood, photo slot), each with a time and an icon + word.
- **Alert:** the BP 165/100 entry is marked with the alert colour. On first load, a sonner toast fires: "High BP alert sent to Tanvir and Nusrat".
- **EveningSummary:** a card labelled "AI summary", generated from the structured log, in the current language.
- **Replace:** the "Replace caregiver" button opens `ReplaceSheet`. The user picks a reason (radio) and taps "Find replacement", which shows a new shortlist of 3 from `getMatches(request, ['w-rehana'])` and the note "No extra fee within your plan".

- [ ] **Step 1: Write the failing tests.** A toast containing "BP" is visible. The timeline has ≥ 6 entries. Replace → choose a reason → find, and expect 3 cards with no "রেহানা".
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): add care-log timeline with vitals alert and AI evening summary`, then `feat(app): add one-tap caregiver replacement`.

### Task 11: Partner home and eKYC stepper

**Files:**
- Modify: `src/app/partner/page.tsx`, `src/app/partner/verify/page.tsx`
- Create: `src/components/features/verify/{Stepper,PhoneOtpStep,NidStep,OcrReviewStep,SelfieStep,FaceMatchStep,DuplicateStep,InterviewStep,BadgeStep}.tsx`. Add `partner` and `verify` namespaces.
- Test: `tests/e2e/verify.spec.ts`

**Behaviour:**
- **Partner home:** a greeting for Rehana, `TrustPlate lg` with 2 plain-language tips ("Arrive on time for 3 more jobs to reach 90"), today's job card, and large icon + word actions.
- **Verify:** 8 steps, with a progress bar and a big primary button on each step.
  1. OTP (prefilled `০১৭১১-XXXXXX`, 6-digit OTP boxes autofilled on "Send").
  2. NID front/back as illustrated card placeholders. "Take photo" simulates a capture.
  3. OCR fields (name, NID no., DOB) with confidence %, all editable.
  4. Selfie: a camera frame and a "Blink twice" prompt; the blink count goes to 2.
  5. Face match 0.94 against a threshold of 0.80 → pass.
  6. Duplicate check: "No matching face or NID among 512 workers".
  7. Skill interview: 3 Bangla scenario questions with a record button (simulated); score 78 → Silver.
  8. Silver caregiver badge plus trust plate 86 and the "Go to jobs" button.

- [ ] **Step 1: Write the failing test.** Click through all steps with the primary button and expect the text "সিলভার" and the trust plate score `৮৬`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The step state lives in a `useReducer`, and each step's simulated work has a `setTimeout` of at most 1200ms.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(partner): add partner home with trust score tips`, then `feat(partner): add eKYC verification stepper with skill interview`.

### Task 12: Partner jobs and earnings

**Files:**
- Modify: `src/app/partner/jobs/page.tsx`, `src/app/partner/earnings/page.tsx`
- Create: `src/components/features/jobs/{JobOfferCard,DoorOtp}.tsx`, `src/components/features/earnings/{EarningsChart,PayoutCard,Statement}.tsx`. Add `jobs` and `earnings` namespaces.
- Test: `tests/e2e/partner.spec.ts`

**Behaviour:**
- **Jobs:** offers show pay up front (`৳…/মাস`), area, distance, shift, and an expiry countdown. Accepting moves a job to "Accepted" and shows the `DoorOtp` input. Entering `4821` checks her in, with the check-in time shown.
- **Earnings:** a month/day segmented control with a bar chart (inline SVG, no chart library) and the total. The payout card offers bKash (default) / Nagad. "Download statement" opens a printable statement view (`window.print()`). "6 months of digital income" is shown as an SDG badge.

- [ ] **Step 1: Write the failing tests.** Accept the first offer, enter OTP 4821, and expect "চেক-ইন সম্পন্ন". On the earnings page, the chart is visible with ≥ 6 bars and a bKash payout.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(partner): add job inbox with door OTP check-in`, then `feat(partner): add earnings, payout and income statement`.

### Task 13: Admin impact, verification queue, Behind the AI

**Files:**
- Modify: `src/app/admin/page.tsx`, `src/app/admin/verification/page.tsx`, `src/app/admin/ai/[workerId]/page.tsx`
- Create: `src/components/features/admin/{ImpactGrid,BusinessMetrics,QueueTable,CaseDrawer,AiPanel}.tsx`. Add an `admin` namespace.
- Test: `tests/e2e/admin.spec.ts`

**Behaviour:**
- **Impact:** an "SDG 8.3 · indicator 8.3.1" header and 6 `Stat`s with sparklines (workers verified, % women, average hourly earning before→after, jobs completed, workers with 3+ months of digital income, active workers with 4+ jobs/week). Below that, the business metrics row. A "Synthetic demo data" chip is shown.
- **Verification:** filter tabs (All / Needs review / Auto-approved). The table has columns worker, submitted, OCR confidence, face match, flags, status. A row click opens a drawer with the fields and Approve / Reject (local state).
- **Behind the AI:** for the chosen worker, 5 panels: OCR fields + confidence; face-match score vs threshold; liveness (blinks); duplicate search with the nearest 3 distances; trust score components (weights × values = 86); ranker feature contributions for the demo request. Each panel names its model (PaddleOCR, ArcFace, MediaPipe, vector search, LightGBM) as **planned** and labels the values synthetic.

- [ ] **Step 1: Write the failing tests.** Impact shows the text "8.3.1" and 6 stats. Verification "Needs review" filters to rows that all have the status needs-review. `/admin/ai/w-rehana` shows "0.94" and the trust total `86`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The admin shell uses the desktop density, with the standard table and tab controls.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(admin): add SDG 8.3 impact and business metrics dashboard`, `feat(admin): add verification queue`, then `feat(admin): add Behind the AI explainer page`.

### Task 14: Golden path, robustness, polish and docs

**Files:**
- Create: `tests/e2e/{golden-path,no-overflow,deep-links,reduced-motion}.spec.ts`, `README.md`, `DESIGN.md` (via the impeccable documenter flow), `public/manifest.webmanifest`, `src/app/icon.svg`
- Modify: any screen that the checks flag

- [ ] **Step 1: Write the tests.**
  - `golden-path.spec.ts` runs spec steps 1–8 in one test: verify → request → matches → book → care alert → replace → admin impact.
  - `no-overflow.spec.ts`: for each route × `bn`/`en` × widths 320/390/1440, `document.documentElement.scrollWidth <= innerWidth`.
  - `deep-links.spec.ts`: a fresh context hitting `/app/matches`, `/app/book/w-rehana` and `/app/care` renders an h1 with no console errors.
  - `reduced-motion.spec.ts`: `reducedMotion: 'reduce'`; on `/` and `/app/request` after a parse, every `[data-reveal]` has computed opacity `1`.
- [ ] **Step 2:** Build and run the whole e2e suite. Fix the failures.
- [ ] **Step 3:** Skill passes:
  - `impeccable detect --json` over `src/`, fixing the mechanical findings;
  - taste `copy-lint` on `out/index.html`;
  - Emil `review-animations` read-through of the motion code;
  - Playwright screenshots of every route at 390 and 1440 into `.impeccable/review/`, read once, with gaps fixed in one batch;
  - the impeccable finish review (a fresh reviewer agent) and its documenter → `DESIGN.md` + `.impeccable/design.json`.
- [ ] **Step 4:** Write `README.md` with these sections: problem, solution, features by surface, routes, architecture (planned stack from the spec), run locally, the synthetic data note, the "Tools and AI used" list (Claude Code, impeccable, taste-skill, Emil Kowalski skills, Playwright, Next.js, Tailwind, sonner, vaul, lucide, Fontsource fonts), team and license.
- [ ] **Step 5:** Run `npm run typecheck && npm run lint && npm test && npm run build && npx playwright test --trace off`. Expected: all green.
- [ ] **Step 6:** Commit `test: add golden-path, overflow, deep-link and reduced-motion e2e`, `fix: …` (one per flagged issue group), `docs: add README with tools and AI used`, then `docs: add DESIGN.md design system record`.

### Task 15: Handoff

- [ ] **Step 1:** `git log --oneline` shows ≥ 15 commits, all with the user as author. `git status` is clean.
- [ ] **Step 2:** Either push `main` to the empty GitHub repo the user names (attach via add_repo with push access), or create `shohayok.bundle` with `git bundle create shohayok.bundle --all` in the working directory and give the user the `git clone shohayok.bundle` / `git remote add origin` / `git push -u origin main` commands.
- [ ] **Step 3:** Give the Vercel deploy steps: import the repo; the framework preset is Next.js; output is the default with `output: 'export'`.
