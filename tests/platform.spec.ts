import { test, expect } from "@playwright/test";
test.beforeEach(({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });

  failures.set(page, errors);
});
const failures = new WeakMap<object, string[]>();
test.afterEach(({ page }) => expect(failures.get(page)).toEqual([]));
test("profile applies deliberately, history restores and exports remain local", async ({
  page,
}) => {
  await page.goto("/profiles");
  await page.getByText("New profile").click();
  await page.getByLabel("Profile name").fill("Private alpha");
  await page.getByLabel("Current balance").fill("12345");
  await page.getByText("Save profile").click();
  await expect(page.getByText("Selected", { exact: true })).toBeVisible();
  await page.goto("/library");
  await page.getByLabel("Keep last 100").check();
  await page.goto("/tools/risk-per-trade-calculator");
  await expect(page.getByLabel("Account balance", { exact: true })).toHaveValue(
    "10000",
  );
  page.once("dialog", (d) => d.accept());
  await page.getByText("Apply Private alpha").click();
  await expect(page.getByLabel("Account balance", { exact: true })).toHaveValue(
    "12345",
  );
  await page.getByLabel("Risk per trade", { exact: true }).fill("2");
  await page.getByText("Undo", { exact: true }).click();
  await expect(page.getByLabel("Risk per trade", { exact: true })).toHaveValue(
    "1",
  );
  await page.getByText("Redo", { exact: true }).click();
  await page.waitForTimeout(2250);
  await page.getByText("Export", { exact: true }).click();
  for (const button of ["PNG", "Download PDF"]) {
    const pending = page.waitForEvent("download");
    await page.getByText(button, { exact: true }).click();
    expect((await pending).suggestedFilename()).toMatch(/\.(png|pdf)$/);
  }
  await page.keyboard.press("Escape");
  await page.goto("/library");
  await page.getByRole("button", { name: "History", exact: true }).click();
  await expect(page.getByText("$246.90")).toBeVisible();
  await page.getByText("Restore inputs").click();
  await expect(page.getByLabel("Account balance", { exact: true })).toHaveValue(
    "12345",
  );
});
test("manual portfolio, price change, snapshot and reload", async ({
  page,
}) => {
  await page.goto("/portfolio");
  await page.getByText("Add transaction").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Symbol").fill("AAA");
  await dialog.getByLabel("Asset name").fill("Asset A");
  await dialog.getByLabel("Quantity").fill("2");
  await dialog.getByLabel("Unit price").fill("100");
  await dialog.getByLabel("Current manual price").fill("125");
  await dialog.getByText("Record transaction").click();
  await expect(page.locator(".heroValue")).toHaveText("$250.00");
  await page.getByText("Save snapshot").click();
  await page.getByText("Update prices").click();
  await dialog.locator("input").fill("135");
  await dialog.getByText("Save prices").click();
  await page.getByText("Save snapshot").click();
  await expect(page.getByText("Portfolio snapshots")).toBeVisible();
  await expect(
    page.getByText("Net contributed", { exact: true }).first(),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".heroValue")).toHaveText("$270.00");
  await expect(
    page.getByText("Net contributed", { exact: true }).first(),
  ).toBeVisible();
});
test("standalone embeds isolate personal state and framing", async ({
  page,
  request,
}) => {
  const journal = await request.get("/journal");
  expect(journal.headers()["x-frame-options"]).toBe("DENY");
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw Error("Unexpected database read");
      },
    });
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("Unexpected settings read");
      },
    });
  });
  const response = await page.goto(
    "/embed/size?currency=GBP&theme=light&accent=%23ffffff",
  );
  expect(response!.headers()["x-frame-options"]).toBeUndefined();
  await expect(page.locator("nav")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
  await expect(
    page.getByText("£100.00", { exact: true }).first(),
  ).toBeVisible();
  await page.getByLabel("Account balance", { exact: true }).fill("20000");
  await expect(page.getByText("100 units")).toBeVisible();
  await expect(page.getByText("Powered by BASIS")).toBeVisible();
});
test("inline arithmetic, strategy pair and market clocks", async ({ page }) => {
  await page.goto("/simulators/compare");
  await expect(page.getByText("Median ending")).toBeVisible();
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox", { name: "Search", exact: true });
  await input.fill("1200 + 20%");
  await expect(page.getByRole("option", { name: /1440/ })).toBeVisible();
  await input.fill("how many lots");
  await input.press("Enter");
  await expect(
    page.getByRole("heading", {
      name: "Forex Lot Size Calculator",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/markets/sessions");
  await page
    .getByLabel("Financial centre")
    .selectOption({ label: "Singapore" });
  await page.getByLabel("Favourite Singapore").click();
  await page.reload();
  await expect(
    page.locator(".clockTile").getByText("Asia/Singapore", { exact: true }),
  ).toBeVisible();
});
test("production offline calculator and fallback", async ({
  page,
  context,
}) => {
  await page.goto("/settings");
  await expect(page.getByText("Reset appearance")).toBeVisible();
  test.skip(
    !(await page.evaluate(
      async () => !!(await navigator.serviceWorker?.getRegistration()),
    )),
    "Production service worker only",
  );
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.goto("/tools/risk-per-trade-calculator");
  await expect(page.locator(".calculator")).not.toHaveAttribute("inert", "");
  await page.waitForTimeout(400);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".calculator")).toBeVisible();
  await page.getByLabel("Account balance", { exact: true }).fill("4000");
  await expect(page.locator(".resultGrid").getByText("$40.00")).toBeVisible();
  await page.goto("/portfolio");
  await expect(page.getByText("BASIS · Offline")).toBeVisible();
  const cached = await page.evaluate(async () => {
    const paths = [];
    for (const key of await caches.keys())
      for (const r of await (await caches.open(key)).keys())
        paths.push(new URL(r.url).pathname);
    return paths;
  });
  expect(cached).not.toContain("/portfolio");
  await context.setOffline(false);
});
test("currency changes require an explicit rate and cannot undo into stale FX", async ({
  page,
}) => {
  await page.goto("/tools/currency-conversion-calculator");
  await expect(page.locator(".calculator")).not.toHaveAttribute("inert", "");
  await page
    .getByLabel("Account currency", { exact: true })
    .selectOption("GBP");
  await expect(page.getByLabel("Quote currency")).toHaveValue("USD");
  await page.getByLabel("Account per quote unit").fill("0.8");
  await expect(
    page.locator(".resultGrid").getByText("£80.00").first(),
  ).toBeVisible();
  await page.getByLabel("Quote currency").selectOption("GBP");
  await expect(page.getByText("Undo", { exact: true })).toBeDisabled();
  await expect(
    page.locator(".resultGrid").getByText("£100.00").first(),
  ).toBeVisible();
});

test("map external CSV columns and skip duplicate fills", async ({ page }) => {
  await page.goto("/journal");
  const upload = page.locator("input[type=file][aria-label='Import CSV']");
  await expect(page.getByText("New trade", { exact: true })).toBeEnabled();
  const file = {
    name: "fills.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "ticker,side,date,entry,exit,qty,currency\nZZZ,buy,2026-01-01T14:00,10,13,2,USD\nZZZ,buy,2026-01-01T14:00,10,13,2,USD",
    ),
  };
  await upload.setInputFiles(file);
  await page.getByLabel("Map instrument").selectOption("ticker");
  await expect(
    page.getByText(/2 valid · 0 invalid · 1 potential duplicates/),
  ).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByText("Review import").click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByRole("button", { name: "ZZZ", exact: true }).click();
  await expect(page.getByRole("dialog").getByText("$6.00")).toBeVisible();
});
test("compare two saved calculations and restore the older inputs", async ({
  page,
}) => {
  await page.goto("/tools/risk-per-trade-calculator");
  await expect(page.locator(".calculator")).not.toHaveAttribute("inert", "");
  for (const risk of ["1", "2"]) {
    await page.getByLabel("Risk per trade", { exact: true }).fill(risk);
    page.once("dialog", (d) => d.accept("Rate " + risk));
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText("Rate " + risk + " · USD")).toBeVisible();
  }
  await page.goto("/library");
  await page
    .getByRole("button", { name: "Compare", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByRole("dialog").getByText("Δ -$100.00")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByText("Restore inputs").last().click();
  await expect(page.getByLabel("Risk per trade", { exact: true })).toHaveValue(
    "1",
  );
});
test("overview personalisation and wallpaper survive refresh", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Customise overview").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Display name").fill("Tester");
  await dialog.getByRole("checkbox", { name: "Quick calculator" }).uncheck();
  await dialog.getByRole("checkbox", { name: "Notes" }).check();
  await page.keyboard.press("Escape");
  await page.getByLabel("Personal notes").fill("Only on this device");
  await page.goto("/settings");
  await page.getByRole("button", { name: "Aurora wallpaper" }).click();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-wall", "Aurora");
  await expect(page.locator("h1")).toHaveText("Welcome, Tester");
  await expect(page.getByText("Quick calculator")).toHaveCount(0);
  await expect(page.getByLabel("Personal notes")).toHaveValue(
    "Only on this device",
  );
});
