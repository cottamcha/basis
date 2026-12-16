"use client";
import { Amount } from "./Amount";
import { useState } from "react";
import { Plus, ChartPie } from "lucide-react";
import { useStore, update, notify } from "@/lib/state";
import { fmt } from "@/lib/config";
import {
  ledger,
  transaction,
  quoteSchema,
  categories,
  kinds,
  type Transaction,
} from "@/lib/ledger";
import { concentration } from "@/lib/insights";
import { Currency, Modal, Select, Tabs } from "./ui";
import Chart from "./Chart";
import { Observations } from "./Insights";
function Allocation({ p, c }: { p: ReturnType<typeof ledger>; c: string }) {
  const [index, set] = useState(0),
    [focus, hover] = useState("");
  const groups = new Map<string, number>();
  for (const t of p.positions)
    if (t.value) {
      const k = index ? t.category : t.symbol;
      groups.set(k, (groups.get(k) ?? 0) + t.value);
    }
  if (p.cash) groups.set("Cash balance", p.cash);
  const entries = [...groups];
  const slices = Array.from(groups, ([name, value], i) => {
    const offset =
        (entries.slice(0, i).reduce((a, x) => a + x[1], 0) / p.value!) * 100,
      share = (value / p.value!) * 100;
    return {
      name,
      value,
      share,
      offset,
      color: "oklch(72% .13 calc(var(--h) + " + i * 137.5 + "))",
    };
  });
  const active = slices.find((x) => x.name === focus);
  return (
    <section className="panel">
      <div className="between wrap">
        <h2>
          <ChartPie />
          Allocation
        </h2>
        <Tabs items={["Assets", "Categories"]} index={index} onChange={set} />
      </div>
      <div className="two allocation">
        <svg viewBox="0 0 220 220" role="img" aria-label="Portfolio weights">
          {slices.map((s) => (
            <circle
              key={s.name}
              onPointerEnter={() => hover(s.name)}
              onClick={() => hover(s.name)}
              cx="110"
              cy="110"
              r="86"
              pathLength="100"
              fill="none"
              strokeWidth={s.name === focus ? 32 : 22}
              strokeDasharray={s.share + " 100"}
              strokeDashoffset={-s.offset}
              transform="rotate(-90 110 110)"
              stroke={s.color}
            />
          ))}
          <text
            x="110"
            y="104"
            fontSize="13"
            textAnchor="middle"
            fill="var(--muted)"
          >
            {active?.name.slice(0, 13) ?? "Total"}
          </text>
          <text
            x="110"
            y="132"
            textAnchor="middle"
            fill="var(--text)"
            fontSize="22"
          >
            {active ? active.share.toFixed(2) + "%" : "100%"}
          </text>
        </svg>
        <div className="stack">
          {slices.map((s) => (
            <button
              key={s.name}
              className="between wrap"
              onClick={() => hover(s.name === focus ? "" : s.name)}

              aria-pressed={focus === s.name}
            >
              <i
                style={{
                  background: s.color,
                  width: 10,
                  height: 10,
                  borderRadius: 10,
                }}
              />
              {s.name}
              <small>
                <Amount>{fmt(s.value, "$", c)}</Amount> · {s.share.toFixed(1)}%
              </small>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
export default function Portfolio() {
  const { data: d, prefs, ready, recorded, saving } = useStore(),
    [code, choose] = useState(""),
    c = code || prefs.currency;
  const [draft, edit] = useState<Transaction>(),
    [prices, mark] = useState<Record<string, string>>(),
    [current, setCurrent] = useState(""),
    [error, fail] = useState("");
  const p = ledger(d.transactions, d.quotes, c),
    events = d.transactions.filter((t) => t.currency === c),
    holdings = p.positions.filter((h) => h.units),
    snap = recorded.snapshots.filter((t) => t.currency === c);
  const maxGain = holdings.reduce(
    (m, x) => Math.max(m, Math.abs(x.gain ?? 0)),
    1e-12,
  );
  const money = (v: number | null) =>
    v === null ? "Awaiting price" : fmt(v, "$", c, prefs.locale);
  function add() {
    fail("");
    setCurrent("");
    edit({
      currency: c,
      id: crypto.randomUUID(),
      date: new Date().toLocaleDateString("sv-SE"),
      kind: "Purchase",
      symbol: "",
      name: "",
      category: "Stock",
      qty: 1,
      price: 0,
      fees: 0,
      external: true,
      notes: "",
    });
  }
  const cash = draft && ["Deposit", "Withdrawal"].includes(draft.kind),
    unit = draft && ["Purchase", "Sale"].includes(draft.kind);
  async function submit() {
    if (!draft) return;
    try {
      const match = p.positions.find(
        (h) => h.symbol === draft.symbol.trim().toUpperCase(),
      );
      const t = transaction.parse({
        ...draft,
        qty: unit ? draft.qty : 1,
        ...(cash
          ? { symbol: "CASH", name: "Cash" }
          : match
            ? { category: match.category, name: match.name }
            : {}),
      });
      const transactions = [...d.transactions, t];
      ledger(transactions, d.quotes, c);
      const quotes =
        current && unit
          ? [
              ...d.quotes.filter(
                (x) => x.currency !== c || x.symbol !== t.symbol,
              ),
              quoteSchema.parse({
                currency: c,
                symbol: t.symbol,
                price: +current,
                at: new Date().toISOString(),
              }),
            ]
          : d.quotes;
      const ok = await update({ transactions, quotes });
      edit(undefined);
      notify(
        ok ? "Transaction added" : "Only held in this tab. Export a backup.",
      );
    } catch (e) {
      fail((e as Error).message);
    }
  }
  return (
    <div className="stack portfolio" inert={!ready}>
      <div className="between wrap">
        <div className="row wrap">
          <button className="primary" onClick={add}>
            <Plus />
            Add transaction
          </button>
          <Currency value={c} onChange={choose} />
        </div>
        {!!holdings.length && (
          <button onClick={() => mark({})}>Update prices</button>
        )}
      </div>
      {!events.length ? (
        <section className="panel">
          <h2>Start a ledger in {c}</h2>
          <p>
            Record a deposit or an externally funded purchase. Add a manual mark
            to value each holding. A purchase price is never substituted for a
            current quote.
          </p>
        </section>
      ) : (
        <>
          <section className="panel">
            <small>Manual value · {c}</small>
            <strong className="heroValue">
              <Amount>{money(p.value)}</Amount>
            </strong>
            <div className="resultGrid metrics">
              {Object.entries({
                "Invested cost": p.basis,
                "Net contributions": p.contributed,
                Cash: p.cash,
                "Realised P&L": p.realised,
                "Unrealised P&L": p.unrealised,
                "Net dividends": p.dividends,
              }).map(([label, v]) => (
                <div key={label} className="result">
                  <small>{label}</small>
                  <strong>
                    <Amount>{money(v)}</Amount>
                  </strong>
                </div>
              ))}
            </div>
            <small>
              Moving average cost includes purchase fees. Sales release a
              proportional share of remaining cost. Cash fees reduce realised
              P&L. Dividends are shown separately. External funding is a
              contribution.
            </small>
            <button
              disabled={p.value === null || saving}
              onClick={async () => {
                const ok = await update({
                  snapshots: [
                    ...d.snapshots,
                    {
                      date: new Date().toISOString(),
                      currency: c,
                      value: p.value!,
                      contributed: p.contributed,
                    },
                  ],
                });
                notify(
                  ok
                    ? "Snapshot saved"
                    : "Snapshot only held in this tab. Export a backup.",
                );
              }}
            >
              Save snapshot
            </button>
          </section>
          {p.value !== null && p.value > 0 && <Allocation p={p} c={c} />}
          {!!holdings.length && (
            <section className="panel">
              <h2>Holdings</h2>
              {holdings.map((h) => (
                <div className="stack holding" key={h.symbol}>
                  <div className="between wrap">
                    <h3>
                      {h.symbol} · {h.name}
                    </h3>
                    <strong>
                      <Amount>{money(h.value)}</Amount>
                    </strong>
                  </div>
                  <small>
                    {h.category} · {fmt(h.units)} units · Basis {money(h.basis)}{" "}
                    ·{" "}
                    {h.quote
                      ? money(h.quote.price) +
                        " on " +
                        new Date(h.quote.at).toLocaleString()
                      : "Price required"}
                  </small>
                  <div className="compareBar">
                    <i
                      style={{
                        background:
                          (h.gain ?? 0) < 0 ? "var(--red)" : "var(--green)",
                        width: (100 * Math.abs(h.gain ?? 0)) / maxGain + "%",
                      }}
                    />
                    Open gain <Amount>{money(h.gain)}</Amount>{" "}
                    {h.basis && h.gain !== null ? (
                      <>
                        {" "}
                        · <Amount>{fmt((100 * h.gain) / h.basis, "%")}</Amount>
                      </>
                    ) : (
                      ""
                    )}
                  </div>
                </div>
              ))}
            </section>
          )}
          {concentration(p).length > 0 && (
            <Observations items={concentration(p)} />
          )}
          {!!snap.length && (
            <section className="panel">
              <h2>Portfolio snapshots</h2>
              {snap.length > 1 ? (
                <Chart
                  x="Snapshot index"
                  currency={c}
                  labels={["Value", "Net contributed"]}
                  lines={[
                    snap.map((x) => x.value),
                    snap.map((x) => x.contributed),
                  ]}
                />
              ) : (
                <small>
                  Save a second snapshot to compare value with contributions.
                </small>
              )}
              {snap.map((s, i) => (
                <div key={i} className="between wrap">
                  <small>
                    {i} · {new Date(s.date).toLocaleString()}
                  </small>
                  {money(s.value)}
                  <button
                    onClick={() => {
                      if (confirm("Remove this snapshot?"))
                        update({
                          snapshots: d.snapshots.filter((x) => x !== s),
                        });
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </section>
          )}
          <section className="panel">
            <h2>Activity</h2>
            {events
              .slice()
              .reverse()
              .map((t) => (
                <div key={t.id} className="between wrap">
                  <div>
                    <strong>
                      {t.kind} · {t.symbol}
                    </strong>
                    <p>
                      {t.date} · {t.qty} × {money(t.price)} · Fees{" "}
                      {money(t.fees)}{" "}
                      {t.kind === "Purchase" &&
                        (t.external ? "· External" : "· Cash")}
                    </p>
                    <small>{t.notes}</small>
                  </div>
                  <button
                    onClick={() => {
                      if (
                        !confirm(
                          "Delete transaction? Recorded snapshots will stay unchanged.",
                        )
                      )
                        return;
                      const transactions = d.transactions.filter(
                        (x) => x !== t,
                      );
                      try {
                        ledger(transactions, d.quotes, c);
                        update({ transactions });
                      } catch (e) {
                        alert((e as Error).message);
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
          </section>
        </>
      )}
      {draft && (
        <Modal title={"Transaction · " + c} close={() => edit(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="fields">
              <label>
                Transaction type
                <Select
                  items={kinds}
                  label="Transaction type"
                  value={draft.kind}
                  onChange={(kind) =>
                    edit({ ...draft, kind: transaction.shape.kind.parse(kind) })
                  }
                />
              </label>
              <label>
                Transaction date
                <input
                  type="date"
                  required
                  max={new Date().toLocaleDateString("sv-SE")}
                  value={draft.date}
                  onChange={(e) => edit({ ...draft, date: e.target.value })}
                />
              </label>
              {!cash && (
                <>
                  <label>
                    Symbol
                    <input
                      list="holdings"
                      required
                      maxLength={24}
                      value={draft.symbol}
                      onChange={(e) => {
                        const symbol = e.target.value.toUpperCase(),
                          m = p.positions.find((x) => x.symbol === symbol);
                        edit({
                          ...draft,
                          symbol,
                          name: m?.name ?? draft.name,
                          category: m?.category ?? draft.category,
                        });
                      }}
                    />
                    <datalist id="holdings">
                      {p.positions.map((h) => (
                        <option key={h.symbol}>{h.symbol}</option>
                      ))}
                    </datalist>
                  </label>
                  <label>
                    Asset name
                    <input
                      required
                      maxLength={100}
                      value={draft.name}
                      onChange={(e) => edit({ ...draft, name: e.target.value })}
                    />
                  </label>
                  <label>
                    Category
                    <Select
                      label="Asset category"
                      items={categories}
                      value={draft.category}
                      onChange={(s) =>
                        edit({
                          ...draft,
                          category: transaction.shape.category.parse(s),
                        })
                      }
                    />
                  </label>
                </>
              )}
              {(["qty", "price", "fees"] as const).map((k) =>
                k === "qty" && !unit ? null : (
                  <label key={k}>
                    {k === "qty"
                      ? "Quantity"
                      : k === "fees"
                        ? "Transaction fees"
                        : unit
                          ? "Unit price"
                          : "Gross amount"}
                    <input
                      type="number"
                      step="any"
                      required
                      min={0}
                      max={1e15}
                      value={Number.isFinite(draft[k]) ? draft[k] : ""}
                      onChange={(e) =>
                        edit({ ...draft, [k]: e.target.valueAsNumber })
                      }
                    />
                  </label>
                ),
              )}
              {unit && (
                <label>
                  Current manual price
                  <input
                    type="number"
                    min={0}
                    max={1e15}
                    step="any"
                    value={current}
                    placeholder="Keep existing mark"
                    onChange={(e) => setCurrent(e.target.value)}
                  />
                </label>
              )}
            </div>
            {draft.kind === "Purchase" && (
              <label className="inline">
                <input
                  type="checkbox"
                  checked={draft.external}
                  onChange={() => edit({ ...draft, external: !draft.external })}
                />
                Fund externally instead of using cash
              </label>
            )}
            <label>
              Notes
              <textarea
                value={draft.notes}
                maxLength={4000}
                onChange={(e) => edit({ ...draft, notes: e.target.value })}
              />
            </label>
            {error && (
              <p role="alert" className="negative">
                {error}
              </p>
            )}
            <button className="primary">Record transaction</button>
          </form>
        </Modal>
      )}
      {prices && (
        <Modal title="Manual prices" close={() => mark(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const quotes = d.quotes.slice();
              for (const h of holdings) {
                const x = prices[h.symbol];
                if (!x || typeof x !== "string") continue;
                const quote = quoteSchema.parse({
                  symbol: h.symbol,
                  currency: c,
                  price: +x,
                  at: new Date().toISOString(),
                });
                if (h.quote) quotes.splice(quotes.indexOf(h.quote), 1);
                quotes.push(quote);
              }
              update({ quotes });
              mark(undefined);
              notify("Manual prices updated");
            }}
          >
            <p>Only changed prices receive a new timestamp.</p>
            {holdings.map((h) => (
              <label key={h.symbol}>
                {h.symbol} · {c}
                <input
                  type="number"
                  step="any"
                  min={0}
                  max={1e15}
                  placeholder={String(h.quote?.price ?? "No price")}
                  onChange={(e) =>
                    mark({ ...prices, [h.symbol]: e.target.value })
                  }
                />
              </label>
            ))}
            <button className="primary">Save prices</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
