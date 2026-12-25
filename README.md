# Zoniq — Property Management UI

A modern, responsive single-page application for property management, built with **Vue 3**. It is **live-only**, backed by the `pms-be` API: all domain data comes from the pinned v1 contracts. See [Backend API](#backend-api-live-mode) and the [implementation plan](docs/LIVE_API_IMPLEMENTATION_PLAN.md).

## Features

- **Dashboard** — portfolio KPIs, a 6-month revenue chart, occupancy by property, recent payments, a rent-approval queue, an activity feed and a maintenance watchlist.
- **Properties** — grid/list views, search and filters, occupancy stats, resident avatars, and create/edit/delete flows via the pinned property endpoints.
- **Units** — searchable, sortable inventory table with status/property filters, a detail drawer with maintenance history, and create/edit/delete flows via the pinned unit endpoints.
- **Leases** — active agreements with increment modes, next-review dates, rent-revision history, related charges and a termination action backed by `POST /leases/{lease}/terminate`.
- **Lease people** — occupants and guarantors by lease with create/edit/remove flows, identity types, occupant document details, multipart document upload and signed download, and portal-access flags.
- **Tenants** — resident profiles with lease details, outstanding balances, co-tenants and charge history.
- **Invitations** — staff-side tenant invitations with creation, resend, cancel and one-time invitation token display; renter-side invitation accept/decline with consent.
- **Rent charges** — API-backed invoice ledger with server-side search/status/resident/property/due-date/amount/preset filters, summary metrics, invoice creation, **record payment** and **resend invoice** from the detail drawer.
- **Payments** — payment ledger with receipts, private proof upload/download, refunds and invoice resend from the pinned endpoints, a payment-method breakdown, and advanced filters for resident (name/email/mobile), method, year, month, date range, plus quick ranges.
- **Properties, Units, Leases, Tenants, Rent charges and Rent proposals** — each has a collapsible advanced-filter panel for the most useful domain fields (rent/balance ranges, dates, occupancy, tenant contact details, and more), with an active-filter count and one-click clear.
- **Rent proposals** — status tabs with API-backed **approve / decline** actions and manual proposal creation; the backend applies the rent change and the UI reloads the affected data.
- **Expenses** — organization costs with category filters, create/edit/remove flows, private receipt upload and signed receipt links.
- **Reports** — monthly income, income by property and income-vs-expense views with CSV/XLSX export.
- **Audit, notifications and documents** — append-only activity timeline, in-app notification centre, typed lease documents with advisory checklist, property/tenant document uploads and signed downloads.
- **Payment methods** — gateway catalogue with Stripe intent / SSLCommerz session creation from the pinned method's `gateway` field.
- **Vacant units, identity documents and avatars** — vacancy tracking, private occupant identity files, and user/org images with initials fallback.
- **Maintenance** — kanban board and list views, status transitions, comment history and posting, and a new-request form.
- **Users** — team members and residents with an invite form using the pinned registration fields, plus edit, delete, role-change and status-change (`active|inactive|suspended`) actions backed by the pinned `/users/{targetUser}` endpoints.
- **Roles & permissions** — role cards with a live permission matrix, membership lists, and create/delete flows for custom roles via the pinned endpoints.
- **Renter portal** - invite-token onboarding, signed email verification, F-37 re-login, `/auth/me` re-hydration, leases/ledger, payments with SSLCommerz checkout and proof upload, payment-method catalogue, tenant and lease documents, maintenance with comment history, notifications with editable preferences, invitation accept/decline with consent, avatar upload, audit trail and server-side sign-out.
- **Platform admin** - separate identity and login, `/me` re-hydration after reload, organization list and detail, plan create/edit/delete, support-grant create/revoke, server-side sign-out, every screen gated by `platform.*` abilities.
- **Settings** — workspace creation and editing, personal access token management (one-time raw token on creation), editable staff notification preferences, and light/dark appearance.

Shared UI touches: collapsible mobile sidebar, global search with `/` keyboard shortcut, activity feed, organization switcher, toasts, loading/empty states, pagination and detail drawers/modals. Demo reset has no pinned endpoint and is not exposed.

The topbar language menu switches between **English** (default) and **বাংলা (Bangla)**. The choice is stored in `localStorage` under `zoniq-locale` and applied to `<html lang>`. UI strings live in `src/i18n/locales/{en,bn}/`; API data values (names, addresses, emails) are deliberately left untranslated.

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | Vue 3 (Composition API, `<script setup>`) |
| Build tool | Vite 6 |
| Routing | Vue Router 4 |
| State | Pinia 2 |
| Internationalization | Vue I18n 11 (English default, Bengali) |
| Icons | `lucide-vue-next` |
| Styling | Hand-written CSS design system + Tailwind CSS v4 utilities (shared tokens, no preflight) |
| Persistence | Target: token/theme/locale only in `localStorage`; domain data lives in Pinia from API DTOs |

## Quick start

Prerequisites: **Node.js >= 24.22.1** and npm. The exact version is pinned in `.nvmrc`
(`nvm use`) and enforced by the `engines` field in `package.json`.

```powershell
cd D:\Projects\HERD\zoniq-ui
npm install
npm run dev
```

Open **http://localhost:5173**.

Other commands:

```powershell
npm run build     # production build into dist/staff/
npm run preview   # serve the production build locally
npm run api:sync  # refresh pinned OpenAPI specs from live URLs in .env
npm run test      # Vitest unit/component tests (MSW-mocked, no live backend)
npm run test:coverage  # V8 coverage report in coverage/
npm run test:e2e  # Playwright Chromium E2E (pinned-path route mocks, all 3 dev servers)
```

## Backend API (live mode)

The app is **live-only**: `src/api/`, token auth, API-backed store actions and
all views read from the pinned v1 endpoints. There is no `VITE_API_MODE` switch
and no domain data in localStorage.

- `.env.example` defines `VITE_API_BASE_URL` and the `OPENAPI_*` sync URLs.
  Copy it to `.env` and point it at a shared backend (for example `http://zoniq.test`).
- `docs/api/openapi/` holds pinned OpenAPI specs for staff (87 paths), renter
  (34), platform (12) and webhooks (5) from the `pms-be@ea1aab9` contract-gaps
  closure release; `docs/api/CONTRACT.md` records hashes and source URLs.
- `npm run api:sync` refreshes those files from the live URLs after a backend
  release — commit the result.
- `docs/API_INTEGRATION.md` and `docs/api/_conventions.md` describe envelopes,
  pagination, auth and the module→surface map.
- `docs/LIVE_API_IMPLEMENTATION_PLAN.md` is the tracked task-by-task plan; all
  phases including the final demo-scaffold removal are complete.
- `docs/WORKSPACE_MIGRATION_PLAN.md` covers the decided npm-workspace layout for adding the renter
  and platform admin portals to this repo.

The app never fetches specs at runtime, so `npm run build` works without the
backend; the views need a reachable API to display data.

## Project structure

```text
zoniq-ui/
├── package.json                # npm workspaces + CI/test scripts
├── vite.config.js              # Vitest config + "@" and "@zoniq/shared" aliases
├── apps/
│   └── staff/                  # Staff app (landing, auth, 23 gated routes)
│       ├── index.html
│       ├── vite.config.js
│       └── src/
│           ├── main.js, App.vue
│           ├── router/, stores/, views/
│           └── components/     # AppSidebar, AppTopbar
│           └── api/, i18n/, styles/, utils/, composables/
│               # thin re-exports from @zoniq/shared during Phase A
└── packages/
    └── shared/src/
        ├── api/                # Surface clients, resources, tokens, signed URLs
        ├── components/         # BaseModal, DetailDrawer, StatCard, StatusBadge, PageState, PaginationBar
        ├── composables/        # useUi, useAction, usePageLoad
        ├── i18n/, styles/, utils/, stores/mappers.js
```

Three apps build from this repo: staff (`/staff/`), renter (`/renter/`) and platform admin
(`/platform/`), all served from one origin with path routing. Use `npm run dev:renter` and
`npm run dev:platform` for the portals. See `docs/WORKSPACE_MIGRATION_PLAN.md`.

## Data model

API DTOs are authoritative. The original ERD entity names are historical context only (the API uses `lease_renters` instead of `LEASE_TENANT` and adds F-24…F-36 resources).

The Pinia store derives joined views (for example `unitsDetailed`, `leasesDetailed`, `chargesDetailed`, `maintenanceDetailed`) from API DTOs normalized by `packages/shared/src/stores/mappers.js`, scoped to the organization resolved by the backend token. Mutations call pinned endpoints: property/unit/user creation, proposal approval/rejection, payment recording, maintenance updates/comments and role permission edits.

### Persistence

localStorage holds only the per-surface token (`zoniq-token-staff` / `-renter` / `-platform`), `zoniq-theme` and `zoniq-locale`. Domain data lives in Pinia memory from the API and is never persisted.

## Landing page & sign-in

The app opens on a public landing page with navigation, capability chips, a contact form and **Free tier / Pro / Max** pricing, plus sign-in/sign-up links. Visiting any dashboard route while signed out redirects to `/login`; the sign-in and sign-up forms call `POST /auth/login` and `POST /auth/register` and open `/dashboard` on success. The contact form is a local demo: submitting valid fields clears the form and shows a confirmation toast, with no data sent anywhere.

- Public routes: `/landing`, `/login`, `/signup` (rendered without the admin shell)
- App routes: `/dashboard` and the existing pages, all gated by `src/composables/useAuth.js`
- Auth uses a real staff bearer token from `POST /auth/login` (or `/auth/register`); `GET /auth/me` re-hydrates the user and organizations on a fresh load (the login payload only carries id/email)
- A 401 clears every surface token and redirects to `/login`
- Pricing CTAs link to `/signup`; the pinned registration endpoint has no plan field, so no plan is preselected

## Styling with Tailwind

Tailwind v4 is configured via `@tailwindcss/vite` in `src/styles/tailwind.css`. It imports only the **theme and utilities** layers — preflight is disabled so the existing UI is untouched. The app's tokens are bridged into Tailwind with `@theme static inline`, and the `dark` variant follows the app's `data-mode` attribute.

```vue
<div class="flex items-center gap-3 rounded-card bg-surface p-4 text-ink dark:text-ink">
  <span class="text-primary-text">Uses the same tokens as the custom CSS.</span>
</div>
```

Available token utilities include `bg-*`, `text-*`, and `border-*` for `primary`, `primary-soft`, `primary-text`, `surface`, `surface-2`, `surface-3`, `bg`, `border`, `border-strong`, `ink`, `muted`, `subtle`, `success`, `warning`, `danger`, `info`, and `violet` (plus each `-soft` variant). Existing pages still use the hand-written classes; Tailwind is for new work and incremental refactoring.

## Development guidance

- `AGENTS.md` — conventions and a checklist for AI assistants and future contributors.
- `docs/SPEC.md` — architecture, ERD→entity mapping, state contract and steps to add a module.
- `docs/API_INTEGRATION.md` — env vars, auth, envelope, pagination and module→surface map for future live mode.
- `docs/LIVE_API_IMPLEMENTATION_PLAN.md` — tracked task-by-task plan (with AI execution protocol); start here for live-mode work.
- `docs/TESTING.md` — Vitest/MSW/happy-dom toolchain, test layout and rules; scripts added in `P1.0`.
- `.github/workflows/ci.yml` — runs `npm ci`, `npm run test:coverage` and `npm run build` on every push and PR, and uploads the coverage report.
- `docs/api/CONTRACT.md` and `docs/api/_conventions.md` — pinned contract metadata and API rules; specs live in `docs/api/openapi/`.
- `.opencode/agents/reviewer.md` — read-only reviewer agent that checks changes against those rules. Run it with **`/review`** (defined in `.opencode/commands/review.md`), or ask: *"Use the reviewer subagent to review my current changes."*
- `opencode.jsonc` — loads `docs/SPEC.md` as project instructions and ignores generated folders in the file watcher.

### Agent workflow

Three agents are available; use one at a time and follow the per-task protocol in §4 of the plan:

- **`explore`** — read-only inventory: find files, map endpoints, answer "where is X?" questions.
- **`general`** — implementation: hand it **one task ID** (e.g. `P2.1`) from the live-API plan.
- **`/review`** (`reviewer`) — read-only gate at the end of each phase; it may run the build and tests but cannot edit files.

## Notes and limitations

- All data and mutations come from the pinned v1 API; the backend enforces permissions and organization scope.
- Money and dates are formatted from API values via `src/utils/format.js`; no sample billing period is assumed.
- Tables with many columns scroll inside `.table-wrap` on narrow screens; page headers stack, KPI strips and filter panels collapse to one column, and topbar dropdowns clamp to the viewport. Verified at 360px/480px with no horizontal page scroll, including in Playwright E2E.
- Cached signed links (occupant documents, portal avatars) are verified before opening and refreshed once on 403/404 via the pinned issuing endpoint.
- The source ERD lives at `D:\Projects\HERD\zoniq\zoniq_erd.html`.
