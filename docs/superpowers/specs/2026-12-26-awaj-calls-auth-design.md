# Ask helpers by phone (Awaj), and the login and database work behind it

Date: 2026-12-26 · Owner: Mihrub Aziz Bhuiyan · Builds on `2026-12-13-shohayok-backend-design.md`

## Why

A household should know who is free before it picks a helper, and a helper with only a button phone
should be able to answer. Idea from MediCall (gdgoc-konkuk/24-25-proj-Atempo): call several people
at once, take the answer from the keypad, show it live. No MediCall code is used.

## Approaches

| Way | Trade-off | |
|---|---|---|
| AwajDigital surveys | Local price, press-key answers, OTP SMS on the same account. Plays only recorded, approved clips | **chosen** |
| Twilio | Any text read aloud, but dearer to Bangladesh, no local account | dropped |
| Own SIP line | Full control, far more to run | not now |

## Flow

1. Household opens its matches and taps "Ask helpers by phone".
2. The API ranks again on the server (the browser never names who to call) and calls up to 3 eligible helpers at once.
3. 1 = free for this work, 2 = not free. The page shows calling / free / not free / no answer.
4. "Free" is not a signature. The contract still needs both one-time codes.

The call says the kind of work, the area, the part of the day and the hours. It never says the
household's name, phone or address, and not the wage (that needs a clip per amount): the offer shows it.

## Rules

- **Permission.** Only the household that owns the booking can ask or read answers; others get 404. A helper is called only if she ticked "call me about work" (`Worker.callsAllowedAt`).
- **Limits (kept in the database, so a restart does not clear them).** One call per helper per booking, 3 a day per helper, 15 a day per household, 9 AM to 8 PM. Awaj may retry an unanswered call once.
- **The webhook is only a nudge.** Awaj documents no signature, so the body is never believed: the URL holds a random token (stored hashed), and the answer is always fetched from Awaj with our API key and matched to our own call id. A missed webhook is covered by polling and the background job.
- **Made-up people are never contacted.** Seeded numbers may belong to someone, so real calls and real SMS skip them.
- **Demo.** `CALL_PROVIDER=simulated` rings nobody and is labelled. With demo mode off it is not offered at all.

## Data

`WorkerCall`: booking, helper, status, provider reference, key pressed, seconds, times. Unique per booking and helper.

## Login, permission and money

- `SMS_PROVIDER=awaj` sends the codes. With it on, a code appears on screen only for the seeded demo accounts, even in demo mode.
- The API refuses to start in production without demo mode and without an SMS provider: nobody could log in.
- A code that could not be sent is withdrawn, so the person can ask again at once. `SMS_DAILY_LIMIT` caps the bill.
- "Log out on all devices" ends every session.
- With demo mode off, every ID check waits for a person: the automatic checks are still simulated.
- With demo mode off, a payment stays open until an admin confirms the money arrived (audited).
