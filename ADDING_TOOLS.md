# Adding a calculator

1. In `lib/tools.ts` append a `tool(...)` definition. Start from the percentage change entry for a compact example. Give it a permanent ID and unique slug. Category indices follow the order in `lib/config.ts`. Choose a Lucide icon and useful synonyms.
2. Define inputs with `field(key, label, value, unit, min, max, options, integer)`. A dollar sign selects the account currency renderer. A percent sign represents percentage points. The optional options object maps numeric codes to names. Reserve balance and risk for shared defaults. Price and conversion examples must be clearly labelled.
3. Return an array of result tuples containing label, raw number and optional unit. Place the main result first. Use pure helpers in lib for reusable mathematics. Generated Zod validation runs before the calculation. Use `check` for relationships such as a stop on the correct side. Reject unsafe denominators. Keep formatting out of calculations.
4. Supply a specific explanation, formula, example, assumptions, mistake, FAQ and related IDs. Check both short and long directions where relevant. The registry supplies routes, search, favourites, category lists, workspace options, metadata and sitemap entries. A custom slug can override the default.
5. Add an optional chart or a transfer in `components/Calculator.tsx`. Explicitly review any new shareable field. Never add amounts, personal identifiers, notes or journal data to the URL. Common widgets are generated from the same inputs.
6. Extend the known-answer table and boundary cases in `tests/finance.test.ts`. Review invalid, zero and negative values, high precision, costs and supported increments. Add a Playwright flow for new cross-tool behaviour.
7. Run lint, typecheck, unit tests, production build and browser tests. Inspect the new page on a narrow phone, test the keyboard and confirm the canonical URL. Preserve old IDs used by backups or provide a migration.

## V1.5 compatibility

Keep validated models in lib/models.ts or an equally focused module. Add independent fixtures to tests/platform.test.ts. Review fields for compatible profile inheritance in Calculator.tsx, choose a useful sensitivity axis in Explore.tsx and check that varying result rows are compared by label. Update the registry count alongside the coverage assertion. Test at 320px and on desktop.

Add only safe, standalone tools to lib/embed.ts. Exercise parameter validation, framing headers and the absence of profile storage reads. Test history, masked graphic exports, opt-in links and offline fallback. Document trade-offs and reference examples in FINANCIAL_METHODOLOGY.md.
