# Project instructions for AI assistants

Applies to all work in `D:\Projects\HERD\zoniq-ui`. Read `README.md`, `docs/SPEC.md`, `docs/API_INTEGRATION.md` and `docs/api/_conventions.md` before making changes.

## Scope

This is a Vue 3 SPA backed by the `pms-be` API — **live-only**. Domain data comes exclusively from the pinned v1 endpoints through `packages/shared/src/api/`; there is no seed dataset, demo mode or domain-state persistence. API contracts are pinned in `docs/api/openapi/` and refreshed with `npm run api:sync`. Do not invent endpoints, fields or enum values; if the pinned contract does not cover what is needed, stop and ask.

The repo is an npm workspace with three apps — `apps/staff` (`/staff/`, staff token), `apps/renter` (`/renter/`, tenant token) and `apps/platform` (`/platform/`, platform token) — sharing `packages/shared`. Surface tokens must never be mixed, and each app owns its router, store and views.

## API-backed conventions

1. Read `docs/api/CONTRACT.md` and the pinned spec for the surface you are changing. Never fetch a live URL from application code or from an AI task.
2. Runtime API base comes from `VITE_API_BASE_URL`; tokens are Sanctum bearer tokens and never logged.
3. Success is `{status, message, data}`; errors are `{status: "error", error_code, message, errors}`. Branch on `error_code`, never on message text.
4. Lists return `data` as an array plus `meta`/`links`; only `?page=` is supported, page size 20.
5. Money is a decimal string (default `BDT`); API dates are `YYYY-MM-DD`, display formatting stays in `packages/shared/src/utils/format.js`.
6. Foreign/unauthorized ids return `404`; do not reveal existence or register email availability.
7. Staff, renter and platform tokens are distinct; never mix surfaces. The UI does not call webhooks.
8. Gateway selection is explicit via the payment method's `gateway` field (`stripe`/`sslcommerz`/`null`).

## Non-negotiable conventions

1. **API DTOs are canonical.** Data comes from the pinned v1 endpoints through `packages/shared/src/api/`; never add entities, fixtures or view-local data.
2. **State changes belong in the Pinia store** (`apps/staff/src/stores/app.js`). Views call store actions; they never mutate store arrays/objects directly. Add a getter for every derived/joined view.
3. **All views are query-scoped to `activeOrganizationId`.** Use the existing `org*` getters when adding data to a page.
4. **No domain data is persisted.** localStorage holds only per-surface tokens, `zoniq-theme` and `zoniq-locale`. Do not add per-view or `$state` storage logic.
5. **One SFC per route** in `apps/staff/src/views/`, registered in `apps/staff/src/router/index.js` with `titleKey`, `subtitleKey` and `groupKey` metadata resolving to `route.*` / `nav.*` keys in `shell.js`. Add matching `labelKey` entries to `apps/staff/src/data/navigation.js` and update `docs/SPEC.md`.
6. **Reuse shared components**: `BaseModal`, `DetailDrawer`, `StatCard`, `StatusBadge`. Do not rebuild modals, drawers, badges or KPI cards inline — use `<StatCard compact>` for tight KPI strips.
7. **Use the design tokens in both styling systems.** Hand-written CSS uses `var(--...)` from `packages/shared/src/styles/main.css`; Tailwind v4 utilities use the bridged tokens from `packages/shared/src/styles/tailwind.css` (`bg-primary`, `text-muted`, `border-border`, `dark:text-ink`, etc.). Never hardcode colors or use arbitrary hex values. Prefer the existing shared classes (`card`, `btn`, `badge`, `table`, `toolbar`, `progress`, `field`) and shared components for consistent screens; reach for Tailwind utilities for layout/spacing and new code, with page-specific CSS in a scoped `<style>` block. Tailwind preflight is disabled — do not enable it, since it would reset the existing UI.
8. **Use the Composition API with `<script setup>`.** No Options API components.
9. **Use `packages/shared/src/utils/format.js`** for currency, dates, initials and title case. Do not duplicate Intl formatting.
10. **Give feedback with `notify()`** from `packages/shared/src/composables/useUi.js` after user actions.
11. **Search state comes from `route.query.q`** so global search can deep-link into a page. Keep that contract when adding tables.
12. **No placeholder or dead controls.** Every visible button should perform a real API-backed action or navigate somewhere meaningful. If the pinned contract has no endpoint for an action, hide the control rather than simulating it.
13. **All UI text is translated.** Use `t('key')` from `vue-i18n` for every user-facing string and add the matching key to **both** `packages/shared/src/i18n/locales/en/` and `packages/shared/src/i18n/locales/bn/` fragments. Reuse the shared `nav.*`, `status.*`, `common.*`, `topbar.*` and `route.*` keys in `shell.js`. Never translate API data values (names, addresses, emails, IDs). Escape vue-i18n special characters in messages — for example write `@` as `{'@'}`; a raw `@` is parsed as a linked message and throws "Invalid linked format", which breaks the whole component.
14. **Advanced filters use the shared pattern.** Toolbar **Filters** button + active-count badge + **Clear**, with `.filter-panel` / `.filter-grid` / `.preset-row` / `.filter-count` from `main.css`. When counting active filters, never call `.trim()` on numeric refs — compare against `''` / `null` / `undefined` instead.
15. **Public pages vs app pages.** `/landing`, `/login` and `/signup` are `meta.public` and render without the admin shell; everything else requires a valid staff token from `useAuth.js` and goes through the router guard. New app routes point to `/dashboard`-based paths, and their nav entries must use the same path.

## Adding a new module (checklist)

- [ ] Pinned API contract checked (`docs/api/openapi/*`) or `npm run api:sync` run after a backend release
- [ ] Resource module in `packages/shared/src/api/resources/` built only from pinned paths + MSW tests
- [ ] Getters/actions in `apps/staff/src/stores/app.js`, scoped to the active organization, calling the API client
- [ ] Route in `apps/staff/src/router/index.js` + nav item in `apps/staff/src/data/navigation.js`
- [ ] View in `apps/staff/src/views/` using shared components and existing CSS primitives
- [ ] Formatting helpers in `packages/shared/src/utils/format.js` if needed
- [ ] Update `docs/SPEC.md` (module table + ERD mapping) and `README.md` feature list
- [ ] Verify light **and** dark themes, a narrow viewport, `npm run test` and `npm run build`

## Verification

Always finish with:

```powershell
npm run test
npm run build
```

Then check the running app in the browser (light + dark, narrow viewport) for console errors and
exercise any new interaction against the API. Live data comes from the backend; there is no demo reset.

## Review expectations

A review should reject changes that: bypass store actions or the API client, add demo-only fixtures, hardcode colors, break dark mode, add unused dependencies, leave dead/simulated buttons, desync router/navigation, persist domain data to localStorage, fetch a contract from a live URL, or branch on error messages instead of `error_code`.
