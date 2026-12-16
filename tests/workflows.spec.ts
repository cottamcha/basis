import { test, expect, type Page } from "@playwright/test";
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const list: string[] = [];
  errors.set(page, list);
  page.on("pageerror", (err) => list.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") list.push(m.text().slice(0, 400));
  });
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
});
test("calculate, favourite, compare, send and persist", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("50 units")).toBeVisible();
  await page.getByLabel("Account balance", { exact: true }).fill("20000");
  await expect(page.getByText("100 units")).toBeVisible();
  await page.getByText("Full calculator").click();
  await expect(
    page.locator(".resultGrid").getByText("100 units"),
  ).toBeVisible();
  await page.getByLabel("Add favourite").first().click();
  page.once("dialog", (d) => d.accept("Test"));
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Compare" }).click();
  await expect(page.getByText("Current · USD")).toBeVisible();
  await page.getByText("Model profit").click();
  await expect(page.getByLabel("Quantity", { exact: true })).toHaveValue("100");
  await page.goto("/favourites");
  await expect(page.getByText("Position Size", { exact: true })).toBeVisible();
});
test("journal draft, close, reload, export, delete and restore", async ({
  page,
}) => {
  await page.goto("/tools/position-size-calculator");
  await page.getByText("Draft journal trade").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Instrument").fill("TEST");
  await dialog.getByLabel("Status").selectOption("Closed");
  await dialog.getByLabel("Exit · USD").fill("110");
  await dialog.getByLabel("Notes").fill("=1+2");
  await dialog.getByText("Save trade").click();
  await expect(page.getByText("Net realised P&L")).toBeVisible();
  await page.reload();
  await expect(page.getByText("TEST", { exact: true })).toBeVisible();
  await expect(
    page.getByText("$500.00", { exact: true }).first(),
  ).toBeVisible();
  const file = page.waitForEvent("download");
  await page.getByText("Export CSV").click();
  const path = await (await file).path();
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Delete trade").click();
  await expect(
    page.getByText("No matching trades.", { exact: false }),
  ).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page
    .locator('input[type=file][aria-label="Import CSV"]')
    .setInputFiles(path!);
  await expect(page.getByText("TEST", { exact: true })).toBeVisible();
  await page.getByLabel("Edit trade").click();
  await expect(dialog.getByLabel("Notes")).toHaveValue("=1+2");
});
test("workspace saves edits and reorders", async ({ page }) => {
  await page.goto("/workspace");
  await page.getByLabel("Personal notes", { exact: true }).fill("local note");
  await page.getByLabel("Move down").first().click();
  await page.getByLabel("Widget", { exact: true }).selectOption("Countdown");
  await page.getByRole("button", { name: "Add widget" }).click();
  await expect(page.getByText("Deadline", { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Personal notes", { exact: true })).toHaveValue(
    "local note",
  );
  await expect(page.locator(".widgets h3").first()).toContainText(
    "Percentage Change",
  );
  await page.getByLabel("Collapse").first().click();
  await expect(page.getByLabel("Expand")).toBeVisible();
});
test("search, theme, FX, worker, sessions", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Switch theme").click();
  await page.keyboard.press("Control+k");
  await page.getByLabel("Search", { exact: true }).fill("Currency Conversion");
  await page.keyboard.press("Enter");
  await page.getByLabel("Quote currency").selectOption("EUR");
  await page.getByLabel("Account per quote unit").fill("1.2");
  await expect(
    page.locator(".resultGrid").getByText("$120.00").first(),
  ).toBeVisible();
  await page.goto("/simulators/monte-carlo");
  await expect(page.locator(".app.light")).toHaveCount(1);
  await expect(page.getByText("Median outcome")).toBeVisible();
  await page.getByLabel("Risk per trade", { exact: true }).fill("0");
  await expect(
    page.getByText("$10,000.00", { exact: true }).first(),
  ).toBeVisible();
  await page.goto("/markets/sessions");
  await page.getByLabel("Inspect timeline").press("ArrowLeft");
  await expect(page.getByText("Back to clock")).toBeVisible();
});
test("narrow screens do not overflow", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 768 });
  for (const path of [
    "/",
    "/tools",
    "/tools/forex-pip-value-calculator",
    "/journal",
    "/workspace",
    "/simulators/portfolio-growth",
    "/simulators/losing-streak",
    "/markets/sessions",
    "/settings",
    "/glossary",
  ]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    await page.waitForTimeout(200);
    expect(
      await page.evaluate(() => document.body.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});
test("settings backups and default risk", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Account balance · optional").fill("4200");
  await page.getByLabel("Risk per trade (%)").fill("2");
  await page.getByText("Save defaults").click();
  const download = page.waitForEvent("download");
  await page.getByText("Export all data").click();
  const file = await (await download).path();
  await page.getByText("Clear balance").click();
  page.once("dialog", (d) => d.accept());
  await page.locator("input[type=file]").setInputFiles(file!);
  await expect(page.getByText("Backup loaded")).toBeVisible();
  await page.goto("/tools/risk-per-trade-calculator");
  await expect(page.locator(".resultGrid").getByText("$84.00")).toBeVisible();
});
test("edit scenarios and explore an exact streak", async ({ page }) => {
  await page.goto("/simulators/portfolio-growth");
  await page.getByText("Alternative A", { exact: true }).click();
  await page.getByLabel("Annual return", { exact: true }).fill("0");
  await page.getByLabel("Duration", { exact: true }).first().fill("10");
  await page.getByText("Compare three").click();
  await expect(page.getByText("Alternative A · 10 years · 0%")).toBeVisible();
  await page.goto("/simulators/losing-streak");
  await page.getByLabel("Trades", { exact: true }).fill("3");
  await page.getByLabel("Consecutive losses").fill("2");
  await expect(page.getByText("37.5%", { exact: true })).toBeVisible();
});

test("share link is opt-in and omits balances and prices", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tools/position-size-calculator");
  await page.getByLabel("Account balance", { exact: true }).fill("777777");
  await page.getByLabel("Risk per trade", { exact: true }).fill("2.75");
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Account balance")).toHaveCount(0);
  await dialog.getByRole("checkbox", { name: /Risk per trade/ }).check();
  await dialog.getByText("Copy scenario link").click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(url).hash).toBe("#risk=2.75");
  expect(url).not.toContain("777777");
  await page.goto("/tools");
  const link = new URL(url);
  expect(link.origin).toBe(
    new URL((await page.locator("link[rel=canonical]").getAttribute("href"))!)
      .origin,
  );
  expect(link.protocol).toBe("https:");
  await page.goto(link.pathname + link.search + link.hash);
  await expect(page.getByLabel("Risk per trade", { exact: true })).toHaveValue(
    "2.75",
  );
});
test("uses temporary data and warns if storage is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new Error("Storage blocked");
      },
    });
  });
  await page.goto("/tools/drawdown-recovery-calculator");
  await expect(page.getByText(/Browser storage unavailable/)).toBeVisible();
  await page.getByLabel("Drawdown", { exact: true }).fill("50");
  await expect(page.locator(".resultGrid").getByText("100%")).toBeVisible();
});
