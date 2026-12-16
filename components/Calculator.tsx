"use client";
import { Amount } from "./Amount";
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
} from "@/lib/state";
import { type Scenario } from "@/lib/data";
import { siteOrigin } from "@/lib/site";
import { fmt, simPath } from "@/lib/config";
import { growth, type Values } from "@/lib/math";
import { Favourite, Currency, Fields, Modal } from "./ui";
import Chart from "./Chart";
import { Explore } from "./Explore";
import { Comparison } from "./Library";
import { ExportSheet } from "./ExportSheet";
import { Instrument } from "./Instrument";
export const shareable = [
  "funding",
  "maintenance",
  "fraction",
  "reward",
  "days",
  "periods",
  "weight",
  "withdraw",
  "duration",
  "kind",
  "months",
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
              <Amount>{fmt(n, u, c, locale)}</Amount>
            </strong>
            <button
              className="miniCopy"
              aria-label={"Copy " + label}
              onClick={() => copy(fmt(n, u, c, locale))}
            >
              <Copy />
            </button>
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
  const { prefs: p, data, recorded } = useStore();
  const [v, set] = useState(() => inputs(t.fields, p)),
    [c, account] = useState(p.currency),
    [q, quote] = useState(p.currency),
    [sharing, share] = useState(false),
    [keys, choose] = useState<string[]>([]),
    [comparison, compare] = useState<Scenario>();
  const [back, undoList] = useState<Values[]>([]),
    [forward, redoList] = useState<Values[]>([]),
    [applied, mark] = useState(""),
    [exporting, showExport] = useState(false);
  const profile = data.profiles.find((x) => x.id === data.activeProfile);
  const compatible = t.fields.filter(
    (x) =>
      ["balance", "initial", "risk", "leverage"].includes(x.key) ||
      (x.key === "fees" &&
        ["size", "lot", "pnl", "rr", "crypto", "forexprofit"].includes(t.id)),
  );
  const fx = usesFx(t),
    { rows } = evaluate(t, v),
    saved = recorded.scenarios.filter((s) => s.id === t.id);
  const resultText = rows
    ?.map(([label, n, u]) => label + " " + fmt(n, u, c, p.locale))
    .join("\n");
  const selected = t.fields.filter((f) => shareable.includes(f.key));
  useEffect(() => {
    if (!ready) return;
    const { transfer: d, prefs } = useStore.getState();
    if (d?.id === t.id) {
      set({ ...inputs(t.fields, prefs), ...d.values });
      mark(d.profile ?? "");
      account(d.currency);
      quote(d.quote ?? d.currency);
      useStore.setState({ transfer: undefined });
    } else {
      const params = new URLSearchParams(location.hash.slice(1));
      const values: Values = {};
      for (const f of t.fields)
        if (shareable.includes(f.key) && params.has(f.key)) {
          const raw = params.get(f.key)!,
            n = Number(raw);
          if (
            raw.trim() &&
            Number.isFinite(n) &&
            n >= f.min &&
            n <= f.max &&
            (!f.integer || Number.isInteger(n)) &&
            (!f.options || Object.hasOwn(f.options, n))
          )
            values[f.key] = n;
        }
      if (Object.keys(values).length) {
        set((s) => ({ ...s, ...values }));
        notify("Shared assumptions applied. Check other inputs.");
      }
    }
    prefer({
      counts: { ...prefs.counts, [t.id]: (prefs.counts[t.id] ?? 0) + 1 },
      recent: [t.id, ...prefs.recent.filter((x) => x !== t.id)].slice(0, 6),
    });
    track("tool_opened");
  }, [ready, t]);
  const dirty = !!back.length;
  useEffect(() => {
    if (!dirty || !ready || !evaluate(t, v).rows) return;
    const timer = setTimeout(() => {
      track("calculation_completed");
      if (!p.history) return;
      const list = useStore.getState().data.history,
        prev = list.at(-1);
      if (
        prev?.id === t.id &&
        prev.currency === c &&
        prev.quote === q &&
        JSON.stringify(prev.values) === JSON.stringify(v) &&
        prev.profile === applied
      )
        return;
      update({
        history: [
          ...list,
          {
            id: t.id,
            name: t.name,
            values: v,
            currency: c,
            quote: q,
            profile: applied,
            created: new Date().toISOString(),
          },
        ].slice(-100),
      });
    }, 2000);
    return () => clearTimeout(timer);
  }, [dirty, ready, t, v, c, q, p.history, applied]);
  function clearStack() {
    undoList([]);
    redoList([]);
    mark("");
  }
  function change(next: Values) {
    undoList([...back.slice(-49), v]);
    redoList([]);
    set(next);
  }
  function reset() {
    clearStack();
    set(inputs(t.fields, p));
    account(p.currency);
    quote(p.currency);
    compare(undefined);
  }
  async function save() {
    const name = prompt("Scenario name", "Scenario " + (saved.length + 1))
      ?.trim()
      .slice(0, 100);
    if (name) {
      const ok = await update({
        scenarios: [
          ...data.scenarios,
          {
            id: t.id,
            name,
            values: v,
            currency: c,
            quote: q,
            created: new Date().toISOString(),
            profile: applied,
          },
        ],
      });
      if (!ok) return notify("Only held in this tab. Export a backup.");
      track("scenario_saved");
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
            <Amount>{fmt(rows[0][1], rows[0][2], c, p.locale)}</Amount>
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
                      clearStack();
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
                        clearStack();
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
          {profile && compatible.length > 0 && (
            <div className="stack">
              <button
                onClick={() => {
                  if (
                    !confirm(
                      "Apply " +
                        profile.name +
                        " in " +
                        profile.currency +
                        " and replace " +
                        compatible.map((x) => x.label).join(", ") +
                        "? Other amounts are not converted.",
                    )
                  )
                    return;
                  clearStack();
                  mark(profile.id);
                  account(profile.currency);
                  quote(profile.currency);
                  const n = { ...v };
                  for (const f of compatible)
                    n[f.key] =
                      f.key === "initial"
                        ? profile.balance
                        : profile[f.key as "risk"];
                  if (fx) n.fx = 1;
                  set(n);
                }}
              >
                Apply {profile.name} · {profile.currency}
              </button>
            </div>
          )}
          {applied && (
            <small>
              Based on{" "}
              {data.profiles.find((x) => x.id === applied)?.name ??
                "saved profile"}{" "}
              · Editable copy
            </small>
          )}
          {profile &&
            profile.id === applied &&
            profile.limit !== null &&
            (v.balance * v.risk) / 100 > profile.limit && (
              <p className="warning">
                Budget exceeds the profile risk ceiling.
              </p>
            )}
          <Fields
            fields={t.fields.filter((x) => x.key !== "fx" || c !== q)}
            v={v}
            change={change}
            currency={c}
            quote={q}
          />
          {["cap", "risk", "size", "percentage"].includes(t.id) && (
            <button
              onClick={() => {
                const n = prompt(
                  t.id === "cap"
                    ? "Target market cap"
                    : t.id === "percentage"
                      ? "Desired percentage change"
                      : "Cash risk budget",
                );
                if (!n?.trim()) return;
                const next =
                  t.id === "cap"
                    ? { ...v, price: +n / v.supply }
                    : t.id === "percentage"
                      ? {
                          ...v,
                          end: v.start + (Math.abs(v.start) * Number(n)) / 100,
                        }
                      : { ...v, risk: (100 * Number(n)) / v.balance };
                const result = evaluate(t, next);
                if (result.error) return notify(result.error);
                change(next);
              }}
            >
              {t.id === "cap"
                ? "Solve price from market cap"
                : t.id === "percentage"
                  ? "Solve ending value"
                  : "Set risk in " + c}
            </button>
          )}
          <div className="row wrap">
            <button
              disabled={!back.length}
              onClick={() => {
                redoList([...forward, v]);
                set(back.at(-1)!);
                undoList(back.slice(0, -1));
              }}
            >
              Undo
            </button>
            <button
              disabled={!forward.length}
              onClick={() => {
                undoList([...back, v]);
                set(forward.at(-1)!);
                redoList(forward.slice(0, -1));
              }}
            >
              Redo
            </button>
            <Link prefetch={false} href="/library">
              Library →
            </Link>
          </div>
        </section>
        <section className="panel">
          <div className="resultTitle">
            <span>Results</span>
            {fx && <span>{c}</span>}
          </div>
          <Results t={t} v={v} c={c} />
          {rows && (
            <>
              <details className="breakdown">
                <summary>Calculation breakdown</summary>
                <p>{t.formula}</p>
                {t.fields.map((f) => (
                  <div className="between wrap" key={f.key}>
                    <small>{f.label}</small>
                    <span>
                      {f.options?.[v[f.key]] ??
                        fmt(
                          v[f.key],
                          f.unit,
                          fx && ["amount", "entry", "exit"].includes(f.key)
                            ? q
                            : c,
                        )}
                    </span>
                  </div>
                ))}
                {t.id === "size" && (
                  <p>
                    Budget {fmt(rows[1][1], "$", c)} less fees{" "}
                    {fmt(v.fees, "$", c)}. Divide by{" "}
                    {fmt(Math.abs(v.entry - v.stop), "$", c)} per unit, then
                    round down to steps of {v.step}.
                  </p>
                )}
                <strong>
                  {rows[0][0]} · <Amount>{fmt(amount, rows[0][2], c)}</Amount>
                </strong>
                <p>{t.assumption}</p>
              </details>
              <Explore id={t.id} v={v} c={c} change={change} />
              <Instrument id={t.id} v={v} c={c} change={change} />
              <div className="row wrap actions" data-actions="results">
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
                <button onClick={() => showExport(true)}>
                  <Download />
                  Export
                </button>
                {exporting && (
                  <ExportSheet
                    t={t}
                    v={v}
                    c={c}
                    q={q}
                    close={() => showExport(false)}
                  />
                )}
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
                    prefetch={false}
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
                    prefetch={false}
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
                    prefetch={false}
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
                      prefetch={false}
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
                    clearStack();
                    mark(s.profile ?? "");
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
                    if (!confirm("Delete this scenario?")) return;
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
          {comparison && rows && (
            <Comparison
              a={{
                name: "Current",
                values: v,
                currency: c,
                quote: q,
                id: t.id,
              }}
              b={comparison}
            />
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
            onClick={async () => {
              const copied = await copy(
                siteOrigin(location.origin) +
                  t.href +
                  (keys.length
                    ? "#" +
                      new URLSearchParams(keys.map((k) => [k, String(v[k])]))
                    : ""),
              );
              if (copied) track("calculator_shared");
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
