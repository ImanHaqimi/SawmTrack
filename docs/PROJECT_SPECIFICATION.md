# Project specification

SawmTrack is a personal Islamic fasting tracker and management system, with Puasa Daud as the main focus.

## Scope
- Puasa Daud schedule (alternating days), calendar, records, statistics, journal, settings.
- Other categories: Ramadan, Qada, Monday-Thursday, Arafah, Ashura, Syawal, custom.
- Platform: responsive web app, installable PWA. Storage: IndexedDB now, Supabase later.
- Language: English (Malay planned). Calendar: Gregorian (Hijri planned).

## Core rules
1. The schedule is computed purely from start date, start day type and the requested date.
2. Records (completed / missed) never influence the schedule.
3. A planned day is not a record; users must record what happened.
4. Changing the schedule ends the previous one the day before; history is preserved.
5. Statistics are derived from saved records, compared with planned days.
6. The app never decides religious validity.

## Non-goals (current release)
Accounts, cloud sync, prayer times, Hijri dates, reminders, CSV/PDF export. See the roadmap.
