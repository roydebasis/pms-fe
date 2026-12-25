# Frontend API contract

Synced from the live backend by `npm run api:sync`. AI assistants should read
these local files plus `docs/api/_conventions.md`, not a network URL.

- Backend commit: `917dbd8`
- Synced at: 2026-12-25T09:02:01.008Z

| File | Paths | SHA-256 (first 16) | Source |
|------|-------|--------------------|--------|
| staff.json | 87 | `6f012fd8a4606cf0` | http://pms-be.test/docs/api.json |
| renter.json | 34 | `8f41862ee810491a` | http://pms-be.test/docs/renter.json |
| platform.json | 12 | `899b8301700aa264` | http://pms-be.test/docs/platform.json |
| webhooks.json | 5 | `04bd9750e4f2ef2f` | http://pms-be.test/docs/webhooks.json |

Re-run `npm run api:sync` after a backend contract release, then commit the
updated files.
