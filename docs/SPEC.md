# Zoniq UI — specification

## 1. Purpose and boundaries

Zoniq UI is a single-page property-management admin UI backed by the `pms-be` API — **live-only is the target architecture**. Pinia is the runtime state container; its actions call a single API client and API DTOs are authoritative.

**Migration state:** `src/data/seed.js`, `loadState()` / `resetDemoData()` and the `zoniq-auth` flag remain temporarily until live API parity is reached; they must not be extended. The domain-state persistence watcher and the auth/login demo UI were removed in Phase 2. Final removal is task `P5.3` in `docs/LIVE_API_IMPLEMENTATION_PLAN.md`.

Out of scope: implementing backend endpoints, calling webhook routes from the UI, or fetching OpenAPI specs at runtime. Contracts are pinned in `docs/api/openapi/` and refreshed with `npm run api:sync`; see `docs/API_INTEGRATION.md`.

## 2. Architecture

```text
pinned OpenAPI specs ──▶ src/api/ client ──▶ Pinia store ──▶ views ──▶ router
                                                │              │
                                                │              └── shared components (modal, drawer, badge, KPI, chart pieces)
                                                └── format utils / theme + toast composable

localStorage (target): token / zoniq-theme / zoniq-locale — no domain data
```

- `src/api/` — one HTTP client per surface (`client.js`, `errors.js`, `token.js`, `index.js`), plus `resources/*.js` built only from pinned paths.
- API-only modules (Phase 4): Expenses, Reports, Audit, Notifications, Payment methods, Vacant units, Documents, Identity documents and Avatars are live; each adds a route, nav entry, view, en/bn fragment and tests.
- `src/stores/app.js` — one store (`app`). `api` state tracks `loaded`/`loading`/`error`/`meta`/`links`; `src/stores/mappers.js` converts DTOs into the legacy entity shape. `load*` actions follow `?page=`, mutations call pinned endpoints, and getters stay org-scoped.
- `src/App.vue` — shell, toast stack, theme application, and redirect on session loss. No domain-state persistence.
- `src/router/index.js` — public routes (`/landing`, `/login`, `/signup`, marked `meta.public`) plus 21 gated app routes under `/dashboard` and beyond. App routes have `titleKey`, `subtitleKey`, `groupKey` metadata resolving through `route.*` / `nav.*` keys in `shell.js`. A `beforeEach` guard redirects signed-out users to `/login` and signed-in users away from the auth pages.
- `src/data/navigation.js` — sidebar groups and icons; must stay in sync with the router.
- `src/styles/main.css` — design tokens (light + `html[data-mode="dark"]`) and shared primitives.
- `src/styles/tailwind.css` — Tailwind v4 **theme + utilities only** (preflight deliberately omitted). Tokens from `main.css` are bridged via `@theme static inline`, and the `dark` variant is remapped to `[data-mode="dark"]` so it follows the app's theme toggle. Existing pages remain on hand-written CSS; utilities are available for new work.
- `src/i18n/` — Vue I18n instance, locale persistence (`zoniq-locale`), and per-locale message fragments under `locales/{en,bn}/`. `shell.js` holds shared navigation, status, common and route-message keys; each view area owns one fragment file per language.
- `src/composables/useUi.js` — theme preference, toast queue, and a counted body-scroll lock used by modals/drawers.
- `src/utils/format.js` — `currency`, `compactCurrency`, `formatDate`, `formatShortDate`, `formatTodayLong`, `relativeDate`, `initials`, `titleCase`, `todayISO`, `setDisplayCurrency` (BDT default, per-org override).

### API-backed additions

- `docs/api/openapi/*.json` — pinned OpenAPI documents for staff, renter, platform and webhooks, refreshed from live URLs by `npm run api:sync` (see `docs/api/CONTRACT.md`). Re-synced 2026-11-29 from `pms-be@473cd7b` via `http://zoniq.test`; includes F-32…F-36 (74 staff paths, including `GET /dashboard/summary`).
- `docs/API_INTEGRATION.md` — environment variables, auth, envelope, pagination, module→surface map and contract workflow.
- `src/api/` (in progress) — single HTTP client used by store actions; views continue to call store actions. `client.js`, `errors.js`, `token.js`, `index.js`, `signedUrl.js` and surface-specific `resources/*` landed in `P1.0`–`P1.4`; no resource path exists outside the pinned specs.
- `docs/LIVE_API_IMPLEMENTATION_PLAN.md` — tracked, phased implementation plan for live mode, with task IDs, AI execution protocol and decision gates.
- `docs/TESTING.md` — test toolchain (Vitest/MSW/happy-dom), layout, rules and verification ladder; scripts added in `P1.0`.
- The ERD mapping below describes the temporary demo dataset; API DTOs are authoritative (e.g. `lease_tenants` was replaced by `lease_renters`, and F-24…F-31 resources exist only via the API). The mapping is retained until `P5.3` removes seed data.

## 3. ERD → implementation mapping

| ERD entity | Store state key | Primary UI surface |
| --- | --- | --- |
| ORGANIZATION | `organizations`, `activeOrganizationId` | Topbar switcher, Settings |
| USER | `users` | Users, Tenants, drawers |
| PROPERTY | `properties` | Properties |
| UNIT | `units` | Units, Properties drawer |
| LEASE | `leases` | Leases |
| LEASE_TENANT | `lease_tenants` | Tenants, lease drawers |
| LEASE_RENT_REVISION | `lease_rent_revisions` | Leases drawer (history) |
| RENT_INCREMENT_PROPOSAL | `rent_increment_proposals` | Proposals, Dashboard queue |
| RENT_CHARGE | `rent_charges` | Rent charges |
| PAYMENT | `payments` | Payments, rent charge drawers |
| MAINTENANCE_REQUEST | `maintenance_requests` | Maintenance |
| MAINTENANCE_REQUEST_COMMENT | `maintenance_request_comments` | Maintenance drawer |
| ROLE | `roles` | Roles & permissions, Users |
| PERMISSION | `permissions` | Roles & permissions |
| MODEL_HAS_ROLE | `model_has_role` | Users, Roles membership |
| ROLE_HAS_PERMISSION | `role_has_permission` | Roles permission matrix |
| PERSONAL_ACCESS_TOKEN | `personal_access_tokens` | Settings |

Relationships are expressed with the ERD foreign keys and resolved in getters (`propertyById`, `unitActiveLease`, `primaryTenant`, `leaseTenants`, etc.). All organization-scoped getters funnel through `orgPropertyIds` / `orgUnitIds` / `orgLeaseIds`.

## 4. State contract

**Target contract (after `P5.3`):**

- Token keys: **`zoniq-token-staff`**, **`zoniq-token-renter`**, **`zoniq-token-platform`** — per-surface, never logged, never in Pinia `$state`.
- Theme key: **`zoniq-theme`** (`light` | `dark`); applied to `document.documentElement.dataset.mode`.
- Locale key: **`zoniq-locale`** (`en` | `bn`).
- No domain data in localStorage; all entities come from the API and are held in Pinia memory.
- Auth is derived from a valid token and enforced by the router guard via `src/composables/useAuth.js`.

**Temporary migration keys (removed in `P5.3`):** `zoniq-auth` (demo boolean, cleared on session changes) and any legacy `zoniq-ui-state-v1` payload left in a browser. `loadState()` and `resetDemoData()` exist only to keep the demo scaffold running until parity; do not extend them. The app no longer writes `zoniq-ui-state-v1`.

### Mutation actions

`approveProposal`, `rejectProposal`, `recordPayment`, `updateMaintenanceStatus`, `addMaintenanceRequest`, `addComment`, `createProperty`, `createUnit`, `createUser`, `updateUserStatus`, `toggleRolePermission`, `createToken`, `revokeToken`, `setOrganization`, `createWorkspace`, `resetDemoData`.

`createWorkspace(name)` adds an organization on a Starter trial, clones the default system roles and their permissions from organization 1, adds the current user as an Admin member of the new organization, and switches to it. New workspaces start with no properties, units, leases or charges.

Approving a proposal additionally appends a `LEASE_RENT_REVISION`, updates the lease's `monthly_rent`, and adjusts an open `RENT_CHARGE` for that lease.

## 5. UI conventions

- Composition API with `<script setup>` only.
- Every user-facing string goes through `t('key')` from `vue-i18n`; both `en` and `bn` fragments must stay in sync. API data values (names, cities, emails, addresses) are not translated. Shared labels reuse `nav.*`, `status.*`, `common.*`, `topbar.*` and `route.*` from `shell.js`. Escape message-syntax characters such as `@` as `{'@'}` — a raw `@` throws an "Invalid linked format" error at render time.
- Reuse `BaseModal`, `DetailDrawer`, `StatCard` (`compact` for tight KPI strips), `StatusBadge`; reuse shared CSS classes before writing scoped styles.
- Tokens only — no literal colors. In custom CSS use `var(--...)`; in Tailwind use the mapped tokens (`bg-primary`, `text-muted`, `border-border`, `dark:text-ink`). Dark mode is a first-class requirement for every new view. Preflight stays disabled.
- Searchable tables read `route.query.q` and expose a `.search-field`; filters are local `ref`s.
- Data pages use the collapsible advanced-filter pattern from `PaymentsView.vue`: a toolbar **Filters** button with active-count badge, a **Clear** action, and a panel using the shared `.filter-panel` / `.filter-grid` / `.preset-row` / `.filter-count` classes from `main.css`. Filter combinations are ANDed. The active-count check must not call `.trim()` on numeric filter refs — compare against `''` / `null` / `undefined` instead.
- Status labels/tones are centralized in `StatusBadge.vue`.
- User actions produce a `notify()` toast.
- Responsive expectations: sidebar collapses under 1024px; grids collapse under 900–1200px; wide tables scroll in `.table-wrap`.

## 6. Adding a module

1. Check the pinned API contract (`docs/api/openapi/*`); add a resource module in `src/api/resources/` with MSW tests.
2. Add org-scoped getters and API-backed mutation actions to `src/stores/app.js`.
3. Add the route with metadata in `src/router/index.js` and the nav entry in `src/data/navigation.js`.
4. Build the view in `src/views/` from shared primitives.
5. Add format helpers if needed; keep `AGENTS.md` conventions.
6. Add tests per `docs/TESTING.md`; update this document and the README feature list.
7. Verify `npm run test`, `npm run build`, no console errors, light + dark themes, and a narrow viewport.

## 7. Known limitations

- Permissions are display/edit data only; the UI does not enforce them (the backend does).
- Until `P5.3`, demo seed data still powers the gated views; live API parity is incomplete.
- Workspace creation and personal access tokens have no pinned staff endpoint, so those controls are hidden in live mode.
- The renter portal and platform admin surfaces are planned but not implemented in this UI.
- The UI never calls webhook routes; gateway settlement is backend-only.
- Backend F-32…F-36 (occupant identity documents, typed lease documents/checklist, avatars & logos,
  staff dashboard summary) are in the pinned specs but their UI modules are not implemented yet.
