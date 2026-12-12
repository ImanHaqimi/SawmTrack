import { expect, test, type Page } from "@playwright/test";

async function createSchedule(page: Page, startDate = "2026-12-01") {
  await page.goto("/settings");
  await page.getByLabel("Start date").fill(startDate);
  await page.getByRole("button", { name: "Create schedule" }).click();
  await expect(page.getByText("Schedule saved.")).toBeVisible();
}

async function openDay(page: Page, date: string) {
  await page.goto(`/calendar?date=${date}`);
}

async function saveRecordOnDay(page: Page, status: "Completed" | "Missed") {
  await page.getByRole("button", { name: "Add record" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: status, exact: true }).click();
  await dialog.getByRole("button", { name: "Save record" }).click();
  await expect(dialog).toBeHidden();
}

test("configure schedule and see alternating plan on the calendar", async ({ page }) => {
  await createSchedule(page);
  await openDay(page, "2026-12-01");
  await expect(page.getByText("Plan: Fasting")).toBeVisible();
  await openDay(page, "2026-12-02");
  await expect(page.getByText("Plan: Rest")).toBeVisible();
  await openDay(page, "2026-12-03");
  await expect(page.getByText("Plan: Fasting")).toBeVisible();
  await openDay(page, "2026-11-30");
  await expect(page.getByText("Plan: No Puasa Daud schedule")).toBeVisible();
});

test("handles a leap-year boundary", async ({ page }) => {
  await createSchedule(page, "2028-02-28");
  await openDay(page, "2028-03-01"); // 2028-02-29 exists, so 2 days later = fasting
  await expect(page.getByText("Plan: Fasting")).toBeVisible();
});

test("completed and missed records do not shift the schedule", async ({ page }) => {
  await createSchedule(page);
  await openDay(page, "2026-12-03");
  await saveRecordOnDay(page, "Completed");
  await expect(page.getByRole("button", { name: /Puasa Daud\s*Completed/ })).toBeVisible();

  await openDay(page, "2026-12-05");
  await saveRecordOnDay(page, "Missed");
  await expect(page.getByRole("button", { name: /Puasa Daud\s*Missed/ })).toBeVisible();

  await openDay(page, "2026-12-06");
  await expect(page.getByText("Plan: Rest")).toBeVisible();
  await openDay(page, "2026-12-07");
  await expect(page.getByText("Plan: Fasting")).toBeVisible();
});

test("add a Qada record, then edit and delete it", async ({ page }) => {
  await page.goto("/records");
  await page.getByRole("button", { name: "Add record" }).click();
  let dialog = page.getByRole("dialog");
  await dialog.locator("input[type=date]").fill("2026-12-08");
  await dialog.locator("select").selectOption({ label: "Qada" });
  await dialog.getByLabel("Notes").fill("Replacement day");
  await dialog.getByRole("button", { name: "Save record" }).click();
  await expect(page.getByText("Qada · Completed")).toBeVisible();

  await page.getByRole("button", { name: /Qada · Completed/ }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Missed", exact: true }).click();
  await dialog.getByRole("button", { name: "Save record" }).click();
  await expect(page.getByText("Qada · Missed")).toBeVisible();

  await page.getByRole("button", { name: /Qada · Missed/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete record" }).click();
  await expect(page.getByText("No records yet")).toBeVisible();
});

test("monthly statistics reflect saved records", async ({ page }) => {
  await createSchedule(page, "2026-12-01");
  await openDay(page, "2026-12-01");
  await saveRecordOnDay(page, "Completed");
  await page.goto("/statistics");
  await page.getByLabel("Year", { exact: true }).selectOption("2026");
  await page.getByLabel("Month", { exact: true }).selectOption("12");
  await expect(page.getByText("By category")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Puasa Daud" })).toBeVisible();
});

test("journal entry can be created, searched and deleted", async ({ page }) => {
  await page.goto("/journal");
  await page.getByRole("button", { name: "New entry" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Quiet day");
  await dialog.getByLabel("Reflection").fill("Felt calm and focused.");
  await dialog.getByRole("button", { name: "Save entry" }).click();
  await page.getByLabel("Search journal").fill("calm");
  await expect(page.getByText("Quiet day")).toBeVisible();
  await page.getByLabel("Search journal").fill("nothing-matches");
  await expect(page.getByText("No matches")).toBeVisible();
  await page.getByLabel("Search journal").fill("");
  await page.getByText("Quiet day").click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete entry" }).click();
  await expect(page.getByText("No entries yet")).toBeVisible();
});

test("export personal data downloads a JSON backup", async ({ page }) => {
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export backup (JSON)" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^sawmtrack-backup-\d{4}-\d{2}-\d{2}\.json$/);
});

test("navigation is reachable on every page", async ({ page }) => {
  await page.goto("/");
  for (const path of ["/calendar", "/records", "/journal", "/statistics", "/settings"]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
  }
});

test("dashboard shows today's plan, records it and updates the streak", async ({ page }) => {
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  await createSchedule(page, iso);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Fasting day" })).toBeVisible();
  await page.getByRole("button", { name: "Record fasting" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save record" }).click();
  await expect(page.getByText("Marked completed. May it be accepted.")).toBeVisible();
  await expect(page.getByText("Current streak").locator("..").locator("..")).toContainText("1");
});

test("calendar reminders export downloads an .ics file", async ({ page }) => {
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  await createSchedule(page, iso);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download calendar reminders (.ics)" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^sawmtrack-reminders-\d{4}-\d{2}-\d{2}\.ics$/);
  await expect(page.getByText(/Downloaded \d+ fasting days with reminders\./)).toBeVisible();
});

test("Qada tracker counts down and Hijri date can be shown", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Days owed").fill("3");
  await page.getByLabel(/^Calendar/).selectOption("hijri");
  await page.locator('a[href="/"]:visible').first().click();
  await expect(page.getByText(/ AH$/).first()).toBeVisible();
  await expect(page.getByText("days remaining · 0 of 3 made up")).toBeVisible();
  await page.getByRole("button", { name: "Record a Qada day" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save record" }).click();
  await expect(page.getByText("days remaining · 1 of 3 made up")).toBeVisible();
});
