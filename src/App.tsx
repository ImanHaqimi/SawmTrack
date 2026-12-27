import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ErrorBoundary } from "./components/layout/ErrorBoundary.tsx";
import { AppShell } from "./components/layout/AppShell.tsx";
import { AppDataProvider } from "./context/AppDataProvider.tsx";
import { DashboardPage } from "./features/dashboard/DashboardPage.tsx";
import { CalendarPage } from "./features/calendar/CalendarPage.tsx";
import { RecordsPage } from "./features/fasting/RecordsPage.tsx";
import { RamadanPage } from "./features/ramadan/RamadanPage.tsx";
import { JournalPage } from "./features/journal/JournalPage.tsx";
import { StatisticsPage } from "./features/analytics/StatisticsPage.tsx";
import { SettingsPage } from "./features/settings/SettingsPage.tsx";

export default function App() {
  return (
    <ErrorBoundary>
      <AppDataProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="records" element={<RecordsPage />} />
              <Route path="ramadan" element={<RamadanPage />} />
              <Route path="journal" element={<JournalPage />} />
              <Route path="statistics" element={<StatisticsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<DashboardPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppDataProvider>
    </ErrorBoundary>
  );
}
