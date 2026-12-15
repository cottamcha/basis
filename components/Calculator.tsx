"use client";
import { useEffect, useState } from "react";
import {
  Copy,
  Share2,
  RotateCcw,
  Download,
  Bookmark,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { byId, usesFx, evaluate, type Tool } from "@/lib/tools";
import {
  useStore,
  prefer,
  inputs,
  transfer,
  update,
  copy,
  notify,
  track,
  download,
} from "@/lib/state";
import { type Scenario } from "@/lib/data";
import { fmt, simPath } from "@/lib/config";
import { growth, type Values } from "@/lib/math";
import { Favourite, Currency, Fields, Modal } from "./ui";
import Chart from "./Chart";
import { Instrument } from "./Instrument";
export const shareable = [
  "rate",
  "risk",
  "side",
  "win",
  "ratio",
  "drop",
  "leverage",
  "pip",
  "years",
  "frequency",
  "inflation",
  "apr",
  "tax",
  "fee",
];
function Results({ t, v, c }: { t: Tool; v: Values; c: string }) {
  const locale = useStore((s) => s.prefs.locale);
  const { rows, error } = evaluate(t, v);
  if (!rows)
    return (
      <div role="alert" className="warning">
        {error}
      </div>
    );
  const lines = t.chart
    ? growth(t.id === "investment" ? v : { ...v, monthly: 0, rate: rows[2][1] })
    : [];
  return (
    <>
      <div className="resultGrid" aria-live="polite">
        {rows.map(([label, n, u], i) => (
          <div className="result" key={label}>
            <small>{label}</small>
            <strong key={n} className={i === 0 ? "lime" : ""}>
              {fmt(n, u, c, locale)}
            </strong>
          </div>
        ))}
      </div>
      {t.chart && (
        <Chart
          lines={[lines.map((x) => x.value), lines.map((x) => x.paid)]}
          labels={["Value", "Contributions"]}
          currency={c}
        />
      )}
    </>
  );
}
export function CalculatorPage({ id }: { id: string }) {
  const ready = useStore((s) => s.ready);
  return <Engine key={id + ready} t={byId(id)} ready={ready} />;
}
function Engine({ t, ready }: { t: Tool; ready: boolean }) {
  const { prefs: p, data } = useStore();
  const [v, set] = useState(() => inputs(t.fields, p)),
    [c, account] = useState(p.currency),
    [q, quote] = useState(p.currency),
    [sharing, share] = useState(false),
    [keys, choose] = useState<string[]>([]),
    [comparison, compare] = useState<Scenario>();
  const fx = usesFx(t),
    { rows } = evaluate(t, v),
    saved = data.scenarios.filter((s) => s.id === t.id);
  const resultText = rows
    ?.map(([label, n, u]) => label + " " + fmt(n, u, c, p.locale))
    .join("\n");
  const selected = t.fields.filter((f) => shareable.includes(f.key));
  useEffect(() => {
    if (!ready) return;
    const { transfer: d, prefs } = useStore.getState();
    if (d?.id === t.id) {
      set({ ...inputs(t.fields, prefs), ...d.values });
      account(d.currency);
      quote(d.quote ?? d.currency);
      useStore.setState({ transfer: undefined });
    } else {
      const params = new URLSearchParams(location.hash.slice(1));
      const values: Values = {};
      for (const f of t.fields)
        if (shareable.includes(f.key) && params.has(f.key))
          values[f.key] = Number(params.get(f.key));
      if (Object.keys(values).length) {
        set((s) => ({ ...s, ...values }));
        notify("Shared assumptions applied. Check other inputs.");
      }
    }
    prefer({
      recent: [t.id, ...prefs.recent.filter((x) => x !== t.id)].slice(0, 6),
    });
    track("tool_opened");
  }, [ready, t]);
  function change(next: Values) {
    set(next);
    if (evaluate(t, next).rows) track("calculation_completed");
  }
  function reset() {
    set(inputs(t.fields, p));
    account(p.currency);
    quote(p.currency);
    compare(undefined);
  }
  function save() {
    const name = prompt("Scenario name", "Scenario " + (saved.length + 1))
      ?.trim()
      .slice(0, 100);
    if (name) {
      update({
        scenarios: [
          ...data.scenarios,
          { id: t.id, name, values: v, currency: c, quote: q },
        ],
      });
      notify("Scenario saved");
    }
  }
  function add() {
    const spaces = data.spaces.map((s, i) =>
      i === data.active
        ? {
            ...s,
            widgets: [
              ...s.widgets,
              {
                kind: t.id,
                id: crypto.randomUUID(),
                closed: false,
                wide: false,
                values: v,
                text: c + " " + q,
              },
            ],
          }
        : s,
    );
    update({ spaces });
    track("widget_added");
    notify("Added to " + spaces[data.active].name);
  }
  const amount = rows?.[0][1] ?? 0;
  return (
    <div className="stack">
      {rows && (
        <div className="floatingResult" aria-hidden="true">
          <small>{rows[0][0]}</small>
          <strong className="mono lime">
            {fmt(rows[0][1], rows[0][2], c, p.locale)}
          </strong>
        </div>
      )}
      <div className="two calculator" inert={!ready}>
        <section className="panel">
          <div className="between">
            <h2>
              <t.icon />
              Inputs
            </h2>
            <div className="row">
              <Favourite id={t.id} />
              <button className="icon" aria-label="Reset" onClick={reset}>
                <RotateCcw />
              </button>
            </div>
          </div>
          {t.fields.some((x) => x.unit === "$" || x.key === "fx") && (
            <>
              <div className="row wrap">
                <label>
                  Account currency
                  <Currency
                    value={c}
                    onChange={(n) => {
                      account(n);
                      if (!fx) quote(n);
                      if (fx) set({ ...v, fx: n === q ? 1 : NaN });
                    }}
                  />
                </label>
                {fx && (
                  <label>
                    Quote / source
                    <Currency
                      label="Quote currency"
                      value={q}
                      onChange={(n) => {
                        quote(n);
                        set({ ...v, fx: n === c ? 1 : NaN });
                      }}
                    />
                  </label>
                )}
              </div>
              <small>
                Inputs are examples until edited. Changing units does not
                convert amounts.
                {fx && " Supply " + c + " per " + q + ". Fees use " + c + "."}
              </small>
            </>
          )}
          <Fields
            fields={t.fields.filter((x) => x.key !== "fx" || c !== q)}
            v={v}
            change={change}
            currency={c}
            quote={q}
          />
        </section>
        <section className="panel">
          <div className="resultTitle">
            <span>Results</span>
            {fx && <span>{c}</span>}
          </div>
          <Results t={t} v={v} c={c} />
          {rows && (
            <>
              <Instrument id={t.id} v={v} c={c} change={change} />
              <div className="row wrap actions">
                <button
                  onClick={() => copy(t.title + " · " + c + "\n" + resultText)}
                >
                  <Copy />
                  Copy
                </button>
                <button onClick={save}>
                  <Bookmark />
                  Save
                </button>
                <button
                  onClick={() =>
                    download(
                      JSON.stringify(
                        {
                          tool: t.name,
                          currency: c,
                          quote: q,
                          inputs: v,
                          results: rows,
                        },
                        null,
                        2,
                      ),
                      t.slug + ".json",
                    )
                  }
                >
                  <Download />
                  Export
                </button>
                <button onClick={() => share(true)}>
                  <Share2 />
                  Share
                </button>
                <button onClick={add}>
                  <Plus />
                  Workspace
                </button>
              </div>
              <div className="row wrap">
                {t.id === "size" && amount > 0 && (
                  <Link
                    className="button"
                    href={byId("pnl").href}
                    onClick={() =>
                      transfer(
                        "pnl",
                        {
                          entry: v.entry,
                          qty: amount,
                          side: v.side,
                          fees: v.fees,
                        },
                        c,
                      )
                    }
                  >
                    Model profit / loss →
                  </Link>
                )}
                {["size", "risk"].includes(t.id) && (
                  <Link
                    className="button"
                    href={simPath(1)}
                    onClick={() =>
                      transfer(
                        "monte",
                        {
                          balance: v.balance,
                          risk: v.risk,
                          threshold: v.balance * 0.7,
                        },
                        c,
                      )
                    }
                  >
                    Simulate risk →
                  </Link>
                )}
                {t.chart && (
                  <Link
                    className="button"
                    href={simPath(0)}
                    onClick={() =>
                      transfer(
                        "portfolio",
                        t.id === "investment"
                          ? v
                          : {
                              initial: v.initial,
                              years: v.years,
                              rate: rows[2][1],
                              monthly: 0,
                            },
                        c,
                      )
                    }
                  >
                    Simulate growth →
                  </Link>
                )}
                {["size", "pnl", "rr", "crypto", "forexprofit"].includes(
                  t.id,
                ) &&
                  (t.id !== "size" || amount > 0) && (
                    <Link
                      className="primary"
                      href="/journal"
                      onClick={() =>
                        transfer(
                          "journal",
                          {
                            ...v,
                            qty: t.id === "size" ? amount : (v.qty ?? v.lots),
                            mult: v.lot ?? 1,
                          },
                          c,
                          q,
                        )
                      }
                    >
                      Draft journal trade →
                    </Link>
                  )}
              </div>
            </>
          )}
        </section>
      </div>
      {!!saved.length && (
        <section className="panel">
          <h2>Saved scenarios</h2>
          {saved.map((s, i) => (
            <div className="between wrap" key={i}>
              <span>
                {s.name} · {s.currency}
              </span>
              <div className="row wrap">
                <button
                  onClick={() => {
                    account(s.currency);
                    quote(s.quote);
                    set(s.values);
                  }}
                >
                  Load
                </button>
                <button
                  onClick={() => {
                    compare(s);
                    track("scenario_compared");
                  }}
                >
                  Compare
                </button>
                <button
                  onClick={() => {
                    update({
                      scenarios: data.scenarios.filter((x) => x !== s),
                    });
                    compare(undefined);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {comparison && (
            <div className="two">
              {[{ name: "Current", values: v, currency: c }, comparison].map(
                (x, i) => (
                  <div className="stack" key={i}>
                    <h3>
                      {x.name} · {x.currency}
                    </h3>
                    <Results t={t} v={x.values} c={x.currency} />
                  </div>
                ),
              )}
            </div>
          )}
        </section>
      )}
      {sharing && (
        <Modal title="Share assumptions" close={() => share(false)}>
          <p>
            Only ticked assumptions enter the link. Amounts, prices and personal
            records stay here. Other inputs use the recipient’s defaults.
          </p>
          {selected.map((f) => (
            <label key={f.key} className="inline">
              <input
                type="checkbox"
                checked={keys.includes(f.key)}
                onChange={(e) =>
                  choose(
                    e.target.checked
                      ? [...keys, f.key]
                      : keys.filter((k) => k !== f.key),
                  )
                }
              />
              {f.label} · {f.options?.[v[f.key]] ?? v[f.key]}
            </label>
          ))}
          <button
            className="primary"
            onClick={() => {
              copy(
                location.origin +
                  t.href +
                  (keys.length
                    ? "#" +
                      new URLSearchParams(keys.map((k) => [k, String(v[k])]))
                    : ""),
              );
              share(false);
            }}
          >
            {keys.length ? "Copy scenario link" : "Copy tool link"}
          </button>
        </Modal>
      )}
    </div>
  );
}
