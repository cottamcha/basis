# BASIS

Tools for traders. A local-first Next.js App Router application with 47 calculators, Strategy Lab, seven financial centres, a customisable workspace, a manual portfolio and a trade journal. No account, API key, price feed or database service is required.

## Start locally

Use Node.js 22.13+ or a compatible newer release and pnpm. Development was tested on Windows with Node 26.15.0 and pnpm 8.14.3.

```sh
pnpm install
pnpm dev
```

Open [localhost on port 3000](http://localhost:3000). Keep using the same hostname, port and browser profile for local records. The development server binds to loopback. Use Ctrl+K or Cmd+K to find a tool, switch theme or draft a trade.

## V1.5 workflows

- Open **Profiles** in the navigation menu and create an account or practice profile. Selecting it does not change open forms. Use **Apply** in a compatible tool to confirm the fields you want to replace. Precision controls the profile balance display.
- **Library** holds saved scenarios and optional local history. The history switch starts off. After enabling, a two-second pause following a valid calculator edit records inputs, with a 100-entry limit. Compare two entries from the same calculator and currency pair. Review graphic and data exports separately. Output values can reveal inputs even with privacy enabled.
- **Portfolio** uses manual marks, cash and transactions. Save snapshots explicitly. No market prices are fetched. **BASIS Insights** summarises recorded trades and holdings when enough data exists. See [Financial methodology](FINANCIAL_METHODOLOGY.md).
- Use the control next to Overview search to reorder and hide sections, add notes or show a display name. Appearance includes eight theme-aware wallpaper styles. Ctrl+K also handles simple arithmetic, local records and glossary terms. The Overview note and five latest selected queries stay in local preferences. Queries remain local and can be cleared in search.
- **Strategy Lab** lives at /simulators. Compare two seeded strategies at /simulators/compare. The existing losing-streak simulator, the staking scenario comparison, the combined return statistics tool and the reverse market-cap solver avoid duplicate tools.
- **Learn** contains eight worked guides. **Widgets** produces seven standalone iframe variants. Set the production origin before copying snippets. Production builds support installation and offline reopening of visited calculators. See [Deployment](DEPLOYMENT.md) and [Monetisation](MONETISATION.md).

## Use the application

- Edit the projection assumptions below the chart. Open the simulator to compare three editable paths. Annual return means effective annual return in this view.
- Choose the account currency before entering amounts. The top bar sets defaults. Individual tools can override units. Changing a selection does not convert money. Supply the number of account units per quote unit for foreign prices.
- Save and compare scenarios inside a calculator. Share offers an allowlist of optional assumptions. A plain tool link has no inputs. Transfers to another calculator or a journal draft use in-memory state.
- Choose **Settings → Appearance** to preview eight palettes and a custom colour. Arctic is the initial preset. Choose light, dark or system mode independently. Glass and illumination sliders, density, motion and transparency controls save on this device. Reset appearance leaves accounts, workspaces and journal entries alone.
- Use the overview chart’s legend to isolate a series. Drag on touch screens or focus the chart and press the arrow keys, Home or End to inspect values. Press Escape to leave the selected point.
- The floating navigation opens additional destinations through the three-dot button on desktop or the menu button on phones. Compact navigation shows icons on desktop. Use Ctrl+K or Cmd+K to type immediately in the command palette.
- Use **Edit layout** in My Workspace to open the widget gallery, change a widget between half and full width or remove it. Drag widget headings or use the arrow controls to reorder. Mobile uses one stack. Changes save locally. Watchlist prices are entirely manual.
- Journal totals include closed records in the selected account currency and current filter. Use the closing timestamp for a closed record. No account balance is inferred. Drawdown is a cash decline in realised P&L. A trade tagged twice contributes to both tags. Journal JSON restore replaces the journal after confirmation. CSV import previews and appends new trades, skipping matching IDs or matching fill details. Review duplicate counts before importing legitimate identical fills.
- Sessions display conventional reference windows. They ignore holidays and do not report exchange availability. Drag the chart to convert times. The displayed day spans 24 elapsed hours, so clock-change labels can skip or repeat.

## Back up local data

In Settings choose **Export all data**. Version 3 JSON contains all settings, profiles, journal entries and screenshots, workspaces, manual portfolio data, notes, saved scenarios and history. Prior data formats migrate when opened. Keep it private and encrypted at rest. **Import backup** validates the schema, then asks before replacing data. Journal also provides its own JSON and CSV actions. Use an exported CSV as the column template. Empty exit means open. The side field is 1 for long and -1 for short. Date is local ISO date and time. File imports are limited to 100 MB. CSV omits images. Journal screenshots are limited to 350 KB each.

Records use IndexedDB and preferences use local storage. They are unencrypted within your browser profile. Clearing site storage, private browsing or changing origin can remove access. Use one editing tab at a time. Stale IndexedDB writes show a warning. Simultaneous edits are not merged and browser preferences are last-write-wins. A storage warning means changes may exist only in memory. Export before leaving. Avoid entering sensitive information on shared devices.

## Checks

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm start
```

Stop the development server before using the same port for production. From a second terminal run `pnpm exec playwright install chromium` if necessary, then `pnpm e2e`. Tests create isolated browser contexts. Set TEST_URL to test another running local origin. The browser suite uses Chromium desktop and phone emulation.

## Development

- Change the name and tagline in `lib/config.ts`. Update the SVG in `app/icon.svg` and the wordmark shapes in `components/Brand.tsx` for a new visual identity. Keep storage keys stable to preserve data.
- `lib/appearance.ts` computes the theme before hydration and handles custom accent hues. `app/materials.css` defines surfaces and typography. `navigation.css`, `overview.css`, `instruments.css` and `workbench.css` contain layout and interaction styles.
- `lib/tools.ts` defines calculator fields, computations, examples and discovery metadata. Read [ADDING_TOOLS.md](ADDING_TOOLS.md) before extending the registry.
- `lib/math.ts`, `lib/decimal.ts` and `lib/sessions.ts` are pure modules. `lib/monte.worker.ts` runs simulations away from the UI thread. `components/Chart.tsx` is the shared SVG chart implementation.
- `lib/data.ts` defines the versioned local data format. `lib/state.ts` coordinates Zustand state, persistence and the event allowlist. Add and test a migration whenever stored fields change.
- `lib/pages.ts` feeds static public pages and sitemap generation. `app/[...route]/page.tsx` renders public content and splits out interactive modules. Local development diagnostics are at [/dev/diagnostics](http://localhost:3000/dev/diagnostics).
- See [DEPLOYMENT.md](DEPLOYMENT.md) for optional integrations, publishing and review steps. [PROJECT_STATUS.md](PROJECT_STATUS.md) records verification and scope limits.

## Calculation conventions

Risk budgets and stop distances follow the basic position-sizing approach described by [CME Group](https://www.cmegroup.com/education/courses/trade-and-risk-management/proper-position-size). Check actual contract specifications. The margin tool uses a flat ratio and cannot represent liquidation rules. See [FINRA’s margin overview](https://www.finra.org/investors/investing/investment-accounts/brokerage-accounts/margin-accounts) for risk context.

Compounding frequency, contributions and principal are separate inputs, as in the [Investor.gov compound interest calculator](https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator). BASIS distinguishes nominal APR from effective yield. Growth projections apply deposits at month end. No historical or future returns are claimed.

The session model uses weekday local windows of 07–16 Sydney, 09–18 Tokyo, 08–17 London and 08–17 New York. Providers use different boundaries. See the [forex session comparison](https://www.babypips.com/tools/forex-market-hours) for context on seasonal offsets.

## Geographic credit

The market map uses a local SVG derived from [Natural Earth 1:110m land polygons](https://www.naturalearthdata.com/downloads/110m-physical-vectors/). Frankfurt, Hong Kong and Singapore are additional illustrative weekday business windows. The daylight glow is approximate.
