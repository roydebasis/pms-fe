# Frontend API contract

Synced from the live backend by `npm run api:sync`. AI assistants should read
these local files plus `docs/api/_conventions.md`, not a network URL.

- Backend commit: `853aabe`
- Synced at: 2026-12-21T17:15:18.759Z

| File | Paths | SHA-256 (first 16) | Source |
|------|-------|--------------------|--------|
| staff.json | 75 | `939f5b4a5ae9aafd` | http://pms-be.test/docs/api.json |
| renter.json | 33 | `8b009da3059eb31c` | http://pms-be.test/docs/renter.json |
| platform.json | 11 | `459dc59b4271e06e` | http://pms-be.test/docs/platform.json |
| webhooks.json | 5 | `ec15f0ef4d8067b3` | http://pms-be.test/docs/webhooks.json |

Re-run `npm run api:sync` after a backend contract release, then commit the
updated files.
