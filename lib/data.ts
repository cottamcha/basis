import { appearanceDefaults, presets } from "./appearance";
import { openDB } from "idb";
import { z } from "zod";
import { currencies } from "./config";
import { tools, byId } from "./tools";
import { pnl } from "./math";
export const currency = z.string().refine((x) => currencies.includes(x));
const toolId = z.string().refine((x) => tools.some((t) => t.id === x)),
  text = z.string().max(10000),
  number = z.number().min(0).max(1e15),
  positive = number.positive();
export const zones = ["UTC", ...Intl.supportedValuesOf("timeZone")];
export const prefsSchema = z.object({
  theme: z.enum(["dark", "light", "system"]),
  preset: z
    .string()
    .refine((s) => s === "Custom" || presets.some((x) => x === s))
    .catch("Arctic"),
  custom: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .catch(appearanceDefaults.custom),
  reduceGlass: z.boolean().catch(false),
  reduceMotion: z.boolean().catch(false),
  density: z.enum(["comfortable", "compact"]).catch("comfortable"),
  glass: z.number().min(0).max(100).catch(appearanceDefaults.glass),
  illumination: z
    .number()
    .min(0)
    .max(100)
    .catch(appearanceDefaults.illumination),
  currency,
  locale: z.enum(["en-US", "en-GB", "de-DE", "fr-FR", "en-IN"]),
  balance: positive.max(1e12).nullable(),
  risk: z.number().min(0).max(100),
  zone: z.string().refine((x) => zones.includes(x)),
  small: z.boolean(),
  fav: z.array(toolId),
  recent: z.array(toolId),
});
export type Prefs = z.infer<typeof prefsSchema>;
export const base: Prefs = {
  ...appearanceDefaults,
  theme: "dark",
  currency: "USD",
  locale: "en-US",
  balance: null,
  risk: 1,
  zone: "UTC",
  small: false,
  fav: [],
  recent: [],
};
export const tradeSchema = z
  .object({
    id: z.string().min(1).max(100),
    instrument: z.string().trim().min(1).max(100),
    side: z.union([z.literal(1), z.literal(-1)]),
    entry: positive,
    exit: number.nullable(),
    qty: positive,
    mult: positive,
    stop: number.nullable(),
    target: number.nullable(),
    fees: number,
    currency,
    quote: currency,
    fx: positive,
    date: z.iso.datetime({ local: true }),
    tags: text,
    notes: text,
    mood: text,
  })
  .refine(
    (t) => t.currency !== t.quote || t.fx === 1,
    "Use 1 for identical currencies",
  );
export type Trade = z.infer<typeof tradeSchema>;
export const net = (t: Trade) =>
  pnl(t.entry, t.exit ?? t.entry, t.qty, t.side, t.fees, t.mult, t.fx);
export const tradesSchema = z
  .array(tradeSchema)
  .refine((a) => new Set(a.map((t) => t.id)).size === a.length);
export const scenarioSchema = z
  .object({
    name: z.string().min(1).max(100),
    id: toolId,
    values: z.record(z.string(), z.number()),
    currency,
    quote: currency,
  })
  .refine((s) => {
    try {
      byId(s.id).calculate(s.values);
      return (
        s.values.fx === undefined || s.currency !== s.quote || s.values.fx === 1
      );
    } catch {
      return false;
    }
  });
export type Scenario = z.infer<typeof scenarioSchema>;
export const extras = [
  "Market sessions",
  "Personal notes",
  "Journal summary",
  "Favourite tools",
  "Countdown",
  "Watchlist",
];
const widget = z.object({
  id: z.string(),
  kind: z.string().refine((x) => extras.includes(x) || !!byId(x)),
  wide: z.boolean(),
  closed: z.boolean(),
  text: text.optional(),
  values: z.record(z.string(), z.number().nullable()).optional(),
  watch: z.array(z.object({ name: text, price: number, currency })).optional(),
});
export type Widget = z.infer<typeof widget>;
const space = z.object({
  name: z.string().trim().min(1).max(80),
  widgets: z
    .array(widget)
    .refine((ws) => new Set(ws.map((w) => w.id)).size === ws.length),
});
export const recordsSchema = z
  .object({
    version: z.literal(2),
    trades: tradesSchema,
    scenarios: z.array(scenarioSchema),
    spaces: z.array(space).min(1),
    active: z.number().int().min(0),
  })
  .refine((d) => d.active < d.spaces.length);
export type Data = z.infer<typeof recordsSchema>;
export function starter(): Widget[] {
  return [
    "size",
    "percentage",
    "Market sessions",
    "Personal notes",
    "Watchlist",
  ].map((kind, i) => ({ id: String(i), kind, wide: i === 2, closed: false }));
}
export const empty: Data = {
  version: 2,
  trades: [],
  scenarios: [],
  spaces: [{ name: "My workspace", widgets: starter() }],
  active: 0,
};
export function migrate(raw: unknown) {
  if (raw === undefined) return empty;
  const old = z
    .object({ version: z.literal(1), trades: tradesSchema })
    .safeParse(raw);
  return old.success
    ? { ...empty, trades: old.data.trades }
    : recordsSchema.parse(raw);
}
const db = () =>
  openDB("basis-local", 2, {
    upgrade(database) {
      if (!database.objectStoreNames.contains("records"))
        database.createObjectStore("records");
    },
  });
export async function loadData() {
  const database = await db();
  try {
    return migrate(await database.get("records", "data"));
  } finally {
    database.close();
  }
}
export async function saveData(d: Data) {
  const database = await db();
  try {
    await database.put("records", d, "data");
  } finally {
    database.close();
  }
}
export function summary(trades: Trade[]) {
  const closed = trades
    .filter((t) => t.exit !== null)
    .sort((a, b) => a.date.localeCompare(b.date));
  const results = closed.map(net),
    wins = results.filter((x) => x > 0),
    losses = results.filter((x) => x < 0),
    sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
  let high = 0,
    total = 0,
    dd = 0;
  const curve = [
    0,
    ...results.map((n) => {
      total += n;
      high = Math.max(high, total);
      dd = Math.max(dd, high - total);
      return total;
    }),
  ];
  return {
    closed,
    curve,
    total,
    dd,
    rate: (100 * wins.length) / (results.length || 1),
    win: wins.length ? sum(wins) / wins.length : null,
    loss: losses.length ? sum(losses) / losses.length : null,
    factor: losses.length ? sum(wins) / -sum(losses) : null,
    best: results.length ? Math.max(...results) : null,
    worst: results.length ? Math.min(...results) : null,
  };
}
