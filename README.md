# Dhan Setu Admin

The web admin portal for Dhan Setu, for administrators only. It talks to the backend
(`dhan-setu-backend`) only through its REST API, under `/api/v1/admin/*`.

React + Vite + TypeScript, Mantine (UI), React Router, TanStack React Query (server data),
Redux Toolkit (app state), react-hook-form + zod, Vitest + Testing Library.

## What's in it

| Section                              | What admins can do                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Users** (`/users`)                 | Everyone who signed up: search by name, email or phone; filter by KYC or account status. A user's page has **Profile**, **KYC** (status, who decided, rejection reason and note), **Cards** (active and removed), **Payments** and **Bill payments** tabs.                                                                                                                                                                                                                                                                                                                   |
| **Cards** (`/cards`)                 | All saved cards with their owners: search by last 4 digits or owner; filter by status, network, type. Click the owner to open their page.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **Payments** (`/payments`)           | Every payment, including ones never completed: search by owner, payment id, `order_…` or `pay_…` id; filter by status and method. A payment's page shows who paid, the card, why it failed or was refunded, the gateway ids (to find it in Razorpay's dashboard) and its full status history; a payment for a bill links to the bill payment.                                                                                                                                                                                                                                |
| **Bill payments** (`/bill-payments`) | Every BBPS bill payment, including ones never paid: search by owner, biller, account number, bill number, BBPS reference or id; filter by status, category and **Needs attention** (the sidebar shows how many). A bill payment's page shows the account details, the bill the biller sent, the user's card or UPI payment (with gateway ids), why it failed and what the user was told, and its history. For one still with the biller, or refused with the refund not gone through, **Check now** asks the gateway and the biller again (never paying or refunding twice). |
| **KYC review** (`/kyc`)              | Submissions waiting for review (longest-waiting first; the sidebar shows how many), plus verified, rejected and in-progress lists. A review page shows the DigiLocker details (Aadhaar and PAN masked), name match, PAN check, selfie liveness and match score, and history. **Approve**, or **Reject** with a reason (the user sees the reason's message; the note is for admins only, required for "Other").                                                                                                                                                               |

Users, Cards, Payments and Bill payments are view only, apart from **Check now**. Searches and opened records are audited by the backend, so
those pages don't refetch on window focus. Search, filters, page and tab live in the URL,
so reload and shared links show the same view.

## Run it

Needs Node 20+ and the backend running on http://localhost:8000.

```bash
npm install
cp .env.example .env        # defaults work for local development
npm run dev                 # http://localhost:5173
```

Sign in with an admin account. Accounts get the admin role only on the server:

```bash
cd ../dhan-setu-backend
.venv/bin/python -m app.cli make-admin <email>   # the account must be active
```

With the backend's `DEBUG=true`, the sign-in code is shown under the code field
("Development code"), so no SMS is needed locally.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## How sign-in and sessions work

1. Email + password (`/admin/auth/login`), then the 6-digit code texted to the admin's phone
   (`/admin/auth/verify`).
2. The access token (10 minutes) is kept **only in memory** (`src/api/session.ts`): never in
   localStorage, sessionStorage or Redux. The refresh token is an httpOnly cookie set by the
   backend, which page scripts can't read.
3. When the access token expires, the API client refreshes once (shared by all requests that
   failed together) and retries. A page reload restores the session from the cookie.
4. The portal signs out after 15 minutes without input. The backend also ends sessions after
   30 minutes without a refresh, 8 hours in total, or when the admin role is removed.
5. Every request sends `X-Admin-Client: dhan-setu-admin`; the backend refuses cookie requests
   without it or from other origins (CSRF protection).

In development, Vite forwards `/api` to the backend (`vite.config.ts`), so the portal and the
API share one origin. Deployed, the host must do the same: the refresh cookie is
`SameSite=Strict`, so a portal on one site calling an API on another would lose its session.
Leave `VITE_API_BASE_URL` unset (the portal calls `/api/v1` on its own origin).

## Deploy (Netlify, free)

The staging deploy uses Netlify. `netlify.toml` (build `npm run build`, publish `dist`, Node 22),
`public/_redirects` (proxies `/api/*` to `https://dhan-setu-api.onrender.com`, and sends every
other path to `index.html`) and `public/_headers` (Content-Security-Policy,
`X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`) hold the whole setup.

1. Netlify -> Add new project -> Import from GitHub -> this repo. The settings come from
   `netlify.toml`; add no environment variables.
2. On the backend (Render -> Environment), set `ADMIN_ORIGINS=["https://<site>.netlify.app"]`
   (the portal's exact address, no trailing slash) and save.
3. An admin is a user account with the admin role: register through the app, then run
   `make-admin <email>` against the deployed database (see the backend README).
4. Production builds don't show the development sign-in code. With the staging backend it is
   in Render's logs.

Render's free server sleeps after 15 minutes; Netlify's proxy gives up sooner than it wakes,
so the first request may fail. Open `https://dhan-setu-api.onrender.com/api/v1/health` first,
or try again after a minute. To point at another backend, change the URL in `public/_redirects`.

## Structure

```
src/
  api/          axios client (token, refresh, errors), in-memory session, React Query client
  config/       environment values
  store/        Redux Toolkit: auth slice (status, admin, sign-out reason) and thunks
  navigation/   routes and the signed-in guard
  components/   layout (header, sidebar, account menu) and shared UI
  hooks/        idle sign-out; list search/filters/page kept in the URL
  utils/        dates, expiry and label formatting
  features/
    auth/       sign-in: api.ts, hooks.ts, schemas.ts (zod), screens/, components/
    users/      users list and user page (profile, KYC, cards tabs)
    cards/      cards list and the shared cards table
    kyc/        review queue, review page, approve / reject dialogs
  theme/        Mantine theme: muted navy accent, neutral greys
  testing/      test setup and render helpers
```
