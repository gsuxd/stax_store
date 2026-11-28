# Stax Store

A multi-category e-commerce storefront and admin panel where **authorization is enforced by the database, not by the application** — 62 row-level security policies across 19 tables, role gating resolved from `auth.uid()`, and passkey authentication on top.

> **Live demo:** https://stax-store-mu.vercel.app — runs with no external services, no API keys and no Supabase project.

---

## Why this project

Most commerce admin panels treat authorization as a UI concern: hide the button, add a `if` in the route handler, move on. That works until someone calls the API directly, or a service role key leaks, or a new endpoint gets added and nobody remembers the check.

This project takes the opposite approach: **the database is the enforcement point.** The API session only ever carries a Supabase JWT, and every read and write is filtered by policies that resolve the caller's role from `auth.uid()` against `admin_profile`. There is no code path where a signed-in customer can reach another customer's cart, and no code path where a regular admin can promote themselves.

---

## What's actually interesting here

### 1. Row-Level Security as the security boundary

| | |
|---|---|
| RLS policies | **62** |
| Tables with RLS enabled | **19** |
| Tables | `product`, `product_variant`, `product_image`, `product_category`, `category`, `brand`, `inventory`, `inventory_movement`, `sale`, `sale_item`, `promotion`, `promotion_banners`, `promotion_cards`, `customer_profile`, `admin_profile`, `global_settings`, `saved_cart`, `passkeys`, `public.*` |

The role model is deliberately boring: `admin_profile` maps a Supabase `auth.uid()` to a role (`superadmin`, `admin`, …), and policies join against it. A `superadmin` restriction is applied to the role table itself so that nobody — including a logged-in admin — can grant themselves a higher role.

### 2. The snippets-as-source-of-truth pattern

`supabase/snippets/` holds the canonical SQL for every table, policy and trigger. `supabase/migrations/` is the *generated* history, kept in sync by a dedicated migration (`20260507160500_sync_schema_from_snippets.sql`).

The reason: policies are far easier to review as readable SQL files than as diffs inside numbered migrations, and a policy change that is a one-line edit in a snippet is much easier to reason about than a rewritten migration.

### 3. Hardening that isn't visible from the UI

- **Stock is never written directly.** Mutations go through a Postgres RPC function, so inventory cannot be silently corrupted by a client-side update.
- **`saved_cart` has a TTL** and its policies do not trust `auth.uid()` directly.
- **Storage bucket policies** are defined alongside the table policies, so uploaded images obey the same rules as the rows that reference them.
- **Passkeys (WebAuthn)** are a first-class login path, via `@simplewebauthn`.

### 4. A demo mode that needs nothing

`DEMO_MODE=true` redirects every route to `/demo`, which serves placeholder data from `src/app/demo/page.tsx` and never touches Supabase. `vercel.json` sets the flag automatically, so the repository deploys to a working demo on Vercel with no configuration at all — and the real store stays intact behind it.

---

## Stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 16.2.3** (App Router) · **React 19.2.4** · TypeScript 5 |
| Backend | **Supabase** — `@supabase/ssr` for the session-aware server client, `supabase-js` for the browser |
| Auth | Supabase Auth + **WebAuthn passkeys** (`@simplewebauthn/browser`, `@simplewebauthn/server`) · `jose` for tokens |
| Validation | **Zod 4** · `react-hook-form` + `@hookform/resolvers` |
| State | **Zustand 5** |
| UI | Tailwind CSS 4 · Radix UI · lucide-react · Recharts 3 · date-fns |
| Tests | **Playwright 1.62** — 22 E2E specs (11 storefront, 11 admin) |
| Deployment | Dockerfile (multi-stage, non-root `1000:1000`) + docker-compose · Vercel for the demo |

---

## Architecture

```
src/
├── app/
│   ├── (storefront)/      # listing, product, cart, orders, profile, favorites, offers
│   ├── (admin)/admin/     # dashboard, inventory, categories, brands, promotions,
│   │                      # sales, users, settings, saved-carts
│   ├── demo/              # zero-dependency portfolio demo
│   ├── api/               # route handlers (incl. the E2E login helper)
│   └── login/             # /login/client, /login/admin
├── actions/               # server actions
├── components/
├── hooks/
├── lib/
├── proxy.ts               # session proxy
├── store/                 # Zustand stores
└── types/

supabase/
├── snippets/              # canonical SQL: tables, policies, triggers, buckets
└── migrations/            # generated, kept in sync from snippets

tests/e2e/
├── storefront/            # 11 specs: home, listing, product, cart, checkout,
│                          # login, register, orders, profile, favorites, offers
└── admin/                 # 11 specs: dashboard, inventory, categories, brands,
                           # promotions, sales, users, settings, saved-carts, ...
```

---

## Running it locally

**Just the demo (no Supabase, no keys):**

```bash
yarn install
yarn dev
# open http://localhost:3000/demo
```

**The full store (needs a Supabase project):**

```bash
cp .env.example .env.local   # add SUPABASE_URL, SUPABASE_ANON_KEY, ...
yarn dev
```

**E2E tests** (they seed their own fixtures):

```bash
yarn test:e2e:setup
yarn db:seed
yarn test:e2e
```

> The seeded accounts are fixtures with `.test` domains (`superadmin@stax.test`, `admin@stax.test`, `cliente@stax.test`) — there are no real credentials in this repository.

---

## Deployment

- **Demo:** push to Vercel. `vercel.json` sets `buildCommand: yarn build:demo`, so it goes live without any Supabase setup.
- **Full app:** Dockerfile + `docker-compose.yml` (a single `stax-web` service on an external Docker network, running as a non-root user with logs on a volume).

---

## Design decisions worth reading

- **The session lives in a cookie, not in localStorage.** `@supabase/ssr` keeps the auth tokens in HTTP-only cookies and refreshes them server-side, so the browser never holds a long-lived credential.
- **RLS over middleware.** Authorization is expressed once, in SQL, next to the data it protects. Middleware checks are easy to forget when a new route appears; policies are impossible to bypass because the database enforces them.
- **Snippets over migrations.** See above — reviews are cheaper and the history stays readable.
- **E2E over unit tests for the storefront.** The interesting failures in a store are cross-page journeys (add to cart → apply a promotion → check out → see the order). Playwright covers exactly that.

---

## License

MIT — see [LICENSE](./LICENSE).
