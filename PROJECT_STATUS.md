# BASIS V1 status

Implemented locally on 15 December 2026. No deployment or external account setup performed.

## Completed

- [x] Strict TypeScript, Next App Router, local Geist fonts, Tailwind, responsive shell, search, dark and light themes.
- [x] Dashboard, SVG chart library, interactive session estimates, favourites and history.
- [x] 24 calculators with validation, indexed public pages, worked examples, related tools, copying, selective sharing, saved scenario comparison and exports.
- [x] Portfolio simulator with three scenarios, Monte Carlo worker, exact losing streak recurrence.
- [x] Local named workspaces with reorder, width, collapse and reset controls. Calculator, session, journal, watchlist, countdown, favourites and notes widgets.
- [x] Journal CRUD, closed-trade analytics, calendar, explicit demo opt-in, CSV and JSON handling.
- [x] 32 glossary entries, sitemap, metadata, public supporting pages, private noindex pages and custom 404.
- [x] Settings, backup and restore, consent-gated optional adapters and development-only diagnostics.

## Verification

- [x] pnpm install, lint, typecheck, test and build completed. 58 Vitest tests passed.
- [x] Production server on a separate port. All 18 Playwright checks passed across desktop and phone Chromium profiles. Includes browser persistence, manual FX, scenarios, connected tools, backup restore, journal CSV, worker results, keyboard search, sharing and blocked storage.
- [x] Browser audit visited 44 sitemap URLs and four private screens. Checked horizontal overflow at 320, 820 and 1280 pixels and inspected screenshots including 390 and 1440 pixels. Production diagnostics returned 404.
- [x] Responsive fixes, numeric edge cases and documentation completed.

## Remaining work for release

- Set the public URL and contact address. Review legal drafts and provider terms before launch. Configure hosting, a consent provider and any optional network integrations separately.
- Run native Safari, Firefox and physical phone checks plus an independent accessibility and financial methodology review. Testing so far used Chromium and emulated sizes.
- Local data is a per-browser snapshot. There is no account recovery or multi-tab conflict resolution. Large journals would benefit from per-record writes, indexes and incremental backups. Files above 20 MB cannot be imported by the current UI.
- Sessions use conventional weekday windows. No exchange calendars, holiday data or automatic exchange rates. Calculators simplify cash flows, costs and returns as explained on each page.
- External ad serving, owner analytics and CMP callbacks have no live configuration. Premium features, cloud sync and licensed quotes remain outside V1.
