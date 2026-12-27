import { NavLink, Outlet } from "react-router-dom";
import { useEffect } from "react";
import {
  BookOpen,
  CalendarDays,
  ChartColumn,
  LayoutDashboard,
  ListChecks,
  Settings,
} from "lucide-react";
import { BrandMark } from "../common/BrandMark.tsx";
import { APP_VERSION } from "../../lib/version.ts";
import { cx } from "../../lib/cx.ts";
import { useAppData } from "../../context/app-data.ts";
import { useT } from "../../i18n/useT.ts";

const NAV = [
  { to: "/", label: "Dashboard", short: "Today", icon: LayoutDashboard, end: true },
  { to: "/calendar", label: "Calendar", short: "Calendar", icon: CalendarDays, end: false },
  { to: "/records", label: "Records", short: "Records", icon: ListChecks, end: false },
  { to: "/journal", label: "Journal", short: "Journal", icon: BookOpen, end: false },
  { to: "/statistics", label: "Statistics", short: "Stats", icon: ChartColumn, end: false },
  { to: "/settings", label: "Settings", short: "Settings", icon: Settings, end: false },
];

export function AppShell() {
  const t = useT();
  const { persistError, undo, performUndo, dismissUndo } = useAppData();

  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(dismissUndo, 8000);
    return () => window.clearTimeout(timer);
  }, [undo, dismissUndo]);

  return (
    <div className="min-h-dvh">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2"
      >
        {t("Skip to content")}
      </a>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col bg-[#0E3328] text-[#F7F4EB] md:flex">
        <div className="flex items-center gap-3 px-5 py-6">
          <BrandMark />
          <div>
            <p className="font-display text-xl leading-none">SawmTrack</p>
            <p className="mt-1 text-xs text-[#DDE8DC]">{t("Fasting record")}</p>
          </div>
        </div>
        <nav className="px-3" aria-label={t("Main")}>
          <ul className="space-y-1">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cx(
                      "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm",
                      isActive ? "bg-[#F7F4EB] text-[#174C3C]" : "text-[#E7F0E8] hover:bg-white/10",
                    )
                  }
                >
                  <item.icon size={18} aria-hidden="true" />
                  {t(item.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mt-auto px-5 py-6 text-xs leading-5 text-[#DDE8DC]">
          {t("Tracks what you record. It does not issue religious rulings.")}
          <span className="mt-3 block text-[#C6A45A]">v{APP_VERSION}</span>
        </p>
      </aside>

      <div className="md:pl-60">
        <header className="flex items-center gap-3 px-4 py-4 md:hidden">
          <BrandMark className="h-8 w-8" />
          <p className="font-display text-xl text-ink">SawmTrack</p>
        </header>
        <main id="content" className="mx-auto w-full max-w-6xl px-4 pt-2 pb-28 sm:px-6 md:px-8 md:py-8">
          {persistError ? (
            <p role="alert" className="mb-4 rounded-2xl border border-[#E7C1C1] bg-[#FBF4F2] px-4 py-3 text-sm text-[#8C2F2F] dark:border-[#6A3434] dark:bg-[#2A1C1C] dark:text-[#F0C8C8]">
              {t(persistError)}
            </p>
          ) : null}
          <Outlet />
        </main>
      </div>

      {undo ? (
        <div
          role="status"
          className="fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-full bg-[#0E3328] px-5 py-3 text-sm text-[#F7F4EB] shadow-lg md:bottom-6"
        >
          <span>{t(undo.label)}</span>
          <button type="button" className="font-medium text-[#E0C37A] underline-offset-4 hover:underline" onClick={performUndo}>
            {t("Undo")}
          </button>
        </div>
      ) : null}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur md:hidden"
        aria-label={t("Main")}
        style={{ paddingBottom: "max(0.35rem, env(safe-area-inset-bottom))" }}
      >
        <ul className="grid grid-cols-6">
          {NAV.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    "flex flex-col items-center gap-1 px-1 py-2 text-[10px] leading-tight",
                    isActive ? "text-primary" : "text-muted",
                  )
                }
              >
                <item.icon size={18} aria-hidden="true" />
                {t(item.short)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
