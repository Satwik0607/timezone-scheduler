<div align="center">

# Global Timezone Overlap Scheduler

**Find the hour that works for everyone — without the mental math.**

[![Live](https://img.shields.io/badge/live-timezone--scheduler--kappa.vercel.app-C25934?style=flat-square&logo=vercel&logoColor=white)](https://timezone-scheduler-kappa.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-1A1A1A?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-1A1A1A?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-1A1A1A?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)

</div>

---

## What it is

A dead-simple timezone overlap scheduler for distributed teams.

A host creates a scheduling room and shares a link. Participants open it — no login — mark the hours they're free in their local time, and the app computes the overlap across everyone's schedules, ranked by attendance and displayed in the viewer's own timezone.

**Live:** [timezone-scheduler-kappa.vercel.app](https://timezone-scheduler-kappa.vercel.app)

---

## Why it exists

Earth is round and spins. When it's 10 AM in Bangalore, it's 4:30 AM in London and 11:30 PM in New York.

Every remote team burns time on this. Existing tools either cost money, require accounts, or still make you do the timezone math in your head. People get it wrong constantly — and then someone shows up at 3 AM.

This is the gap: **free, no-login, and computes the overlap for you.**

---

## The flow

1. **Host** creates a room with a date range, meeting length, and working hours, then shares `/room/[id]`
2. **Participant** opens the link, enters their name (timezone auto-detected), and marks their free hours in local time
3. The app converts everything to **UTC**, stores it, computes the overlap, and shows **best slots + a heatmap** in the viewer's own timezone

---

## The hard design decisions

### 1. Store UTC. Display local. Never store local time.

This is the single most important rule in the codebase.

Every timezone on Earth is defined as UTC ± some hours. UTC never changes — no daylight saving, no country shifting its clocks twice a year. If you stored "Monday 2 PM" without recording *whose* 2 PM and *whether DST was on*, that stored time means different real-world instants in January and July. Meetings break silently.

**The rule:**

- `availability_windows` stores **only** `start_utc` and `end_utc` — both `timestamptz`
- The participant's timezone lives on `participants.timezone` and is used **only at the display layer** with Luxon
- The database never knows about Bangalore or Berlin

**Example:** Participant marks `13:00–15:00 Asia/Kolkata` → Luxon converts → `07:30Z–09:30Z` stored → Results page converts back and displays `13:00–15:00` in the viewer's local timezone.

DST is never hand-rolled. Luxon handles every conversion. This is the decision I'd defend in a code review and the one I'd point to in a pitch.

### 2. Zero-friction participant links

No login. No signup. No email verification. No "confirm your account."

The host shares `/room/[id]`. The participant clicks it, types their name, and their timezone is auto-detected from the browser via `Intl.DateTimeFormat().resolvedOptions().timeZone`. That's the entire onboarding.

**The honest tradeoff:** there is no auth. The participant ID travels in the URL as `?pid=...` and is stored as a foreign key on `availability_windows`. A production app would use per-participant tokens. For an MVP whose entire promise is *"get a team to coordinate in under two minutes,"* zero friction beats auth.

### 3. Idempotent availability submission

When a participant saves availability, the API **deletes their existing windows and inserts the new set** in one request.

Change your mind, re-submit — old rows are replaced, not duplicated. The UI stays one button ("Save availability") with no separate "clear" action, and the database never accumulates stale windows.

---

## The core algorithm

`lib/overlap.ts` — a pure function. No React, no database, no dependencies.

**Problem.** Given N participants, each with a list of UTC intervals `[start, end]`, find every sub-interval where **all N** participants are free.

**The naive way.** Loop over every minute, check all participants. Slow, ugly, breaks at any granularity finer than a minute.

**The sweep-line way:**

1. Every interval becomes two events: `+1` at start, `-1` at end.
2. Sort events by timestamp. On ties, process `-1` before `+1` so touching intervals don't falsely overlap.
3. Sweep through. Between event `i` and event `i+1`, the active set of participants is constant. If that set contains **all** participants, emit `[events[i].time, events[i+1].time]`.
4. Merge adjacent emitted windows.

**Complexity:** O(n log n) — dominated by the sort. No per-minute loops. Any number of participants, any number of intervals.

**Tested:** 7 unit tests in `lib/overlap.test.ts` covering single and multiple participants, multiple overlaps, touching intervals, empty availability, and invalid intervals. Run with `npm test`.

---

## Architecture

- **Next.js 16 App Router** — Server Components fetch from Supabase directly on the server; Client Components handle grids, forms, and Luxon display conversion
- **API routes** — validate input, enforce rules, write to Postgres
- **Supabase Postgres** — `ap-south-1` (Mumbai)
- **Luxon** — all timezone conversion and DST handling
- **Tailwind v4** — custom paper-and-ink design system (no gradients, no generic template)
- **Vercel** — production deployment

### Schema

| Table | Columns |
|---|---|
| `rooms` | `id` (5-char), `title`, `date_start`, `date_end`, `meeting_length_minutes`, `working_hours_start`, `working_hours_end`, `host_timezone`, `created_at` |
| `participants` | `id` (uuid), `room_id` → `rooms.id`, `name`, `timezone`, `created_at` |
| `availability_windows` | `id` (uuid), `participant_id` → `participants.id`, `start_utc`, `end_utc`, `created_at` |

Foreign keys cascade on delete. `availability_windows` enforces `check (end_utc > start_utc)` at the database level — invalid windows are rejected before they can ever exist.

Row Level Security policies are in `supabase/policies.sql`.

---

## Screenshots

| Landing | Create a room |
|---|---|
| ![Landing](docs/landing.png) | ![Create](docs/create.png) |

| Room | Availability grid |
|---|---|
| ![Room](docs/room.png) | ![Availability](docs/availability.png) |

| Results — best slots & heatmap |
|---|
| ![Results](docs/results.png) |

---

## What was hard

- **Making Next.js 16 Cache Components cooperate with dynamic routes.** Pages that use `params` or `searchParams` need `export const instant = false`, and Client Components that call URL hooks need a `<Suspense>` boundary. The error messages are clear once you've seen the pattern; the pattern isn't obvious until you hit it.
- **Luxon conversion in both directions.** Local → UTC when storing, UTC → local when displaying. Get one direction wrong and you silently store the wrong instant. The Supabase Table Editor was the ground truth: `13:00 IST` had to appear as `07:30+00`.
- **Heatmap bucketing.** Local hours don't align with UTC hours (IST is UTC+5:30). Each UTC bucket has to be converted to local and counted per participant without double-counting.

---

## Known limitations

An honest list. None of these are surprises.

- **No auth.** Participant IDs travel in URLs; anyone with a room link can join. Acceptable for an MVP, would need tokens in production.
- **Overlap respects the host's working hours**, not each participant's. Per-participant working hours were not stored.
- **Hourly grid resolution.** 30-minute slots are a straightforward enhancement.
- **No caching or query batching.** Every page render hits Supabase fresh. Fine at this scale, needs work at larger scale.
- **RLS policies are intentionally permissive** (public select/insert/delete) because the app has no auth. Documented in `supabase/policies.sql`.

---

## Run locally

1. `git clone https://github.com/Satwik0607/timezone-scheduler.git`
2. `cd timezone-scheduler`
3. `npm install`
4. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your publishable key
5. `npm run dev`
6. Open http://localhost:3000

---

<div align="center">

Built by **Satwik Kattimani** · [OvEL Labs](https://ovelab.in)

*Store UTC. Display local.*

</div>