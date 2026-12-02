# Shohayok Round 1 Mockup, Plan v2 (Tasks 6–16)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Finish the clickable bilingual mockup so it follows the user's Complete Guide exactly (spec v2), building on the completed Tasks 1–5 of plan v1.

**Architecture:** As in v1: Next.js static export, client screens reading typed synthetic data through `@/data` getters (deep copies), the `useLang()` bilingual layer, the rickshaw-panel tokens and primitives, and `PhoneShell` (app/partner) and `AdminShell`.

**Tech Stack:** unchanged (v1 header).

**Spec:** `docs/superpowers/specs/2026-12-02-shohayok-round1-mockup-design-v2.md` (binding scope) + `docs/superpowers/specs/2026-12-02-shohayok-round1-mockup-design.md` (visual/tech §3, §6–§10). Product facts: `PRODUCT.md`.

## Global Constraints

All v1 Global Constraints still apply (static export with no API/server code; bn default with Bangla numerals in lakh grouping; palette tokens only, no violet or cream; fonts; motion ≤ 250ms ease-out, press 0.97, reduced motion; nothing invented and demo numbers labelled; tap ≥ 44px; WCAG AA; `data-reveal` on entrance elements; the commit trailer). In addition:
- Every price, wage target, tier-pay figure and impact number shows a label: "Demo data" / "ডেমো তথ্য" or "Assumption, to be tested in pilot" / "অনুমান, পাইলটে যাচাই হবে".
- Never say the AI rejects or bans anyone: "AI flags, a person decides" / "এআই চিহ্নিত করে, সিদ্ধান্ত নেন মানুষ".
- Copy for the two landing buttons is exact: "I need help" / "আমার সাহায্য দরকার", "I want to work" / "আমি কাজ করতে চাই".
- The hotline number shown everywhere is `16XXX`, written as `১৬XXX` in bn, labelled "demo hotline".

## Review Focus

1. **Calculator inputs at the edges** (0 tasks selected, 1 hour, 12 hours, 4BHK + baby care): expected no NaN, low ≥ floor, values update live. Unit test in Task 6, e2e in Task 8.
2. **Deep links / reload mid-flow** (`/app/contract/w-rehana`, `/app/matches`, `/partner/verify`, `/partner/hotline` opened cold): expected to render with demo defaults. e2e in Task 15.
3. **The IVR simulator driven only by keyboard keys 1/2/9** (a real keyboard as well as clicks), plus restarting a scenario mid-call: expected a clean state, no duplicate transcript lines. e2e in Task 12.
4. **Long Bangla strings at 320/390** in the contract, the verification stepper and admin tables: expected no horizontal page scroll (tables scroll inside their own container). e2e in Task 15.
5. **speechSynthesis missing** (headless Chromium, many Android browsers): expected the voice prompt falls back to visible text with no error. e2e in Task 11 (`window.speechSynthesis` deleted).

---

### Task 6: Data layer v2

**Files:** Modify `src/types/domain.ts`, `src/data/index.ts`, `src/data/workers.ts`, `src/data/matches.ts`, `src/data/plans.ts`, `src/data/metrics.ts`, `src/data/verification.ts`. Create `src/data/{services,calculator,booking,contract,shifts,ivr,score,wallet,benefits,support,admin,impact}.ts`. Delete `src/data/{care,ai,jobs,requests}.ts` and their getters/tests (keep `DEMO_REQUEST` only if renamed to `DEMO_BOOKING`). Test: `tests/unit/{calculator,data-v2}.test.ts` (update `data.test.ts`).

**Interfaces (Produces, from `@/data`, all returning deep copies):**
- `type ServiceId = 'part-time'|'daily-cook'|'japa'|'elderly-care'|'instant'`. `getServices(): Service[]`, with `{ id, name: Localized, tasks: Localized, icon: string (lucide name) }`, in the spec v2 §5 order.
- `type AreaId = 'gulshan'|'banani'|'dhanmondi'|'uttara'|'mirpur'|'mohammadpur'`. `AREA_RATES` (৳/hour): gulshan 90, banani 90, dhanmondi 80, uttara 75, mirpur 65, mohammadpur 65. `getAreas(): {id, name: Localized}[]`.
- `type FlatSize = '1bhk'|'2bhk'|'3bhk'|'4bhk'` with factors 0.9 / 1.0 / 1.15 / 1.3.
- `type TaskId = 'sweep-mop'|'dishes'|'laundry'|'cooking'|'baby-care'|'elderly-care'`, with premiums 0 / 0 / 0 / 0.10 / 0.25 / 0.25 (the highest premium applies once, not summed).
- `calculateHousehold(i: { area: AreaId; flat: FlatSize; tasks: TaskId[]; hoursPerDay: number }): { salary: { low: number; mid: number; high: number }; floor: number; subscriptionPerQuarter: 1800; subscriptionPerMonthEquivalent: 600; welfareFundPerQuarter: 450 }`
  - `mid = round100(hours × 26 × AREA_RATES[area] × flatFactor × (1 + maxPremium))`
  - `low = max(round100(mid × 0.9), floor)`, `high = round100(mid × 1.1)`
  - `floor = hours × 26 × 60`
  - `hoursPerDay` is clamped to 1–12. With 0 tasks it still computes, using premium 0.
- `type Schedule = 'part-time'|'full-time'|'live-in'|'instant'`. `BookingRequest = { service: ServiceId; schedule: Schedule; area: AreaId; flat: FlatSize; tasks: TaskId[]; hoursPerDay: number; startTime: '08:00'; specialNeeds: Localized | null; language: 'bn'|'en'|'any'; genderPreference: 'female'|'male'|'any' }`. `DEMO_BOOKING` (frozen) = part-time, part-time, dhanmondi, 2bhk, ['sweep-mop','dishes'], 4, '08:00', null, 'bn', 'female'.
- `getMatches(b: BookingRequest, excludeIds?: string[]): Match[]`: top 3. `Match` gains `expectedWage: number` and `distanceKm`. Reasons keep 6 features: `distance|skill|rating|reliability|language|availability`, summing to the score as before. `w-rehana` is first for `DEMO_BOOKING`, at distance 1.8 km.
- `getFairWage(b: BookingRequest)` = `calculateHousehold` for the booking's fields (one source of truth).
- `Worker` changes: `services: ServiceId[]` replaces `trades`. `tier: 1|2|3` and `badge: 'bronze'|'silver'|'gold'` replace `skillLevel` (rename usages). `certificates: Localized[]`. `visibleFields: ('phone'|'address'|'age'|'photo')[]`. Rehana Akter: Mohammadpur, services ['part-time','daily-cook','elderly-care'], badge silver, tier 2, 6 yrs, rating 4.8, 64 confirmed shifts, trust 86.
- `getContract(workerId: string, b: BookingRequest): Contract` = `{ id: 'SH-2026-0412', worker, household: {name: Localized (Tanvir Ahmed / তানভীর আহমেদ), area}, wage: number (the calculator mid, 8300 for the demo), hours: {start:'08:00', end:'12:00'}, duties: Localized[], leave: Localized, notice: Localized, trialDay: true, replacementGuarantee: true, stepneyAddOn: {price: 500, perMonth: true, comingNext: true} }`
- `getShifts(): Shift[]` (this week's 6). `Shift = { date, start, end, checkIn?: {time, method: 'qr'|'otp'|'missed-call'}, checkOut?: {...}, confirmation?: {channel: 'app'|'hotline', result: 'green'|'yellow', time}, overtimeAlert?: boolean }`. Today: check-in 07:58 via OTP, hotline confirmation green at 11:32.
- `getIvrScenarios(): IvrScenario[]` with ids `'confirm'|'problem'|'checkin'|'sos'`. Each has `lines: {speaker: 'ivr'|'worker'|'agent'|'system', text: Localized, key?: '1'|'2'|'9'}[]` and `outcome: Localized`. 'problem' includes the speech transcript "আজ দুই ঘণ্টা বেশি কাজ করেছি, বাড়তি টাকা দেয়নি" with `sentiment: {label: Localized, distress: 'medium', topics: Localized[] (extra unpaid work, payment dispute)}`, then the handoff to agent "Shirin (support)". Both 'confirm' and 'problem' include the welfare questions (paid? felt safe?).
- `getScore(workerId)`: `{ before: 81, after: 86, components: {key, label: Localized, weight, value}[] (weighted sum = after ±1), tier: 2, tiers: {tier: 1|2|3, name: Localized, rule: Localized, projectedPay: {low, high}}[], nextStep: Localized, reviews, flaggedReview: {...}, appealable: true }`. Tier names: Verified Starter / যাচাইকৃত শুরু, Trusted Pro / বিশ্বস্ত প্রো, Certified Specialist / সার্টিফায়েড বিশেষজ্ঞ.
- `getTraining()`: 5 lessons (hygiene, cooking, childcare, elder care, first aid / workplace rights), with fields completed/score/certificate.
- `getWallet(workerId)`: `{ balance, savings, payouts: {date, amount, channel: 'bkash'|'nagad'|'dbbl', status}[], payslips: {month, gross, deductions: 0, net, voiceReceipt: Localized}[], advance: {eligible: true, limit: 3000}, loan: {eligible: true, limit: 10000, interest: 0} }`
- `getBenefits(): Benefit[]`, `{ id: 'insurance'|'education'|'loans'|'hygiene'|'medicine'|'career'|'protections', title, summary, points: Localized[], status: 'active'|'eligible'|'coming-next', unlockRule?: Localized }`
- `getSupportThread()`: scripted chatbot turns. `getCases()`: grievance cases `{id, type, owner, status: 'open'|'in-progress'|'resolved', deadline}`.
- `getAdminOverview()`: `{ queue: {pending, autoCleared, needsReview}, liveBookings, activeShifts, sos: {...}[], complaints: {...}[], fraudFlags: {...}[], revenue: {subscriptions, quarterRevenue, welfareFund, welfareUsed: {insurance, kits, loans, education}} }`
- `getVerificationQueue()`: each case gains `tamper: 'clear'|'suspicious'` and `age: number`. It includes one under-age case (age 16, status `'blocked-review'`).
- `getHotlineLogs()`: 8 calls `{time, worker, key, transcript?: Localized, sentiment?: 'calm'|'distress', handoff: boolean, outcome: Localized}`.
- `getImpact()`: `{ sdgs: {goal: 1|3|4|5|8|10|16 (1 and 3 combined as '1-3'), title: Localized, metrics: {label: Localized, value: number, unit?: '%'|'৳'|'', history: number[]}[]}[], business: {...} }`, pilot-scale numbers.

- [ ] **Step 1:** Write the failing tests:
  - `calculateHousehold({area:'dhanmondi',flat:'2bhk',tasks:['sweep-mop','dishes'],hoursPerDay:4})` → `{salary:{low:7500,mid:8300,high:9200}, floor:6240, subscriptionPerQuarter:1800}`.
  - With baby-care → mid `round100(8320*1.25)=10400`.
  - With 1 hour → low ≥ floor.
  - With hours 0 → clamped to 1.
  - `getMatches(DEMO_BOOKING)[0].worker.id==='w-rehana'` and the reasons sum to the score.
  - `getContract('w-rehana',DEMO_BOOKING).wage===8300`.
  - `getScore('w-rehana').after===86` and its tier `===2`.
  - The IVR 'problem' scenario contains a line with `speaker==='agent'`.
  - The verification queue has a case with age < 18 and status `'blocked-review'`.
  - Deep-copy isolation still holds.
- [ ] **Step 2:** Run `npx vitest run`. Expected: FAIL.
- [ ] **Step 3:** Implement. Keep the SYNTHETIC header on every data file.
- [ ] **Step 4:** Run vitest, typecheck and lint. Expected: PASS. The stub pages still compile (fix imports of the removed getters).
- [ ] **Step 5:** Commit `feat(data): add household calculator, booking, contract and shift data` and `feat(data): add IVR, score, wallet, benefits, admin and impact data`.

### Task 7: Routes, navigation, login and consent

**Files:** Delete route dirs `src/app/app/{request,care,book/[id]}`, `src/app/admin/ai`, `src/app/partner/{jobs,earnings}`. Create stubs for `src/app/app/{book,attendance}/page.tsx`, `src/app/app/contract/[id]/page.tsx` (generateStaticParams from getWorkers, dynamicParams false), `src/app/partner/{join,hotline,score,wallet,benefits}/page.tsx`, `src/app/admin/hotline/page.tsx`, `src/app/impact/page.tsx` (its own simple public layout: LandingNav-style header + footer), `src/app/support/page.tsx` (PhoneShell). Create `src/app/login/page.tsx` + `src/components/features/login/{PhoneStep,OtpStep,RoleStep,ConsentStep}.tsx`. Modify `PhoneShell` tabs, `AdminShell` nav, `DemoSwitcher` steps and dictionaries. Test: update `tests/e2e/routes.spec.ts`, create `tests/e2e/login.spec.ts`.

**Nav:**
- Household tabs: Home `/app`, Book `/app/book`, Attendance `/app/attendance`, Account `/app/profile`.
- Worker tabs: Home `/partner`, Hotline `/partner/hotline`, Score `/partner/score`, Wallet `/partner/wallet`.
- Admin nav: Overview `/admin`, Verification `/admin/verification`, Hotline `/admin/hotline`, SDG impact `/impact`.
- DemoSwitcher "Demo path": spec v2 §3 steps 1–6 with their routes, plus the 3 roles and Login.
- Every shell header gets a small "Help" link to `/support`.

**Login:**
- Phone `01XXXXXXXXX` (11 digits starting 01, validated) → "Send OTP" → 6 boxes autofill `482913` after 800ms (demo) → "Verify".
- Role cards: Household / Worker / Admin. The query `?role=` preselects one.
- Consent screen in plain Bangla: what we collect (phone, NID for workers, check-in location only at check-in/out) and why, with "I agree" / "Not now".
- "I agree" routes to `/app`, `/partner/join` or `/admin`. The language choice is already persisted by LanguageProvider; show "Language saved: বাংলা".

- [ ] **Step 1:** Tests:
  - `routes.spec.ts`: every route in spec v2 §4 returns an h1; the removed routes return the not-found h1; `/app/contract/nope` gives not-found.
  - `login.spec.ts`: fill phone `01711000000` → send → OTP autofills → verify → choose Worker → consent agree → URL `/partner/join`. An invalid phone `123` shows an error, not the OTP step.
- [ ] **Step 2:** Build and run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Build, then run the full e2e. Expected: PASS.
- [ ] **Step 5:** Commit `refactor(routes): restructure routes to the household work platform plan` and `feat(auth): add OTP login with role choice and consent screen`.

### Task 8: Landing page with ৳ calculator

Load the taste skill, impeccable craft-floor and the direction contract (as v1 Task 6). Persuade mode.

**Files:** `src/app/page.tsx`, `src/components/features/landing/{LandingNav,Hero,ServiceCards,HowItWorks,Calculator,TrustStrip,ImpactStrip,Hotline,LandingFooter}.tsx`, `landing` namespace. Test: `tests/e2e/landing.spec.ts`.

**Sections:**
1. **Hero:** a painted panel; h1 from the one-line pitch; the two big buttons (exact copy); a sample TrustPlate; and a fact line from PRODUCT.md evidence (~2.5M domestic workers, 80% women, no registration system, with source).
2. **Service cards:** the 5 from `getServices()`. Each card links to `/app/book?service=<id>`.
3. **How it works:** 3 steps: Verify (ID, face, badge) → Match and contract (fair wage) → Work safely and get paid (check-in, hotline, bKash).
4. **Calculator:** inputs are area (select), flat size (segmented 1–4 BHK), tasks (checkbox chips) and daily hours (stepper 1–12). Outputs side by side: **Helper's monthly salary** `৳low–high` (mid emphasised) with "100% goes to the worker", and the **Platform subscription** `৳১,৮০০ / quarter`, with what it pays for (verification, replacements, safety monitoring, welfare package) and the welfare-fund share. Labelled as an assumption. A "Book with this estimate" link goes to `/app/book` with the inputs as query params.
5. **Trust strip:** verified workers, families served, average rating, from `getImpact().business`, labelled demo.
6. **Impact strip:** SDG 1, 3, 4, 5, 8, 10, 16 chips → `/impact`.
7. **Hotline:** the demo hotline number and a **Call me back** form (phone plus preferred time). Submitting shows an inline confirmation "We'll call you within 30 minutes (demo)".
8. **Footer:** synthetic note, README "Tools and AI used" link (TODO placeholder), MIT, © 2026 Shohayok team.

- [ ] **Step 1:** Tests:
  - h1 visible; "আমার সাহায্য দরকার" links to `/login?role=household`; "আমি কাজ করতে চাই" links to `/partner/join`.
  - Calculator defaults (Dhanmondi, 2BHK, sweep-mop + dishes, 4h) show `৳৭,৫০০` and `৳৯,২০০` and `৳১,৮০০`.
  - Adding baby-care changes the mid to `১০,৪০০`.
  - Call-me-back submit shows the confirmation.
  - EN toggle makes the h1 English.
- [ ] **Step 2:** Build and run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Build and run. Expected: PASS. Run taste copy-lint on `out/index.html` (`--kind software`) and fix the FAILs. Screenshots at 390 and 1440 (bn/en), fixing what's off.
- [ ] **Step 5:** Commit `feat(landing): add hero with I need help / I want to work and service cards`, then `feat(landing): add fair-wage calculator, trust and impact strips and call-back hotline`.

### Task 9: Worker registration and AI verification

**Files:** `src/app/partner/join/page.tsx`, `src/app/partner/verify/page.tsx`, `src/components/features/join/{JoinForm,VoiceFieldButton}.tsx`, `src/components/features/verify/*` (stepper and steps), `src/components/features/verify/{GatePassQr,PoliceForm}.tsx`, namespaces `join` and `verify`. Test: `tests/e2e/verify.spec.ts`.

**Behaviour:**
- **Join:** the 8 fields (spec v2 §4). Each field has a mic button. Clicking it shows "listening…" for 1s, then fills Rehana's value in the current language (`রেহানা আক্তার`, 29, মোহাম্মদপুর, …). A "Fill all by voice" button does the whole form. A "Register by phone call" card shows the hotline, and an "Assisted centres" card lists 2 partner NGO points (named generically, e.g. "Partner NGO point, Mohammadpur"). "Continue to verification" → `/partner/verify`.
- **Verify:** steps per spec v2 §4. Each check shows its result chip and a "why" line.
  - OCR fields with confidence.
  - Face match 0.94 vs threshold 0.80, liveness with 2 blinks.
  - Tamper: clear.
  - NID database: "Simulated. The real check goes through an approved partner (Porichoy/EC)."
  - Age 29 → 18+ ✓.
  - Duplicate: none among 512.
  - Extras: a local reference (ward councillor) added → **Silver**.
  - Then the TrustPlate and the badge card, the **Gate-pass QR** (an SVG QR-like pattern generated deterministically from the worker id; label "Scan at building gate"), and the "Download police registration form" preview (a filled form view, "Helper document, not an official submission").
  - A "Human in the loop" note on any doubtful check.
- [ ] **Step 1:** Tests:
  - On join, "Fill all by voice" fills the name field with "রেহানা আক্তার". Continue → `/partner/verify`.
  - On verify, clicking through all steps shows "সিলভার", the gate pass `[data-testid=gate-pass]` and the police form heading.
  - The age step shows "১৮+".
- [ ] **Step 2:** Build and run. Expected: FAIL.
- [ ] **Step 3:** Implement. Simulated waits ≤ 1200ms. The stepper is a `useReducer`.
- [ ] **Step 4:** Build and run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(partner): add voice-first worker registration` and `feat(partner): add AI verification stepper with trust badge, gate pass and police form`.

### Task 10: Booking, matching, profile, contract and subscription

**Files:** `src/app/app/{page,book,matches}/…`, `src/app/app/workers/[id]/page.tsx`, `src/app/app/contract/[id]/page.tsx`, `src/components/features/{booking,match,contract}/*`, namespaces `home`, `book`, `matches`, `profile`, `contract`. Test: `tests/e2e/booking.spec.ts`.

**Behaviour:**
- **Household home `/app`:** active-helper card (Rehana, TrustPlate sm), today's shift status from `getShifts()`, next salary date, and quick actions (Book helper, Attendance, Help).
- **Book:** the spec v2 fields. Prefill from query params (from the landing calculator or a service card), otherwise `DEMO_BOOKING`. A live fair-wage preview uses `getFairWage`. "Find helpers" saves the booking to sessionStorage `shohayok.booking` (try/catch) → `/app/matches`.
- **Matches:** the fair-wage guide card (range + floor + "AI suggests, you both agree the final wage") and 3 ranked cards (initials, badge, tier, rating, skills, expected wage, distance, TrustPlate sm, "Why this match" contribution bars). Actions: View profile, Choose.
- **Profile:** CV layout: skills, badge, tier, ratings, certificates, a "Shown by worker's choice" chip list, and reviews.
- **Contract:** a plain-Bangla contract card (wage editable within low–high with the floor enforced, hours 8:00 AM–12:00 PM, duties, leave, notice), trial day, replacement guarantee, and Stepney add-on (Coming next). The flow: household "Accept with OTP" (OTP autofill) → "Waiting for worker…" → worker accepted (simulated, 1s) → **Subscription** ৳১,৮০০/quarter with bKash / Nagad / Card (SANDBOX ribbon) → Pay (1.2s) → confirmation (contract ID SH-2026-0412, start date, "View attendance" → `/app/attendance`).
- [ ] **Step 1:** Test: `/app/book` → Find helpers → 3 cards, the first containing "রেহানা" and the fair-wage text `৳৭,৫০০`. Choose the first → `/app/contract/w-rehana`. Accept → OTP → worker accepted → pick bKash → pay → see "চুক্তি সম্পন্ন" and contract ID `SH-2026-0412`. Setting the wage below the floor shows an error and disables accept.
- [ ] **Step 2:** Build and run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Build and run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(app): add household home and booking form with fair-wage preview`, `feat(app): add ranked matches and worker CV profile`, and `feat(app): add digital contract with OTP and subscription payment`.

### Task 11: Attendance, task confirmation and safety shield

**Files:** `src/app/partner/page.tsx`, `src/app/app/{attendance,profile}/page.tsx`, `src/components/features/shift/{CheckInCard,TaskConfirm,SosButton,OvertimeBanner,VoicePrompt}.tsx`, `src/components/features/attendance/{ShiftTable,EmojiRating,SalaryCard,PaySlip,MonthlyReview}.tsx`, namespaces `shift`, `attendance`, `account`. Test: `tests/e2e/shift.spec.ts`.

**Behaviour:**
- **Worker home:**
  - Today's shift card (household area, 8:00 AM–12:00 PM). Check-in method tabs: QR (shows a "scan" frame and simulates), OTP (enter `4821`), Missed call (shows the hotline and "Missed call received ✓"). The location note reads "Location checked only now, with your consent".
  - After check-in, "Check out".
  - At check-out, the **task confirmation** appears with big icons: Green "কাজ শেষ" / Yellow "সমস্যা বা বাড়তি কাজ" / a voice-note button (simulated recording). `VoicePrompt` plays the Bangla prompt via `speechSynthesis` when it exists, otherwise it shows the text.
  - Yellow → "A support agent will call you" plus a link to `/support`.
  - The **SOS** button is red, fixed and reachable. Pressing it asks to confirm by holding 1.5s (`aria-describedby` instructions), then "Emergency team alerted; your last verified workplace was shared with your emergency contact".
  - A demo toggle "Simulate overtime" shows the overtime banner (20 min past end; "Safety desk notified; a person will follow up").
- **Household attendance:**
  - This week's shifts table (check-in/out times and methods, confirmation channel), with today's highlighted row "Shift verified via hotline at 11:32 AM".
  - EmojiRating (5 emojis, one tap → "Thanks, rating saved").
  - Salary card: ৳8,300 scheduled for the 1st to Rehana's bKash, "Pay salary now" (sandbox), then a pay slip modal visible to both sides.
  - Monthly review form (stars + text), plus "Rate how the household treats the worker" explained as two-way.
- **Account:** verified phone + address, language, subscription status (active until 31 Mar 2027), help link.
- [ ] **Step 1:** Tests:
  - Worker home: OTP tab → enter 4821 → checked in → check out → press Green → "নিশ্চিত হয়েছে".
  - SOS hold → alert text visible.
  - With `window.speechSynthesis` deleted via addInitScript, the voice prompt text is visible and there are no page errors.
  - Attendance: the row with "১১:৩২" exists; an emoji click shows the saved text; pay salary → the pay slip is visible.
- [ ] **Step 2:** Build and run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Build and run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(partner): add check-in/out, task confirmation and SOS safety shield`, then `feat(app): add household attendance, emoji rating and salary pay slip`.

### Task 12: Button-phone hotline (IVR) simulator (signature feature)

**Files:** `src/app/partner/hotline/page.tsx`, `src/components/features/ivr/{ButtonPhone,Keypad,CallTranscript,AgentPanel,ScenarioPicker}.tsx`, an `ivr` namespace. Test: `tests/e2e/ivr.spec.ts`.

**Behaviour:**
- A scenario picker: Shift-end confirmation, Report a problem, Missed-call check-in, SOS.
- A **button phone** drawn in CSS/SVG: a small LCD screen showing the caller "Shohayok 16XXX", a call timer, and a 12-key keypad that is real buttons and also listens to keyboard keys 0–9, *, #.
- The call plays the scenario's lines into the transcript one by one (500ms apart, `aria-live="polite"`), using speechSynthesis for the IVR lines when available.
  - Confirm: press 1 → "Logged. Household notified" → welfare questions answered by key presses (1 yes / 2 no) → outcome card "Shift verified via hotline at 11:32 AM" with a link to the household attendance.
  - Problem: press 2, or "Speak after the beep" → the transcript of the speech → the **AI analysis** chip (sentiment: distress medium; topics: extra unpaid work, payment dispute) → "Transferring to a live agent…" → the AgentPanel shows agent Shirin joining with 2 lines → case created (#C-1042) → link to `/support`.
  - Missed-call check-in: "Missed call received, check-in confirmed 07:58".
  - SOS: press 9 → emergency flow.
- "Restart" resets the state cleanly.
- A side note: "Key presses first, speech is an extra (dialects)".
- [ ] **Step 1:** Tests:
  - Choose confirm → click call → `keyboard.press('1')` → the transcript contains "লগ করা হয়েছে" and the outcome shows "১১:৩২".
  - Choose problem → press 2 → the agent panel shows "শিরিন".
  - Restart mid-call clears the transcript lines (count 0).
  - The SOS scenario with key 9 shows the emergency text.
- [ ] **Step 2:** Build and run. Expected: FAIL.
- [ ] **Step 3:** Implement. One reducer drives the call state. Clear timers on restart and on unmount.
- [ ] **Step 4:** Build and run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(partner): add button-phone IVR hotline simulator with human handoff`.

### Task 13: Trust Score, career tiers, training, wallet and benefits

**Files:** `src/app/partner/{score,wallet,benefits}/page.tsx`, `src/components/features/{score,wallet,benefits}/*`, namespaces `score`, `wallet`, `benefits`. Test: `tests/e2e/career.spec.ts`.

**Behaviour:**
- **Score:**
  - TrustPlate lg animating 81 → 86 once (`data-reveal`; static 86 under reduced motion).
  - The components breakdown (weights × values).
  - The tier ladder of 3 rungs, with Tier 2 "reached" (64 shifts, 4.8) and Tier 3's next step "Complete the Elder Care course to reach Tier 3".
  - Projected pay per tier, labelled "Target, not a guarantee".
  - Reviews list with one AI-flagged suspicious review ("Repeated one-star reviews from one customer; a person will check") and an **Appeal** button → confirmation.
  - The training list (5 lessons: completed/score/certificate, "Start quiz" simulated).
- **Wallet:**
  - Balance and savings.
  - Payout list (bKash / Nagad / DBBL).
  - Pay slips with "Play voice receipt" (speechSynthesis or text).
  - Earned-wage advance (limit ৳৩,০০০, request → "Sent for approval") and interest-free loan (limit ৳১০,০০০, 0%, "Repaid in small deductions with your consent"). A note says the limits grow with Trust Score.
  - The regulatory note "Salary disbursed through a licensed partner".
- **Benefits:** 7 cards from `getBenefits()` with status chips (Active / Eligible / Coming next) and their unlock rules. The career card uses honest 2–3× wording. Links to wallet and score.
- [ ] **Step 1:** Tests:
  - The score page shows "৮৬", "টিয়ার ২" and "বিশ্বস্ত প্রো".
  - Appeal → confirmation.
  - The wallet advance request shows a status.
  - Benefits shows 7 cards, including "স্বাস্থ্য বীমা".
- [ ] **Step 2:** Build and run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Build and run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(partner): add trust score with career tiers, training and appeal`, then `feat(partner): add worker wallet and welfare benefits page`.

### Task 14: Support, admin dashboard and SDG impact

**Files:** `src/app/support/page.tsx`, `src/app/admin/{page,verification,hotline}/…`, `src/app/impact/page.tsx`, `src/components/features/{support,admin,impact}/*`, namespaces `support`, `admin`, `impact`. Test: `tests/e2e/admin.spec.ts`.

**Behaviour:**
- **Support:** a scripted Bangla chatbot (quick-reply chips: booking status / wage question / verification help; each answers from data) with "Talk to a person" always visible. A grievance form (type: unpaid wage / abuse / unsafe home / other) → creates a case. A case tracker (owner, status, deadline). A legal-aid referral card.
- **Admin overview:** stat tiles (queue pending/auto-cleared/needs review, live bookings, active shifts), an SOS alerts list (with "Assign to me"), open complaints, fraud and review flags, the latest hotline calls (3) with a link to the full log, and revenue / subscriptions / welfare-fund usage (bars).
- **Verification:** filter tabs, a table (name, submitted, OCR confidence, face match, tamper, age, duplicate, status), and a row drawer with the AI results plus **Approve / Reject** (local state). The under-age row shows "Blocked automatically, human review required". The "AI flags, a person decides" banner is shown.
- **Hotline log:** a table of 8 calls (time, worker, key, sentiment, handoff, outcome) and an expandable transcript.
- **Impact (`/impact`):** the "Live SDG impact (demo data)" header, 6 SDG groups each with 1–3 Stats and sparklines, the business strip (subscriptions, quarterly revenue, welfare fund, 0% commission), and the subscription model explainer.
- [ ] **Step 1:** Tests:
  - Admin overview shows an SOS item and the welfare-fund text.
  - Verification "Needs review" filter: all rows need-review. The under-age row text "১৬" plus "মানুষের পর্যালোচনা". Approve changes the status.
  - The hotline log has 8 rows.
  - `/impact` shows "SDG 8" and "০%" commission.
  - On support, the grievance submit creates a case row.
- [ ] **Step 2:** Build and run. Expected: FAIL.
- [ ] **Step 3:** Implement. Tables scroll horizontally inside their own container on small screens.
- [ ] **Step 4:** Build and run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(support): add Bangla chatbot and grievance case tracker`, `feat(admin): add ops overview, verification queue and hotline log`, then `feat(impact): add live SDG impact dashboard`.

### Task 15: Golden path, robustness, polish and docs

As v1 Task 14, with these changes:
- `golden-path.spec.ts` walks the spec v2 §3 steps 1–6.
- The overflow, deep-link and reduced-motion specs cover every v2 route.
- The `speechSynthesis`-missing check runs on `/partner/hotline` too.
- README "Features" follows the Guide sections. Add a "Roadmap" section (Guide §10) and "Risks and safeguards" (Guide §8), plus the "Tools and AI used" list.
- Make the Playwright `executablePath` conditional (exists-check), and make the `e2e` npm script build first.
- Deferred minors from the ledger are triaged here.
- Skill passes: impeccable detect, taste copy-lint on `/`, Emil review-animations, screenshots, then the impeccable finish review and the documenter (DESIGN.md).

Commits: `test: add golden-path, overflow, deep-link and reduced-motion e2e`, `fix: …`, `docs: add README with features, roadmap and tools and AI used`, `docs: add DESIGN.md design system record`.

### Task 16: Handoff

As v1 Task 15. Also update PRODUCT.md to the v2 scope (it ships in the repo) in Task 15's docs commit.
