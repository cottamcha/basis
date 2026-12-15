import { z } from "zod";
import { currencies } from "./config";
import { check } from "./math";
export const code = z.string().refine((x) => currencies.includes(x));
export const amount = z.number().min(0).max(1e15);
const symbol = z
  .string()
  .trim()
  .min(1)
  .max(24)
  .transform((x) => x.toUpperCase());
export const kinds = [
  "Purchase",
  "Sale",
  "Dividend",
  "Deposit",
  "Withdrawal",
] as const;
export const categories = ["Stock", "ETF", "Crypto", "Fund", "Other"] as const;
export const transaction = z
  .object({
    id: z.string().min(1),
    currency: code,
    date: z.iso.date(),
    kind: z.enum(kinds),
    symbol,
    name: z.string().trim().min(1).max(100),
    category: z.enum(categories),
    qty: amount.positive(),
    price: amount,
    fees: amount,
    external: z.boolean(),
    notes: z.string().max(4000),
  })
  .refine(
    (x) => ["Purchase", "Sale"].includes(x.kind) || x.qty === 1,
    "Cash flows use quantity one",
  );
export type Transaction = z.infer<typeof transaction>;
export const quoteSchema = z.object({
  currency: code,
  symbol,
  price: amount,
  at: z.iso.datetime(),
});
export type Quote = z.infer<typeof quoteSchema>;
export interface PriceProvider {
  quotes(symbols: string[], currency: string): Promise<Quote[]>;
}
export const snapshot = z.object({
  currency: code,
  date: z.iso.datetime(),
  value: z.number().nonnegative(),
  contributed: z.number(),
});
type Position = Pick<Transaction, "symbol" | "name" | "category"> & {
  units: number;
  basis: number;
  realised: number;
  dividends: number;
};
export function ledger(
  events: Transaction[],
  quotes: Quote[],
  currency: string,
) {
  const book = new Map<string, Position>();
  let cash = 0,
    contributed = 0,
    cashFees = 0;
  for (const t of events
    .filter((x) => x.currency === currency)
    .sort((a, b) => a.date.localeCompare(b.date))) {
    const { qty, price, fees, symbol, name, category } = t;
    const gross = price * qty;
    const h = book.get(symbol) ?? {
      symbol,
      name,
      category,
      units: 0,
      basis: 0,
      realised: 0,
      dividends: 0,
    };
    if (t.kind === "Deposit" || t.kind === "Withdrawal") {
      const n = price * (t.kind === "Deposit" ? 1 : -1);
      cash += n - fees;
      contributed += n;
      cashFees += fees;
    } else {
      check(category === h.category, "Keep the same category for " + symbol);
      if (t.kind === "Purchase") {
        h.units += qty;
        h.basis += gross + fees;
        if (t.external) contributed += gross + fees;
        else cash -= gross + fees;
      } else if (t.kind === "Sale") {
        check(
          h.units > 0 && qty <= h.units * (1 + 1e-14),
          "Sale exceeds units held on " + t.date,
        );
        const full = Math.abs(h.units - qty) < h.units * 1e-14;
        const released = full ? h.basis : h.basis * (qty / h.units);
        cash += gross - fees;
        h.realised += gross - fees - released;
        h.basis -= released;
        h.units = full ? 0 : h.units - qty;
      } else {
        h.dividends += price - fees;
        cash += price - fees;
      }
      book.set(symbol, h);
    }
    check(
      cash >= -1e-8,
      "Insufficient cash on " +
        t.date +
        ". Deposit first or fund the purchase externally.",
    );
    cash = Math.max(0, cash);
  }
  const positions = Array.from(book.values(), (h) => {
    const quote = quotes.find(
      (q) => q.currency === currency && q.symbol === h.symbol,
    );
    const value = h.units ? (quote ? h.units * quote.price : null) : 0;
    return {
      ...h,
      quote,
      value,
      gain: value === null ? null : value - h.basis,
    };
  });
  const total = (f: (h: (typeof positions)[number]) => number) =>
    positions.reduce((s, h) => s + f(h), 0);
  const basis = total((h) => h.basis),
    value = positions.some((h) => h.value === null)
      ? null
      : cash + total((h) => h.value!);
  return {
    positions,
    cash,
    contributed,
    basis,
    value,
    unrealised: value === null ? null : value - cash - basis,
    realised: total((h) => h.realised) - cashFees,
    dividends: total((h) => h.dividends),
  };
}
export function validLedger(ts: Transaction[]) {
  try {
    for (const c of new Set(ts.map((t) => t.currency))) ledger(ts, [], c);
    return new Set(ts.map((x) => x.id)).size === ts.length;
  } catch {
    return false;
  }
}
