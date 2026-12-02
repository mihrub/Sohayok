# Shohayok: Round 1 clickable mockup. Design v2 (follows the Complete Guide)

Date: 2026-12-02 · Owner: Mihrub Aziz Bhuiyan · Status: **binding**. It supersedes the product scope of v1.

**Source of truth:** the user's "Verified & Fair Household Work Platform for Bangladesh: Complete Guide" (the user said: "I have given you full plan, do exactly that"). v1 (`2026-12-02-shohayok-round1-mockup-design.md`) still governs the **visual world, stack, bilingual system, data-layer pattern and quality gates** (v1 §3, §6, §7, §8, §9, §10). Its product scope (care log, vitals, Care Plus pricing, smart request parser, "Behind the AI") is replaced by this document.

## 1. Intent

A static, clickable, bilingual (Bangla/English) frontend mockup of a platform that turns informal domestic work in Bangladesh into **verified, fairly paid, safe jobs**, and reaches workers who only have a **button phone**.

**One-line pitch:** "We turn informal domestic work in Bangladesh into verified, fairly paid, safe jobs, and we reach even the worker with a button phone."

**Three promises:**
- **Households:** verified helpers, a replacement guarantee, transparent records.
- **Workers:** 100% of the agreed wage, a path to earn 2–3× more, and a welfare package (health insurance, child education support, interest-free loans, hygiene products, basic medicines).
- **Society:** formal jobs, safer workplaces, no child labour, and measurable SDG progress.

## 2. Must-have demo (Guide §9), all clickable

1. Landing page with the ৳ calculator.
2. Worker onboarding with ID upload, OCR, face match and Trust Badge (NID check mocked).
3. Matching with the fair-wage range.
4. Hotline flow (a simulated call in Bangla) with human handoff.
5. Trust Score and tier dashboard.
6. Worker benefits page.
7. SDG impact dashboard (demo data).

These are also built (Guide §3, Steps 2, 5–8, 11, 12):
- login with roles and consent;
- digital contract with OTP;
- attendance and safety shield (check-in/out, overtime alert, SOS);
- in-app task confirmation;
- worker wallet and pay slip;
- support and grievance;
- the admin dashboard.

**Roadmap only (shown as "Coming next" badges, not built):** Stepney backup, wallet advances at scale, insurance integration, training library, telecom-based location, other cities.

## 3. Three-minute demo flow (Guide §9). The DemoSwitcher "Demo path" lists these 6 steps

| # | Step | Route |
|---|---|---|
| 1 | Problem: informal work, no trust, button-phone workers left out | `/` |
| 2 | Worker joins: registers by voice, uploads NID, face match gives a **Silver** badge | `/partner/join` → `/partner/verify` |
| 3 | Household books: matched helper, fair-wage range, digital contract | `/app/book` → `/app/matches` → `/app/contract/w-rehana` |
| 4 | Work confirmed: button-phone IVR call, press 1; a second call shows press 2 handed to a human | `/partner/hotline` |
| 5 | Career and benefits: Trust Score rises, Tier 2 reached, benefits unlocked | `/partner/score` → `/partner/benefits` |
| 6 | Impact and business model: SDG dashboard, subscription model, zero commission | `/impact` |

## 4. Information architecture

| Route | Screen | Guide step |
|---|---|---|
| `/` | Landing: toggle; two big buttons **I need help** (আমার সাহায্য দরকার) → `/login?role=household` and **I want to work** (আমি কাজ করতে চাই) → `/partner/join`; 5 service cards; "How it works" in 3 steps; **৳ calculator**; trust strip (labelled demo numbers); SDG impact strip; hotline number + **Call me back**; footer | 1 |
| `/login` | Phone + OTP → choose role (Household / Worker / Admin) → plain-Bangla consent screen → the role's home. The language choice is saved | 2 |
| `/app` | Household home: active helper card, today's shift status ("Shift verified via hotline at 11:32 AM"), next payment, quick actions | — |
| `/app/book` | Booking form: service type, schedule (part-time / full-time / live-in / instant), area, special needs, language preference, gender preference | 5 |
| `/app/matches` | AI-ranked helpers (initials avatar, badge level, rating, skills, expected wage, distance km, trust score, "why this match") + **fair-wage guide** (range + floor) | 5 |
| `/app/workers/[id]` | Worker profile as a CV: skills, badge, ratings, training certificates, "details this worker chose to show" | 3 |
| `/app/contract/[id]` | Digital contract in simple Bangla: wage, hours (8:00 AM–12:00 PM), duties, leave, notice. Agreed wage (household and worker agree within the fair range). Trial day; unlimited replacement guarantee; Stepney backup shown as a premium add-on (Coming next). Household OTP accept → worker OTP accept (simulated) → pay subscription ৳1,800/quarter (bKash / Nagad / card, sandbox) → confirmed | 5, 8 |
| `/app/attendance` | Household dashboard: this week's shifts (check-in/out times and method: QR / OTP / missed call), "Shift verified via hotline at 11:32 AM", **one-tap emoji rating**; salary schedule (paid directly to the worker's bKash, with a digital pay slip both sides can see); monthly review of the worker | 6, 7, 8, 9 |
| `/app/profile` | Household account: verified phone + address ("households are verified too"), language, subscription status, help link | 4 |
| `/partner` | Worker home: today's shift (8:00 AM–12:00 PM, the household's area), **Check in / Check out** (QR / OTP / missed call), an end-of-shift **task confirmation** with big icons: **Green** done, **Yellow** issue or extra work, voice note; Bangla voice prompt (Web Speech `speechSynthesis` when available, with a text fallback); **SOS** red button; overtime alert banner (20 minutes past the end) | 6, 7 |
| `/partner/join` | Registration: name, age, area, skills, experience, languages, preferred hours, expected wage. **Voice input per field** (a simulated Bangla STT that fills the field). "Register by phone call" option (hotline number) and assisted centres | 2, 3 |
| `/partner/verify` | Trust engine stepper: document (Smart / legacy NID, or birth certificate / passport) → live selfie → emergency contact → Bangla/English **OCR** (name, NID no., father/husband name, DOB, address) → **face match + liveness** → **tamper check** → **NID database check (simulated, integration path explained)** → **age check 18+** (SDG 8.7) → **duplicate check** → optional extras (police clearance / local reference) → **Trust Badge** (Bronze / Silver / Gold, Rehana gets **Silver**) → **Gate-pass QR badge** → pre-filled police registration form (helper document, "not an official submission"). Human in the loop: doubtful checks go to a reviewer, and AI never rejects on its own | 4 |
| `/partner/hotline` | **IVR simulator (signature):** a button-phone UI with keypad and screen plus a live transcript panel. Scenario A: shift-end call → "press 1 if the work is finished, 2 if there is a problem, or speak after the beep" → press 1 → logged → the household dashboard shows "verified via hotline". Scenario B: press 2, or speak (STT transcript + sentiment/distress detected) → **transfers to a live human agent**. Both include the welfare check ("Were you paid? Did you feel safe?"). Also shown: missed-call check-in and SOS by pressing 9 | 7 |
| `/partner/score` | Trust and Skill Score (components: employer ratings, voice-feedback sentiment, attendance and punctuality, task-confirmation accuracy, training/skill tests) rising from 81 to **86**; **career tiers** Tier 1 Verified Starter → **Tier 2 Trusted Pro** (4.5+ over 60 shifts, reached) → Tier 3 Certified Specialist (4.8+ plus training), with "Complete this course to reach Tier 3"; tier pay shown as **projected targets**; reviews, review-anomaly flag and **appeal**; training lessons and certificates | 9, 10 |
| `/partner/wallet` | Wallet: salary received to bKash/Nagad/bank (Dutch Bangla Bank), monthly pay slips (text + "play voice receipt"), savings balance, **earned-wage advance** and **interest-free loan** eligibility (limit grows with Trust Score) | 8, 4.3 |
| `/partner/benefits` | Worker benefits: health insurance (micro, bundled into the household subscription, starts after N confirmed days), child education support, interest-free loans and salary advances, female hygiene kit, first-aid and OTC medicine kit, the 2–3× earning path (honest: a target, not a guarantee), and other protections (100% wage, contract, SOS, legal aid, free profile, voice-first) | 4 |
| `/support` | Bangla chatbot (scripted) + worker grievance line + case tracker (owner, status, deadline) + legal-aid referral; human escalation at every point | 11 |
| `/admin` | Ops overview: verification queue summary, live bookings and active shifts, SOS alerts, open complaints, fraud and review flags, hotline call logs with IVR summaries, revenue / subscriptions / welfare-fund usage | 12 |
| `/admin/verification` | Queue with AI results (OCR, face match, tamper, age, duplicate) and human **Approve / Reject**, including an under-age case "blocked automatically, sent to human review" | 4, 12 |
| `/admin/hotline` | Hotline call log with IVR summaries (key pressed, transcript, sentiment, handoff, outcome) | 7, 12 |
| `/impact` | Public SDG impact dashboard (also linked in the admin nav): SDG 8 (contracts, wage increase, 0% commission, under-age blocked), SDG 5 (women with digital accounts, working mothers supported), SDG 1 & 3 (insurance policies, interest-free advances, medicine and hygiene kits), SDG 4 (children supported, certificates), SDG 10 (button-phone/low-literacy workers onboarded by voice), SDG 16 (verified legal ID, complaints resolved). Next to it: business numbers (subscriptions, revenue, welfare fund). All values labelled as demo data | 13 |

Removed from v1: `/app/request`, `/app/care`, `/app/book/[id]`, `/admin/ai/[workerId]`, `/partner/jobs`, `/partner/earnings` and their data (`care.ts`, `ai.ts`, `requests.ts` parse logic, `jobs.ts`).

## 5. Services (landing cards and booking options)

1. Part-time domestic help (sweeping, mopping, dishwashing)
2. Daily cook
3. Postpartum and baby care (Japa / Daima)
4. Elderly and patient care
5. Instant hourly help (Eid cleaning, post-event cleaning)

## 6. Pricing model (illustrative, labelled "assumption, to be tested in pilot")

- **Household subscription:** ৳1,800 per quarter. Zero commission on the worker's wage. Premium add-ons: Stepney backup, instant hourly help, elderly/patient-care packages.
- **Calculator:** one consistent unit, a **monthly salary** (100% goes to the worker) shown side by side with the **quarterly subscription**. The exact formula is fixed in the plan (Task 6).
- **Welfare fund:** carved out of each subscription; the share is shown on the landing and impact pages.

## 7. Principles carried into the UI

- AI assists and humans decide: disputes, bans, verification failures and safety alerts always go to a person.
- Safety, not surveillance: location only at check-in/out, with consent.
- Honest numbers: wage increase, tier pay and impact figures are labelled **targets** or **demo data**.
- Voice-first and button-phone first: big icons, key presses before speech.

## 8. Visual and technical (unchanged from v1)

Rickshaw-panel world, tokens, fonts, motion rules, the TrustPlate signature, the instant bn/en toggle, static export, typed synthetic data via getters, the quality gates, and the git/handoff rules. See v1 §3, §6–§10.
