# Shohayok (সহায়ক)

**Verified & fair household work for Bangladesh.** We turn informal domestic work into verified, fairly paid, safe jobs, and we reach even the worker who only has a button phone.

> Aethermind 2026 · Round 1 clickable mockup · SDG 8.3 (formalisation and decent work)

This repository holds the website (Next.js, bilingual বাংলা / English) and its API (`backend/`: NestJS and PostgreSQL). Accounts, bookings, contracts, shifts and calls are stored in the database. In demo mode the NID check, payments and phone calls are **simulated and labelled**. To put it online, see [docs/GOING-LIVE.md](docs/GOING-LIVE.md).

---

## The problem

- About **84%** of Bangladesh's workforce is informal (58.04M of 69.10M, LFS 2024, *Financial Express*).
- About **2.5 million** domestic workers, **80% of them women** (BBS, *The Daily Star*); non-state estimates run to 7–10 million.
- Domestic workers have **no registration system** and are not covered by the Labour Act (*bdnews24*).
- Families hire through Facebook groups and neighbours with no verification. Workers have no contract, no wage record and no protection, and many only have a button phone.

## The solution: three promises

| To households | To workers | To society |
|---|---|---|
| Verified helpers, a replacement guarantee, transparent records | 100% of the agreed wage, a path to earn 2–3× more (a target, not a guarantee), a welfare package | Formal jobs, safer workplaces, no child labour, measurable SDG progress |

## What you can click

Open the app and use the **Demo** button (bottom-left) to jump along the 3-minute demo path.

| # | Demo step | Route |
|---|---|---|
| 1 | Problem, the ৳ fair-wage calculator, "I need help" / "I want to work" | `/` |
| 2 | Worker registers by voice → AI verification → **Silver badge**, QR gate pass, police form | `/partner/join` → `/partner/verify` |
| 3 | Household books → AI-ranked matches with "why this match" → fair-wage range → digital contract with OTP → ৳1,800/quarter subscription (sandbox) | `/app/book` → `/app/matches` → `/app/contract/w-rehana` |
| 4 | **Button-phone hotline (IVR):** press 1 to confirm the shift; press 2 or speak, AI flags distress, and a **live human agent** takes over | `/partner/hotline` |
| 5 | Trust Score 81 → 86, **Tier 2 reached**, training, wallet, welfare benefits | `/partner/score`, `/partner/wallet`, `/partner/benefits` |
| 6 | SDG impact and business model | `/impact` |

### All screens

- **Landing** `/`: two big doors, 5 services, how it works, live ৳ calculator (helper salary next to the platform subscription), trust strip, SDG strip, hotline with call-me-back.
- **Login** `/login`: phone OTP → role (household / worker / admin) → plain-Bangla consent.
- **Household** `/app/*`: home, booking form with a fair-wage preview, ranked matches, worker CV, digital contract with OTP and payment, attendance (shift verified via hotline, emoji rating, salary pay slip), account.
- **Worker ("Partner")** `/partner/*`: voice-first registration, AI verification stepper (OCR, face match + liveness, tamper, simulated NID database, 18+ age check, duplicate check, Trust Badge, gate-pass QR, police form), check-in/out by QR, OTP or missed call, Green/Yellow task confirmation with a Bangla voice prompt, a hold-to-confirm SOS, the overtime alert, the IVR simulator, Trust Score and career tiers, wallet, benefits.
- **Support** `/support`, **Admin** `/admin/*`, **SDG impact** `/impact`.

## Principles built into the UI

- **AI assists, humans decide.** The AI flags; a person decides disputes, bans, verification failures and safety alerts. The interface never says the AI rejects anyone.
- **Safety, not surveillance.** Location is checked only at check-in and check-out, with consent.
- **Honest numbers.** Every price, wage target, tier-pay figure and impact number is labelled *demo data*, an *assumption to be tested in a pilot*, or a *target, not a guarantee*.
- **Voice-first and button-phone first.** Big icons with words, key presses before speech.
- **Bangla is first-class.** The default language is Bangla, with Bangla numerals and lakh grouping (১২,৫০,০০০), and an instant toggle on every screen.

## Design

The visual world is the **rickshaw panel**: Dhaka's hand-painted rickshaw art, the craft of the city's informal workers. Its signature is the **Trust Score drawn as a rickshaw licence plate**, the city's own formal ID for an informal worker. The palette is bottle-green, marigold, rickshaw pink, sky and tin-white. Type is Galada (Bangla display), Shrikhand (Latin display) and Anek Bangla (UI). Motion follows Emil Kowalski's rules: ease-out, ≤ 250ms, press 0.97, and everything off under reduced motion.

## Architecture (planned for the build phase, after Dec 11)

```
Customer app (Next.js PWA) ─┐
Worker app (PWA, voice)     ├─► Backend API (NestJS, REST) ─► AI service (Python FastAPI)
Admin & B2B dashboard       ─┘         │                       eKYC + fraud · match + trust
                                       ▼                       language AI · care / wage models
                                PostgreSQL + pgvector · Redis · bKash/SSLCommerz sandbox · SMS/IVR
```

In this mockup, every screen reads typed synthetic data through getters in `src/data/index.ts`. Those getters are the seam where real API calls plug in on Day 1 of the build phase.

## Run locally

Requires Node 20+.

```bash
npm install
npm run dev            # http://localhost:3000
```

```bash
npm run build          # static export to ./out (deploy on Vercel as a Next.js project)
npm run typecheck && npm run lint && npm test
npm run e2e            # the whole stack: a throwaway PostgreSQL with the demo seed, the API on :4100,
                       # the built site on :3100, then the Playwright suite
                       # (needs `npm install` in backend/ too; run `npx playwright install chromium` once)
```

## Data honesty

All people, workers, bookings, payments, calls and impact numbers in this mockup are **synthetic demo data** generated for Round 1. They are not real people. Each data file starts with a `SYNTHETIC DEMO DATA` header, and the UI footer says so on every screen. The NID registry (Porichoy/EC) is simulated; the real check would go through an approved partner. The public statistics above are cited from their sources.

## Tools and AI used

- **Claude Code (Anthropic)** for design and implementation assistance, with the design skills *impeccable* (Paul Bakaus), *taste-skill* (Leonxlnx) and *Emil Kowalski's design-engineering skills*.
- **Next.js 16, React 19, TypeScript, Tailwind CSS 4**
- **sonner** (toasts), **vaul** (bottom sheets), **lucide-react** (icons)
- **Fontsource**: Galada, Shrikhand, Anek Bangla (SIL Open Font License)
- **Vitest** and **Playwright** for tests
- No AI-generated images; all illustrations are hand-built SVG.

## Team

Mihrub Aziz Bhuiyan and Redowan Haque, Aethermind 2026.

## License

[MIT](./LICENSE) © 2026 Shohayok team
