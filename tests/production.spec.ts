import { test, expect, type Locator } from "@playwright/test";

async function checkOverlay(plot: Locator, selector: string, values: string) {
  const overlay = plot.locator(selector);
  await expect(overlay).toBeVisible();
  await expect
    .poll(() =>
      plot.evaluate(
        (el, { selector, values }) => {
          const panel = el.querySelector(selector)!;
          const outer = el.getBoundingClientRect(),
            rect = panel.getBoundingClientRect();
          return (
            rect.left >= outer.left - 1 &&
            rect.right <= outer.right + 1 &&
            Array.from(el.querySelectorAll(values)).every((value) => {
              const range = new Range();
              range.selectNodeContents(value);
              const lines = [...range.getClientRects()];
              return (
                lines.length > 0 &&
                lines.every(
                  (line) =>
                    Math.abs(line.top - lines[0].top) < 1 &&
                    line.left >= rect.left - 1 &&
                    line.right <= rect.right + 1,
                )
              );
            })
          );
        },
        { selector, values },
      ),
    )
    .toBe(true);
}

test("growth amounts stay horizontal from first to last point", async ({
  page,
}, info) => {
  await page.goto("/simulators/portfolio-growth");
  await page
    .getByLabel("Account currency", { exact: true })
    .selectOption("AED");
  await page
    .getByLabel("Initial investment", { exact: true })
    .fill("999999999999.99");
  await page.getByLabel("Annual return", { exact: true }).fill("-0.123456789");
  await expect(page.locator(".result strong").nth(2)).toContainText("-AED");
  const plot = page.locator(".chart");
  const bounds = await plot.boundingBox();
  for (const fraction of [0, 0.5, 1]) {
    const position = {
      x: 1 + (bounds!.width - 2) * fraction,
      y: bounds!.height / 2,
    };
    if (info.project.name === "phone") await plot.tap({ position });
    else await plot.hover({ position });
    await expect(plot.locator(".cursor")).toContainText(
      "Year " + 20 * fraction,
    );
    await expect(plot.locator(".cursor strong")).toHaveCount(2);
    await checkOverlay(plot, ".cursor .glass", ".cursor strong .amount");
  }
  expect(
    await page
      .locator(".result strong")
      .evaluateAll((els) =>
        els.every((el) => el.scrollWidth <= el.clientWidth + 1),
      ),
  ).toBe(true);
});

test("long grouped currency values fit the smallest plot", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/settings");
  await page.getByText("Reset appearance").click();
  await page.evaluate(() => {
    const prefs = JSON.parse(localStorage.getItem("basis.prefs")!);
    localStorage.setItem(
      "basis.prefs",
      JSON.stringify({ ...prefs, locale: "en-IN", currency: "CHF" }),
    );
  });
  await page.goto("/simulators/portfolio-growth");
  await page
    .getByLabel("Initial investment", { exact: true })
    .fill("999999999999");
  await page.getByLabel("Annual return", { exact: true }).fill("58.4893");
  const plot = page.locator(".chart");
  await plot.press("End");
  await expect(plot.locator(".cursor strong").first()).toContainText("CHF");
  await checkOverlay(plot, ".cursor .glass", ".cursor strong .amount");
  const tip = plot.locator(".cursor .glass");
  expect(await tip.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
});

test("clock stays within the timeline at both edges", async ({ page }) => {
  await page.goto("/markets/sessions");
  const track = page.locator(".tracks");
  const slider = track.getByRole("slider");
  for (const key of ["Home", "End", "Home"]) {
    await slider.press(key);
    await expect(slider).toHaveValue(key === "Home" ? "0" : "95");
    const time = (await slider.getAttribute("aria-valuetext"))!.split(" ")[0];
    expect(time).toMatch(/^\d\d:\d\d$/);
    await expect(track.locator(".now span")).toHaveText(time);
    await track.evaluate(async (el) => {
      await Promise.all(
        el.getAnimations({ subtree: true }).map((a) => a.finished),
      );
    });
    await checkOverlay(track, ".now span", ".now span");
  }
});

test("public metadata and generated widget code agree on a public HTTPS origin", async ({
  page,
  request,
}) => {
  await page.goto("/widgets");
  const canonical = new URL(
    (await page.locator('link[rel="canonical"]').getAttribute("href"))!,
  );
  expect(canonical.protocol).toBe("https:");
  expect(canonical.hostname).not.toMatch(/localhost|^127\.|::1/);
  const code = await page.getByLabel("Embed code").inputValue();
  expect(code).toContain('src="' + canonical.origin + "/embed/compound?");
  for (const selector of [
    'meta[property="og:url"]',
    'meta[property="og:image"]',
    'meta[name="twitter:image"]',
  ]) {
    const link = await page.locator(selector).getAttribute("content");
    expect(new URL(link!).origin).toBe(canonical.origin);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("<loc>" + canonical.href + "</loc>");
  expect(sitemap).not.toContain("localhost");
  expect(await (await request.get("/robots.txt")).text()).toContain(
    canonical.origin + "/sitemap.xml",
  );
});
