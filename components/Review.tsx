import { useState } from "react";
import { type Trade, net } from "@/lib/data";
import { review, journalInsights } from "@/lib/insights";
import { mapTrade, readCsv, fields, parseCsv } from "@/lib/csv";
import { update, notify } from "@/lib/state";
import { fmt } from "@/lib/config";
import { Modal, Upload, Select } from "./ui";
import { Observations } from "./Insights";
export function Performance({ trades, c }: { trades: Trade[]; c: string }) {
  const [mode, group] = useState("Instrument"),
    s = review(trades);
  const groups = new Map<string, Trade[]>();
  for (const t of s.closed) {
    const key =
      mode === "Weekday"
        ? new Date(t.date).toLocaleDateString("en-GB", { weekday: "long" })
        : mode === "Hour"
          ? t.date.slice(11, 13) + ":00"
          : mode === "Emotion"
            ? t.mood || "Untagged"
            : t.instrument;
    const group = groups.get(key);
    if (group) group.push(t);
    else groups.set(key, [t]);
  }
  return (
    <div className="stack">
      <div className="two">
        <section className="panel">
          <h2>Trade distribution</h2>
          <div className="distribution">
            {[s.win, s.flat, s.loss].map((x, i) => (
              <i
                key={i}
                style={{
                  flex: x,
                  background: ["var(--green)", "var(--muted)", "var(--red)"][i],
                }}
              />
            ))}
          </div>
          <p>
            Wins {s.win} · Flat {s.flat} · Losses {s.loss}
          </p>
          <p>
            Longest runs · Winning {s.maxUp} / Losing {s.maxDown}
          </p>
          <p>Fees · {fmt(s.fees, "$", c)}</p>
          <p>
            Mean R · {s.r === null ? "—" : s.r.toFixed(3)} ({s.sized} valid
            stops)
          </p>
          <p>
            Mean holding time ·{" "}
            {s.minutes === null ? "—" : s.minutes.toFixed(1) + " min"} (
            {s.timed} timed)
          </p>
          <p>
            Rules followed · {s.followed} of {s.checked} assessed
          </p>
          <small>
            R uses signed net profit divided by initial cash risk including
            fees. Only closed positions contribute. No open prices are assumed.
          </small>
        </section>
        <section className="panel">
          <h2>Performance by close</h2>
          <Select
            label="Group performance"
            items={["Instrument", "Weekday", "Hour", "Emotion"]}
            value={mode}
            onChange={group}
          />
          {Array.from(groups, ([k, a]) => (
            <div className="between wrap" key={k}>
              <strong>
                {k} · n = {a.length}
              </strong>
              <small>
                {" "}
                {fmt(
                  (100 * a.filter((t) => net(t) > 0).length) / a.length,
                  "%",
                )}{" "}
                wins
              </small>
              {fmt(
                a.reduce((n, t) => n + net(t), 0),
                "$",
                c,
              )}
            </div>
          ))}
        </section>
      </div>
      <h2>BASIS Insights</h2>
      {s.closed.length < 5 ? (
        <small>Five matching closed trades unlock observations.</small>
      ) : (
        <Observations items={journalInsights(trades)} />
      )}
    </div>
  );
}
function signature(t: Trade) {
  return [
    t.instrument,
    t.date,
    t.side,
    t.entry,
    t.exit,
    t.qty,
    t.mult,
    t.currency,
    t.quote,
    t.fx,
    t.fees,
  ].join("|");
}
export function ImportTrades({
  trades,
  select,
}: {
  trades: Trade[];
  select: (s: string) => void;
}) {
  const [file, set] = useState<ReturnType<typeof readCsv>>(),
    [mapping, map] = useState<Record<string, string>>({});
  function unique(rows: Trade[]) {
    const known = new Set(trades.map(signature)),
      ids = new Set(trades.map((t) => t.id));
    return rows.filter((t) => {
      const key = signature(t);
      if (ids.has(t.id) || known.has(key)) return false;
      known.add(key);
      ids.add(t.id);
      return true;
    });
  }
  function commit(rows: Trade[]) {
    const fresh = unique(rows);
    if (!fresh.length)
      return alert("No new trades. All records match existing IDs or fills.");
    if (
      confirm(
        "Append " +
          fresh.length +
          " trades? Skip " +
          (rows.length - fresh.length) +
          " possible duplicates. Preview\n" +
          fresh
            .slice(0, 4)
            .map(
              (t) =>
                t.instrument +
                " · " +
                t.date +
                " · " +
                t.qty +
                " @ " +
                t.entry +
                " " +
                t.quote,
            )
            .join("\n"),
      )
    ) {
      update({ trades: [...trades, ...fresh] });
      select(fresh[0].currency);
      notify("Trades imported");
      set(undefined);
    }
  }
  const invalid: string[] = [],
    valid: Trade[] = [];
  file?.rows.forEach((r, i) => {
    const v: Record<string, string> = {};
    for (const k of fields)
      if (mapping[k]) v[k] = r[file.header.indexOf(mapping[k])];
    v.quote ||= v.currency;
    v.fx ||= v.quote === v.currency ? "1" : "";
    v.mult ||= "1";
    v.fees ||= "0";
    v.id ||= "generated-row-" + i;
    if (/^(buy|long)$/i.test(v.side)) v.side = "1";
    if (/^(sell|short)$/i.test(v.side)) v.side = "-1";
    try {
      if (r.length !== file.header.length) throw Error("column count");
      valid.push(mapTrade(v));
    } catch (e) {
      invalid.push(
        "Row " + (i + 2) + " · " + (e as Error).message.slice(0, 230),
      );
    }
  });
  return (
    <>
      <Upload
        label="Import CSV"
        onFile={(s) => {
          const parsed = readCsv(s);
          if (fields.join(",") === parsed.header.join(",")) {
            try {
              return commit(parseCsv(s));
            } catch {
              /* Let the user correct mappings. */
            }
          }
          set(parsed);
          map(
            Object.fromEntries(
              fields.map((k) => [
                k,
                parsed.header.find(
                  (h) => h.toLowerCase() === k.toLowerCase(),
                ) ?? "",
              ]),
            ),
          );
        }}
      />
      {file && (
        <Modal title="Map CSV columns" close={() => set(undefined)}>
          <p>
            Use ISO dates with local time and Long / Short or 1 / −1. Blank exit
            means open. Map instrument, side, date, entry, qty and currency.
            Unmapped fees default to zero, multiplier to one and quote to
            account currency.
          </p>
          <div className="fields">
            {fields.map((k) => (
              <label key={k}>
                {k}
                <select
                  aria-label={"Map " + k}
                  value={mapping[k]}
                  onChange={(e) => map({ ...mapping, [k]: e.target.value })}
                >
                  <option value="">Unmapped</option>
                  {file.header.map((h) => (
                    <option key={h}>{h}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <strong>
            {valid.length} valid · {invalid.length} invalid ·{" "}
            {valid.length - unique(valid).length} potential duplicates
          </strong>
          {valid.slice(0, 4).map((t, i) => (
            <p key={i}>
              {t.instrument} · {t.date} · {t.qty} @ {t.entry} {t.quote}
            </p>
          ))}
          {invalid.slice(0, 5).map((x) => (
            <small className="negative" key={x}>
              {x}
            </small>
          ))}
          <button
            disabled={!!invalid.length || !valid.length}
            onClick={() =>
              commit(
                valid.map((t) =>
                  t.id.startsWith("generated-row-")
                    ? { ...t, id: crypto.randomUUID() }
                    : t,
                ),
              )
            }
          >
            Review import
          </button>
        </Modal>
      )}
    </>
  );
}
