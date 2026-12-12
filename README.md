# SawmTrack

Personal Islamic fasting tracker, focused on **Puasa Daud** (alternate-day fasting). Plan, record, and review fasting, with the data kept on your own device.

> SawmTrack records what you enter. It does not issue religious rulings or decide whether a fast is valid.

## Features

- **Puasa Daud schedule**: pick a start date and whether it is a fasting or rest day. The alternating pattern is calculated from dates only. Missing a day never shifts it.
- **Calendar**: completed, missed, scheduled, rest and other-category days.
- **Records**: completed / missed per date and category (Puasa Daud, Ramadan, Qada, Monday-Thursday, Arafah, Ashura, Syawal, custom).
- **Statistics**: monthly / yearly completion, per-category totals, 12-month trend, planned vs completed.
- **Journal**: private, searchable reflections with optional mood and energy.
- **Settings**: theme, schedule replace / pause, backup export / import, delete all data.
- **PWA**: installable and works offline. Data is stored in IndexedDB.
- **Dashboard**: today's plan, streaks, week strip, 26-week heatmap, progress ring.
- **Hijri dates** (Umm al-Qura, computed locally) with a +/-2 day adjustment, plus Sunnah and special days (Mon/Thu, White Days, Arafah, Ashura, Shawwal).
- **Qada tracker**: days owed minus completed Qada records.
- **Phone reminders**: export planned fasting days as an `.ics` calendar file with evening-before alerts.

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit tests (Vitest)
npm run test:e2e     # end-to-end tests (Playwright)
npm run lint
npm run build
```

First time running e2e: `npx playwright install chromium`.

## Project layout

See [docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md). Business logic (`src/services`, `src/lib/dates.ts`) is UI-independent and unit-tested.

## Documentation

- [Project specification](docs/PROJECT_SPECIFICATION.md)
- [System architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [Development roadmap](docs/DEVELOPMENT_ROADMAP.md)

## Status

Local-first release. Cloud sync (Supabase) has a prepared schema with Row Level Security in `supabase/migrations`, but is not yet connected to the app. See the roadmap.

## Deployment

Deploys as a static Vite site on Vercel (`vercel.json` included). Build command `npm run build`, output `dist`.
