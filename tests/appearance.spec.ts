import { test, expect, type Page } from "@playwright/test";
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const log: string[] = [];
  errors.set(page, log);
  page.on("pageerror", (e) => log.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") log.push(m.text().slice(0, 250));
  });
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
});
test("appearance persists, including a custom colour, and follows the system", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/settings");
  await page.getByRole("button", { name: "System", exact: true }).click();
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-mode", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-mode", "dark");
  for (const n of [
    "Arctic",
    "Aurora",
    "Amethyst",
    "Solar",
    "Ocean",
    "Graphite",
    "Electric",
    "Rose",
  ]) {
    const btn = page.getByRole("button", { name: n, exact: true });
    await btn.click();
    await expect(btn).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".preview strong")).toHaveText(n);
  }
  await page.getByLabel("Custom accent", { exact: true }).fill("#ff0044");
  await expect(page.locator(".preview strong")).toHaveText("Custom");
  await page.getByLabel("Glass intensity").press("Home");
  await expect(root).toHaveAttribute("data-glass", "flat");
  await page.getByLabel("Glass intensity").press("End");
  await expect(root).toHaveAttribute("data-glass", "on");
  await page.getByLabel("Background illumination").press("Home");
  await page.getByLabel("Reduce motion").check();
  await page.getByLabel("Reduce transparency").check();
  await page.getByRole("button", { name: "Compact", exact: true }).click();
  await page.reload();
  await expect(page.getByLabel("Custom accent", { exact: true })).toHaveValue(
    "#ff0044",
  );
  await expect(root).toHaveAttribute("data-density", "compact");
  await expect(root).toHaveAttribute("data-motion", "reduce");
  await expect(root).toHaveAttribute("data-glass", "flat");
  await expect(page.locator(".previewDock")).toHaveCSS(
    "backdrop-filter",
    "none",
  );
  await expect(page.locator(".atmos")).toHaveCSS("opacity", "0");
  await page.getByRole("button", { name: "Reset appearance" }).click();
  await expect(page.locator(".preview strong")).toHaveText("Arctic");
  await expect(root).toHaveAttribute("data-glass", "on");
});
test("chart exploration, legend and keyboard palette", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const chart = page.locator(".projection .chart");
  await expect(page.locator(".dashboard")).not.toHaveAttribute("inert", "");
  await page.getByRole("button", { name: "10Y", exact: true }).click();
  await expect(chart).toHaveAttribute("aria-valuemax", "10");
  await chart.press("Home");
  await expect(chart).toHaveAttribute("aria-valuenow", "0");
  await chart.press("ArrowRight");
  await expect(chart).toHaveAttribute("aria-valuenow", "1");
  await expect(chart.locator(".cursor")).toContainText("Year 1");
  if (info.project.name === "phone") await chart.tap();
  else await chart.hover();
  await expect(chart).toHaveAttribute("aria-valuenow", "5");
  const toggle = page.getByRole("button", {
    name: "Contributions",
    exact: true,
  });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(chart.locator("svg path[stroke-dasharray]")).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await expect(
    page.getByRole("combobox", { name: "Search", exact: true }),
  ).toBeFocused();
  await page
    .getByRole("combobox", { name: "Search", exact: true })
    .fill("Position size");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/position-size-calculator/);
  await expect(page.locator(".calculator")).not.toHaveAttribute("inert", "");
  await page.getByRole("button", { name: "Short", exact: true }).click();
  await expect(page.locator(".calculator").getByRole("alert")).toBeVisible();
  await page.getByLabel("Stop loss", { exact: true }).fill("104");
  await expect(page.locator(".resultGrid")).toContainText("25 units");
});
test("floating navigation, edit mode and widget gallery", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  const mobile = info.project.name === "phone";
  const nav = page.getByRole("navigation", {
    name: mobile ? "Mobile" : "Main",
  });
  await nav
    .getByRole("link", { name: mobile ? "Space" : "My Workspace", exact: true })
    .click();
  await page.getByRole("button", { name: "Edit layout" }).click();
  await page.getByRole("button", { name: "Browse gallery" }).click();
  await page.getByLabel("Find widgets").fill("Savings Goal");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Savings Goal/ })
    .click();
  await expect(page.locator(".widgetHead h3").last()).toContainText(
    "Savings Goal",
  );
  if (!mobile) {
    const titles = page.locator(".widgets h3");
    await titles
      .first()
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
    await titles.nth(0).dragTo(titles.nth(1));
    await expect(titles.first()).toHaveText("Percentage Change");
    await page.getByRole("button", { name: "Toggle width" }).first().click();
    await expect(page.locator(".widgets>section").first()).toHaveClass(/wide/);
  }
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.reload();
  await expect(page.locator(".widgetHead h3").last()).toContainText(
    "Savings Goal",
  );
});

test("previous preferences survive and the pre-paint theme works without application bundles", async ({
  page,
}) => {
  const original = {
    theme: "light",
    balance: 31415,
    currency: "GBP",
    risk: 1.6,
    locale: "en-GB",
    zone: "Europe/London",
    fav: ["risk"],
    recent: ["size"],
    small: true,
  };
  await page.addInitScript((p) => {
    if (!localStorage.getItem("basis.prefs"))
      localStorage.setItem("basis.prefs", JSON.stringify(p));
  }, original);
  await page.route("**/_next/**/*.js*", (r) =>
    r.fulfill({ body: "", contentType: "application/javascript" }),
  );
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-mode", "light");
  await page.unrouteAll();
  await page.goto("/settings");
  await page.getByRole("button", { name: "Ocean", exact: true }).click();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem("basis.prefs")!)),
  ).toMatchObject({ ...original, preset: "Ocean" });
  await page.goto("/");
  await expect(page.getByLabel("Account balance", { exact: true })).toHaveValue(
    "31415",
  );
  await expect(page.locator(".today")).toContainText("London");
});

test("compact navigation keeps icons and the journal leaves space for time", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1180, height: 850 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByLabel("Compact navigation").check();
  await page.keyboard.press("Escape");
  const dock = page.getByRole("navigation", { name: "Main" });
  for (const icon of await dock.locator("a svg").all())
    await expect(icon).toBeVisible();
  await dock.getByRole("link", { name: "Journal" }).click();
  await page.setViewportSize({ width: 375, height: 820 });
  await page.getByRole("button", { name: "New trade" }).click();
  const field = page.locator('dialog input[type="datetime-local"]');
  await expect(field).toBeVisible();
  expect(await field.evaluate((el) => el.clientWidth)).toBeGreaterThan(240);
});
