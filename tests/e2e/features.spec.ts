import { expect, test, type Page } from "@playwright/test";

async function createSchedule(page: Page, startDate: string) {
  await page.goto("/settings");
  await page.getByLabel("Start date").fill(startDate);
  await page.getByRole("button", { name: "Create schedule" }).click();
  await expect(page.getByText("Schedule saved.")).toBeVisible();
}

test("two different fasts can be recorded on the same day", async ({ page }) => {
  await createSchedule(page, "2026-12-01");
  await page.goto("/calendar?date=2026-12-03");
  await page.getByRole("button", { name: "Add record" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save record" }).click();
  await page.getByRole("button", { name: "Add record" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("select").selectOption({ label: "Qada" });
  await dialog.getByRole("button", { name: "Save record" }).click();
  await expect(page.getByRole("button", { name: /Puasa Daud\s*Completed/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Qada\s*Completed/ })).toBeVisible();
});

test("exempt days are recorded and shown as exempt", async ({ page }) => {
  await createSchedule(page, "2026-12-01");
  await page.goto("/calendar?date=2026-12-03");
  await page.getByRole("button", { name: "Add record" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Exempt", exact: true }).click();
  await dialog.getByRole("button", { name: "Save record" }).click();
  await expect(page.getByRole("button", { name: /Puasa Daud\s*Exempt/ })).toBeVisible();
});

test("a deleted record can be restored with Undo", async ({ page }) => {
  await page.goto("/records");
  await page.getByRole("button", { name: "Add record" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input[type=date]").fill("2026-12-08");
  await dialog.locator("select").selectOption({ label: "Qada" });
  await dialog.getByRole("button", { name: "Save record" }).click();
  await page.getByRole("button", { name: /Qada · Completed/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete record" }).click();
  await expect(page.getByText("No records yet")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Qada · Completed")).toBeVisible();
});

test("Ramadan tracker cycles a day and offers make-up days", async ({ page }) => {
  await page.goto("/ramadan");
  const day = page.getByRole("button", { name: /^Ramadan day 1,/ });
  await day.click();
  await expect(day).toHaveAccessibleName(/Completed/);
  await day.click();
  await expect(day).toHaveAccessibleName(/Missed/);
  await expect(page.getByRole("button", { name: "Add 1 to days owed" })).toBeEnabled();
  await day.click();
  await expect(day).toHaveAccessibleName(/Exempt/);
  await day.click();
  await expect(day).toHaveAccessibleName(/not recorded/);
});

test("monthly goal shows progress on the dashboard", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Fasts per month").fill("5");
  await page.locator('a[href="/"]:visible').first().click();
  await expect(page.getByText("Monthly goal")).toBeVisible();
  await expect(page.getByText("0 of 5 fasts")).toBeVisible();
});

test("achievements are listed on the statistics page", async ({ page }) => {
  await page.goto("/statistics");
  await expect(page.getByRole("heading", { name: "Achievements" })).toBeVisible();
  await expect(page.getByText("0 of 9 earned")).toBeVisible();
});

test("records can be exported as CSV", async ({ page }) => {
  await page.goto("/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export records (CSV)" }).click();
  expect((await download).suggestedFilename()).toMatch(/^sawmtrack-records-\d{4}-\d{2}-\d{2}\.csv$/);
});

test("the interface can be switched to Malay and back", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Language").selectOption("ms");
  await expect(page.getByRole("heading", { name: "Tetapan" }).first()).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  await page.getByLabel("Bahasa").selectOption("en");
  await expect(page.getByRole("heading", { name: "Settings" }).first()).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});
