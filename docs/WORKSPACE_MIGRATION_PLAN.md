# Workspace migration plan — staff / renter / platform portals

**Status:** complete (Phases A–D) · **Decision date:** 2026-11-30
**Backend:** contracts re-synced to `pms-be@f621c3f` (F-37 login endpoints; F-38 fix has no contract delta).
**Deployment:** one origin with path routing — `/staff`, `/renter`, `/platform`; backend
`FRONTEND_URL` allows exactly that origin and bearer tokens (no cookies).
**Layout:** one repository, npm workspaces: three apps + one shared package.
**Why:** reuse the existing API client, i18n, design tokens, components and tests while keeping
builds, routers, stores and tokens independent per surface. Separate repos would duplicate all of
that; a single SPA with three route trees would put all surfaces in one bundle and store.

Security note: repository layout is about code reuse and release independence. Token isolation is
already enforced by the per-surface API clients (`zoniq-token-staff|renter|platform`) and by the
backend guards — no layout choice replaces that.

## 1. Target structure

```text
zoniq-ui/
├── apps/
│   ├── staff/                 # current app (landing, auth, 21 staff routes)
│   │   ├── index.html
│   │   ├── vite.config.js
│   │   └── src/
│   │       ├── main.js
│   │       ├── App.vue
│   │       ├── router/
│   │       ├── stores/
│   │       ├── views/
│   │       └── components/    # AppSidebar, AppTopbar only
│   ├── renter/                # new: /portal, auth:tenant
│   │   └── src/{main.js,App.vue,router,stores,views}
│   └── platform/              # new: /admin, auth:platform
│       └── src/{main.js,App.vue,router,stores,views}
├── packages/
│   └── shared/
│       └── src/
│           ├── api/           # client, errors, token, resources, signedUrl
│           ├── components/    # BaseModal, DetailDrawer, StatCard, StatusBadge, PageState, PaginationBar
│           ├── composables/   # useUi, useAction, usePageLoad
│           ├── i18n/          # locale fragments + factory
│           ├── stores/mappers.js
│           ├── styles/
│           └── utils/format.js
├── package.json               # "workspaces": ["apps/*", "packages/*"]
└── .github/workflows/ci.yml   # single job runs root test:coverage + build
```

`@zoniq/shared` exports the surface-agnostic modules through explicit entry points; apps import
`@zoniq/shared/api`, `@zoniq/shared/components`, `@zoniq/shared/i18n`, etc. No app imports another
app's store, router or views.

## 2. Migration steps

Progress is tracked here; update as work lands.

### Phase A — Prepare workspaces (no behaviour change)
- [x] `A1` Root `"workspaces": ["apps/*", "packages/*"]` plus `apps/staff/package.json` and
      `packages/shared/package.json`; root `dev`/`build`/`preview` delegate to workspaces.
- [x] `A2` Surface-agnostic code moved to `packages/shared/src` (api, i18n, styles, utils, shared
      components/composables, mappers). Shared Vue components are resolved by direct Vite aliases;
      JS modules use thin re-export shims under `apps/staff/src`.
- [x] `A3` Current app moved to `apps/staff` (index.html, vite.config.js, main.js, App.vue, router,
      stores, views, shell components). `@` → `apps/staff/src`, `@zoniq/shared` → shared package.
- [x] `A4` CI already calls the root scripts: one `verify` job runs `test:coverage` + `build`. Only
      `@zoniq/staff` has a build script today; the shared package is consumed as source. **Exit:**
      97 tests pass and staff builds to `dist/staff`.

### Phase B — Renter portal (auth:tenant)
- [x] `B1` `apps/renter` bootstrap + router + store. Token key `zoniq-token-renter`; base URL
      `${VITE_API_BASE_URL}/renter`. Onboarding: invite token → `POST /auth/register` → signed
      verification link → `GET /invitations` → `POST /invitations/{id}/accept` with
      `{token, consent:true}`. Re-login via `POST /auth/login` (case-insensitive email, 6/min,
      7-day token, previous token revoked). Unverified renters can log in but cannot accept until
      they open the verification URL.
- [x] `B2` Screens from pinned paths: dashboard, leases/ledger, payments, documents, maintenance,
      notifications and invitations (accept/decline with consent).
- [x] `B3` `renter.*` i18n keys in both `en` and `bn`; shared design tokens/components only.
- [x] `B4` Auth tests for renter login/registration token handling. Renter resources expose only
      `/renter` paths; no staff token/state is imported. **Exit:** renter builds to `dist/renter`.

### Phase C — Platform admin (auth:platform)
- [x] `C1` `apps/platform` bootstrap + token key `zoniq-token-platform`; base URL
      `${VITE_API_BASE_URL}/platform`. Separate login page/identity via `POST /auth/login` returning
      `{admin, abilities, token, token_type}`; no staff credentials are reused.
- [x] `C2` Screens from pinned paths: `/me`, `/organizations`, `/plans`, `/support-grants`,
      ability-gated with `platform.*` abilities.
- [x] `C3` `platform.*` i18n in both locales and auth tests.
      **Exit:** platform builds to `dist/platform`.

### Phase D — Finalise documentation
- [x] `D1` README, SPEC, AGENTS and plan path lists updated for the three apps.
- [x] `D2` Original six-phase plan keeps its scope; portal work is recorded here.
- [x] `D3` Temporary re-export shims removed; all staff imports point at `@zoniq/shared/*`.

## 3. Hard rules during migration

1. Never mix surface tokens: each app reads only its own `zoniq-token-*` key.
2. Never share Pinia stores between apps; share only pure components, utils and i18n fragments.
3. No new endpoints or fields — pinned specs only. If a flow is missing, stop and ask.
4. All user-facing strings in both `en` and `bn`; `@` escaped as `{'@'}`.
5. Keep the current 97 tests green at every step; no big-bang rewrite.
6. Each phase ends with `/review`; fix Critical/Major findings before continuing.

## 4. Decisions applied

1. Single origin with path routing (`/staff`, `/renter`, `/platform`); backend `FRONTEND_URL` allows
   exactly that origin, bearer tokens only.
2. Renter onboarding unchanged (invite → register → signed verification → accept with consent);
   F-37 adds password re-login for verified and unverified renters.
3. Platform admin has its own identity and login page; platform tokens only reach `/platform/*`.

## 5. Progress log

| Phase | Status | Date | Notes |
| --- | --- | --- | --- |
| A — Workspaces | Done | 2026-11-30 | No behaviour change; staff builds to `dist/staff`. Shims removed in Phase D. |
| B — Renter portal | Done | 2026-11-30 | Onboarding + F-37 login, pinned screens, `dist/renter`. |
| C — Platform admin | Done | 2026-11-30 | Separate identity/login, ability-gated screens, `dist/platform`. |
| D — Docs | Done | 2026-11-30 | Shims removed, docs updated; 101 tests pass, all three apps build. |
| Portal gap closure | Done | 2026-12-02 | Renter checkout/proofs/comments/documents/audit/payment methods/avatar; platform plan CRUD, org detail, grant creation, avatars. 107 tests pass; all three apps build. |
