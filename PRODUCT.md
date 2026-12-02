# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + React + TypeScript, static export (`output: 'export'`) deployed on Vercel. Installable as a PWA later. Chosen by the team. Round 1 forbids backend, database, API or AI code in the repo before Dec 11, 12:00 PM, so every screen runs on typed, hard-coded mock data.

## Users

A three-sided marketplace. Each side has one persona the demo follows:

- **Household, Tanvir (34):** a software engineer in Dhanmondi. His father (72) lives with him after a stroke. He needs a verified, skilled attendant fast, a replacement if she leaves, and daily care logs.
- **Family abroad, Nusrat (41):** a daughter in Toronto whose mother lives alone in Uttara. She books and monitors care remotely, pays by card and receives alerts.
- **Worker, Rehana (29):** six years as a patient attendant. She has a button phone plus a cheap Android and reads basic Bangla. She wants steady work, fair pay, safety and proof of experience. Workers never pay.
- **B2B buyer:** care agencies, hospital discharge desks, apartment owners' associations and corporate facility managers. They verify and deploy staff and run attendance, payroll and compliance.
- **Ops admin (internal):** approves flagged profiles and handles disputes and SOS cases.

Round 1 judges (Aethermind 2026) see the mockup through a 3-minute video and a deployed link.

## Product Purpose

Shohayok (সহায়ক, "helper") is a verified, AI-matched marketplace. It turns Bangladesh's informal home-care and service workers (caregivers, nurse-aides, domestic helpers, nannies, cleaners) into formally registered micro-entrepreneurs, each with a digital ID, skill badges, digital payment history and a trust score. It targets SDG 8.3 and reports indicator 8.3.1 at platform level: every worker it onboards moves from undocumented to verified, contracted and digitally paid.

Success for Round 1: a judge follows one golden path from "I need a caregiver" to "she's booked, verified and logging care", sees worker formalization and the SDG 8.3 impact numbers, and understands that the AI is the team's own pipeline, not a prompt wrapper.

## Positioning

Sheba.xyz sells repairs to households. Shohayok builds a verified career and record for the worker and specializes in long-term care, where trust matters most. Four edges, in pitch order:
1. **AI-verified trust:** ID, face, skill and behaviour are checked by Shohayok's own pipeline.
2. **Care-first:** daily care logs, vitals and alerts that families abroad can see.
3. **Worker formalization:** income history, a trust score and skill badges that the worker owns.
4. **B2B automation:** "we automate the back office of the home-services industry."

## Operating Context

- Launch market: Dhaka (Dhanmondi, Mohammadpur, Mirpur, Uttara), then Chattogram and Rajshahi.
- Payments: bKash, Nagad and cards, via sandbox (SSLCommerz / bKash Tokenized Checkout).
- Worker phones are cheap Androids on weak data, so the worker app is Bangla first, with big icons and voice everywhere.
- Customers use a mobile-first PWA. Admin and B2B use a desktop web dashboard.
- On Demo Day the demo runs on two laptops side by side (customer and worker) plus a phone, with the admin dashboard in a third tab.

## Capabilities and Constraints

- Two service types: Care placements (caregiver, elderly/patient attendant, nanny, live-in helper) and On-demand home help (deep cleaning, cooking help, pest control, appliance repair).
- Plans and prices are starting assumptions: Care Basic Tk 999/month, Care Plus Tk 2,499/month, placement fee Tk 1,000, on-demand commission 15–20%, B2B Tk 200 per active worker per month (minimum Tk 5,000), verification as a service Tk 300 per check.
- The NID registry (Porichoy/EC) is simulated with a mock registry. All booking history is synthetic and has to be labelled as such.
- The UI must be bilingual, Bangla and English only, with an instant toggle on every screen.

## Brand Commitments

- Name: Shohayok (সহায়ক). Full title: "Shohayok: AI-Verified Home Care & Caregiver Platform". The worker app is "Shohayok Partner".
- No Figma, logo or colours exist yet. The user handed the visual world to the design skills.
- "No cut from the helper's salary" is a product promise.

## Evidence on Hand

- Official and public statistics with sources: 58.04M of 69.10M workers informal (about 84%, LFS 2024); about 2.5M domestic workers (80% women, BBS), with non-state estimates of 7–10M; no registration system for domestic workers; 9.28% of the population aged 60+ (Census 2022); elderly population 13.8M now, 36M by 2050; under 1% of elderly reached by formal care; women's share of care time about 7x men's.
- The household survey is still running. No real survey numbers, testimonials, customers or partner names exist yet. Do not fabricate them. Persona stories are illustrative.

## Product Principles

1. Trust is shown, not claimed. Every badge has a visible check behind it.
2. The worker is a customer too. Her screens get the same polish as the household's.
3. Bangla is a first-class language, never a translation afterthought.
4. One golden path that never breaks beats breadth.
5. Be honest about the AI. Synthetic data and simulated registries are labelled.

## Accessibility & Inclusion

- The worker side is designed for low literacy: Bangla first, large tap targets, icons paired with words, voice affordances.
- It has to work on cheap Android phones over weak 4G: light pages and no heavy effects in the app.
- WCAG AA contrast. Respect reduced motion.
- Women-only caregiver filter and women-safety features are part of the product.
