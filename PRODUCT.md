# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + React + TypeScript, static export (`output: 'export'`) deployed on Vercel. Installable as a PWA later. Chosen by the team. Round 1 forbids backend, database, API or AI code in the repo before Dec 11, 12:00 PM, so every screen runs on typed, hard-coded mock data.

## Users

A three-sided marketplace. Each side has one persona the demo follows:

- **Household, Tanvir Ahmed (34):** a working family in Dhanmondi (2BHK) that needs a verified part-time helper for 8:00 AM–12:00 PM, a fair wage they both agree on, and reliable records.
- **Worker, Rehana (29):** six years as a patient attendant. She has a button phone plus a cheap Android and reads basic Bangla. She wants steady work, fair pay, safety and proof of experience. Workers never pay.
- **B2B buyer:** care agencies, hospital discharge desks, apartment owners' associations and corporate facility managers. They verify and deploy staff and run attendance, payroll and compliance.
- **Ops admin (internal):** approves flagged profiles and handles disputes and SOS cases.

Round 1 judges (Aethermind 2026) see the mockup through a 3-minute video and a deployed link.

## Product Purpose

Shohayok (সহায়ক, "helper") makes household work in Bangladesh **verified, fairly paid, safe and rewarding for the worker**, and it reaches workers even when they only have a button phone. Pitch: "We turn informal domestic work in Bangladesh into verified, fairly paid, safe jobs, and we reach even the worker with a button phone." Its three promises:
- **Households:** verified helpers, a replacement guarantee and transparent records.
- **Workers:** 100% of the agreed wage, a path to earn 2-3x more (a target, not a guarantee), and a welfare package: insurance, child education support, interest-free loans, hygiene and medicine kits.
- **Society:** formal jobs, safer workplaces, no child labour, and measurable SDG progress (1, 3, 4, 5, 8, 10, 16).

The full scope is the user's Complete Guide. The binding spec is docs/superpowers/specs/2026-12-02-shohayok-round1-mockup-design-v2.md.

## Positioning

Facebook groups like "Bua Lagbe?" are free but unverified, so they serve both as a competitor and as a marketing channel. Sheba.xyz is a broad home-services marketplace. Shohayok is verified, welfare-focused, voice-first, long-term household help with **zero commission on wages**. It follows the Broomees (India) trust-and-subscription model, adapted for Bangladesh with voice and IVR access, mobile-wallet salary, a safety shield and worker benefits.

## Operating Context

- Launch market: Dhaka (Dhanmondi, Mohammadpur, Mirpur, Uttara), then Chattogram and Rajshahi.
- Payments: bKash, Nagad and cards, via sandbox (SSLCommerz / bKash Tokenized Checkout).
- Worker phones are cheap Androids on weak data, so the worker app is Bangla first, with big icons and voice everywhere.
- Customers use a mobile-first PWA. Admin and B2B use a desktop web dashboard.
- On Demo Day the demo runs on two laptops side by side (customer and worker) plus a phone, with the admin dashboard in a third tab.

## Capabilities and Constraints

- Services: part-time domestic help (sweeping, mopping, dishwashing), daily cook, postpartum and baby care (Japa / Daima), elderly and patient care, instant hourly help (Eid or post-event cleaning).
- Business: a household subscription, illustratively Tk 1,800 per quarter, with zero commission on the worker's wage. Add-ons: Stepney backup, instant help, care packages. Partnership fees, B2B (apartment societies, clinics, staff housing). A welfare fund is carved from each subscription. All numbers are assumptions to be tested in the pilot.
- NID database checks, payments and IVR are simulated in the demo. All data is synthetic and labelled.
- AI assists and humans decide: disputes, bans, verification failures and safety alerts go to a person.
- The UI is bilingual, Bangla and English only, with an instant toggle on every screen.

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
