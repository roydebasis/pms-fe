# Zoniq — Property Management UI

A modern, responsive single-page application for property management, built with **Vue 3**. The target is a **live-only** app backed by the `pms-be` API; the bundled demo seed data is a temporary migration scaffold that is removed once API parity is reached. See [Backend API](#backend-api-live-mode--implementation-in-progress) and the [implementation plan](docs/LIVE_API_IMPLEMENTATION_PLAN.md).

## Features

- **Dashboard** — portfolio KPIs, a 6-month revenue chart, occupancy by property, recent payments, a rent-approval queue, an activity feed and a maintenance watchlist.
- **Properties** — grid/list views, search and filters, occupancy stats, resident avatars, and a create-property flow.
- **Units** — searchable, sortable inventory table with status/property filters, a detail drawer with maintenance history, and a create-unit flow.
- **Leases** — active agreements with increment modes, next-review dates, rent-revision history and related charges.
- **Tenants** — resident profiles with lease details, outstanding balances, co-tenants and charge history.
- **Rent charges** — invoice ledger with summary metrics and a working **record payment** action.
- **Payments** — payment ledger with receipts, a payment-method breakdown, and advanced filters for resident (name/email/mobile), method, year, month, date range, plus quick ranges.
- **Properties, Units, Leases, Tenants, Rent charges and Rent proposals** — each has a collapsible advanced-filter panel for the most useful domain fields (rent/balance ranges, dates, occupancy, tenant contact details, and more), with an active-filter count and one-click clear.
- **Rent proposals** — status tabs with API-backed **approve / decline** actions; the backend applies the rent change and the UI reloads the affected data.
- **Expenses** — organization costs with category filters, create/edit/remove flows and private signed receipt links.
- **Reports** — monthly income, income by property and income-vs-expense views with CSV/XLSX export.
- **Audit, notifications and documents** — append-only activity timeline, in-app notification centre, typed lease documents with advisory checklist and signed downloads.
- **Payment methods** — gateway catalogue with Stripe intent / SSLCommerz session creation from the pinned method's `gateway` field.
- **Vacant units, identity documents and avatars** — vacancy tracking, private occupant identity files, and user/org images with initials fallback.
- **Maintenance** — kanban board and list views, status transitions, comments and a new-request form.
- **Users** — team members and residents with an invite form using the pinned registration fields.
- **Roles & permissions** — role cards with a live permission matrix and membership lists.
- **Settings** - workspace details and light/dark appearance (API token management and demo-data reset are demo-only and hidden in the live build).

Shared UI touches: collapsible mobile sidebar, global search with `/` keyboard shortcut, activity feed, organization switcher, toasts, loading/empty states, pagination and detail drawers/modals. Workspace creation and demo reset have no pinned staff endpoint and are hidden in the live build.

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
npm run build     # production build into dist/
npm run preview   # serve the production build locally
npm run api:sync  # refresh pinned OpenAPI specs from live URLs in .env
npm run test      # Vitest unit/component tests (MSW-mocked, no live backend)
npm run test:coverage  # V8 coverage report in coverage/
```

## Backend API (live mode — implementation in progress)

The target is a **live-only** app. The API client foundation (`src/api/`) and its
tests are in place; auth, store actions and views are being migrated from the
temporary demo scaffold. There is no permanent `VITE_API_MODE` switch.

- `.env.example` defines `VITE_API_BASE_URL` and the `OPENAPI_*` sync URLs.
  Copy it to `.env` and point it at a shared backend (for example `http://zoniq.test`).
- `docs/api/openapi/` holds pinned OpenAPI specs for staff, renter, platform
  and webhooks from `pms-be@473cd7b`; `docs/api/CONTRACT.md` records hashes and
  source URLs.
- `npm run api:sync` refreshes those files from the live URLs after a backend
  release — commit the result.
- `docs/API_INTEGRATION.md` and `docs/api/_conventions.md` describe envelopes,
  pagination, auth and the module→surface map.
- `docs/LIVE_API_IMPLEMENTATION_PLAN.md` is the tracked task-by-task plan (API
  client, token auth, API-backed store actions, API-only modules, hardening and
  final demo removal in `P5.3`).

The app never fetches specs at runtime, so `npm run build` works without the
backend. Until `P5.3`, the demo scaffold still powers the gated views.

## Project structure

```text
zoniq-ui/
├── index.html                  # App shell, fonts, theme bootstrap
├── vite.config.js              # Vite config + "@" → src alias
├── package.json
└── src/
    ├── main.js                 # App bootstrap (Pinia + Router + CSS)
    ├── App.vue                 # Shell layout, session-loss redirect, toasts
    ├── router/index.js         # Routes and page metadata
    ├── components/             # AppSidebar, AppTopbar, StatCard,
    │                           # StatusBadge, BaseModal, DetailDrawer
    ├── composables/useUi.js    # Theme + toast notifications
    ├── data/
    │   ├── seed.js             # Sample dataset for all ERD entities
    │   └── navigation.js       # Sidebar navigation groups
    ├── stores/app.js           # Pinia store: getters + mutating actions
    ├── styles/main.css         # Design tokens and shared UI primitives
    ├── utils/format.js         # Currency/date/initials formatting helpers
    └── views/                  # One SFC per route (21 views)
```

## Data model

The temporary demo dataset in `src/data/seed.js` mirrors the ERD (the API differs in places, e.g. `lease_renters` replaces `LEASE_TENANT`). It is removed in `P5.3`; API DTOs are authoritative:

`ORGANIZATION`, `USER`, `PROPERTY`, `UNIT`, `LEASE`, `LEASE_TENANT`, `LEASE_RENT_REVISION`, `RENT_INCREMENT_PROPOSAL`, `RENT_CHARGE`, `PAYMENT`, `MAINTENANCE_REQUEST`, `MAINTENANCE_REQUEST_COMMENT`, `ROLE`, `PERMISSION`, `MODEL_HAS_ROLE`, `ROLE_HAS_PERMISSION`, `PERSONAL_ACCESS_TOKEN`.

The Pinia store derives joined views (for example `unitsDetailed`, `leasesDetailed`, `chargesDetailed`, `maintenanceDetailed`) from those relations and scopes them to the currently selected organization. Supported actions include approving/rejecting proposals, recording payments, updating maintenance status, adding comments, creating properties/units/users/requests/tokens, and editing role permissions.

### Persistence

**Target:** localStorage holds only the per-surface token (`zoniq-token-staff` / `-renter` / `-platform`), `zoniq-theme` and `zoniq-locale`. Domain data lives in Pinia memory from the API.

**During migration:** demo seed data still backs some legacy views until `P5.3`; the demo reset control is hidden. The `$state` persistence watcher was removed in Phase 2.

## Landing page & demo sign-in

The app opens on a public landing page with navigation, capability chips, a contact form and **Free tier / Pro / Max** pricing, plus sign-in/sign-up links. Visiting any dashboard route while signed out redirects to `/login`; the sign-in and sign-up forms call `POST /auth/login` and `POST /auth/register` and open `/dashboard` on success. The contact form is a local demo: submitting valid fields clears the form and shows a confirmation toast, with no data sent anywhere.

- Public routes: `/landing`, `/login`, `/signup` (rendered without the admin shell)
- App routes: `/dashboard` and the existing pages, all gated by `src/composables/useAuth.js`
- Auth uses a real staff bearer token from `POST /auth/login` (or `/auth/register`); the temporary `zoniq-auth` flag is cleared on session changes and removed in `P5.3`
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

- Until `P5.3`, the demo scaffold still powers the gated views and role permissions are display data. The target is live-only: all data and mutations come from the pinned v1 API, and the backend enforces permissions.
- Monetary amounts and dates are sample values; the current billing period is November 2026.
- Tables with many columns scroll horizontally on narrow screens; the layout is responsive from mobile upward.
- The source ERD lives at `D:\Projects\HERD\zoniq\zoniq_erd.html`.
