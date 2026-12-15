import { transaction, quoteSchema, snapshot, validLedger } from "./ledger";
export const sections = [
  "Growth",
  "Quick calculator",
  "Sessions",
  "Favourites",
  "Frequent tools",
  "Recent calculations",
  "Saved scenarios",
  "Portfolio",
  "Journal",
  "Insights",
  "Clocks",
  "Notes",
] as const;
export const initialSections: (typeof sections)[number][] = [
  "Growth",
  "Quick calculator",
  "Sessions",
  "Favourites",
];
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
  wallpaper: z
    .enum([
      "Waves",
      "Aurora",
      "Mesh",
      "Gradient",
      "Contours",
      "Space",
      "Grid",
      "Solid",
    ])
    .catch("Waves"),
  blur: z.number().min(0).max(30).catch(0),
  moving: z.boolean().catch(false),
  backupAt: z.string().default(""),
  overviewNote: text.optional(),
  displayName: z.string().max(40).default(""),
  history: z.boolean().default(false),
  overview: z
    .array(z.enum(sections))
    .refine((x) => new Set(x).size === x.length)
    .default(initialSections),
  counts: z.record(toolId, z.number().int().nonnegative()).default({}),
  clocks: z.array(z.string().refine((x) => zones.includes(x))).default([]),
  centres: z.array(z.string()).default([]),
  searches: z.array(z.string().max(120)).max(5).default([]),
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
  backupAt: "",
  displayName: "",
  history: false,
  overview: initialSections,
  counts: {},
  clocks: [],
  centres: [],
  searches: [],
  wallpaper: "Waves",
  blur: 0,
  moving: false,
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
    screenshot: z
      .string()
      .max(500000)
      .regex(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/)
      .optional(),
    opened: z.iso.datetime({ local: true }).optional(),
    discipline: text.optional(),
    review: text.optional(),
  })
  .refine(
    (t) => t.currency !== t.quote || t.fx === 1,
    "Use 1 for identical currencies",
  )
  .refine(
    (t) =>
      !t.opened ||
      t.exit === null ||
      Date.parse(t.opened) <= Date.parse(t.date),
    "Opening must precede close",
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
    created: z.iso.datetime().optional(),
    profile: z.string().optional(),
    notes: text.optional(),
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
export const profileSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(70),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  icon: z.enum(["Wallet", "Trading", "Practice", "Investing", "Crypto"]),
  currency,
  starting: number,
  balance: number,
  risk: number.max(100),
  fees: number,
  leverage: positive.min(1),
  precision: z.number().int().min(0).max(10),
  limit: number.nullable(),
  notes: text,
});
export type Profile = z.infer<typeof profileSchema>;
export const recordsSchema = z
  .object({
    version: z.literal(3),
    profiles: z
      .array(profileSchema)
      .refine((a) => new Set(a.map((p) => p.id)).size === a.length)
      .default([]),
    activeProfile: z.string().default(""),
    history: z.array(scenarioSchema).max(100).default([]),
    transactions: z.array(transaction).refine(validLedger).default([]),
    quotes: z.array(quoteSchema).default([]),
    snapshots: z.array(snapshot).default([]),
    notes: text.default(""),
    rules: text.default(""),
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
  version: 3,
  profiles: [],
  activeProfile: "",
  history: [],
  transactions: [],
  quotes: [],
  snapshots: [],
  notes: "",
  rules: "",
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
    : recordsSchema.parse(
        raw && typeof raw === "object" && "version" in raw && raw.version === 2
          ? { ...raw, version: 3 }
          : raw,
      );
}
const connect = () =>
  openDB("basis-local", 3, {
    blocking() {
      connection?.close();
      connection = undefined;
    },
    terminated() {
      connection = undefined;
    },
    upgrade(database) {
      if (!database.objectStoreNames.contains("records"))
        database.createObjectStore("records");
    },
  });
let connection: Awaited<ReturnType<typeof connect>> | undefined;
async function db() {
  return connection ?? (connection = await connect());
}
let revision: number | undefined;
export interface Repository {
  load: () => Promise<Data>;
  save: (d: Data, restore?: boolean) => Promise<void>;
}
export const localRepository: Repository = { load: loadData, save: saveData };
export async function loadData() {
  const database = connection ?? (await db());
  {
    const tx = database.transaction("records");
    const raw = await tx.store.get("data");
    revision = (await tx.store.get("revision")) ?? 0;
    return migrate(raw);
  }
}
export async function saveData(d: Data, restore = false) {
  const database = connection ?? (await db());
  {
    const tx = database.transaction("records", "readwrite");
    const current = (await tx.store.get("revision")) ?? 0;
    if (!restore && revision !== undefined && current !== revision)
      throw Error(
        "Another tab saved changes. Export your work before reloading.",
      );
    await tx.store.put(d, "data");
    await tx.store.put(current + 1, "revision");
    await tx.done;
    revision = current + 1;
  }
}
export function summary(trades: Trade[]) {
  if (new Set(trades.map((t) => t.currency)).size > 1)
    throw Error("Select one account currency");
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
    best: results.length ? results.reduce((a, b) => Math.max(a, b)) : null,
    worst: results.length ? results.reduce((a, b) => Math.min(a, b)) : null,
  };
}
