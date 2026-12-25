# Live API implementation plan — Zoniq UI

**Status:** complete — all phases P0–P5 plus the workspace migration (staff/renter/platform) delivered · **Created:** 2026-11-28 · **Owner:** frontend
**Updated:** 2026-12-25 against backend `917dbd8` (all 11 contract gaps closed, `users.status` backfilled) plus narrow-viewport responsive polish.
**Target:** make `zoniq-ui` a **live-only** app backed by the pinned **v1** contracts. There is no
permanent demo mode; the seed scaffold was removed in `P5.3`.
**Source of truth:** `docs/api/openapi/*.json`, `docs/api/_conventions.md`, `docs/API_INTEGRATION.md`.
Backend feature plans already exist in the sibling repo at `zoniq/docs/features/F-*.md`; this document
covers the UI work and lists the backend prerequisites it depends on.

> **Backend moved.** Since this plan was first written the backend advanced from `1b0b66c` to
> `473cd7b`: F-32 occupant identity documents, F-33 typed lease documents/checklist, F-34 avatars &
> logos, F-35 an internal upload helper, and **F-36 staff dashboard summary** were released. The
> frontend specs were re-synced in `P0.1`; see the contract table below.

---

## 0. Current state (analysis)

### Frontend — live-only (analysis recorded during migration)
- `src/stores/app.js`: 18 state keys (17 ERD arrays + `activeOrganizationId`), 28 getters, 16 actions.
  **All actions are synchronous local mutations**; no `fetch`, no async, no DTO mapping.
- `src/api/` now exists (added in `P1.0`): `client.js`, `errors.js`, `token.js`, `index.js` with
  tests. Resource modules are still pending. `index.js` reads `VITE_API_BASE_URL` via
  `import.meta.env`; views do not yet use it.
- `src/composables/useAuth.js`: auth is a **boolean** in `localStorage['zoniq-auth']`; no token, no
  `POST /auth/login`. Router guard (`src/router/index.js`) only checks that boolean.
- `src/App.vue`: deep `$state` watcher persists the **entire** Pinia state to
  `localStorage['zoniq-ui-state-v1']`. In live mode this must stop.
- `src/utils/format.js`: `currency()` / `compactCurrency()` **hardcode `USD`**; API default is `BDT`
  with a per-organization override — a correctness bug once live data is shown.
- `dashboardStats` hardcodes billing period `2026-11-01` and a fixed revenue array; `activityFeed`
  is built entirely from local seed rows.
- 15 views / 17 route entries (12 gated app routes + 3 public + redirect + catch-all), all reading
  store getters. No renter, platform, expenses, reports or audit UI.
- i18n: 16 locale fragments per language under `src/i18n/locales/{en,bn}/`, currently in sync.

### Backend — documented and versioned (released `473cd7b`, F-00…F-36)
- Four Scramble surfaces: staff `/api/v1`, renter `/api/v1/renter`, platform `/api/v1/platform`,
  webhooks `/api/v1/webhooks`. Backend now exports with a **pinned `scramble.server_base_url`**
  (`http://localhost:8000`) so a developer's local `APP_URL` never leaks into contracts; the SPA still
  uses `VITE_API_BASE_URL` at runtime.
- Current backend specs (target hashes for `P0.1`):

| Spec | Paths (old → new) | Ops (old → new) | Backend file hash | **Pinned (synced) hash** |
| --- | --- | --- | --- | --- |
| `staff.json` | 64 → **74** | 102 → **115** | `8e2343cccae6c3bb` | `2662a6b444d4dbb3` |
| `renter.json` | 30 → **32** | 32 → **35** | `f94e28c5055648f4` | `465a52858b07f67a` |
| `platform.json` | 8 → **10** | 13 → **16** | `d2b07a7edff173c9` | `3044dea84f67897e` |
| `webhooks.json` | 5 → 5 | 5 → 5 | `b0830c9d949de891` | `ec15f0ef4d8067b3` |

  No paths were removed; +14 paths / +19 operations overall (the extra path is F-36
  `GET /dashboard/summary`). Hashes differ from the backend's
  committed files because `api:sync` rewrites JSON with 2-space indentation (backend uses 4 spaces);
  `renter`/`platform`/`webhooks` are otherwise semantically identical. `staff.json` additionally
  differs in two fields: the live API serves `PaymentResource.paid_by_user_id` and
  `paid_by_tenant_id` as `["integer","null"]` instead of the committed `integer`/`string`. The pinned
  synced document is authoritative for the frontend.
- Route files live in `zoniq/routes/v1/` (three modified, none added); v2 block in
  `zoniq/bootstrap/app.php` is intentionally commented out. **No v2 contract exists** — plan targets v1.
- Auth: staff `auth:sanctum`, renter `auth:tenant`, platform `auth:platform`; tokens must never mix.
  Backend docs now make clear the SPA uses **bearer tokens, no CSRF cookie / `withCredentials`**;
  `FRONTEND_URL` must be the exact SPA origin for CORS. `CheckPlanStatus` returns **402 `PLAN_EXPIRED`**
  on the staff group.
- Conventions unchanged for envelope, pagination, money, dates and gateways, **plus new rules**:
  multipart `file` uploads, private storage, 10-minute signed URLs (never expose a storage path),
  `shared`/`staff_only` document visibility, and avatar/logo `path_set`/`mime`/`size`/`uploaded_at`.
- F-35 (`App\Shared\Uploads\PrivateUpload`) is an internal refactor: **no endpoint or payload change**.

### Contract discrepancies to resolve before implementation
| Issue | Detail | Action |
| --- | --- | --- |
| ~~Invitation routes missing from staff spec~~ | **Resolved 2026-12-24 (`ea1aab9`):** staff `GET|POST /renter-invitations`, `/resend`, `/cancel` published; anomalous renter `/-invitations*` paths removed. | Staff `/invitations` screen implemented. |
| Webhook methods | Spec shows `GET` only for SSLCommerz redirects; routes accept `GET\|POST`. | UI never calls webhooks — informational only. |
| `PUT` vs `PATCH` | Spec shows only `PUT` for several `apiResource` updates; routes accept both. | Use `PUT` from the UI to stay within the pinned contract. |
| ~~No staff dashboard endpoint~~ | **Resolved 2026-11-29:** F-36 added `GET /api/v1/dashboard/summary` to the staff spec. Backend doc 20 explicitly says "never aggregate paginated lists in the client". | Use the dedicated endpoint; see the decision in §5. |
| ~~No staff API for workspace creation / PATs~~ | **Resolved 2026-12-24 (`ea1aab9`):** `POST /organizations`, `PUT /organizations/{organization}`, `GET|POST /personal-access-tokens`, `DELETE /personal-access-tokens/{personalAccessToken}` pinned. | Workspace create/edit and PAT management implemented in Settings. |
| ~~Stale pinned specs~~ | **Resolved:** re-synced from `http://zoniq.test` (`473cd7b`) with 74 staff paths. | `P0.1` complete. |
| ~~Signed URL errors~~ | Tampered signature → `403`; revoked/foreign → `404`. | **Resolved:** `openFreshSignedUrl()` checks the link and requests one fresh signed URL via the caller's pinned endpoint on 403/404 (used for occupant documents and portal avatars). |

### New backend endpoints since `f6dec10` (F-32…F-36)

| Surface | New paths | Frontend use |
| --- | --- | --- |
| staff | `GET /dashboard/summary` | Dashboard KPIs + permission-gated sections (F-36) |
| staff | `POST\|GET /leases/{lease}/occupants/{occupant}/identity-document`, `GET /occupant-identity-documents/{occupant}/serve` | Occupant identity document upload/download (F-32) |
| staff | `GET /leases/{lease}/document-checklist`, `GET /leases/{lease}/documents/{document}/download`, `GET /lease-documents/{document}/serve` | Typed lease documents + checklist (F-33) |
| staff | `POST\|GET /users/{targetUser}/avatar`, `POST\|GET /organizations/{organization}/logo`, `GET /user-avatars/{user}/serve`, `GET /organization-logos/{organization}/serve` | Avatars & logos (F-34) |
| renter | `POST\|GET /avatar`, `GET /avatars/{tenant}/serve` | Tenant avatar (separate surface/token) |
| platform | `POST\|GET /me/avatar`, `GET /avatars/{admin}/serve` | Platform admin avatar (separate surface/token) |

`GET /document-categories` now returns `{value,label,visibility}`; signed serve routes take **no auth
header** (signature + actor id in query string) and expire in **10 minutes**. Renter listings omit
`staff_only` document types.

---

## 1. Implementation phases

Progress is tracked with the checkboxes below; update this file as work lands.

### Phase 0 — Contract & config groundwork
- [x] `P0.1` — re-ran `npm run api:sync` against `http://zoniq.test` on 2026-11-29, twice: first at
      backend `bdbe50a`, then again after F-36 landed at `473cd7b` so `GET /dashboard/summary` is
      pinned. `CONTRACT.md` records the final hashes (74 staff paths). Backend exports a pinned
      localhost server URL deliberately — runtime base still comes from `VITE_API_BASE_URL`.
- [x] `P0.2` — `.env.example` now includes all four `OPENAPI_*` URLs (including
      `OPENAPI_WEBHOOKS_URL`) and `BACKEND_COMMIT=bdbe50a`, pointed at `http://zoniq.test`. No
      `VITE_API_MODE` — the target is live-only.
- [x] Resolve the discrepancy table above with the backend owner; re-synced again if specs change.
      Outcome (2026-12-02): staff invitations still have no staff-spec paths; the frontend uses the
      renter `/invitations*` paths and never the anomalous `/-invitations` entries. No staff
      invitation screen exists, so nothing in the UI depends on the missing paths.
- [x] Decide the staff-dashboard approach — F-36 `GET /dashboard/summary`; no client aggregation.
- [ ] **Ops-owned (not frontend work):** set backend `FRONTEND_URL` to the exact production SPA origin
      so CORS allows it (scheme/host/port, no path). Backend uses bearer tokens with `supports_credentials = false` — no CSRF cookie or
      `withCredentials` in the client. **Ops-owned:** backend `config/cors.php` reads `FRONTEND_URL`;
      production must set it to `https://app.example.com` (the repo's `.env` still holds the local
      `http://localhost:5173`).

### Phase 1 — HTTP client (`src/api/`)
- [x] `src/api/client.js` — one `fetch` wrapper per surface:
  - accepts `{ baseUrl, token, surface, onUnauthenticated }`;
  - unwraps `{status,message,data}`, throws a typed `ApiError` carrying `error_code`, `message`,
    `errors`, HTTP status; **never logs the token**;
  - sets `Authorization: Bearer <token>` only for staff/renter/platform; no webhook client;
  - JSON only, `AbortSignal.timeout`, small retry only for idempotent GETs (optional).
- [x] `src/api/errors.js` — maps `error_code` to i18n keys (`UNAUTHENTICATED`, `VALIDATION_ERROR`,
      `NOT_FOUND`, `PLAN_EXPIRED`, `TOO_MANY_REQUESTS`, `INVALID_CREDENTIALS`, …). No message-text matching.
- [x] `src/api/index.js` — preconfigured `staffApi` / `renterApi` / `platformApi` from
      `VITE_API_BASE_URL`; no mode switch (live-only).
- [x] `src/api/token.js` — separate storage keys per surface (`zoniq-token-staff`, etc.); token
      never written into the `$state` persistence payload.
- [x] `src/api/resources/*.js` — one module per resource group built **only** from pinned paths:
      `auth`, `organizations`, `properties`, `units`, `leases`, `tenants`, `rentCharges`, `payments`,
      `proposals`, `maintenance`, `users`, `roles`, `notifications`, `documents`, `expenses`,
      `reports`, `auditEvents`, `paymentMethods`, `dashboard` (F-36), `identityDocuments` (F-32),
      `avatars` (F-34), `platform`. Modules are **surface-specific factories** so a staff bundle can
      never expose a renter/platform-only path. Upload methods accept `FormData` (field `file`) and
      the client lets the browser set the multipart boundary.
- [x] `src/api/signedUrl.js` — helper for serve/download URLs: open in a new tab or trigger a
      download, never cache the URL (10-minute TTL), `needsFreshLink()` detects `403`/`404`, and
      `servePaths` holds the pinned serve templates. No bearer token is appended to signed URLs.
- [x] `client.js` extended with `withMeta` (returns `{data, meta, links}` for list endpoints) and
      `FormData` detection. A test calls **every** exported resource method with placeholder args and
      asserts its verb+path exists in the corresponding pinned spec.
- [x] Unit checks for envelope unwrapping and error-code mapping (Vitest + MSW, 25 tests, 100%
      coverage of the covered modules; see `docs/TESTING.md`).

### Phase 2 — Auth & mode switch
- [x] `useAuth.js` — real token auth: `login()` calls `POST /auth/login`, `register()` calls
      `POST /auth/register`, both store the staff token and populate `currentUser`, `organizations`
      and `activeOrganizationId`; `isAuthenticated` derives from token presence; `logout()` calls
      `POST /auth/logout` then clears all surface tokens even on failure. No mode composable.
- [x] 401 handling — a global handler in `src/api/token.js` clears every surface token; `App.vue`
      watches `isAuthenticated` and redirects gated pages to `/login` with a translated toast. The
      router guard already checks the real auth state; public pages are unchanged.
- [x] `LoginView.vue` — async submit, loading state, validation, `ApiError.i18nKey` toasts and
      navigation; demo credentials box removed. `SignupView.vue` now uses `register()` with the
      pinned `RegisterRequest` fields (`organization_name`, `owner_name`, `email`, `billing_email`,
      `phone`, `password`, `password_confirmation`) and its demo note was removed.
- [x] `App.vue` — domain-state persistence watcher removed; localStorage now holds only token,
      theme and locale. The `zoniq-auth` flag is cleared on session changes and remains a temporary
      migration artefact for `P5.3`.
- [x] New auth strings added to **both** `src/i18n/locales/en/` and `bn/` with `@` escaped; unused
      demo/remember/plan keys removed in both. Review fixes: the free/pro/max selector was removed
      from SignupView (the pinned `RegisterRequest` has no plan field) and pricing CTAs now link to
      `/signup` without a `?plan=` query; intentional sign-out suppresses the global expiry toast;
      token writes tolerate blocked storage.

### Phase 3 — Store API-backed actions & read pipeline
- [x] `src/stores/mappers.js` — DTO → legacy entity shape (address fields joined, `square_feet` →
      `sqft`, `tenants` → `lease_tenants`, decimal strings → numbers, ISO timestamps → `YYYY-MM-DD`).
- [x] Per-resource `api` state with `loaded`/`loading`/`error`/`meta`/`links` and getters
      `isLoaded`, `isLoading`, `apiError`, `apiMeta`, `apiLinks` (existing array keys unchanged).
- [x] `load*` actions following `?page=` through `meta.last_page` for properties, leases, tenants,
      payments, proposals, maintenance, users, roles, expenses, notifications, audit events,
      payment methods, document categories and dashboard. **Gap:** there is no staff rent-charge list
      endpoint, so charges still come from the temporary seed scaffold; `@/composables/usePageLoad.js`
      calls the loaders on mount in the ten data views and reports errors via translated toasts.
- [x] `dashboardStats` and `activityFeed` now map `GET /dashboard/summary` when loaded — server-owned
      period/currency/KPIs, `null` vs `[]` section semantics preserved. Revenue history is empty
      until a report is loaded; no fabricated figures remain.
- [x] Currency-aware `src/utils/format.js`: `setDisplayCurrency()` (default BDT, 3-letter codes only)
      is called from `loadDashboard()`; `currency()`/`compactCurrency()` accept an explicit override.
- [x] Converted the 11 actions with pinned endpoints to async API-backed actions (duplicates of the
      old local versions were removed):

| Store action | Live endpoint (v1) | Notes |
| --- | --- | --- |
| `setOrganization(id)` | `POST /organizations/{organization}/activate` | Change local id only after success. |
| `approveProposal(id)` | `POST /rent-increment-proposals/{proposal}/approve` | Reload proposal + lease + charges. |
| `rejectProposal(id)` | `POST /rent-increment-proposals/{proposal}/reject` | Reload proposal. |
| `recordPayment(chargeId, amount, method)` | `POST /payments` | Display method names map to pinned enums (`Bank transfer` → `bank_transfer`, `Card` → `card`). Gateway checkout wired in Phase 4 (`/payments/intent`, `/payments/sslcommerz/session`). |
| `updateMaintenanceStatus(id, status)` | `PUT /maintenance-requests/{maintenanceRequest}` | Use `PUT` per pinned spec. |
| `addMaintenanceRequest(payload)` | `POST /maintenance-requests` | Reload list. |
| `addComment(id, body)` | `POST /maintenance-requests/{maintenanceRequest}/comment` | Reload comments. |
| `createProperty(payload)` | `POST /properties` | Reload list. |
| `createUnit(payload)` | `POST /properties/{property}/units` | Reload units. |
| `createUser(payload)` | `POST /users` | Reload users. |
| `updateUserStatus(id, status)` | — | Not converted: `UserResource` has no `status` field and no pinned status endpoint. Hide the control. |
| `toggleRolePermission(roleId, permId)` | `PUT /roles/{role}` | Send the full permission set the API expects; reload roles. |
| `createWorkspace(name)` | — | No staff endpoint: hide in live mode. |
| `createToken(name)` / `revokeToken(id)` | — | No staff endpoint: hide in live mode (PATs are created backend-side). |
| `resetDemoData()` | — | Demo-only; hide in live mode. |

- [x] Per-view loading/empty/error states via shared `PageState` and `PaginationBar`; `usePageLoad`
      re-runs on `?page=`/`?q=` changes, and ten data views pass those query values to `load*`.
- [x] Gateway checkout wired in Phase 4 for staff; the renter portal adds SSLCommerz checkout and
      payment-proof upload. Failures notify with `error_code` keys via `usePageLoad`; successful
      actions notify from the views.
- [x] ~~Rent-charge reads unavailable as a standalone list~~ — **resolved 2026-12-21:** backend published
      `GET /rent-charges`; `RentChargesView` now uses server-side search/filters/pagination.
- [x] Known contract gaps documented and subsequently closed by backend `ea1aab9` (2026-12-24):
      staff invitations, rent revision history, maintenance comment history, user status,
      workspace create/update, PATs, renter `/auth/me`, portal logout, occupant document upload/serve,
      notification preferences and manual rent increment proposals all have pinned endpoints and UI.

### Phase 4 — API-only modules (after core parity)
Each item: route in `src/router/index.js` + nav entry in `src/data/navigation.js` + one SFC in
`src/views/` + `labelKey`/`titleKey`/`subtitleKey` in `shell.js` + en/bn fragments + `SPEC.md` and README
updates + shared components/tokens + light/dark/narrow verification.
- [x] `P4.1` Expenses (F-24) — `/expenses` route + nav, `ExpensesView` with search/category filters,
      create/edit/remove via pinned endpoints, private signed receipt link, en/bn keys and tests.
      Receipt upload UI is not included in this task.
- [x] `P4.2` Reports (F-25) — `/reports` route + nav, three report types with date/property filters,
      CSV/XLSX blob export, en/bn keys and tests.
- [x] `P4.3` Audit timeline (F-29) — `/audit` route/nav, `AuditView` timeline from `GET /audit-events`.
- [x] `P4.4` Notifications (F-22) — `/notifications` route/nav, list with unread filter, mark read
      and mark all read via pinned endpoints.
- [x] `P4.5` Payment methods & gateway checkout (F-27/F-31) — `/payment-methods` catalogue with
      `gateway` badges; Stripe intent / SSLCommerz session chosen from the method's gateway. No
      webhook route from the UI.
- [x] `P4.6` Vacant units (F-26) — `/vacant-units` from `GET /units/vacant`.
- [x] `P4.7` Documents (F-19/F-28/F-33) — `/documents` categories with `visibility`, advisory
      checklist and signed lease-document downloads. Renter-side `staff_only` hiding is enforced by
      the API; the renter portal itself is a separate surface.
- [x] `P4.8` Occupant identity documents (F-32) — `/identity-documents` upload/replace, metadata and
      signed download, with a "No document uploaded" state.
- [x] `P4.9` Avatars & logos (F-34) — `/avatars` user avatar and organization logo upload with
      initials fallback; tenant/platform avatar endpoints are exposed through their own resource
      factories for the separate portal effort.
- [x] F-35 needs no UI (internal refactor); existing upload flows are unchanged.
- [x] Renter portal and platform admin are **separate surfaces with separate tokens** —
      `apps/renter` and `apps/platform` under the npm workspace, each with its own router, store,
      token and views. Token mixing is impossible by construction; delivered with the workspace
      phases B–D (commits `afa75df`, `f6a1202`, `2460312`).

### Phase 5 — Hardening, versioning & release
- [x] `P5.1` Error hardening — 401 clears all tokens and redirects; every `ApiError` code (including
      402 `PLAN_EXPIRED`, 403, 404, 422, 429) maps to `errors.*` keys centrally in `runAction` /
      `usePageLoad`. No token or invitation token is logged or placed in URLs; signed serve URLs carry
      no bearer header and expose a fresh-link path.
- [x] Cross-organization audit — no client payload sends `organization_id`; every read is scoped by
      the token's organization on the backend. The `lease_tenants` state key is retained only as a
      store-shape adapter for `LeaseResource.tenants`, not as demo data.
- [x] Theme/viewport/release checks — design tokens cover light/dark and narrow layouts; `npm run
      build` and `npm run test` pass. Browser visual confirmation remains a manual release step.
- [x] Contract workflow documented in README; `docs/api/CONTRACT.md` hashes current (`f621c3f`).
- [x] `P5.2` v2 readiness — no v2 contract exists. When one is published, add `routes/v2/`, a new
      Scramble surface and pinned `docs/api/v2/*.json`; the frontend selects the version through
      `VITE_API_BASE_URL`. Version the transport only; keep `App\Actions\*` / `App\Modules\*` shared
      unless business rules change, then add a version-specific implementation behind the contract.
- [x] `P5.3` Demo scaffold removed — deleted `src/data/seed.js`, `loadState()`,
      `resetDemoData()`, `createWorkspace`, PAT actions, the `zoniq-auth` flag and all demo/legacy
      i18n keys. Store state starts empty; only token/theme/locale persist. `AGENTS.md`, `SPEC.md`
      and README now describe the final live-only architecture.

---

## 2. Endpoint → UI surface map (pinned v1)

| UI module | Surface | Key pinned paths |
| --- | --- | --- |
| Dashboard | staff | `/properties`, `/units`, `/leases`, `/rent-charges`, `/payments`, `/maintenance-requests`, `/rent-increment-proposals`, `/reports/*` |
| Properties / Units | staff | `/properties`, `/properties/{property}`, `/properties/{property}/units`, `/units/{unit}`, `/units/vacant` |
| Leases / Tenants | staff | `/leases`, `/leases/{lease}`, `/organizations/{organization}/renters`, `/leases/{lease}/occupants`, `/leases/{lease}/guarantors` |
| Rent charges / Payments / Proposals | staff | `/rent-charges`, `/payments`, `/payments/intent`, `/payments/{payment}/refunds`, `/payments/sslcommerz/session`, `/rent-increment-proposals` |
| Users / Roles | staff | `/users`, `/users/{targetUser}`, `/roles`, `/roles/available-permissions` |
| Maintenance | staff (+ renter) | `/maintenance-requests`, `/maintenance-requests/{maintenanceRequest}/comment` |
| Expenses / Reports / Audit | staff | `/expenses`, `/reports/monthly-income`, `/reports/property-income`, `/reports/income-vs-expense`, `/reports/export`, `/audit-events` |
| Notifications / Documents | staff (+ renter) | `/notifications`, `/document-categories`, `/leases/{lease}/documents`, `/leases/{lease}/document-checklist`, `/leases/{lease}/documents/{document}/download`, `/lease-documents/{document}/serve` |
| Occupant identity docs | staff | `/leases/{lease}/occupants/{occupant}/identity-document`, `/occupant-identity-documents/{occupant}/serve` |
| Avatars & logos | staff / renter / platform | `/users/{targetUser}/avatar`, `/organizations/{organization}/logo`, `/renter/avatar`, `/platform/me/avatar` (+ `*/serve`) |
| Renter portal | renter | `/dashboard`, `/leases`, `/payments`, `/invitations`, `/maintenance-requests`, `/documents/tenant`, `/avatar` |
| Platform admin | platform | `/me`, `/organizations`, `/plans`, `/support-grants`, `/me/avatar` |
| Webhooks | — | **Never called from the UI** (gateway → backend only) |

---

## 3. Testing strategy

Full guide: [`TESTING.md`](TESTING.md). Toolchain approved 2026-11-29 and installed in `P1.0`
(§5, question 4 resolved):

| Layer | Tool |
| --- | --- |
| Unit / store / component | Vitest 5.1 + @vue/test-utils 2.6 + happy-dom 21 |
| HTTP mocking | MSW 3, handlers derived from pinned specs — no live URLs in tests |
| Coverage | @vitest/coverage-v8 5.1 |
| E2E (later) | Playwright 1.65 |

- [x] `P1.0` — toolchain approved and installed; `test`, `test:watch`, `test:coverage` scripts added.
      `test:e2e` is live: Playwright 1.66 Chromium specs under `tests/e2e/`.
- [x] Client envelope/errors/token isolation and en/bn i18n parity (25 tests at `P1.1`).
- [x] MSW tests for all resource verbs/paths, `FormData` uploads, list `meta`/`links`, signed URLs,
      binary report export and per-surface isolation.
- [x] DTO mapper, load-action, mutation-action and per-view interaction tests for every module,
      including `staff_only` labels, avatar initials fallback and 402 `PLAN_EXPIRED` in view flows.
- [x] Coverage and verification ladder: `npm run test`, `npm run test:coverage` and `npm run build`
      pass; CI runs the same checks on every push/PR. Phase-end `/review` gates were run for Phases
      1–5 with Critical/Major findings fixed.

## 4. AI execution workflow

This file is the execution board. Work **one task at a time**, in order, and stop at any
**HUMAN DECISION** gate. Never invent endpoints, fields, enum values, routes, dependencies or
storage keys that the pinned contract and this plan do not cover.

### Per-task protocol
1. Read `AGENTS.md`, `docs/SPEC.md`, `docs/API_INTEGRATION.md`, `docs/api/_conventions.md`, this plan
   and the pinned spec for the surface being changed. Do not fetch a contract from a live URL.
2. Run `git status --short`; never overwrite uncommitted work from another person.
3. Touch only the files named by the task. Follow the non-negotiables: `<script setup>`, mutations
   only through store actions, org-scoped getters, no per-view storage, shared components, design
   tokens, `format.js`, `notify()`, `route.query.q`, all strings in **both** `en` and `bn` with `@`
   escaped, no dead controls.
4. Add/update tests with the code (§3) and run the task's exit verification.
5. Tick the checkbox, add a row to §8 (date, commit SHA, notes), commit as
   `feat(live-api): <task id> <summary>`, then stop for review.
6. At the end of each phase run `/review` (read-only reviewer) and fix all Critical/Major findings
   before starting the next phase.

### Task IDs
| ID | Scope | Exit verification |
| --- | --- | --- |
| `P0.1` | Re-sync pinned contracts to `bdbe50a`; verify new hashes in `CONTRACT.md` | `npm run api:sync`, hashes match table in §0, build |
| `P0.2` | Add `OPENAPI_WEBHOOKS_URL` to `.env.example` (no `VITE_API_MODE`) | build |
| `P0.3` | **HUMAN DECISION** — resolve §5 gates, record answers in §8 | sign-off recorded |
| `P1.0` | Approve/install test toolchain, add scripts | `npm run test`, build |
| `P1.1`–`P1.4` | API client, error mapping, token storage, resource modules (incl. uploads + signed URLs) | client tests, build |
| `P2.1`–`P2.3` | Real token auth, guard/login/signup views, 401 redirect, remove persistence, i18n | auth + component tests, build |
| `P3.1`–`P3.6` | Mappers, list state, `load*` actions, dashboard, currency, API-backed mutations, UI states | store/component tests, coverage, build |
| `P4.1`–`P4.9` | One API-only module per task (route + nav + view + i18n + docs), incl. F-32/F-33/F-34 | module tests, `/review`, build |
| `P5.1`–`P5.2` | Hardening, v2 readiness notes | full test suite, E2E, build |
| `P5.3` | Remove demo scaffold (seed, persistence, auth flag, mode exports) and finalize conventions | full suite + build, `/review` |

### Ambiguity rule
If the pinned contract does not describe what a task needs, stop and ask — do not guess. Mark the
question in §5 and keep the affected checkbox open.

## 5. Open questions (blocking decisions)
1. ~~Staff dashboard: client-side aggregation or a new backend endpoint?~~ **Resolved 2026-11-29:**
   backend F-36 added `GET /dashboard/summary` with org-scoped KPIs and permission-gated sections;
   backend doc 20 forbids client-side aggregation of paginated lists. Use the endpoint.
2. ~~Workspace creation / token management~~ **Resolved 2026-11-29 (live-only):** no pinned staff endpoint, so hide those controls; do not invent endpoints.
3. Which API base should staging/production use — single `VITE_API_BASE_URL` or per-surface variables?
4. ~~Do we add a test runner for the API client?~~ **Resolved 2026-11-29:** approved — Vitest 5 +
   @vue/test-utils 2 + happy-dom 21 + MSW 3 + coverage-v8 5; Playwright deferred. Installed in `P1.0`.
5. When should the pinned contracts be re-synced relative to the next backend release?

---

## 6. Definition of done
- The app runs entirely from the API; **no demo mode remains** and `src/data/seed.js` is deleted (`P5.3`).
- No domain data persisted to localStorage; no token logged or leaked into URLs.
- All user-facing strings translated in `en` and `bn`; no dead buttons (unsupported live actions hidden).
- `npm run build` passes; both themes and a narrow viewport verified; no console errors.
- This file updated with completion dates and any deviations from the plan.

## 7. Verification record (2026-11-28, rechecked 2026-11-29)
Contract/source facts below were checked on 2026-11-28 before implementation and rechecked on
2026-11-29, when the `P1.0` source changes (API client, i18n errors, tests, CI) were also verified.
- [x] Every existing file referenced by the plan exists.
- [x] (2026-11-28) Old frontend pins matched `docs/api/CONTRACT.md`: staff `64 / 40481D6E611F6778`,
      renter `30 / C4C821E217B14429`, platform `8 / 199B6AE6FEEB60F3`, webhooks `5 / D8EB68CBB462BC10`.
- [x] (2026-11-29) Backend re-audited at `473cd7b`; `P0.1` re-synced all four specs from
      `http://zoniq.test`. Final counts: 74/32/10/5 paths and 115/35/16/5 operations. Pinned hashes
      are in `docs/api/CONTRACT.md`; the two `PaymentResource` nullable-type deltas vs the backend's
      committed file are documented in §0. F-36 `GET /dashboard/summary` is present in the pin.
- [x] Every concrete endpoint path and method in the mapping tables exists in the pinned specs; parameter names
      were corrected to the pinned names (`{proposal}`, `{paymentSession}`, `{maintenanceRequest}`,
      `{targetUser}`, `{role}`, `{expense}`).
- [x] Store counts verified against source: 18 state keys, 28 getters, 16 actions.
- [x] 15 views, 17 route entries (12 gated app routes), 16 locale fragments in each of `en` and `bn`.
- [x] Error-code names verified against `zoniq/app/Enums/ApiErrorCode.php`.
- [x] Discrepancies confirmed: `POST /renter-invitations{,/{id}/resend,/{id}/cancel}` exist in
      `zoniq/routes/v1/api_v1.php` but not in `staff.json`; `renter.json` contains anomalous
      `/-invitations` paths; no staff `/dashboard`; no PAT or workspace-creation endpoint.
- [x] `.env.example` confirmed missing `OPENAPI_WEBHOOKS_URL`; `VITE_API_MODE` deliberately not added
      (live-only decision, 2026-11-29).
- [x] Pins were from backend `f6dec10`; `P0.1` re-synced them from `bdbe50a` via `http://zoniq.test`.
- [x] AI workflow: task IDs, per-task protocol, decision gates, ambiguity rule and progress-log
      protocol are explicit (§4); reviewer agent and `/review` command are wired in the repo.
- [x] Testing: toolchain chosen, versions checked against npm on 2026-11-29, install/scripts/layout/
      rules/coverage/verification ladder documented in `docs/TESTING.md` and §3.
- [x] `npm run build` passes after documentation changes.
- [x] After approval on 2026-11-29, `P1.0`/`P1.1` executed: toolchain installed, 25 tests passing,
      100% coverage of covered modules, `npm run build` passing.
- [x] 2026-11-30 `P1.4` executed: surface-specific resource factories, `signedUrl` helper and
      17 new tests; reviewer found a dead `/reports/export` method (binary CSV/XLSX was parsed as
      JSON); fixed with `responseType: 'blob'` and a regression test.
- [x] 2026-11-30 Phase 2 executed: token auth, 401 clearing, login/signup views, persistence removal
      and i18n; phase-end review fixes applied (dead plan selector removed, single sign-out toast,
      full-message `@` check, guard/redirect/SignupView tests, storage-safe token writes); 61 tests
      passing and `npm run build` passing.
- [x] 2026-11-30 Phase 3 started: DTO mappers, API state, paginated `load*` actions, F-36 dashboard
      mapping, currency-aware formatting, 11 API-backed mutations and `usePageLoad` hooks in ten
      views. Phase-end review fixes applied (pinned enum/payload fields, object-shaped permission
      catalogue, dashboard section joins, tenant_id and sparse-unit mapping, org-switch reload,
      hidden demo-only controls, async action errors, shared PageState/PaginationBar with `?page=`/`?q=`
      reloading); 80 tests passing and `npm run build` passing.
- [x] Architecture decision 2026-11-29: **live-only** (no demo mode). Seed data stays only as a
      migration scaffold until parity (`P5.3`). `AGENTS.md` and `docs/SPEC.md` were rewritten to the
      API-only target with explicit temporary-migration notes; the unused `apiMode`/`isLive` exports
      were removed from `src/api/index.js`.
- [x] 2026-12-02 Contracts re-synced against backend `f621c3f`. All four generated documents are
      byte-identical to the pinned `68e82fe` pins after normalization (hashes unchanged:
      staff `2662a6b444d4dbb3`, renter `f90efe613e07a638`, platform `459dc59b4271e06e`,
      webhooks `ec15f0ef4d8067b3`; 74/33/11/5 paths). F-38 was a behavioural fix only, so no
      frontend resource changed. `sync-api-contract.mjs` now also accepts `OPENAPI_*_FILE` local
      exports when the backend host is not serving.
- [x] 2026-12-20 Re-synced again: staff now has **75** paths (`GET /auth/me`, `e80fb5c28bfc3c1f`),
      renter 33 (`f90efe613e07a638`), platform 11 (`459dc59b4271e06e`), webhooks 5
      (`ec15f0ef4d8067b3`). The earlier staff hash `3eb1a1bbe99c8034` also made occupant identity
      metadata fields nullable (`size` integer|null). `CONTRACT.md` and the pinned JSON are current;
      the §0 table records the original F-32…F-36 rollout, not the latest hashes.

## 8. Progress log
| Phase | Status | Date | Notes |
| --- | --- | --- | --- |
| 0 — Groundwork | `P0.1`, `P0.2`, `P0.3` done | 2026-11-29 | Synced four specs from `http://zoniq.test`; re-synced after F-36 (`473cd7b`) so staff has 74 paths incl. `/dashboard/summary`. Dashboard decision: use the dedicated endpoint (no client-side aggregation). |
| 1 — API client | All tasks done | 2026-11-30 | Toolchain, `src/api/{client,errors,index,token,signedUrl}.js`, `resources/*`, en/bn errors and 42 tests. Every resource verb+path is checked against the pinned specs; report exports return raw bytes. `npm run build` passes. Phase 1 commits `64afb71` onward. |
| 2 — Auth & mode switch | Done | 2026-11-30 | Real login/register/logout with bearer tokens, 401 clearing, App.vue redirect, persistence removed. Review fixes: plan selector removed (no pinned plan field), stale demo copy replaced, single toast on sign-out, guard/redirect/SignupView tests, raw-@ check over all messages, storage-safe token writes. 61 tests pass; `npm run build` passes. |
| 3 — Store API-backed | Complete (except documented contract gaps) | 2026-11-30 | Mappers, api state/getters, paginated load actions, F-36 dashboard joins, BDT formatting, 11 API-backed mutations, view load hooks. Review fixes: object-shaped permissions, pinned enums/country/password/category fields, guarded sorts, tenant_id mapping, sparse-unit merge, org-switch reload, demo-only controls hidden, async action toasts. 77 tests pass; `npm run build` passes. |
| 4 — API-only modules | `P4.1`–`P4.9` done | 2026-11-30 | Nine API-only modules added. Phase-end review fixes: removed invalid `method` from Stripe intent, deferred lease selection until leases load, fixed signed-URL feedback and MIME label, translated report columns, preserved notification query, corrected stale README. 92 tests pass; `npm run build` passes. |
| 5 — Hardening + `P5.3` demo removal | Done | 2026-11-30 | Session hydration from login payload, neutral dashboard fallback, dead demo/PAT keys removed, live notifications in topbar, error-code tests. Final review fixes applied; §3 testing gap closed (`staff_only`, avatar fallback, 402 flow); 97 tests pass, `npm run build` passes. Browser visual check is a manual release step. |
| B–D — Workspace + portals | Done | 2026-12-02 | `apps/renter` + `apps/platform` on the shared package; shims removed; portal gap closure (checkout, proofs, comments, lease/tenant documents, audit, payment methods, avatars, plan CRUD, org detail, grant creation). Contracts re-synced to `f621c3f` with no schema delta. 107 tests pass; all three apps build. Commits `afa75df`, `f6a1202`, `2460312`. |
| Contract alignment | Done | 2026-12-20 | Re-synced pinned specs (`0149230`): staff `identity_document` metadata fields are now nullable and `size` is `integer|null`. Added `mapIdentityDocument`, an occupant-metadata store action, and null-safe translated rendering in `IdentityDocumentsView`; en/bn keys `common.notAvailable` + `identityDocuments.fileName`. 110 tests pass; all three apps build. |
| Manual QA pass | Done | 2026-12-20 | Live login + dashboard/properties/payments/documents/identity-documents verified in light and dark themes; no app console errors (only pre-existing favicon 404 and a permission-gated 403). Fixed three confirmed issues: app Vite configs now read root `.env` (`envDir`), `DashboardView` declares `useRoute()`, and `IdentityDocumentsView` seeds its lease selector after leases load. 111 tests pass; all three apps build. Narrow-viewport verification later landed in the `Responsive polish` row via same-origin iframe viewports. |
| Staff `/auth/me` | Done | 2026-12-20 | Backend added `GET /auth/me`; re-synced staff spec to 75 paths. `auth.me` resource, `hydrateSessionFromApi()` and an immediate `isAuthenticated` watcher in `App.vue` now restore the full user + organizations from a stored token (and after login), so the greeting/topbar no longer lose the name on reload. 115 tests pass; all three apps build. |
| Lease people | Done | 2026-12-20 | New `/lease-people` route/view/nav for occupants and guarantors: store actions for list/create/update/remove via the pinned `leases` resource, `BaseModal`/`DetailDrawer`, `leasePeople` en/bn fragment, ERD mapping and README updates. Contract re-sync to `21e8bb1` recorded separately (no schema delta). 122 tests pass. |
| Payment proof & refunds | Done | 2026-12-20 | Payments drawer now loads the pinned signed proof URL, uploads multipart `file`, lists refunds and opens typed refund detail from `GET /payment-refunds/{refund}`. Refund list items are untyped in the pin, so they render defensively; `createRefund` sends only `amount` + `remarks`. No new route/nav; payments en/bn extended. Also fixed the org-scope load order and null `paid_at` handling that kept the Payments ledger empty on a fresh load. 129 tests pass. |
| Expense receipt upload | Done | 2026-12-20 | Closed the P4.1 deferral: per-row file input uploads multipart `file` via `POST /expenses/{expense}/receipt`; existing signed link still works. Store action, expenses en/bn keys and view/store tests added. 132 tests pass. |
| Property & tenant documents | Done | 2026-12-20 | Documents page gained property and renter sections: list/upload/signed download via the pinned `/properties/{property}/documents` and `/organizations/{organization}/renters/{renter}/documents` paths. `loadTenants` now retains the pinned `OrganizationRenter.id` as `renter_id` because document paths use `{renter}`, not `tenant_id`. Documents en/bn keys, store/view tests and README update. 139 tests pass. |
| User role assignment | Done | 2026-12-20 | Users drawer now offers Change role: a role picker from `store.roles` posts `{role_id}` to the pinned `POST /users/{targetUser}/role` via `assignUserRole`, then reloads users. No new route/nav; users en/bn keys and store/view tests added. 141 tests pass. |
| Lease termination | Done | 2026-12-20 | Active leases in the detail drawer now have a Terminate lease confirmation with an optional end date; `terminateLease` posts the pinned `TerminateLeaseRequest` (`{end_date}` as a date-time or null) and reloads leases. No new route/nav; leases en/bn keys and store/view tests added. 145 tests pass. |
| Invoice resend | Done | 2026-12-20 | `resendInvoice(chargeId)` posts to the pinned `POST /rent-charges/{rentCharge}/resend-invoice`, wired into both the Rent charges detail drawer and the Payments drawer (payments carry the pinned `rent_charge_id`, which keeps the action reachable since no staff charge-list endpoint is pinned). en/bn keys and store/view tests added. 147 tests pass. |
| Rent-charge filter cleanup | Done | 2026-12-20 | Kept search (`?q`), status, resident, property, due-date range, amount range and quick presets. Removed the redundant period dropdown, year/month dropdowns and unused `outstandingOnly` state; presets now set the due-date range directly. Removed the orphaned en/bn keys and added a focused view test. 149 tests pass. |
| Staff rent-charge list | Done | 2026-12-21 | Backend added `GET /rent-charges` (q, status, resident, property_id, due_from, due_to, amount_min, amount_max, preset) and richer `RentChargeResource` relations; re-synced contract. Added `rentCharges.list`, `loadRentCharges`, `mapRentCharge`, server-side pagination via `?page=`/meta and all kept filters sent as pinned query params. The earlier "no charge list" gap is closed; 152 tests pass. |
| User edit & delete | Done | 2026-12-21 | Users drawer gained edit (name/email/phone) and delete with confirmation via the pinned `PUT|DELETE /users/{targetUser}`; both actions reload users. No new route/nav; users en/bn keys and store/view tests added. 156 tests pass. |
| Occupant document details | Done | 2026-12-21 | Lease people drawer now loads `GET /leases/{lease}/occupants/{occupant}/document` (occupant id, document type and number) for occupants, with a no-details state. Store action, leasePeople en/bn keys and view/store tests added. 158 tests pass. |
| Property & unit edit/delete | Done | 2026-12-21 | Existing create modals now double as edit forms; drawers gained Edit/Delete with confirmation via pinned `PUT|DELETE /properties/{property}` and `/units/{unit}`. Unit form includes pinned type/floor/status. Added `status.listed`, unit form labels and corrected the hardcoded `$` rent label. Store/view tests added. 166 tests pass. |
| Role deletion | Done | 2026-12-21 | Roles drawer offers Delete for custom roles only (system roles hide the control) via `DELETE /roles/{role}`; `deleteRole` reloads roles and users. roles en/bn keys and store/view tests added. 169 tests pass. |
| Role creation | Done | 2026-12-21 | Roles page header gained Create role: a name plus permission-name checkboxes (grouped by module from the pinned catalogue) post `POST /roles` via `createRole`, then reload roles. roles en/bn keys and store/view tests added. Contract re-synced (backend `853aabe`, no schema delta). 171 tests pass. |
| Rent-charge creation | Done | 2026-12-21 | Rent charges page gained Create charge: lease, amount and period/due dates post `POST /rent-charges` via `createRentCharge` with pinned date-time fields, then reload the list. The page now loads leases to populate the org-scoped selector. rentCharges en/bn keys and store/view tests added. Every pinned staff endpoint now has UI; 173 tests pass. |
| Final scopes | Done | 2026-12-25 | Closed the remaining frontend scopes: `openFreshSignedUrl()` refreshes expired/revoked signed links on 403/404 via `needsFreshLink()` (occupant documents, platform/renter avatars) with unit tests and `common.linkExpired` feedback; installed Playwright 1.66 + Chromium, added `playwright.config.js`, pinned-path route mock and 6 E2E specs covering staff login/`/auth/me` reload/dark mode/invitations/360px overflow, plus portal token isolation and logout. E2E uncovered and fixed an infinite redirect in `apps/platform/src/router/index.js` for signed-out visitors on `/platform/login`. 219 unit tests and 6 E2E tests pass; all three apps build. |
| Contract re-sync | Done | 2026-12-25 | Re-ran `npm run api:sync` after backend `917dbd8`; all four pinned OpenAPI documents are byte-identical (staff 87 / renter 34 / platform 12 / webhooks 5), `CONTRACT.md` now records `917dbd8`. Verified live login and `GET /users?page=1` now succeed with `status: "active"` (the earlier 500/enum backfill issue is resolved). |
| Responsive polish | Done | 2026-12-25 | Audited all 23 staff routes, both portals and public auth pages at 360px/480px via narrow iframe viewports. Fixed page-header stacking (removed duplicate scoped `.page-header` overrides), contained table overflow with `contain: paint` in `.table-wrap`, wrapped tab bars/action rows and collapsed KPI strips, tightened the staff topbar and clamped dropdown widths, made staff/renter/platform headers wrap safely, and added `tests/unit/ui/responsive.spec.js`. Zero horizontal overflow at 360px and 480px across all staff routes and 360px across all renter routes. 214 tests pass; all three apps build. |
| Contract-gaps closure | Done | 2026-12-24 | Backend `ea1aab9` closed all 11 requested gaps; `npm run api:sync` pinned staff 87 / renter 34 / platform 12 / webhooks 5 paths. Implemented staff invitations (`/invitations` route, nav, list/create/resend/cancel, one-time token), rent revision and maintenance comment history on both surfaces, staff user status (`active\|inactive\|suspended`), workspace create/edit, PAT management and staff/renter notification preferences, manual rent increment proposals, occupant document upload + signed download, renter `GET /auth/me` rehydration and renter/platform `POST /auth/logout`. Added `invitations` en/bn fragment, `preferences` and `personalAccessTokens` resources, en/bn keys across fragments, store/view tests, and updated `docs/SPEC.md` + `README.md`. Follow-up review fixes: followed pagination on every new history/invitation/PAT list, added `status.accepted`/`linked`/`unlinked`/`under_maintenance` and `common.copied`/`copyFailed` translations plus a pinned status-parity test, reloaded org-scoped invitations and charges on workspace switch, guarded null `effective_from` sorting, removed a duplicate maintenance toast, translated the renter status badge, handled logout errors and restored the `CalendarDays` icon import. 210 tests pass; all three apps build. |
