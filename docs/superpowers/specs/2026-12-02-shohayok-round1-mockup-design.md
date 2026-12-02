# Shohayok: Round 1 clickable mockup (frontend). Design

Date: 2026-12-02 · Owner: Mihrub Aziz Bhuiyan · Status: draft for approval

## 1. Intent

Round 1 of Aethermind 2026 is due **Dec 5**. It is judged on a deck, a 3-minute video, a public GitHub repo and a **deployed clickable mockup**. The mockup has to let a judge follow Shohayok's golden path: Rehana gets verified, Tanvir describes a need in Bangla and gets three ranked matches with reasons, he books Care Plus, the care log fills in and an alert fires, he replaces the worker in one tap, and the admin impact dashboard shows the SDG 8.3 numbers.

It also has to become the real customer PWA when the build phase opens on Dec 11 (Overview p.21: "Customer PWA (from the Round 1 mockup)"). So it is real, structured product code with a mock data layer that can be swapped out, not a throwaway prototype.

Product truth is in `PRODUCT.md`.

## 2. Goals, non-goals, anti-goals

**Goals**
- Every screen on page 20 of the plan is clickable: landing, smart request, matches with "why this match", worker profile with badges, booking and plan picker, care-log timeline, worker eKYC steps, worker earnings, admin impact dashboard.
- Bangla ⇄ English instant toggle on **every** screen (the rule asks for at least 3).
- Looks finished on a phone (390px) and on a laptop (1440px).
- Meaningful, small commits authored by the user, ready for them to push to GitHub.
- Deploys to Vercel as a static export.

**Non-goals (Round 1)**
- Any backend, database, API route, server action or AI code. Rules 3.2 and 5.3 forbid them before Dec 11, 12:00 PM.
- Real auth, payments, OCR, face match, speech-to-text. All of these are simulated in the UI with canned results.
- PWA install/offline (manifest only if trivial), live map tracking, IVR, B2B payroll.

**Anti-goals: this is a failure even if it "works"**
- It looks like a template, a generic DaisyUI or SaaS page, or something AI-made.
- Bangla reads like an afterthought: broken fonts, clipped conjuncts, English-only corners.
- Invented evidence: fake testimonials, fake partner logos, survey numbers that don't exist.
- Rickshaw art turned into tourist kitsch that hides the task or erodes trust on care screens.
- Anything in the repo that a judge could read as backend or AI code before Dec 11.

## 3. Constraints

- Next.js App Router + React + TypeScript, `output: 'export'`, Tailwind CSS v4. No DaisyUI.
- Static only: client components with local state. Dynamic routes are pre-rendered with `generateStaticParams`.
- Mock data is typed and lives in one folder (`src/data/`). It is labelled synthetic in the UI footer and in the README.
- Fonts come from npm (`@fontsource`), so the build does not depend on Google Fonts being reachable.
- Worker screens follow Principle 2 and the accessibility rules: tap targets ≥ 44px, icon + word, Bangla first.
- WCAG AA contrast; `prefers-reduced-motion` respected.

## 4. Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **Instant client-side toggle**: typed `bn`/`en` dictionaries + a context, persisted in localStorage | Fastest to build, the toggle never leaves the screen (best for the video), and it moves to next-intl later without rewriting screens. Language isn't in the URL. | **Chosen by user** |
| Locale in URL (`/bn/…`, `/en/…`) with next-intl | Better for SEO and shareable links. More setup, and the toggle reloads the route. | Rejected for Round 1 |
| Tailwind + DaisyUI (as written in the plan) | Quickest screens, but they look generic, which hurts the 15% "feasibility & mockup" score. | Rejected |

Visual world: impeccable's direction roll ran in reduced mode (no network to its catalog). It assigned **Rickshaw panel**, and the **user chose it** over the Haal Khata ledger and the category standard.

## 5. Information architecture

One Next.js app, four areas, plus a floating **Demo switcher** (customer / worker / admin, and "start golden path") so judges can move between roles.

| Route | Surface | Mode | Persona |
|---|---|---|---|
| `/` | Landing page | Persuade | judges, households |
| `/app` | Customer home: two entry points (Care placement, On-demand help) + category grid | Operate | Tanvir |
| `/app/request` | Smart request: free text or voice in Bangla/English → structured form fills itself → fair-price range with breakdown | Operate | Tanvir |
| `/app/matches` | Top 3 ranked workers, "why this match" (feature contributions), trust plate, badges, distance, rating | Operate | Tanvir |
| `/app/workers/[id]` | Worker profile: NID ✓, face-match ✓, skill badges (Bronze/Silver/Gold), years, languages, reviews | Operate | Tanvir |
| `/app/book/[id]` | Plan picker (one-off, monthly, 3/6/12 months; Care Basic / Care Plus), schedule, trial day, sandbox payment (bKash / Nagad / card) → confirmation | Operate | Tanvir |
| `/app/care` | Care-log timeline: meals, medicine, BP/sugar, mood, photo slot; vitals alert (BP 165/100); AI evening summary (bn/en); **Replace** sheet → new shortlist | Operate | Tanvir / Nusrat |
| `/partner` | Partner home: trust plate with tips, today's job, quick actions | Operate | Rehana |
| `/partner/verify` | eKYC stepper: phone OTP → NID front/back → OCR fields → selfie + blink → face match score → duplicate check → skill interview (voice) → badge + trust score | Operate | Rehana |
| `/partner/jobs` | Job inbox: nearby offers with pay up front, accept/decline, countdown expiry; door-OTP check-in on the accepted job | Operate | Rehana |
| `/partner/earnings` | Daily/monthly earnings chart, payout to bKash/Nagad, downloadable statement (static), months of digital income | Operate | Rehana |
| `/admin` | Impact dashboard (SDG 8.3 counters) + business metrics | Operate | Ops/B2B |
| `/admin/verification` | Verification queue: OCR fields, face-match score, fraud flags, auto-approved vs needs review | Operate | Ops |
| `/admin/ai/[workerId]` | "Behind the AI": OCR fields, face-match score, duplicate result, trust-score breakdown, ranker contributions | Operate | judges |

The customer and partner areas use a mobile app shell: a centred phone-width column on desktop and full width on a phone. Admin uses a desktop shell with a side rail that collapses to a top bar on a phone.

## 6. Visual direction (user-approved world: Rickshaw panel)

- **World:** the hand-painted tin back-panels of Dhaka's rickshaws. They are the art form of the city's informal workers. The rickshaw **licence plate** is the city's formal ID for an informal worker, so that is the signature move.
- **Palette (committed):** deep bottle-green shell, marigold primary action, rickshaw pink and sky blue as secondary paint, tin-white surfaces, ink near-black for text. State colours (alert red, success green) only where they mean something. No violet. No cream.
- **Type:** Galada (Bangla display, hand-lettered), Shrikhand (Latin display, South Asian signage lineage), Anek Bangla (UI and body, one family with both scripts so metrics stay consistent).
- **Landing (Persuade):** the first viewport is a painted panel with an ornamental border. The headline sits in it, along with the **working** smart-request box, which leads into `/app/request` with the text carried over. Below that: the problem with sourced numbers, how verification works, the live app UI in a phone frame, the plans, SDG 8.3, and the close.
- **App screens (Operate):** the world lends only type, palette, density and the signature move. Standard controls throughout. The **trust plate** (a licence-plate-styled trust score with district + ID) appears on match cards, profiles and the partner home. Painted panel borders are used sparingly (one per screen at most, usually the hero card).
- **Motion (Emil Kowalski rules):** ease-out curves, ≤ 250ms for UI, no scale-from-0. Press = scale 0.97. Sheets slide from the bottom (vaul). Toasts for alerts (sonner). The smart-request form fills field by field, staggered. A hero entrance on the landing page and one dealt moment there. No fade-in on scroll. Reduced motion turns all of this off.

## 7. Bilingual system

- `src/i18n/messages/{bn,en}.ts`: `en` is typed `as const`, and `bn` must satisfy the same shape, so a missing key fails `tsc`.
- `LanguageProvider` (context + localStorage) sets `<html lang>`. `t()`, plus `formatNumber`/`formatTaka` that switch to Bangla numerals (০-৯) in `bn`.
- Mock data carries `{ bn, en }` for any human text (names stay as written in both scripts).
- The toggle (`বাংলা | EN`) is in every shell header. Default language: Bangla.

## 8. Data layer

- `src/types/` holds domain types (Worker, Request, Match, Plan, Booking, CareLogEntry, Alert, ImpactMetrics…), shaped like the future API.
- `src/data/` holds the synthetic workers (Rehana + about 8), requests, parsed-request fixture, match explanations, care log, earnings, impact numbers and verification queue. The header comment says it is synthetic.
- Every screen reads data through `src/data/index.ts` getters, so on Dec 11 the getters become API calls.

## 9. Quality gates

- `tsc --noEmit`, `next lint`, `next build` (static export) pass.
- Playwright tests (`tests/e2e`):
  - golden path clicks through end to end;
  - toggle switches language on each screen;
  - no horizontal overflow at 390px and 1440px;
  - screenshots reviewed at both sizes.
- Skill checks: impeccable `detect` on changed UI; taste `copy-lint` on the landing copy; Emil `review-animations` pass on the motion.

## 10. Git and handoff

- Repo at `/home/user/shohayok`. The plan lands as about 15-25 small commits in Conventional Commit style (`feat(app): smart request screen…`).
- Author: Mihrub Aziz Bhuiyan <account email>, with the Claude co-author trailer (the README's "Tools and AI used" section already has to declare AI help, per rule 7.2).
- MIT LICENSE and a README with problem, features, architecture, planned stack, the tools-and-AI list and the synthetic-data note.
- Handoff: the user creates an empty GitHub repo and I push `main` to it, or they get a `git bundle` file to push themselves.

## 11. Left to the builder

- Exact colour values and spacing scale (within §6).
- Copy wording, following the PRODUCT.md facts and the taste copy rules: plain, a noun in every heading, a verb + object on buttons, nothing invented.
- The ornament SVGs (borders, floral corners) are drawn by hand as simple SVG, not fetched.
