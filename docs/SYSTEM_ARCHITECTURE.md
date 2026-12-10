# System architecture

```
Presentation   src/components, src/features/*   (React pages, dialogs)
Application    src/context, src/services        (schedule, stats, categories rules)
Data           src/repositories                 (IndexedDB, normalisation, backup)
Storage        IndexedDB (now) -> Supabase (later)
```

- `src/lib/dates.ts`: date-only (`YYYY-MM-DD`) arithmetic done in UTC day numbers, so timezones and DST cannot shift a fasting date; handles leap years and month/year boundaries.
- `src/services/puasaDaud.ts`, `schedules.ts`: pure scheduling logic, UI-independent.
- `src/services/statistics.ts`, `dayStatus.ts`: derive stats and calendar tones from schedules + records.
- `src/repositories/normalize.ts`: validates and repairs any loaded or imported data (bad dates, duplicates, overlapping open schedules).
- `src/context/AppDataProvider.tsx`: single state holder; persists the snapshot to IndexedDB after each change.
- `public/sw.js`: caches the app shell for offline use. It never caches or touches user data.

Cloud migration plan: implement a Supabase repository behind the same snapshot interface; sync with last-write-wins on `updated_at` per record, then add conflict UI if needed.
