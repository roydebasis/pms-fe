# Frontend API contract

Synced from the live backend by `npm run api:sync`. AI assistants should read
these local files plus `docs/api/_conventions.md`, not a network URL.

- Backend commit: `473cd7b`
- Synced at: 2026-11-29T17:09:39.556Z

| File | Paths | SHA-256 (first 16) | Source |
|------|-------|--------------------|--------|
| staff.json | 74 | `2662a6b444d4dbb3` | http://zoniq.test/docs/api.json |
| renter.json | 32 | `465a52858b07f67a` | http://zoniq.test/docs/renter.json |
| platform.json | 10 | `3044dea84f67897e` | http://zoniq.test/docs/platform.json |
| webhooks.json | 5 | `ec15f0ef4d8067b3` | http://zoniq.test/docs/webhooks.json |

Re-run `npm run api:sync` after a backend contract release, then commit the
updated files.
