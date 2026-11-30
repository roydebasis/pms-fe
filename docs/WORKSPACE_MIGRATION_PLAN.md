# Workspace migration plan — staff / renter / platform portals

**Status:** Phase A complete · **Decision date:** 2026-11-30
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
- [ ] `B1` `apps/renter` bootstrap + router + store. Token key `zoniq-token-renter`; base URL
      `${VITE_API_BASE_URL}/renter`. Login via `POST /renter/auth/register` + signed verification
      link (no password login on that surface per the pinned spec).
- [ ] `B2` Screens from pinned paths: `/dashboard`, `/leases`, `/leases/{lease}/ledger`,
      `/payments`, `/payment-methods`, `/payments/{id}/proof`, `/notifications`,
      `/maintenance-requests`, `/invitations`, `/documents/tenant`, `/audit-events`.
- [ ] `B3` i18n keys in both `en` and `bn`; shared design tokens/components only.
- [ ] `B4` Surface-isolation tests: a renter token must never reach a staff path.
      **Exit:** renter build + tests, `/review`, no console errors.

### Phase C — Platform admin (auth:platform)
- [ ] `C1` `apps/platform` bootstrap + token key `zoniq-token-platform`; base URL
      `${VITE_API_BASE_URL}/platform`.
- [ ] `C2` Screens from pinned paths: `/me`, `/organizations`, `/plans`, `/support-grants`
      (ability-gated).
- [ ] `C3` i18n in both locales and isolation tests.
      **Exit:** platform build + tests, `/review`.

### Phase D — Finalise documentation
- [ ] `D1` Update `README.md`, `docs/SPEC.md`, `AGENTS.md` and both portals' route/nav lists.
- [ ] `D2` Update `docs/LIVE_API_IMPLEMENTATION_PLAN.md` to mark renter/platform work delivered
      outside the original six phases.
- [ ] `D3` Remove the temporary `src/` re-export shim once no app imports it.

## 3. Hard rules during migration

1. Never mix surface tokens: each app reads only its own `zoniq-token-*` key.
2. Never share Pinia stores between apps; share only pure components, utils and i18n fragments.
3. No new endpoints or fields — pinned specs only. If a flow is missing, stop and ask.
4. All user-facing strings in both `en` and `bn`; `@` escaped as `{'@'}`.
5. Keep the current 97 tests green at every step; no big-bang rewrite.
6. Each phase ends with `/review`; fix Critical/Major findings before continuing.

## 4. Open points

1. Deployment hosts for the three apps (`app.zoniq.*`, `portal.zoniq.*`, `admin.zoniq.*`) — needs
   matching `FRONTEND_URL`/CORS entries on the backend.
2. Renter login UX: registration + signed verification link vs an invite-token flow — confirm which
   the product wants before `B1`.
3. Whether platform admin needs its own login page or reuses a platform-admin credential flow.

## 5. Progress log

| Phase | Status | Date | Notes |
| --- | --- | --- | --- |
| A — Workspaces | Done | 2026-11-30 | No behaviour change: 97 tests pass, staff builds to `dist/staff`; shared package + re-export shims in place. |
| B — Renter portal | Not started | — | `auth:tenant`. |
| C — Platform admin | Not started | — | `auth:platform`. |
| D — Docs | Not started | — | Final cleanup. |
