import { describe, it, expect } from "vitest";
import { byId, tools, defaults } from "../lib/tools";
import { monte, streak, roundDown, growth, type Values } from "../lib/math";
import { active, transition } from "../lib/sessions";
import "fake-indexeddb/auto";
import { loadData, saveData, migrate, empty } from "../lib/data";
const run = (id: string, values: Values = {}, row = 0) => {
  const t = byId(id);
  return t.calculate({ ...defaults(t.fields), ...values })[row][1];
};
const cases: [string, Values, number][] = [
  ["size", {}, 50],
  ["rr", {}, 3],
  ["pnl", { side: -1, fees: 3 }, -203],
  ["breakeven", {}, 100 / 3],
  ["expectancy", {}, 50],
  ["drawdown", {}, 25],
  ["risk", {}, 100],
  ["margin", {}, 100],
  ["pip", { fx: 0.8 }, 8],
  ["lot", {}, 0.5],
  ["convert", { fx: 0.8, fees: 1 }, 79],
  ["forexprofit", { side: -1 }, -500],
  ["compound", { frequency: 1, years: 2 }, 1210],
  ["investment", { initial: 0, rate: 0, years: 2, monthly: 100 }, 2400],
  ["dividend", {}, 20],
  ["average", {}, 80],
  ["dca", {}, 300 / 8.5],
  ["inflation", { years: 1, inflation: 10 }, 1000 / 1.1],
  ["crypto", {}, 200],
  ["cap", {}, 5e7],
  ["staking", { frequency: 1, years: 1 }, 0.5],
  ["cryptoavg", { fees: 15 }, 81],
  ["percentage", { start: -100, end: -80 }, 20],
  ["savings", { initial: 0, goal: 12000, years: 5, rate: 0 }, 200],
  ["kelly", { win: 55, ratio: 1 }, 10],
  ["ruin", {}, 50],
  ["fib", {}, 176.4],
  ["pivot", {}, 100],
  ["flat", { side: -1, fees: 5 }, 99.5],
  ["fees", {}, 50],
  ["liquidation", { maintenance: 0 }, 90],
  ["prop", { days: 1, goal: 2 }, 50],
  ["cagr", {}, 10],
  ["drip", { years: 1 }, 10.4],
  ["rebalance", {}, -1000],
  ["opportunity", { years: 1 }, -30],
  ["fi", {}, 750000],
  ["retirement", { initial: 120000, monthly: 0, rate: 0, inflation: 0 }, 500],
  ["statistics", {}, 1.7888543819998317],
  ["mortgage", { apr: 0 }, 0],
  ["loan", { apr: 0 }, 1000],
  ["emergency", {}, 5000],
  ["debt", { apr: 0, other: 0 }, 0],
  ["savingrate", {}, 25],
  ["worth", {}, 73000],
  ["options", {}, 1500],
  ["funding", {}, -3],
];
describe("Registry", () => {
  it("covers every tool and unique routes", () => {
    expect(cases.map((c) => c[0])).toEqual(tools.map((t) => t.id));
    expect(new Set(tools.map((t) => t.slug)).size).toBe(47);
  });
  it.each(cases)("%s known result", (id, v, want) =>
    expect(run(id, v)).toBeCloseTo(want, 7),
  );
  for (const t of tools)
    it(t.id + " rejects bad inputs and handles zero", () => {
      const v = defaults(t.fields);
      for (const x of t.fields) {
        for (const bad of [NaN, Infinity, x.min - 1, x.max * 2])
          expect(() => t.calculate({ ...v, [x.key]: bad })).toThrow();
        const zero = { ...v, [x.key]: 0 };
        if (x.min > 0) expect(() => t.calculate(zero)).toThrow();
        else if (!x.options) {
          try {
            const rows = t.calculate(zero);
            expect(rows.every((r) => Number.isFinite(r[1]))).toBe(true);
          } catch (e) {
            expect((e as Error).message).toMatch(
              /stop|zero|positive|target|exceed|budget/i,
            );
          }
        }
      }
    });
  it("handles fees, short stops, zero returns and rounding", () => {
    expect(run("size", { fees: 1 })).toBe(49);
    expect(run("size", { risk: 0 })).toBe(0);
    expect(run("size", { stop: 102, side: -1 })).toBe(50);
    expect(() => run("size", { stop: 100 })).toThrow();
    expect(() => run("percentage", { start: 0 })).toThrow();
    expect(run("drawdown", { drop: 50 })).toBe(100);
    expect(() => run("drawdown", { drop: 100 })).toThrow();
    expect(run("pnl", { qty: 1 }, 1)).toBe(20);
    expect(roundDown(0.3, 0.1)).toBe(0.3);
    expect(roundDown(1.999, 0.01)).toBe(1.99);
    expect(
      growth({ initial: 0, monthly: 10, years: 1, rate: 0 })[1].value,
    ).toBe(120);
  });
});
it("streak recurrence accounts for overlaps", () => {
  expect(streak(0.5, 3, 2)[3]).toBe(0.375);
  expect(streak(0, 4, 4)[4]).toBe(1);
  expect(streak(1, 10, 2)[10]).toBe(0);
});
it("repeats seeded paths and stops at zero", () => {
  const v = {
    balance: 1000,
    trades: 50,
    win: 50,
    ratio: 2,
    risk: 1,
    cost: 1,
    runs: 100,
    threshold: 800,
    seed: 123,
  };
  expect(monte(v)).toEqual(monte(v));
  expect(monte({ ...v, win: 0, risk: 100 }).end.median).toBe(0);
  expect(monte({ ...v, risk: 0, cost: 0 }).end.median).toBe(1000);
});
it("observes DST and weekends", () => {
  expect(active(Date.parse("2026-06-01T07:00Z"), 2)).toBe(true);
  expect(active(Date.parse("2026-12-01T07:00Z"), 2)).toBe(false);
  expect(transition(Date.parse("2026-03-28T09:00Z"), 2)).toBe(
    Date.parse("2026-03-30T07:00Z"),
  );
});
it("persists, validates and migrates local records", async () => {
  expect(migrate({ version: 1, trades: [] })).toEqual(empty);
  expect(() => migrate({ version: 3 })).toThrow();
  const data = { ...empty, spaces: [{ name: "Test", widgets: [] }] };
  await saveData(data);
  expect(await loadData()).toEqual(data);
});
import { csv, parseCsv } from "../lib/csv";
import { tradeSchema, summary } from "../lib/data";
import { timeline, local } from "../lib/sessions";
it("escapes spreadsheet formulas, preserves multiline content, rejects malformed trades", () => {
  const t = tradeSchema.parse({
    id: "a",
    instrument: "=1+1",
    entry: 100,
    exit: 120,
    qty: 2,
    mult: 3,
    fx: 0.8,
    currency: "GBP",
    quote: "USD",
    side: 1,
    stop: null,
    target: null,
    tags: "@tag",
    notes: ' \t=2, "x"\nline two',
    date: "2026-05-01T10:00",
    fees: 2,
    mood: "'test",
  });
  const source = csv([t]);
  expect(source).toContain("\u0027=1+1");
  expect(parseCsv(source)).toEqual([t]);
  expect(() => parseCsv("x,y\n1,2")).toThrow();
  expect(() => parseCsv(csv([t, t]))).toThrow();
  expect(tradeSchema.safeParse({ ...t, qty: 0 }).success).toBe(false);
  const result = summary([t, { ...t, exit: 90 }, { ...t, exit: null }]);
  expect(result.total).toBe(44);
  expect(result.dd).toBe(50);
  expect(result.factor).toBeCloseTo(94 / 50);
  expect(result.rate).toBe(50);
});
it("selects local midnight across spring clock changes", () => {
  const london = "Europe/London",
    t = Date.parse("2026-03-29T11:45Z");
  expect(local(timeline(t, london).start, london).time).toBe("00:00");
});
it("never rounds a quantity over the budget", () => {
  for (const amount of [
    0.29999999999999993, 1.003, 0, 199.99999, 120.5, 1e-10,
  ]) {
    for (const step of [1, 0.1, 0.005, 1e-8])
      expect(roundDown(amount, step)).toBeLessThanOrEqual(amount);
  }
});

it("sizes decimal stops exactly and classifies a fee-adjusted scratch trade as flat", () => {
  expect(run("size", { entry: 1.1, stop: 1, step: 1 })).toBe(1000);
  expect(run("pnl", { entry: 1.1, exit: 1.2, qty: 1, fees: 0.1 })).toBe(0);
});
