# API integration guide

Implementation status and the phased work plan live in
[`LIVE_API_IMPLEMENTATION_PLAN.md`](LIVE_API_IMPLEMENTATION_PLAN.md).

## Configuration

Copy `.env.example` to `.env` and set:

| Variable | Purpose |
|----------|---------|
| `VITE_API_BASE_URL` | Runtime API base, e.g. `https://<ngrok-host>/api/v1` (no trailing slash). |
| `OPENAPI_STAFF_URL` | Live staff spec for `npm run api:sync`. |
| `OPENAPI_RENTER_URL` | Live renter spec for `npm run api:sync`. |
| `OPENAPI_PLATFORM_URL` | Live platform spec for `npm run api:sync`. |
| `OPENAPI_WEBHOOKS_URL` | Pinned webhooks spec (informational; the UI never calls webhooks). |
| `OPENAPI_*_FILE` | Optional local Scramble export used instead of the matching URL (offline sync). |
| `BACKEND_COMMIT` | Backend commit recorded in `docs/api/CONTRACT.md`. |

The backend must allow the UI origin through CORS (`FRONTEND_URL` in the
backend). Bearer tokens are used, so cross-origin cookies are not required.

## Runtime rules

- Base URLs: staff = `VITE_API_BASE_URL`, renter = `${base}/renter`,
  platform = `${base}/platform`. Never mix guards/tokens between surfaces.
- Store a Sanctum token after `POST /auth/login` and send it as
  `Authorization: Bearer <token>`. Never log it.
- Success envelope: `{status, message, data}`. Error envelope:
  `{status: "error", error_code, message, errors}`. Branch on `error_code`,
  never on message text.
- Lists return `data` as an array plus `meta` and `links`; only `?page=` is
  supported and the page size is fixed at 20.
- Money is a decimal string (default `BDT`). Dates are `YYYY-MM-DD`; use
  `src/utils/format.js` for display.
- Foreign or unauthorized ids return `404`. Do not reveal existence.
- Payment method catalogue includes `gateway`; the frontend picks the gateway
  by posting the matching `method` (`card` → Stripe, `sslcommerz`/`bkash`/
  `nagad`/`bank_transfer` → SSLCommerz).
- Dashboard: `GET /dashboard/summary` is the only supported way to build the staff
  dashboard — never aggregate paginated lists in the client. `null` sections mean
  not permitted; `[]` means permitted but empty.
- File uploads are multipart with field `file` (no manual `Content-Type`); metadata
  endpoints return a 10-minute signed URL, never a storage path. Signed serve routes
  take no bearer header: `403` means a bad signature, `404` means revoked/foreign —
  offer a "request fresh link" action.
- Document categories carry `visibility` (`shared` / `staff_only`); never show
  `staff_only` types on the renter surface. Avatars/logos expose `path_set` and
  metadata, so render initials until `path_set` is true.
- `CheckPlanStatus` returns `402` with `PLAN_EXPIRED`; handle it globally.

## State strategy (live-only)

Store actions call the `src/api/` client and replace store state with API DTOs.
There is **no** `VITE_API_MODE` switch. localStorage keeps only the per-surface
token, theme and locale. The former `seed.js` / `$state` persistence /
`zoniq-auth` scaffold was removed in `P5.3`; see
[`LIVE_API_IMPLEMENTATION_PLAN.md`](LIVE_API_IMPLEMENTATION_PLAN.md) for the
phase record. Views keep calling store actions throughout.

## Module → surface map

| UI module | Surface |
|-----------|---------|
| Dashboard, Properties, Units, Leases, Tenants, Charges, Payments | staff |
| Users, Roles & permissions, Expenses, Reports, Audit timeline | staff |
| Notifications, documents, maintenance, invitations | staff and renter (separate tokens) |
| Renter portal screens | renter |
| Platform admin screens (if added) | platform |

The UI does not call webhook routes.

## Contract workflow

1. Backend releases a contract change.
2. Run `npm run api:sync` against the shared backend URL.
3. Commit regenerated `docs/api/openapi/*.json` and `docs/api/CONTRACT.md`.
4. AI assistants implement from the pinned files, not from a live URL.

If the backend host is not serving, generate the specs from a backend checkout with
`composer docs:api` (or `php artisan scramble:export --path=… --api=…`) and point the
matching `OPENAPI_*_FILE` variables at those exports. The sync normalizes the JSON
before hashing, so URL and file sources produce identical pins. `CONTRACT.md` still
records the canonical URLs.
