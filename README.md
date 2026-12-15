# BASIS

Tools for traders. A local-first Next.js App Router application with 24 calculators, three simulators, conventional forex windows, a customisable workspace and a trade journal. No account, API key, price feed or database service is required.

## Start locally

Use Node.js 22.13+ or a compatible newer release and pnpm. Development was tested on Windows with Node 26.15.0 and pnpm 8.14.3.

```sh
pnpm install
pnpm dev
```

Open [localhost on port 3000](http://localhost:3000). Keep using the same hostname, port and browser profile for local records. The development server binds to loopback. Use Ctrl+K or Cmd+K to find a tool, switch theme or draft a trade.

## Use the application

- Edit the projection assumptions below the chart. Open the simulator to compare three editable paths. Annual return means effective annual return in this view.
- Choose the account currency before entering amounts. The top bar sets defaults. Individual tools can override units. Changing a selection does not convert money. Supply the number of account units per quote unit for foreign prices.
- Save and compare scenarios inside a calculator. Share offers an allowlist of optional assumptions. A plain tool link has no inputs. Transfers to another calculator or a journal draft use in-memory state.
- Drag widget headings, use arrow controls to reorder, or toggle between half and full width. Mobile uses one stack. Changes save locally. Watchlist prices are entirely manual.
- Journal totals include closed records in the selected account currency and current filter. Use the closing timestamp for a closed record. No account balance is inferred. Drawdown is a cash decline in realised P&L. A trade tagged twice contributes to both tags. Journal import replaces the whole journal after confirmation.
- Sessions display conventional reference windows. They ignore holidays and do not report exchange availability. Drag the chart to convert times. The displayed day spans 24 elapsed hours, so clock-change labels can skip or repeat.

## Back up local data

In Settings choose **Export all data**. The JSON contains preferences, workspaces, scenarios and journal entries. Keep it private and encrypted at rest. **Import backup** validates the schema, then asks before replacing data. Journal also provides its own JSON and CSV actions. Use an exported CSV as the column template. Empty exit means open. The side field is 1 for long and -1 for short. Date is local ISO date and time. File imports are limited to 20 MB.

Records use IndexedDB and preferences use local storage. They are unencrypted within your browser profile. Clearing site storage, private browsing or changing origin can remove access. Use one editing tab at a time. Simultaneous edits across tabs are not merged. A storage warning means changes may exist only in memory. Export before leaving. Avoid entering sensitive information on shared devices.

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

- Change the name and tagline in `lib/config.ts`. Update the SVG in `app/icon.svg` and the wordmark shapes in `components/Shell.tsx` for a new visual identity. Keep storage keys stable to preserve data.
- `lib/tools.ts` defines calculator fields, computations, examples and discovery metadata. Read [ADDING_TOOLS.md](ADDING_TOOLS.md) before extending the registry.
- `lib/math.ts`, `lib/decimal.ts` and `lib/sessions.ts` are pure modules. `lib/monte.worker.ts` runs simulations away from the UI thread. `components/Chart.tsx` is the shared SVG chart implementation.
- `lib/data.ts` defines the versioned local data format. `lib/state.ts` coordinates Zustand state, persistence and the event allowlist. Add and test a migration whenever stored fields change.
- `lib/pages.ts` feeds static public pages and sitemap generation. `app/[...route]/page.tsx` renders public content and splits out interactive modules. Local development diagnostics are at [/dev/diagnostics](http://localhost:3000/dev/diagnostics).
- See [DEPLOYMENT.md](DEPLOYMENT.md) for optional integrations, publishing and review steps. [PROJECT_STATUS.md](PROJECT_STATUS.md) records verification and scope limits.

## Calculation conventions

Risk budgets and stop distances follow the basic position-sizing approach described by [CME Group](https://www.cmegroup.com/education/courses/trade-and-risk-management/proper-position-size). Check actual contract specifications. The margin tool uses a flat ratio and cannot represent liquidation rules. See [FINRA’s margin overview](https://www.finra.org/investors/investing/investment-accounts/brokerage-accounts/margin-accounts) for risk context.

Compounding frequency, contributions and principal are separate inputs, as in the [Investor.gov compound interest calculator](https://www.investor.gov/financial-tools-calculators/calculators/compound-interest-calculator). BASIS distinguishes nominal APR from effective yield. Growth projections apply deposits at month end. No historical or future returns are claimed.

The session model uses weekday local windows of 07–16 Sydney, 09–18 Tokyo, 08–17 London and 08–17 New York. Providers use different boundaries. See the [forex session comparison](https://www.babypips.com/tools/forex-market-hours) for context on seasonal offsets.
