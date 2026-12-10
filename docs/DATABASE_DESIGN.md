# Database design

Local data is one snapshot (profile, settings, schedules, records, categories, journals) in IndexedDB. The cloud schema mirrors it: see `supabase/migrations/0001_init.sql`.

| Table | Purpose |
|---|---|
| profiles | display name |
| user_settings | theme, language, calendar display |
| fasting_categories | built-in and custom categories |
| fasting_schedules | schedule versions (`start_date`, `start_day_type`, `ended_on`) |
| fasting_records | actual fasting, unique per (user, date, category) |
| journal_entries | private reflections |

## Integrity rules
- Dates are `YYYY-MM-DD` / SQL `DATE`, never converted through timezones.
- One record per date and category.
- At most one open schedule (`ended_on is null`) per user (partial unique index).
- Schedule changes end the old row; records are never rewritten.
- Row Level Security on every table: `user_id = auth.uid()`.
- Only the anon key is used by the client; the service-role key must never be exposed.
