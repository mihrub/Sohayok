# Putting Shohayok online

Three parts: PostgreSQL (Neon), the API (`backend/`, on Railway), the website (Vercel). The browser only
talks to the website, which forwards `/api/*` to the API.

## 1. A working demo (no paid services)

1. **Neon**: create a project and copy its connection string.
2. **Railway**: new service from this repo, root directory `backend`.
   Build `npm run build`, pre-deploy `npm run db:migrate`, start `npm start`, health check `/api/health`.
   Variables:

   | Name | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | the Neon string |
   | `FRONTEND_ORIGIN` | the website address, `https://…`, no slash at the end |
   | `TRUST_PROXY` | `2` (Vercel, then Railway) |
   | `DEMO_MODE` | `true` |
   | six secrets | each its own random value: see the top of `backend/.env.example` |

   Keep the six secrets somewhere safe. If `DATA_ENCRYPTION_KEY` is lost, saved NIDs and addresses cannot be read again.
3. Once, from your computer, with `DATABASE_URL` and the same secrets in `backend/.env`: `npm run db:seed` for the demo people.
4. **Vercel**: set `SHOHAYOK_API_ORIGIN` to the Railway address and redeploy (it is read when the site is built).
5. Check: `/api/health` on the website says `{"ok":true}`, and a booking is still there after you log out and in.

In this mode anyone can log in with any number that is not an admin's, because the code is on the screen. Use made-up data only.

## 2. Real login codes and calls (AwajDigital)

1. Open an Awaj account, get an SMS sender, a caller number and the API token. Ask them whether an individual
   may use the survey API, and whether it may call one number at a time on demand.
2. Record the clips `npm run calls:clips` lists, upload each under its exact name, and wait until all are approved.
   Awaj refuses a call if one clip is missing.
3. On Railway: `AWAJ_API_TOKEN`, `AWAJ_SMS_SENDER`, `AWAJ_CALL_SENDER`, `PUBLIC_API_URL` (the Railway address),
   then `SMS_PROVIDER=awaj` and `CALL_PROVIDER=awaj`.
4. Test with your own phone as a helper who ticked "call me about new work", before anyone else's.

## 3. Real people

1. Use a **new, empty database**. Never seed it.
2. `DEMO_MODE=false` on Railway and `SHOHAYOK_DEMO=false` on Vercel. The API will not start without `SMS_PROVIDER=awaj`.
3. `npm run admin:create -- --phone 01XXXXXXXXX`, and scan the code with an authenticator app.
4. A person must check every helper's card and face before approving her: photos are not stored, so do it in person
   or by video. No automatic ID check is connected.
5. The subscription is paid by bKash to your own Personal Retail Account (NID and your registered SIM, no trade licence).
   It waits on the admin page until a person sees the money **in the bKash app** and presses "Money received". A screenshot is not proof.
6. Replace `16XXX` with a number someone answers: `SosButton.tsx`, `en.ts`, `bn.ts`, `worker.controller.ts`.
7. Use a Railway plan that does not sleep, or overtime alerts and unfinished calls wait until the next visit.
