# BASIS V1.5 · 15 December 2026

Implemented and tested locally. No public deployment, live advertising, external tracking, financial feed or account service was activated.

## Implementation checklist

- [x] Inspected the registry, numerical helpers, routes, private storage, components, styling, tests and deployment configuration. Preserved existing calculator IDs, routes, storage keys, Liquid Glass materials and navigation.
- [x] Fixed lost trade opening timestamps, destructive CSV replacement, missing scenario dates and notes, weak input checks on shared assumptions, ambiguous history currency handling and concurrent stale IndexedDB writes. New dates are optional for older records.
- [x] Added profiles, explicit application of compatible values, opt-in debounced history, saved calculation library, comparison, individual result copying, undo/redo, reverse solving, graphic previews and PDF, PNG, JSON, CSV and print actions.
- [x] Added trade review, optional local images, filters, rules and discipline, performance breakdowns, mapped CSV append and duplicate checks. Added record-driven BASIS Insights with thresholds.
- [x] Added a manual portfolio with moving average cost, five transaction kinds, price timestamps, cash flows, bulk updates, snapshots and currency-separated charts. No historical prices are reconstructed.
- [x] Expanded 24 calculator pages to 47. New trading models cover Kelly, risk of ruin, retracements, pivots, break-even price, fee comparison and prop challenges. New investing models cover CAGR, reinvestment, rebalancing, opportunity cost, independence, retirement and a combined six-observation Sharpe, Sortino and volatility tool. Added loans, overpayments, emergency funds, debt repayment order, savings rate, net worth, isolated liquidation, expiration payoff and funding.
- [x] Reused exact losing streak analysis. Market cap now also solves price. Staking alternatives use shared scenario comparison. Strategy Lab compares two seeded trading strategies with worker execution and matched cost-free paths.
- [x] Added a seven-centre market map with a daylight illustration, one-click personal clocks, named search shortcuts, restricted arithmetic, configurable Overview sections and eight wallpaper choices.
- [x] Added seven calculator embeds, protected framing on ordinary routes, 54 glossary entries, eight illustrated-by-example guides, production offline fallback, install instructions, versioned caches and update prompts.
- [x] Added slot controls, a development placement preview, consent-gated action names, diagnostics, version 3 migration, storage estimates, backup reminders and selective deletion.

## Review findings and corrections

- Browser checks exposed duplicate control names, desktop and mobile label collisions, unnecessary offline route prefetch, a possible quote-currency reset and a case where quick reloads raced scenario and snapshot transactions. Added transaction-aware saved views, storage feedback and an unload warning during pending writes.
- Compared rendered views with empty and populated records in isolated Chromium contexts. Inspected the Overview, calculator, journal, library, portfolio, insights, strategy comparison, clock, settings, embed gallery and education layouts. Checked 320, 375, 390, 430, 768, 1024, 1440 and 1920 CSS pixels. Improved side-by-side comparison, wallpaper previews, metric descriptions and empty states.
- Checked all 78 sitemap URLs including calculator headings, structured data, canonicals, worked examples, FAQs, social titles and unique calculator titles and descriptions. Verified eight private routes are excluded and noindex. Production diagnostics returned 404.

## Verification

- pnpm typecheck and pnpm lint passed.
- pnpm test passed all 124 cases across two files. Includes known answers for every tool, validation, timing, fees, conversion, streaks, payoff boundaries, seeded replay, migration, manual cost basis, data quality thresholds and arithmetic parsing.
- pnpm build generated 100 pages. The Next production server started on a loopback test port. The development site is available at http://localhost:3000.

- pnpm e2e passed all 46 Playwright cases on the production server across desktop and phone Chromium. Offline calculation and fallback were exercised in both profiles. Three rapid-reload workflows for the portfolio, saved scenarios and Overview each passed three additional phone repetitions (9/9).
- The Overview note now writes synchronously with preferences to avoid losing its most recent edit on immediate navigation. Journal, portfolio, scenarios and workspaces use IndexedDB.

## Scope limits and owner work

- Test real devices, Safari, Firefox, screen readers, physical keyboard overlap, native installation and a deployed service-worker upgrade. Only Chromium desktop and phone emulation were available for the automated review.
- Keep one editing tab. IndexedDB uses a revision-checked snapshot, with no merge or cloud recovery. Large journals and screenshots can increase write costs. Imports are limited to 100 MB and images to 350 KB each. Journal CSV does not include attachments. Matching fills can be legitimate duplicates, so review the import count. Existing records without both timestamps have no duration.
- Each portfolio currency has a separate ledger. No unified converted portfolio, live quote connector, tax accounting or trade-level market replay is included. Correct a recorded transaction by deleting and entering it again. Only saved snapshots provide portfolio history.
- Models use explicit simplifying assumptions. Return statistics take six observations, debt comparison covers two balances, prop evaluation uses one daily trade and static limits, and option values are at expiry. Scenario comparison is pairwise. The daylight glow is illustrative and business windows do not implement holiday calendars.
- Graphics export the primary result and selected assumptions. The transparent variant uses light text. The PDF contains the graphic as a raster image. Results themselves may reveal private inputs. Install support and offline reopening require a production build.
- Live advertising requires approved publisher settings, a suitable HTTPS adapter and a certified CMP. The optional sidebar slot is reserved. No external ads or analytics were tested. Production administration, authentication and cloud sync remain outside the local release.
- Before launch configure the production URL and contact, review privacy, legal drafts and calculator methodology independently, and validate headers, installation, CSP, cache updates and consent on staging. See DEPLOYMENT.md, MONETISATION.md and FINANCIAL_METHODOLOGY.md.
