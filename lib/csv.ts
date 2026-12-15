import { tradeSchema, tradesSchema, type Trade } from "./data";
const keys = Object.keys(tradeSchema.shape).filter(
  (k) => k !== "screenshot",
) as (keyof Trade)[];
const strings = [
  "instrument",
  "tags",
  "mood",
  "notes",
  "id",
  "currency",
  "quote",
  "date",
  "opened",
  "review",
  "discipline",
];
function cell(value: string | number | null) {
  let s = String(value ?? "");
  if (typeof value === "string" && /^(?:\s*[=+@'\-＝＋＠－]|[\t\r\n])/.test(s))
    s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export function csv(trades: Trade[]) {
  return [
    keys.join(","),
    ...trades.map((t) => keys.map((k) => cell(t[k] ?? null)).join(",")),
  ].join("\r\n");
}
export function readCsv(source: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    value = "",
    inside = false;
  const input = source.replace(/^\uFEFF/, "") + "\n";
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (c === '"') {
      if (inside && input[i + 1] === '"') {
        value += '"';
        i++;
      } else inside = !inside;
    } else if (!inside && (c === "," || c === "\n" || c === "\r")) {
      row.push(value);
      value = "";
      if (c !== ",") {
        if (row.length > 1 || row[0]) rows.push(row);
        row = [];
      }
    } else value += c;
  }
  const header = rows.shift();
  if (
    inside ||
    !header ||
    !rows.length ||
    new Set(header).size !== header.length
  )
    throw Error("Invalid CSV");
  return { header, rows };
}
export const fields = keys;
export function mapTrade(record: Record<string, string>) {
  const parts = Object.fromEntries(
    keys.map((k) => {
      const s = record[k] ?? "";
      if (!s && ["opened", "review", "discipline"].includes(k))
        return [k, undefined];
      return [
        k,
        strings.includes(k)
          ? s.replace(/^'/, "")
          : s === ""
            ? null
            : s.trim() === ""
              ? NaN
              : Number(s),
      ];
    }),
  );
  return tradeSchema.parse(parts);
}
export function parseCsv(source: string) {
  const { header, rows } = readCsv(source);
  if (
    keys.some(
      (k) =>
        !["opened", "review", "discipline"].includes(k) && !header.includes(k),
    )
  )
    throw Error("Invalid header");
  return tradesSchema.parse(
    rows.map((r) => {
      if (r.length !== header.length) throw Error("Missing columns");
      return mapTrade(Object.fromEntries(header.map((k, i) => [k, r[i]])));
    }),
  );
}
