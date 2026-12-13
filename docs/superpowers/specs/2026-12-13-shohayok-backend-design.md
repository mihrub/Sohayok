# Shohayok: build-phase backend. Design

Date: 2026-12-13 · Owner: Mihrub Aziz Bhuiyan · Status: **binding for the build phase**

Scope source: the Complete Guide ("Verified & Fair Household Work Platform for Bangladesh"), the Project Overview (architecture and stack table) and spec v2 (screens). This document records how the backend serves the screens that already exist, and the security rules it follows.

## 1. Shape

```
Browser ──► Next.js (server mode) ──/api/*──► Shohayok API (NestJS 12, REST) ──► PostgreSQL 18
             proxy.ts: CSP nonce,            AI module (own logic):             (Supabase / Neon / Railway
             /admin → 404 unless admin+MFA   ranker, fair wage, trust score,     in production; embedded
                                             distress, anomalies, chatbot        Postgres for dev and tests)
                                             Providers (simulated, swappable):
                                             OCR, face match, NID registry,
                                             SMS, payment gateway, telephony
```

- The browser only talks to its own origin. Next.js rewrites `/api/*` to the API, so cookies are first-party, CORS is closed and CSRF has one origin to check.
- The API is the single source of truth. The frontend's synthetic fixtures move into the API's seed; the screens fetch through one client (`src/lib/api.ts`).
- The overview's Python AI service is the AI lead's next step. Its seam is the provider interfaces in `backend/src/ai/providers.ts`; today they are clearly labelled simulations (Guide §3 Step 4: "simulate this step and explain the integration path").

## 2. Stack (as planned)

| Layer | Choice | Note |
|---|---|---|
| API | NestJS 12 (ESM), Express 5 | Guards for auth and roles, pipes for validation, filters for errors |
| ORM | Prisma 7 + `@prisma/adapter-pg` | Migrations in `backend/prisma/migrations` |
| DB | PostgreSQL 18 | `embedded-postgres` runs a real Postgres locally (no Docker on the dev machine) |
| Validation | Zod 4, strict objects | Unknown fields are rejected |
| Tests | Vitest + Supertest against a real Postgres | Plus the existing Vitest and Playwright suites |

Redis and pgvector are deferred: rate limits are in memory (one instance) plus database counts for OTP, and face vectors wait for the AI service.

## 3. Security rules

1. **No exposed admin panel.** Nobody can choose the admin role. Admins are created only by `npm run admin:create` on the server, which prints a TOTP secret once. Admin sessions need phone OTP **and** TOTP, last 8 hours (30 minutes idle) and are bound to the MFA step. Every `/api/admin/*` route and every `/admin/*` page answers **404** to anyone else, so the panel cannot be found. Every admin action is written to an audit log. An optional `ADMIN_IP_ALLOWLIST` narrows it further.
2. **Authentication.** Phone + 6-digit OTP, stored as an HMAC, 5-minute expiry, 5 attempts, 60-second resend cooldown, 5 per phone per hour, per-IP limits, and answers that do not reveal whether a number is registered. Sessions are 256-bit random tokens stored as SHA-256 hashes, in an `HttpOnly`, `SameSite=Lax` cookie (`__Host-` and `Secure` in production), rotated at login and at the MFA step, revoked at logout.
3. **Authorization.** Role guards on every route, and an ownership check on every object (a household sees only its bookings, contracts, shifts and pay slips; a worker only her own). Object ids from the URL are never trusted alone.
4. **CSRF.** State-changing requests need the custom header `X-Requested-With: shohayok` and an `Origin` (or `Sec-Fetch-Site: same-origin`) that matches the frontend origin.
5. **Input.** Strict Zod schemas, a 64 KB JSON limit, uploads only in memory (5 MB, JPEG/PNG/WebP checked by magic bytes), phone numbers normalised to `01XXXXXXXXX`.
6. **Data care (Guide §4 "Data care", §8 "Privacy").** NID number, date of birth, parents' names, ID address, emergency contact, household address, payout account and TOTP secrets are encrypted with AES-256-GCM. The NID is also kept as an HMAC blind index for the duplicate check. ID images are processed in memory and never stored; only the results are kept. Responses are built by explicit serializers, mask phone and NID numbers, and respect the fields a worker chose to show. Location is accepted only at check-in and check-out, and only with consent.
7. **Headers.** Helmet on the API; on the frontend a nonce-based CSP, HSTS, `frame-ancestors 'none'`, `nosniff`, a strict referrer policy and a permissions policy that allows only camera and microphone on this origin. `x-powered-by` is off.
8. **Errors and logs.** One error format with a request id and no stack traces or internals. Logs carry no OTPs, tokens or full phone numbers.
9. **Webhooks.** Telephony and payment callbacks are HMAC-signed with a timestamp, checked in constant time, rejected outside a 5-minute window, and idempotent.
10. **Money.** Amounts are set by the server (subscription Tk 1,800 a quarter; salary = the signed wage). Payments move through a state machine with idempotency keys. 0% commission: the full wage is paid out to the worker.
11. **Configuration.** Startup fails if a production secret is missing or weak. `DEMO_MODE` (OTP shown on screen, sandbox payment, call simulator) has to be switched on explicitly, is labelled in the UI, and never applies to admin accounts.

## 4. AI module: own logic, humans decide

| Guide | Module | Logic |
|---|---|---|
| Step 5 matching | `ranker.ts` | Six weighted features (distance, skill, rating, reliability, language, availability) with per-feature contributions that sum to the score; hard filters for services, gender preference, verification and hour clashes |
| Step 5 fair wage | `fair-wage.ts` | Area rate × hours × 26 days × flat factor × highest task premium, never below the floor wage |
| Step 9 Trust Score | `trust-score.ts` | Bayesian-averaged ratings, voice and review sentiment, on-time attendance, confirmation accuracy, training |
| Step 9 review checking | `review-anomaly.ts` | Repeated low ratings from one household, reviews that contradict confirmed work, outliers; flagged reviews wait for a person, and the worker can appeal |
| Step 7 hotline | `distress.ts` | Bangla and English lexicon with negation: topics (unpaid wage, extra work, safety, access), a distress level, and the handoff rule |
| Step 6 safety | `attendance-anomaly.ts` | Overtime 20 minutes after the end, missing check-out, hours that do not match the booking, late-night entries; raises alerts, never penalises |
| Step 4 verification | `verification.ts` | Age 18+ (SDG 8.7), duplicate NID by blind index, face-match and tamper thresholds, badge rules; "AI never rejects": cases clear, wait for review, or are blocked pending a person |
| Step 11 support | `chatbot.ts` | Intent rules in both languages that answer from the user's own records, and a human at every step |

## 5. Data honesty

The seed (`npm run db:seed`) builds a labelled synthetic world with a fixed random seed: the Round 1 personas (Rehana, Tanvir and the others) plus about 120 generated workers and their past jobs, so the ranker, scores, admin queue and impact dashboard run on real queries. Every generated row is marked `synthetic`. The impact numbers are computed live from the database.
