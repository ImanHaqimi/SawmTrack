# Development roadmap

| Phase | Status |
|---|---|
| 1 Foundation (React, TS, Vite, Tailwind, nav, docs) | Done |
| 2 Scheduling engine + unit tests | Done |
| 3 Calendar and records | Done |
| 4 Dashboard and analytics | Done |
| 5 Journal and settings, export / backup | Done |
| 6 Testing: unit, Playwright e2e, CI | Done (manual accessibility / device review still recommended) |
| 7 PWA | Done (installable, offline shell) |
| 7 Supabase auth + sync | Schema + RLS prepared; client integration pending (needs a Supabase project) |
| 8 Deployment | `vercel.json` ready; deploy needs your Vercel account |

## Next
- Create a Supabase project, apply the migration, add auth and a sync repository; then real push reminders.
- Prayer / Imsak / Iftar times (needs location and a vetted data source).
- Malay translation, CSV / PDF export.
- PNG icons for broader install support.
- Tag `v1.0.0` after cloud sync and a manual review.
