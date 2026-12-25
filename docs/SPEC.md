# Zoniq UI — specification

## 1. Purpose and boundaries

Zoniq UI is a single-page property-management admin UI backed by the `pms-be` API — **live-only**. Pinia is the runtime state container; its actions call a single API client and API DTOs are authoritative.

All domain data comes from the pinned v1 endpoints; there is no seed dataset, demo flag or domain-state persistence.

Out of scope: implementing backend endpoints, calling webhook routes from the UI, or fetching OpenAPI specs at runtime. Contracts are pinned in `docs/api/openapi/` and refreshed with `npm run api:sync`; see `docs/API_INTEGRATION.md`.

## 2. Architecture

```text
pinned OpenAPI specs ──▶ packages/shared/src/api/ client ──▶ Pinia store ──▶ views ──▶ router
                                                │              │
                                                │              └── shared components (modal, drawer, badge, KPI, chart pieces)
                                                └── format utils / theme + toast composable

localStorage: token / zoniq-theme / zoniq-locale — no domain data
```

- `packages/shared/src/api/` — one HTTP client per surface (`client.js`, `errors.js`, `token.js`, `index.js`), plus `resources/*.js` built only from pinned paths. All apps import the shared API directly.
- API-only modules (Phase 4): Expenses, Reports, Audit, Notifications, Payment methods, Vacant units, Documents, Identity documents, Avatars, Lease people and staff Tenant invitations are live; each adds a route, nav entry, view, en/bn fragment and tests. Payment proof upload and refunds are wired into the existing Payments drawer, so they add no route or nav entry. Contract-gap closures added rent revision history, maintenance comment history, user status, workspace create/edit, PATs, notification preferences and manual rent proposals without adding further routes.
- `apps/staff/src/stores/app.js` — one store (`app`). `api` state tracks `loaded`/`loading`/`error`/`meta`/`links`; `packages/shared/src/stores/mappers.js` converts DTOs into the legacy entity shape. `load*` actions follow `?page=`, mutations call pinned endpoints, and getters stay org-scoped.
- Three apps share `packages/shared`: `apps/staff` (staff token, 23 gated routes including tenant invitations), `apps/renter` (tenant token: invite onboarding + F-37 login, `/auth/me` re-hydration, dashboard, leases/ledger, payments with SSLCommerz checkout and proof upload, payment methods, tenant and lease documents, maintenance + comment history, notifications + editable preferences, invitations, avatar, audit, logout) and `apps/platform` (platform token: separate identity, `/me` re-hydration, organization list + detail, plan CRUD, support-grant create/revoke, logout, all ability-gated). Each has its own router, store and token; no app imports another app's code. `apps/staff/src/App.vue` provides the shell, toast stack, theme application, `GET /auth/me` session re-hydration and session-loss redirect.
- `apps/staff/src/router/index.js` — public routes (`/landing`, `/login`, `/signup`, marked `meta.public`) plus 23 gated app routes under `/dashboard` and beyond. App routes have `titleKey`, `subtitleKey`, `groupKey` metadata resolving through `route.*` / `nav.*` keys in `shell.js`. A `beforeEach` guard redirects signed-out users to `/login` and signed-in users away from the auth pages.
- `apps/staff/src/data/navigation.js` — sidebar groups and icons; must stay in sync with the router.
- `packages/shared/src/styles/main.css` — design tokens (light + `html[data-mode="dark"]`) and shared primitives.
- `packages/shared/src/styles/tailwind.css` — Tailwind v4 **theme + utilities only** (preflight deliberately omitted). Tokens from `main.css` are bridged via `@theme static inline`, and the `dark` variant is remapped to `[data-mode="dark"]` so it follows the app's theme toggle. Existing pages remain on hand-written CSS; utilities are available for new work.
- `packages/shared/src/i18n/` — Vue I18n instance, locale persistence (`zoniq-locale`), and per-locale message fragments under `locales/{en,bn}/`. `shell.js` holds shared navigation, status, common and route-message keys; each view area owns one fragment file per language.
- `packages/shared/src/composables/useUi.js` — theme preference, toast queue, and a counted body-scroll lock used by modals/drawers.
- `packages/shared/src/utils/format.js` — `currency`, `compactCurrency`, `formatDate`, `formatShortDate`, `formatTodayLong`, `relativeDate`, `initials`, `titleCase`, `todayISO`, `setDisplayCurrency` (BDT default, per-org override).

### API-backed additions

- `docs/api/openapi/*.json` — pinned OpenAPI documents for staff, renter, platform and webhooks, refreshed by `npm run api:sync` (see `docs/api/CONTRACT.md`). Re-synced 2026-12-02 from `pms-be@f621c3f` (F-37 login plus the F-38 fix; no schema delta, still staff 74 / renter 33 / platform 11 / webhooks 5 paths). Re-synced after the `pms-be@ea1aab9` contract-gaps closure: staff 87, renter 34, platform 12, webhooks 5 paths (`docs/api/CONTRACT.md` records current hashes).
- `docs/API_INTEGRATION.md` — environment variables, auth, envelope, pagination, module→surface map and contract workflow.
- `packages/shared/src/api/` (in progress) — single HTTP client used by store actions; views continue to call store actions. `client.js`, `errors.js`, `token.js`, `index.js`, `signedUrl.js` and surface-specific `resources/*` landed in `P1.0`–`P1.4`; no resource path exists outside the pinned specs.
- `docs/LIVE_API_IMPLEMENTATION_PLAN.md` — tracked, phased implementation plan for live mode, with task IDs, AI execution protocol and decision gates.
- `docs/TESTING.md` — test toolchain (Vitest/MSW/happy-dom), layout, rules and verification ladder; scripts added in `P1.0`.
- `docs/WORKSPACE_MIGRATION_PLAN.md` — decided plan for splitting the repo into staff/renter/platform apps plus a shared package.
- The ERD mapping below is historical domain context only; API DTOs are authoritative (e.g. `lease_tenants` was replaced by `lease_renters`, and F-24…F-36 resources exist only via the API).

## 3. ERD → implementation mapping

| ERD entity | Store state key | Primary UI surface |
| --- | --- | --- |
| ORGANIZATION | `organizations`, `activeOrganizationId` | Topbar switcher, Settings |
| USER | `users` | Users, Tenants, drawers |
| PROPERTY | `properties` | Properties |
| UNIT | `units` | Units, Properties drawer |
| LEASE | `leases` | Leases |
| LEASE_TENANT | `lease_tenants` | Tenants, lease drawers |
| OCCUPANT | `occupants` | Lease people, identity documents |
| GUARANTOR | `guarantors` | Lease people |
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

Contract-gap closure resources (staff tenant invitations, rent revisions, maintenance comments, occupant document files and notification preferences) live only in the pinned API DTOs and have no historical ERD table.

Relationships are expressed with the ERD foreign keys and resolved in getters (`propertyById`, `unitActiveLease`, `primaryTenant`, `leaseTenants`, etc.). All organization-scoped getters funnel through `orgPropertyIds` / `orgUnitIds` / `orgLeaseIds`.

## 4. State contract

**State contract:**

- Token keys: **`zoniq-token-staff`**, **`zoniq-token-renter`**, **`zoniq-token-platform`** — per-surface, never logged, never in Pinia `$state`.
- Theme key: **`zoniq-theme`** (`light` | `dark`); applied to `document.documentElement.dataset.mode`.
- Locale key: **`zoniq-locale`** (`en` | `bn`).
- No domain data in localStorage; all entities come from the API and are held in Pinia memory.
- Auth is derived from a valid token and enforced by the router guard via `src/composables/useAuth.js`.

No legacy keys are read or written. A browser may still contain an old `zoniq-ui-state-v1` payload from a previous build; it is ignored.

### Mutation actions

Mutations include `approveProposal`, `rejectProposal`, `createProposal`, `recordPayment`, `updateMaintenanceStatus`, `addMaintenanceRequest`, `addComment`, `createProperty`, `createUnit`, `createUser`, `updateUserStatus`, `createOrganization`, `updateOrganization`, `createPersonalAccessToken`, `revokePersonalAccessToken`, `createInvitation`, `resendInvitation`, `cancelInvitation`, `updateNotificationPreferences`, `uploadOccupantDocument`, `toggleRolePermission`, `setOrganization`, expense/notification/role/avatar/document actions, and the `load*` read actions. Session data (`organizations`, `activeOrganizationId`, current user) is hydrated from the login/register payload via `hydrateSession` and, on a fresh load or after login, from the pinned `GET /auth/me` via `hydrateSessionFromApi`; no local-only mutations remain.

Approving a proposal is handled by the backend; the UI reloads proposals and the dashboard summary afterwards.

## 5. UI conventions

- Composition API with `<script setup>` only.
- Every user-facing string goes through `t('key')` from `vue-i18n`; both `en` and `bn` fragments must stay in sync. API data values (names, cities, emails, addresses) are not translated. Shared labels reuse `nav.*`, `status.*`, `common.*`, `topbar.*` and `route.*` from `shell.js`. Escape message-syntax characters such as `@` as `{'@'}` — a raw `@` throws an "Invalid linked format" error at render time.
- Reuse `BaseModal`, `DetailDrawer`, `StatCard` (`compact` for tight KPI strips), `StatusBadge`; reuse shared CSS classes before writing scoped styles.
- Tokens only — no literal colors. In custom CSS use `var(--...)`; in Tailwind use the mapped tokens (`bg-primary`, `text-muted`, `border-border`, `dark:text-ink`). Dark mode is a first-class requirement for every new view. Preflight stays disabled.
- Searchable tables read `route.query.q` and expose a `.search-field`; filters are local `ref`s.
- Data pages use the collapsible advanced-filter pattern from `PaymentsView.vue`: a toolbar **Filters** button with active-count badge, a **Clear** action, and a panel using the shared `.filter-panel` / `.filter-grid` / `.preset-row` / `.filter-count` classes from `main.css`. Filter combinations are ANDed. The active-count check must not call `.trim()` on numeric filter refs — compare against `''` / `null` / `undefined` instead.
- Status labels/tones are centralized in `StatusBadge.vue`.
- User actions produce a `notify()` toast.
- Responsive expectations: sidebar collapses under 1024px; grids collapse under 900–1200px (KPI strips and paired inputs to a single column under 640–480px); `.page-header` stacks and topbar dropdowns clamp to the viewport under 640px; wide tables scroll in `.table-wrap` (`contain: paint`, so the document never scrolls horizontally). Verified at 360px and 480px across all three apps.

## 6. Adding a module

1. Check the pinned API contract (`docs/api/openapi/*`); add a resource module in `packages/shared/src/api/resources/` with MSW tests.
2. Add org-scoped getters and API-backed mutation actions to `apps/staff/src/stores/app.js`.
3. Add the route with metadata in `apps/staff/src/router/index.js` and the nav entry in `apps/staff/src/data/navigation.js`.
4. Build the view in `apps/staff/src/views/` from shared primitives.
5. Add format helpers if needed; keep `AGENTS.md` conventions.
6. Add tests per `docs/TESTING.md`; update this document and the README feature list.
7. Verify `npm run test`, `npm run build`, no console errors, light + dark themes, and a narrow viewport.

## 7. Known limitations

- Permissions are display/edit data only; the UI does not enforce them (the backend does).
- Personal access tokens are returned in plaintext once on creation; the UI never stores or re-displays the raw token.
- The UI never calls webhook routes; gateway settlement is backend-only.
- Backend F-32…F-36 modules (identity documents, typed lease documents, avatars/logos, staff dashboard
  summary) are implemented against the pinned specs.
