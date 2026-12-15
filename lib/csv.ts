import { tradeSchema, tradesSchema, type Trade } from "./data";
const keys = Object.keys(tradeSchema.shape) as (keyof Trade)[];
const strings = [
  "instrument",
  "tags",
  "mood",
  "notes",
  "id",
  "currency",
  "quote",
  "date",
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
    ...trades.map((t) => keys.map((k) => cell(t[k])).join(",")),
  ].join("\r\n");
}
export function parseCsv(source: string) {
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
    keys.some((k) => !header.includes(k)) ||
    header.length !== keys.length
  )
    throw Error("Invalid header");
  return tradesSchema.parse(
    rows.map((r) => {
      if (r.length !== keys.length) throw Error("Missing columns");
      return Object.fromEntries(
        keys.map((k) => {
          const s = r[header.indexOf(k)];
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
    }),
  );
}
