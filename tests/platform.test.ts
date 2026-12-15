import { it, expect } from "vitest";
import {
  ledger,
  transaction,
  validLedger,
  type Transaction,
} from "../lib/ledger";
import { migrate, tradeSchema, summary, empty } from "../lib/data";
import { arithmetic, rank } from "../lib/search";
import { challenge, ruin, riskStats, amortize, payoff } from "../lib/models";
import { journalInsights, review, concentration } from "../lib/insights";
import { byId, defaults } from "../lib/tools";
import { growth, monte } from "../lib/math";
import { readCsv, mapTrade } from "../lib/csv";
const purchase: Transaction = {
  id: "a",
  symbol: "AA",
  name: "Example",
  currency: "USD",
  date: "2026-02-10",
  kind: "Purchase",
  price: 50,
  qty: 2,
  fees: 2,
  category: "Stock",
  external: true,
  notes: "",
};
const quote = {
  symbol: "AA",
  price: 60,
  currency: "USD",
  at: "2026-05-01T00:00:00Z",
};
it("allocates moving-average cost and respects sale fees, income and flows", () => {
  const events: Transaction[] = [
    purchase,
    { ...purchase, id: "b", price: 100 },
    { ...purchase, id: "c", kind: "Sale", qty: 1, price: 90, fees: 1 },
    { ...purchase, id: "d", qty: 1, kind: "Dividend", price: 5, fees: 0 },
    { ...purchase, id: "e", kind: "Withdrawal", qty: 1, price: 20, fees: 0 },
  ];
  const p = ledger(events, [quote], "USD");
  expect(p.basis).toBe(228);
  expect(p.realised).toBe(13);
  expect(p.dividends).toBe(5);
  expect(p.cash).toBe(74);
  expect(p.unrealised).toBe(-48);
  expect(p.value).toBe(254);
  expect(p.contributed).toBe(284);
  expect(p.value! - p.contributed).toBe(
    p.unrealised! + p.realised + p.dividends,
  );
});
it("does not fabricate prices, mix currencies or oversell", () => {
  expect(
    ledger([purchase], [{ ...quote, currency: "EUR" }], "USD").value,
  ).toBeNull();
  expect(
    validLedger([purchase, { ...purchase, id: "b", kind: "Sale", qty: 3 }]),
  ).toBe(false);
  expect(validLedger([{ ...purchase, external: false }])).toBe(false);
  expect(transaction.safeParse({ ...purchase, price: -1 }).success).toBe(false);
  const cash = ledger(
    [
      { ...purchase, qty: 1, kind: "Deposit", price: 200, fees: 0 },
      { ...purchase, id: "b", external: false },
    ],
    [quote],
    "USD",
  );
  expect(cash.contributed).toBe(200);
  expect(cash.value).toBe(218);
});
it("handles fractional liquidation and concentration thresholds", () => {
  const held = ["AA", "BB", "CC"].map((symbol, i) => ({
    ...purchase,
    symbol,
    id: symbol,
    qty: i + 1,
  }));
  const quotes = held.map((t) => ({ ...quote, symbol: t.symbol }));
  expect(concentration(ledger(held, quotes, "USD"))[0].metric).toBe("50%");
  expect(concentration(ledger(held.slice(1), quotes, "USD"))).toEqual([]);
  const sold = ledger(
    [0.1, 0.2, -0.3].map((qty, i) => ({
      ...purchase,
      id: String(i),
      qty: Math.abs(qty),
      kind: qty < 0 ? "Sale" : "Purchase",
    })),
    [],
    "USD",
  );
  expect(sold.basis).toBe(0);
  expect(sold.value).toBe(13);
});
const trade = tradeSchema.parse({
  id: "x",
  instrument: "AA",
  date: "2026-04-01T12:00",
  opened: "2026-04-01T10:30",
  entry: 100,
  exit: 110,
  qty: 2,
  fees: 2,
  mult: 1,
  quote: "USD",
  currency: "USD",
  fx: 1,
  side: 1,
  stop: 95,
  target: null,
  tags: "",
  mood: "",
  notes: "",
});
it("counts only realised records with an adequate sample and an explicit currency", () => {
  const closed = Array.from({ length: 5 }, (_, i) => ({
    ...trade,
    id: String(i),
  }));
  expect(review(closed).minutes).toBe(90);
  expect(review(closed).r).toBe(1.5);
  expect(
    journalInsights([...closed.slice(0, 4), { ...trade, exit: null }]),
  ).toEqual([]);
  expect(journalInsights(closed)[0].metric).toBe("10%");
  expect(() => summary([trade, { ...trade, currency: "EUR" }])).toThrow();
  expect(
    tradeSchema.safeParse({ ...trade, opened: "2026-04-01T13:00" }).success,
  ).toBe(false);
});
it("migrates prior v2 snapshots without discarding saved calculations", () => {
  const saved = {
    name: "Old",
    currency: "USD",
    quote: "USD",
    values: { risk: 1, balance: 2000 },
    id: "risk",
  };
  const v2 = {
    version: 2,
    scenarios: [saved],
    trades: [trade],
    spaces: empty.spaces,
    active: 0,
  };
  expect(migrate(v2)).toEqual({
    ...empty,
    scenarios: [saved],
    trades: [trade],
  });
  expect(() =>
    migrate({ ...v2, transactions: [{ ...purchase, kind: "Sale" }] }),
  ).toThrow();
  expect(() =>
    migrate({ ...v2, scenarios: [{ ...saved, values: { risk: 900 } }] }),
  ).toThrow();
});
it("validates and maps broker CSV values", () => {
  expect(readCsv('a,b\n"c,d",e').rows[0]).toEqual(["c,d", "e"]);
  expect(() => mapTrade({ instrument: "X", entry: "0" })).toThrow();
  expect(() => readCsv("x,x\n1,2")).toThrow();
});
it.each([
  ["2500 * 0.02", 50],
  ["15% of 3500", 525],
  ["1200 + 20%", 1440],
  ["500 / 25", 20],
  ["11 / 0", undefined],
  ["globalThis.alert()", undefined],
] as const)("parses only safe arithmetic %s", (text, want) =>
  expect(arithmetic(text)).toBe(want),
);
it("maps natural language queries", () => {
  expect(rank("Forex Lot Size Calculator", "how many lots")).toBe(0);
  expect(rank("Crypto Profit Calculator", "BTC profit")).toBe(0);
});
it("checks the published PMT example and overpayments", () => {
  const loan = { principal: 10000, months: 10, apr: 8 };
  expect(amortize(loan).payment).toBeCloseTo(1037.03, 2);
  expect(amortize({ ...loan, apr: 0 }, 1000).paid).toBe(5);
  expect(amortize(loan, 10000).interest).toBeCloseTo(66.66667, 4);
  expect(amortize(loan).path.at(-1)).toBe(0);
});
it("compares minimum payments and rolls spare budget immediately", () => {
  const v = {
    first: 50,
    second: 100,
    minA: 10,
    minB: 20,
    apr: 0,
    other: 12,
    payment: 100,
  };
  expect(payoff(v, false).interest).toBeCloseTo(1.51);
  expect(payoff(v, true).interest).toBeCloseTo(1.11);
  expect(() => payoff({ ...v, payment: 25 }, true)).toThrow();
});
it("computes exact boundaries for biased random walks and prop rules", () => {
  expect(ruin({ bank: 1, target: 2, win: 60 })).toBeCloseTo(0.4);
  expect(ruin({ bank: 1, target: 2, win: 40 })).toBeCloseTo(0.6);
  const tree = { win: 50, goal: 2, reward: 1, floor: 2, daily: 2, days: 2 };
  expect(challenge(tree)).toMatchObject({ pass: 25, fail: 25 });
  expect(challenge({ ...tree, daily: 1 }).fail).toBe(75);
});
it("checks downside denominator, annualisation and zero variance", () => {
  const t = byId("statistics"),
    v = defaults(t.fields);
  expect(riskStats(v).downside).toBeCloseTo(1.154700538);
  expect(t.calculate(v)[1][1]).toBeCloseTo(6.19677335);
  expect(t.calculate({ ...v, r0: 0, r2: 0, r3: 0, r5: 0 })).toHaveLength(4);
});
it("independent long and short derivative cases", () => {
  const t = byId("options"),
    v = { ...defaults(t.fields), kind: -1, spot: 90, fees: 3 };
  expect(t.calculate(v)[0][1]).toBe(497);
  expect(t.calculate({ ...v, side: -1 })[0][1]).toBe(-503);
  expect(
    byId("liquidation").calculate({
      side: -1,
      entry: 100,
      maintenance: 10,
      leverage: 2,
    })[0][1],
  ).toBeCloseTo(136.363636);
});
it("month-end contributions and negative annual realisation", () => {
  expect(
    growth({
      initial: 0,
      monthly: 1,
      years: 1,
      rate: 100 * (1.01 ** 12 - 1),
    })[1].value,
  ).toBeCloseTo(12.682503);
  expect(
    growth({ initial: 200, monthly: 0, years: 2, rate: -50 })[2].value,
  ).toBeCloseTo(50);
});
it("replays identical paired paths and actual fee drag", () => {
  const v = {
    balance: 100,
    win: 0,
    trades: 10,
    cost: 2,
    threshold: 0,
    ratio: 2,
    risk: 0,
    runs: 100,
    seed: 27,
  };
  expect(monte(v).mean).toBe(80);
  expect(monte({ ...v, cost: 0 }).mean).toBe(100);
  expect(monte({ ...v, risk: 1, win: 40 })).toEqual(
    monte({ ...v, risk: 1, win: 40 }),
  );
});
