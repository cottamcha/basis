"use client";
import { Amount } from "./Amount";
import Image from "next/image";
import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { fmt } from "@/lib/config";
import {
  type Trade,
  tradeSchema,
  tradesSchema,
  summary,
  net,
} from "@/lib/data";
import { Performance, ImportTrades } from "./Review";
import { csv } from "@/lib/csv";
import { download, useStore, update, notify } from "@/lib/state";
import { Currency, Select, Modal, Upload } from "./ui";
import Chart from "./Chart";
const localNow = () => {
  const now = new Date();
  return new Date(+now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
function blank(c: string): Trade {
  return {
    id: crypto.randomUUID(),
    instrument: "",
    entry: 100,
    exit: null,
    qty: 1,
    mult: 1,
    side: 1,
    fees: 0,
    quote: c,
    currency: c,
    fx: 1,
    stop: null,
    target: null,
    date: localNow(),
    tags: "",
    notes: "",
    mood: "",
  };
}
function TradeEditor({
  trade,
  close,
  save,
}: {
  trade: Trade;
  close: () => void;
  save: (t: Trade) => void;
}) {
  const [v, set] = useState(trade),
    [error, fail] = useState("");
  const [reading, wait] = useState(false);
  const patch = (p: Partial<Trade>) => set({ ...v, ...p });
  return (
    <Modal title="Trade record" close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const result = tradeSchema.safeParse(v);
          if (result.success) save(result.data);
          else
            fail(
              "Check " +
                result.error.issues[0].path.join(".") +
                " · " +
                result.error.issues[0].message,
            );
        }}
      >
        <div className="fields tradeFields">
          <label>
            Instrument
            <input
              required
              maxLength={100}
              value={v.instrument}
              onChange={(e) => patch({ instrument: e.target.value })}
            />
          </label>
          <label>
            Direction
            <Select
              items={["Long", "Short"]}
              label="Direction"
              value={v.side === 1 ? "Long" : "Short"}
              onChange={(s) => patch({ side: s === "Long" ? 1 : -1 })}
            />
          </label>
          <label className="tradeStatus">
            Status
            <Select
              items={["Open", "Closed"]}
              label="Status"
              value={v.exit === null ? "Open" : "Closed"}
              onChange={(s) =>
                patch(
                  s === "Closed"
                    ? { exit: v.entry, opened: v.date, date: localNow() }
                    : {
                        exit: null,
                        date: v.opened ?? v.date,
                        opened: undefined,
                      },
                )
              }
            />
          </label>
          {v.exit !== null && (
            <label className="tradeDate">
              Opened · optional
              <input
                type="datetime-local"
                value={v.opened ?? ""}
                onChange={(e) => patch({ opened: e.target.value || undefined })}
              />
            </label>
          )}
          <label className="tradeDate">
            {v.exit === null ? "Opened" : "Closed"} · local time
            <input
              required
              type="datetime-local"
              value={v.date}
              onChange={(e) => patch({ date: e.target.value })}
            />
          </label>
          <label>
            Account currency
            <Currency
              value={v.currency}
              onChange={(currency) =>
                patch({ currency, fx: currency === v.quote ? 1 : NaN })
              }
            />
          </label>
          <label>
            Quote currency
            <Currency
              label="Quote currency"
              value={v.quote}
              onChange={(quote) =>
                patch({ quote, fx: quote === v.currency ? 1 : NaN })
              }
            />
          </label>
          {(
            [
              ["entry", "Entry · " + v.quote],
              ["exit", "Exit · " + v.quote],
              ["qty", "Quantity"],
              ["mult", "Contract multiplier"],
              ["fees", "Fees · " + v.currency],
              ["fx", v.currency + " per " + v.quote],
              ["stop", "Stop loss"],
              ["target", "Target"],
            ] as const
          ).map(([k, label]) =>
            (k === "exit" && v.exit === null) ||
            (k === "fx" && v.quote === v.currency) ? null : (
              <label key={k}>
                {label}
                <input
                  type="number"
                  step="any"
                  min={0}
                  required={k !== "stop" && k !== "target"}
                  value={Number.isFinite(v[k]) ? (v[k] ?? "") : ""}
                  onChange={(e) =>
                    patch({
                      [k]:
                        !e.target.value && (k === "stop" || k === "target")
                          ? null
                          : e.target.valueAsNumber,
                    })
                  }
                />
              </label>
            ),
          )}
          <label>
            Strategy tags
            <input
              placeholder="Comma separated"
              maxLength={10000}
              value={v.tags}
              onChange={(e) => patch({ tags: e.target.value })}
            />
          </label>
          <label>
            Emotional state
            <input
              maxLength={10000}
              value={v.mood}
              onChange={(e) => patch({ mood: e.target.value })}
            />
          </label>
        </div>
        <label>
          Notes
          <textarea
            maxLength={10000}
            value={v.notes}
            onChange={(e) => patch({ notes: e.target.value })}
          />
        </label>
        <label>
          Trading rules
          <Select
            label="Rule adherence"
            items={["Unassessed", "Followed", "Breach"]}
            value={v.discipline || "Unassessed"}
            onChange={(discipline) => patch({ discipline })}
          />
        </label>
        <label>
          Private screenshot · PNG, JPEG or WebP up to 350 KB
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={reading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (
                file.size > 350000 ||
                !["image/png", "image/jpeg", "image/webp"].includes(file.type)
              )
                return fail("Select a PNG, JPEG or WebP up to 350 KB.");
              const reader = new FileReader();
              wait(true);
              reader.onloadend = () => {
                wait(false);
                if (typeof reader.result === "string") {
                  const screenshot = reader.result;
                  set((prev) => ({ ...prev, screenshot }));
                  fail("");
                } else fail("Unable to read file.");
              };
              reader.readAsDataURL(file);
            }}
          />
        </label>
        {v.screenshot && (
          <button
            type="button"
            onClick={() => patch({ screenshot: undefined })}
          >
            Remove screenshot
          </button>
        )}
        <small>
          JSON backups include images. CSV exports omit them. Keep backups
          private.
        </small>
        <label>
          Review
          <textarea
            maxLength={10000}
            value={v.review ?? ""}
            onChange={(e) => patch({ review: e.target.value })}
          />
        </label>
        {error && (
          <p className="negative" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={reading}>
          Save trade
        </button>
      </form>
    </Modal>
  );
}
function Analytics({ items, c }: { items: Trade[]; c: string }) {
  const locale = useStore((s) => s.prefs.locale),
    money = (n: number | null) => (n === null ? "—" : fmt(n, "$", c, locale));
  const a = summary(items),
    [startEquity, equity] = useState(""),
    [month, set] = useState(localNow().slice(0, 7));
  if (!a.closed.length)
    return (
      <div className="panel">
        <h2>No realised results</h2>
        <p>
          Closed trades in {c} matching your filters will appear here. Other
          account currencies are kept separate.
        </p>
      </div>
    );
  const byTag = new Map<string, number>(),
    byDay = new Map<number, number>();
  for (const t of a.closed) {
    for (const tag of new Set(
      t.tags
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
        .concat(t.tags.replaceAll(",", "").trim() ? [] : ["Untagged"]),
    ))
      byTag.set(tag, (byTag.get(tag) || 0) + net(t));
    if (t.date.startsWith(month)) {
      const day = +t.date.slice(8, 10);
      byDay.set(day, (byDay.get(day) || 0) + net(t));
    }
  }
  const start = new Date(month + "-01T12:00"),
    days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  function move(n: number) {
    start.setMonth(start.getMonth() + n);
    set(
      String(start.getFullYear()).padStart(4, "0") +
        "-" +
        String(start.getMonth() + 1).padStart(2, "0"),
    );
  }
  return (
    <div className="stack">
      <div className="resultGrid metrics">
        {Object.entries({
          "Net realised P&L": money(a.total),
          "Win rate": fmt(a.rate, "%"),
          "Average win": money(a.win),
          "Average loss": money(a.loss),
          "Profit factor": a.factor === null ? "—" : fmt(a.factor),
          "Max cash drawdown": money(a.closed.length > 1 ? a.dd : null),
          "Best trade": money(a.best),
          "Worst trade": money(a.worst),
        }).map(([k, v]) => (
          <div className="result" key={k}>
            <small>{k}</small>
            <strong>
              <Amount>{v}</Amount>
            </strong>
          </div>
        ))}
      </div>
      <div className="two">
        <section className="panel">
          <h2>Cumulative realised P&L · {c}</h2>
          <Chart
            lines={[a.curve]}
            currency={c}
            x="Trade"
            labels={["Net result"]}
          />
          <label>
            Opening equity · optional
            <input
              type="number"
              min={0}
              value={startEquity}
              onChange={(e) => equity(e.target.value)}
            />
          </label>
          {startEquity &&
            +startEquity >= 0 &&
            Number.isFinite(+startEquity) && (
              <Chart
                lines={[a.curve.map((n) => n + Number(startEquity))]}
                currency={c}
                x="Trade"
                labels={["Realised equity"]}
              />
            )}
          <h3>By strategy</h3>
          {Array.from(byTag, ([k, v]) => (
            <div key={k} className="between">
              <span>{k}</span>
              <span className="mono">{money(v)}</span>
            </div>
          ))}
          <small>
            Each tag receives the full result. Cash drawdown measures declines
            from the running realised peak, starting at zero. A dash means
            insufficient data or no loss denominator.
          </small>
        </section>
        <div className="panel">
          <div className="between">
            <button aria-label="Previous month" onClick={() => move(-1)}>
              <ChevronLeft />
            </button>
            <h2>{month}</h2>
            <button aria-label="Next month" onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="calendar">
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
              <small key={d}>{d}</small>
            ))}
            {Array.from({ length: days }, (_, i) => {
              const n = byDay.get(i + 1);
              return (
                <div
                  key={i}
                  style={{
                    gridColumn: i ? undefined : ((start.getDay() + 6) % 7) + 1,
                  }}
                >
                  {i + 1}
                  {n !== undefined && (
                    <span className={n < 0 ? "negative" : "positive"}>
                      {fmt(n, "", c, locale)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <small>Daily net · {c} · Based on recorded close time</small>
        </div>
      </div>
      <Performance trades={a.closed} c={c} />
    </div>
  );
}
export default function Journal() {
  const {
    prefs: p,
    data: { trades, rules },
    ready,
  } = useStore();
  const [c, choose] = useState(""),
    currency = c || p.currency,
    [draft, edit] = useState<Trade>(),
    [search, query] = useState(""),
    [status, filter] = useState("All"),
    [from, begin] = useState(""),
    [to, end] = useState(""),
    [inspect, show] = useState<Trade>(),
    [sort, order] = useState("Newest");
  useEffect(() => {
    if (!ready) return;
    function open() {
      const d = useStore.getState().transfer;
      if (d?.id === "journal") {
        const v = d.values;
        edit({
          ...blank(d.currency),
          quote: d.quote ?? d.currency,
          side: v.side === -1 ? -1 : 1,
          qty: v.qty,
          mult: v.mult,
          entry: v.entry,
          exit: v.exit ?? null,
          fees: v.fees,
          stop: v.stop ?? null,
          target: v.target ?? null,
          fx: v.fx ?? 1,
        });
        useStore.setState({ transfer: undefined });
      } else if (location.hash === "#new") {
        edit(blank(currency));
        history.replaceState(null, "", location.pathname);
      }
    }
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [ready, currency]);
  const items = trades
    .filter(
      (t) =>
        t.currency === currency &&
        (!from || t.date.slice(0, 10) >= from) &&
        (!to || t.date.slice(0, 10) <= to) &&
        (status === "All" || (status === "Open") === (t.exit === null)) &&
        [t.instrument, t.notes, t.tags, t.mood, t.side === 1 ? "long" : "short"]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "P&L"
        ? a.exit === null
          ? Number(b.exit !== null)
          : b.exit === null
            ? -1
            : net(b) - net(a)
        : (sort === "Oldest" ? 1 : -1) * b.date.localeCompare(a.date),
    );
  function demonstrate() {
    if (
      !confirm("Add three fictional examples marked DEMO in " + currency + "?")
    )
      return;
    const rows = [105, 97, 108].map((exit, i) => ({
      ...blank(currency),
      instrument: "DEMO " + (i + 1),
      tags: "Example",
      qty: 10,
      exit,
      fees: 1,
      date: localNow().slice(0, 8) + ["03", "08", "12"][i] + "T12:00",
      notes: "Fictional example for exploring the journal.",
    }));
    update({ trades: [...trades, ...rows] });
    query("");
    filter("All");
  }
  const replace = (rows: Trade[]) => {
    if (
      confirm("Replace the entire journal with " + rows.length + " trades?")
    ) {
      update({ trades: rows });
      choose(rows[0]?.currency ?? p.currency);
      notify("Journal restored");
    }
  };
  return (
    <div className="stack journal">
      <p className="storageNote">
        Stored in this browser only. Clearing site data can erase all records.
        Back up regularly.
      </p>
      <div className="between wrap">
        <div className="row wrap">
          <button
            disabled={!ready}
            className="primary"
            onClick={() => edit(blank(currency))}
          >
            <Plus />
            New trade
          </button>
          <Currency value={currency} onChange={choose} />
        </div>
        <div className="row wrap">
          <button
            onClick={() =>
              download(JSON.stringify(trades, null, 2), "journal.json")
            }
          >
            Back up JSON
          </button>
          <Upload
            label="Restore JSON"
            onFile={(s) => replace(tradesSchema.parse(JSON.parse(s)))}
          />
          <button onClick={() => download(csv(trades), "trades.csv")}>
            Export CSV
          </button>
          {ready && <ImportTrades trades={trades} select={choose} />}
        </div>
      </div>
      <div className="row wrap filters">
        <input
          type="search"
          aria-label="Search trades"
          placeholder="Instrument, tag, direction or notes…"
          value={search}
          onChange={(e) => query(e.target.value)}
        />
        <Select
          label="Status filter"
          items={["All", "Open", "Closed"]}
          value={status}
          onChange={filter}
        />
        <Select
          label="Sort trades"
          items={["Newest", "Oldest", "P&L"]}
          value={sort}
          onChange={order}
        />
      </div>
      <details>
        <summary>Dates and personal rules</summary>
        <div className="fields">
          <label>
            From
            <input
              type="date"
              value={from}
              onChange={(e) => begin(e.target.value)}
            />
          </label>
          <label>
            Through
            <input
              type="date"
              value={to}
              onChange={(e) => end(e.target.value)}
            />
          </label>
        </div>
        <label>
          My trading rules
          <textarea
            maxLength={10000}
            value={rules}
            onChange={(e) => update({ rules: e.target.value })}
          />
        </label>
      </details>
      <section id="records" className="panel tradeLog">
        <h2>
          Trades · {currency} ({items.length})
        </h2>
        {!items.length ? (
          <>
            <p>
              No matching trades. Create a record or import a file in the CSV
              format with mapped columns.
            </p>
            {!trades.length && (
              <button onClick={demonstrate}>Add demonstration records</button>
            )}
          </>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Instrument",
                    "Date",
                    "Side",
                    "Entry",
                    "Exit",
                    "Qty",
                    "Net",
                    "Actions",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <button onClick={() => show(t)}>{t.instrument}</button>
                    </td>
                    <td>{t.date.replace("T", " ")}</td>
                    <td>{t.side === 1 ? "Long" : "Short"}</td>
                    <td>
                      {t.entry} {t.quote}
                    </td>
                    <td>{t.exit ?? "Open"}</td>
                    <td>{t.qty}</td>
                    <td>
                      {t.exit === null
                        ? "—"
                        : fmt(net(t), "$", currency, p.locale)}
                    </td>
                    <td>
                      <button
                        aria-label="Edit trade"
                        className="icon"
                        onClick={() => edit(t)}
                      >
                        <Pencil />
                      </button>
                      <button
                        aria-label="Delete trade"
                        className="icon"
                        onClick={() => {
                          if (confirm("Delete this trade?"))
                            update({
                              trades: trades.filter((x) => x.id !== t.id),
                            });
                        }}
                      >
                        <Trash2 />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {ready && trades.length > 0 && <Analytics items={items} c={currency} />}
      {inspect && (
        <Modal title={inspect.instrument} close={() => show(undefined)}>
          <strong className="heroValue">
            <Amount>
              {inspect.exit === null
                ? "Open · unmarked"
                : fmt(net(inspect), "$", inspect.currency)}
            </Amount>
          </strong>
          <p>
            {inspect.side === 1 ? "Long" : "Short"} · {inspect.qty} ×{" "}
            {inspect.mult} · {inspect.entry} → {inspect.exit ?? "Open"}{" "}
            {inspect.quote}
          </p>
          <p>
            Opened{" "}
            {inspect.opened ??
              (inspect.exit === null ? inspect.date : "Unknown")}{" "}
            · Closed {inspect.exit === null ? "—" : inspect.date}
          </p>
          <p>
            Stop {inspect.stop ?? "—"} · Target {inspect.target ?? "—"} · Fees{" "}
            {inspect.fees} {inspect.currency} · FX {inspect.fx}
          </p>
          <p>
            {inspect.tags} · {inspect.mood} · {inspect.discipline}
          </p>
          <p>{inspect.notes}</p>
          {inspect.screenshot && (
            <Image
              unoptimized
              src={inspect.screenshot}
              alt="Attached trade screenshot"
              width={720}
              height={480}
              style={{ width: "100%", height: "auto" }}
            />
          )}
          <h3>Review</h3>
          <p>{inspect.review || "No review yet"}</p>
          <button
            onClick={() => {
              edit(inspect);
              show(undefined);
            }}
          >
            Edit record
          </button>
          <button
            onClick={() => {
              edit({
                ...inspect,
                id: crypto.randomUUID(),
                exit: null,
                opened: undefined,
                date: localNow(),
                review: "",
                discipline: "",
                screenshot: undefined,
              });
              show(undefined);
            }}
          >
            Repeat as new trade
          </button>
        </Modal>
      )}
      {draft && (
        <TradeEditor
          trade={draft}
          close={() => edit(undefined)}
          save={async (t) => {
            const ok = await update({
              trades: [...trades.filter((x) => x.id !== t.id), t],
            });
            choose(t.currency);
            begin("");
            end("");
            query("");
            filter("All");
            edit(undefined);
            notify(
              ok ? "Trade saved" : "Only held in this tab. Export a backup.",
            );
          }}
        />
      )}
    </div>
  );
}
