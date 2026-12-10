# Evently — Event Ticket Booking System

A full-stack, test-driven **Event Ticket Booking System**. Attendees can discover
upcoming events, search and filter them, book tickets and manage (cancel) their
bookings. Administrators can create, update and delete events and top up seats.

The project is built as a **monorepo** with a REST API (`backend/`) and a single-page
application (`frontend/`). The backend follows a layered, test-first architecture and
the UI is a responsive React + Tailwind experience.

> Built for the Incubyte Event Ticket Booking System TDD kata. See
> [My AI Usage](#my-ai-usage) for full transparency on AI assistance.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Business Rules](#business-rules)
- [API Reference](#api-reference)
- [Local Setup](#local-setup)
- [Demo Accounts](#demo-accounts)
- [Screenshots](#screenshots)
- [Testing](#testing)
- [Test Report](#test-report)
- [TDD & Commit History](#tdd--commit-history)
- [My AI Usage](#my-ai-usage)
- [AI Prompt History](#ai-prompt-history)
- [CI/CD](#cicd)
- [Deployment](#deployment)

---

## Features

### Backend API
- **JWT authentication** with register/login and a protected `/me` endpoint.
- **Role-based access control** (`USER` / `ADMIN`) enforced on admin-only routes.
- **Events CRUD** with admin-only create/update/delete.
- **Powerful search** across name, venue, category, date range and price range.
- **Transactional ticket booking** with atomic seat decrement (no overselling,
  even under concurrent requests).
- **Price snapshotting** — each booking stores the total at the time of purchase.
- **Owner-only cancellation** that restores seats exactly once and respects the
  event start time.
- **Add seats** (admin) to replenish inventory.
- **Consistent JSON error envelope** with correct HTTP status codes.
- **SQLite persistence** through Prisma ORM (file-backed, not in-memory).

### Frontend
- Modern **single-page application** with React Router.
- Polished, **responsive** design (desktop + mobile) using Tailwind CSS.
- Login / registration with client + server validation and toasts.
- Event dashboard with category-aware cards and availability indicators.
- Collapsible **search & filter** panel (name, venue, category, date, price).
- **Booking dialog** with quantity stepper, live total and max-seat clamping.
- **My Bookings** page with status badges and cancellable bookings.
- **Admin console** to create/edit/delete events and add seats.
- Loading, empty and error states throughout.
- Protected routes (session restore, admin guard).

---

## Tech Stack

| Layer      | Technology                                                              |
| ---------- | ----------------------------------------------------------------------- |
| Backend    | Node.js 20, TypeScript, Express, Prisma ORM, SQLite, Zod, JWT, bcryptjs |
| Frontend   | React 18, TypeScript, Vite, React Router, Tailwind CSS, Axios, Lucide   |
| Testing    | Vitest, Supertest (API integration), Testing Library + jsdom (UI)       |
| Tooling    | ESLint, Prettier, Prisma Migrate (`db push`), tsx                       |

---

## Architecture

```
assessment/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # User, Event, Booking models
│   │   └── seed.ts              # Admin/demo users + sample events
│   ├── src/
│   │   ├── app.ts               # Express app factory (no listen)
│   │   ├── server.ts            # HTTP entry point + graceful shutdown
│   │   ├── config/              # Environment loading/validation
│   │   ├── constants/           # Roles, statuses, categories
│   │   ├── db/                  # Prisma client singleton
│   │   ├── validators/          # Zod schemas (input contracts)
│   │   ├── routes/              # Express routers
│   │   ├── controllers/         # Request/response adapters
│   │   ├── services/            # Business logic (framework-agnostic)
│   │   ├── middleware/          # Auth, validation, error handling
│   │   ├── utils/               # Errors, JWT, password, async wrapper
│   │   └── types/               # Shared types + Express augmentation
│   └── tests/                   # Vitest + Supertest integration/unit tests
├── frontend/
│   └── src/
│       ├── lib/                 # API client, endpoints, formatting, types
│       ├── context/             # Auth context (JWT session)
│       ├── components/          # Reusable UI (cards, modals, layout…)
│       ├── pages/               # Route-level screens
│       └── test/                # Test setup
├── screenshots/                 # Captured application screenshots
├── prompts/                     # Full AI session export(s)
└── README.md
```

**Design principles**
- **Separation of concerns:** routes → controllers → services → data access. Business
  rules live in services and are independent of Express/Prisma specifics where possible.
- **Single responsibility:** each module has one job (validators validate, controllers
  adapt HTTP, services own domain rules).
- **Open/closed & DRY:** `asyncHandler`, shared error classes, reusable Zod schemas and
  UI primitives (`Modal`, `ConfirmDialog`, `EmptyState`).
- **Centralised errors:** every intentional failure is an `AppError` (or a thrown
  Prisma error) translated by one error handler into a predictable response.
- **Testability:** the Express app is created by a factory, so integration tests run
  against a real throwaway SQLite database without binding a port.

---

## Business Rules

| Rule | Implementation |
| ---- | -------------- |
| Unique event code | Codes are trimmed/upper-cased; duplicates rejected with `409` (case-insensitive). |
| Ticket count is a whole number ≥ 1 | Zod validation (`int().min(1)`) → `400`; seats never change on failure. |
| Cannot exceed seats available | Checked before and re-checked atomically during booking → `400`. |
| No past events | Booking an event whose `dateTime <= now` is rejected → `400`. |
| Booking record | Stores user, event, tickets, `totalPrice` snapshot, `bookedAt` and status. |
| Cancellation ownership | Only the booking owner may cancel → otherwise `403`. |
| Cancellation timing | Blocked once the event has started → `400`. |
| No double cancellation | Status guard inside a transaction → `400`; seats refunded exactly once. |
| Seat integrity | Conditional `updateMany` inside a Prisma transaction prevents overselling. |

---

## API Reference

Base URL: `http://localhost:4000/api`
Protected endpoints require `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint              | Auth | Description |
| ------ | --------------------- | ---- | ----------- |
| POST   | `/auth/register`      | –    | Register; returns `{ token, user }`. |
| POST   | `/auth/login`         | –    | Login; returns `{ token, user }`. |
| GET    | `/auth/me`            | ✅   | Current authenticated user. |

```http
POST /api/auth/register
{ "name": "Jane Doe", "email": "jane@example.com", "password": "Password123!" }
```

### Events

| Method | Endpoint                   | Auth  | Description |
| ------ | -------------------------- | ----- | ----------- |
| GET    | `/events`                  | ✅    | Upcoming events, ordered by date. |
| GET    | `/events/search`           | ✅    | Filter events (see query params). |
| GET    | `/events/:id`              | ✅    | Single event. |
| POST   | `/events`                  | Admin | Create event. |
| PUT    | `/events/:id`              | Admin | Update event (partial allowed). |
| DELETE | `/events/:id`              | Admin | Delete event (`204`). |
| POST   | `/events/:id/book`         | ✅    | Book tickets `{ "tickets": 2 }`. |
| POST   | `/events/:id/add-seats`    | Admin | Add seats `{ "seats": 50 }`. |

**Search query parameters** (all optional, combined with `AND`):
`name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice`,
`includePast` (`true`/`false`, default `false`).

### Bookings

| Method | Endpoint                 | Auth | Description |
| ------ | ------------------------ | ---- | ----------- |
| GET    | `/bookings/me`           | ✅   | Current user's bookings (with event). |
| POST   | `/bookings/:id/cancel`   | ✅   | Cancel own, not-yet-started booking. |

### Example error response

```json
{
  "message": "Only 3 seat(s) available for this event",
  "code": "BAD_REQUEST"
}
```

Status codes used: `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `500`.

---

## Local Setup

### Prerequisites
- **Node.js 18+** (developed on Node 20)
- **npm** (or pnpm/yarn)
- No external database server needed — SQLite is file-backed.

### 1. Backend

```bash
cd backend
npm install

# Create your environment file
cp .env.example .env

# Generate the Prisma client and create the SQLite database
npx prisma generate
npx prisma db push

# Seed demo users/events (admin, demo attendee, sample events)
npx prisma db seed

# Start the API (http://localhost:4000)
npm run dev
```

Environment variables (`backend/.env`):

| Variable          | Default                    | Purpose |
| ----------------- | -------------------------- | ------- |
| `PORT`            | `4000`                     | API port. |
| `DATABASE_URL`    | `file:./dev.db`            | SQLite location (relative to `prisma/`). |
| `JWT_SECRET`      | dev fallback               | **Set a strong secret in production.** |
| `JWT_EXPIRES_IN`  | `7d`                       | Token lifetime. |
| `FRONTEND_ORIGIN` | `http://localhost:5173`    | CORS allowed origin. |
| `ADMIN_*`         | see `.env.example`         | Seed admin credentials. |

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env    # optional; dev uses the Vite proxy
npm run dev             # http://localhost:5173
```

In development Vite proxies `/api` to `http://localhost:4000`, so no extra config is
needed. To point at a different API, set `VITE_API_PROXY` when starting the dev server
or `VITE_API_URL` for a production build.

### Production build

```bash
# backend
cd backend && npm run build && npm start

# frontend
cd frontend && npm run build   # static assets in frontend/dist
```

---

## Demo Accounts

After running the seed:

| Role     | Email                | Password    |
| -------- | -------------------- | ----------- |
| Admin    | `admin@evently.test` | `Admin123!` |
| Attendee | `demo@evently.test`  | `Demo123!`  |

The login screen also has one-click buttons to fill these credentials.

---

## Screenshots

> Captured from the running application using a headless Chrome session.

### Login
![Login screen](screenshots/01-login.png)

### Event dashboard
![Event dashboard](screenshots/02-events-dashboard.png)

### Search & filters
![Search and filters](screenshots/03-search-filters.png)

### Booking dialog
![Booking dialog](screenshots/04-booking-modal.png)

### My Bookings
![My bookings](screenshots/05-my-bookings.png)

### Mobile experience
<img src="screenshots/06-mobile-events.png" alt="Mobile events view" width="360" />

### Admin console
![Admin console](screenshots/07-admin-events.png)

### Admin — create event
![Admin create event](screenshots/08-admin-create-event.png)

---

## Testing

The project follows **Test-Driven Development**. Tests were written before the
implementation for each backend slice (the commit history shows the red → green flow).

### Backend (Vitest + Supertest)

```bash
cd backend
npm test              # run the suite
npm run test:coverage # run with coverage report
npm run typecheck     # tsc --noEmit
npm run lint          # eslint
```

Tests run against a **real, throwaway SQLite database** (`prisma/test.db`) that is
recreated in `tests/globalSetup.ts`. Each test seeds its own data via helpers and
`resetDb()` prevents leakage. Files run sequentially to avoid SQLite write locks.

Coverage highlights: **auth, events (CRUD + search + uniqueness), bookings
(booking/seats/price snapshot), cancellation rules, add-seats, concurrency safety,
and app-level errors (404, malformed JSON).**

### Frontend (Vitest + Testing Library)

```bash
cd frontend
npm test
npm run typecheck
npm run build
```

Covers currency/date formatting, category metadata and `EventCard` states
(bookable, sold out, ended).

---

## Test Report

**Final run — all green.**

### Backend

```text
 ✓ tests/auth.test.ts     (16 tests)
 ✓ tests/events.test.ts   (37 tests)
 ✓ tests/bookings.test.ts (27 tests)
 ✓ tests/misc.test.ts     (3 tests)

 Test Files  4 passed (4)
      Tests  83 passed (83)
```

```text
 % Coverage report from v8
-------------------|---------|----------|---------|---------|
File               | % Stmts | % Branch | % Funcs | % Lines |
-------------------|---------|----------|---------|---------|
All files          |   94.40 |    86.45 |  100.00 |   94.40 |
 src               |  100.00 |   100.00 |  100.00 |  100.00 |
 src/controllers   |  100.00 |   100.00 |  100.00 |  100.00 |
 src/services      |   97.11 |    95.31 |  100.00 |   97.11 |
 src/validators    |  100.00 |   100.00 |  100.00 |  100.00 |
 src/utils         |   97.14 |    87.50 |  100.00 |   97.14 |
 src/middleware    |   78.94 |    79.48 |  100.00 |   78.94 |
 src/routes        |   95.45 |   100.00 |  100.00 |   95.45 |
-------------------|---------|----------|---------|---------|
Statements : 94.4% (608/644)
Branches   : 86.45% (134/155)
Functions  : 100% (40/40)
Lines      : 94.4% (608/644)
```

Notable cases:
- Rejects duplicate event codes case-insensitively.
- Rejects invalid/fractional/over-capacity ticket counts without mutating seats.
- Rejects booking and cancelling once an event has started.
- Prevents double cancellation and double seat refunds.
- Keeps seat counts correct under **concurrent** bookings for the last seats.
- Snapshots the ticket price at booking time even if the event price later changes.

### Frontend

```text
 ✓ src/lib/format.test.ts          (7 tests)
 ✓ src/lib/categories.test.ts      (3 tests)
 ✓ src/components/EventCard.test.tsx (3 tests)

 Test Files  3 passed (3)
      Tests  13 passed (13)
```

---

## TDD & Commit History

The backend was built in **Red → Green** cycles. Each feature has a failing-test commit
followed by an implementation commit:

1. `chore:` scaffold (Express, Prisma, Vitest harness)
2. `test:` failing auth tests → `feat:` implement auth
3. `test:` failing events tests → `feat:` implement events
4. `test:` failing bookings tests → `feat:` implement bookings
5. `feat:` seed, edge-case handling and infra tests
6. `feat(frontend):` React + Tailwind SPA

Run `git log --oneline` to review the narrative.

---

## My AI Usage

As encouraged by the brief, AI tools were used extensively — transparently and as a
pair-programming accelerator, not a replacement for understanding.

### Which AI tools were used
- **opencode** (AI coding agent CLI) for the majority of the session — scaffolding,
  writing tests and implementation, running commands, and fixing issues.
- The environment model is listed as `opencode/big-pickle` in the agent session.

### How AI was used
- **Architecture & planning:** shaping the layered backend structure
  (routes → controllers → services → repositories/Prisma), defining request/response
  contracts and the error envelope before writing code.
- **Test-first authoring:** drafting the Vitest + Supertest suites for auth, events and
  bookings (including edge cases like fractional tickets, past events, double
  cancellation and concurrent bookings). Tests were written first and run to confirm
  the **red** state before implementation.
- **Implementation:** generating Express routes, Zod validators, Prisma models and
  service logic, then iterating until tests passed (**green**).
- **Transactional correctness:** designing the atomic `updateMany` seat-decrement
  guard inside a Prisma transaction to prevent overselling.
- **Frontend:** scaffolding the Vite React + Tailwind app, the auth context, reusable
  components, page layouts and the admin console.
- **Debugging & polish:** diagnosing a port conflict during screenshot capture,
  writing the Playwright-based screenshot script, tuning the responsive UI and
  fixing type/lint issues.
- **Documentation:** drafting this README structure and the test report.

Every commit made with AI assistance includes an AI **co-author trailer** as required
by the brief, e.g.:

```
Co-authored-by: opencode <noreply@opencode.ai>
```

### Reflection
AI dramatically shortened the boilerplate and feedback loop: tests could be generated
and run in seconds, and refactors were quick to validate. The biggest value came from
using AI as a **reviewer and rubber duck** — asking it to reason about edge cases
(overselling, double refunds, case-insensitive uniqueness) surfaced issues I might have
missed. The key discipline was **keeping tests as the source of truth**: I treated AI
output as a draft, ran the full suite/typecheck/lint after every change, and only trusted
code that the tests proved. I also made sure to understand the transaction and
uniqueness logic rather than accepting it blindly. On balance, AI was a force
multiplier for speed and breadth, while human judgement drove design decisions and
verification.

---

## AI Prompt History

The complete, unedited AI session export for this assessment is available in the
[`prompts/`](prompts/) folder:

- `prompts/opencode-session-<session-id>.json` — full JSON export produced by
  `opencode export <sessionID>` (tool calls, messages and outputs, exactly as exported).
- `prompts/ASSESSMENT_BRIEF.md` — the original task brief provided to the assistant.

No sessions were summarised, edited or converted. Local absolute paths are retained as
exported; no real credentials or secrets are included.

---

## CI/CD

Continuous integration and delivery run through GitHub Actions
([`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml)).

**On every push and pull request to `main`:**

| Job | Steps |
| --- | --- |
| **Backend** | `npm ci` → `lint` → `typecheck` → `test:coverage` → `build` |
| **Frontend** | `npm ci` → `typecheck` → `test` → `build` |

Both jobs use a Node 20 runner with npm caching. The coverage report and the frontend
production build are uploaded as workflow artifacts for inspection.

**On a push to `main` (after both CI jobs pass):** the `deploy` job runs. It is
**opt-in via repository secrets**, so the pipeline stays green before hosting is wired
up:

| Secret | Target |
| --- | --- |
| `RENDER_DEPLOY_HOOK_URL` | Triggers a backend deploy on Render |
| `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | Deploys the frontend to Vercel |

When a target is not configured, its step is skipped and the job logs a notice instead
of failing. To enable a live deployment, add the relevant secrets under
**Settings → Secrets and variables → Actions**.

---

## Deployment

The app is deployment-ready and the CI/CD pipeline can publish it automatically once the
hosting secrets above are configured; the repository itself does not commit a live URL.

- **Backend:** deploy `backend/` to Render/Railway/Fly.io. Set `DATABASE_URL`
  (SQLite file or switch the Prisma datasource to PostgreSQL), a strong `JWT_SECRET`
  and `FRONTEND_ORIGIN`. Run `prisma db push` and the seed on first deploy.
- **Frontend:** deploy `frontend/` to Vercel/Netlify. Set `VITE_API_URL` to the
  deployed API base (e.g. `https://api.example.com/api`) and build with `npm run build`.

> For production, prefer PostgreSQL and a managed secret store over the SQLite file.

---

## License

Provided for assessment purposes.
