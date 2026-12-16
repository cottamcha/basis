"use client";
import { Amount } from "./Amount";
import { useEffect, useState } from "react";
import { ChartSpline, RotateCcw } from "lucide-react";
import {
  monteFields,
  portfolioFields,
  streakFields,
  validate,
} from "@/lib/tools";
import { growth, streak, random, type monte, type Values } from "@/lib/math";
import { useStore, inputs, track } from "@/lib/state";
import { fmt } from "@/lib/config";
import { Fields, Currency, Tabs } from "./ui";
import Chart from "./Chart";
type Output = ReturnType<typeof monte>;
type Props = { v: Values; c: string };
const scenarios = ["Base", "Alternative A", "Alternative B"];
function Metrics({ items }: { items: [string, string][] }) {
  return (
    <div className="resultGrid">
      {items.map(([label, value], i) => (
        <div key={label} className="result">
          <small>{label}</small>
          <strong className={!i ? "lime" : ""}>
            <Amount>{value}</Amount>
          </strong>
        </div>
      ))}
    </div>
  );
}
function Portfolio({
  v,
  c,
  all,
  index,
}: { all: Values[]; index: number } & Props) {
  const locale = useStore((s) => s.prefs.locale),
    money = (n: number) => fmt(n, "$", c, locale);
  const rows = growth(v),
    a = rows.at(-1)!,
    [compare, show] = useState(false);
  const valid = all.every((x) => !validate(portfolioFields, x));
  const series = valid ? all.map(growth) : [];
  const longest = Math.max(...all.map((x) => x.years));
  return (
    <>
      <Metrics
        items={[
          ["Projected value", money(a.value)],
          ["Total contributions", money(a.paid)],
          ["Net growth", money(a.gain)],
          ["Inflation adjusted", money(a.real)],
        ]}
      />
      <div className="between wrap">
        <h2>
          <ChartSpline />
          {scenarios[index]}
        </h2>
        <button
          onClick={() => {
            show(!compare);
            track("scenario_compared");
          }}
        >
          {compare ? "View single" : "Compare three"}
        </button>
      </div>
      {compare && valid ? (
        <>
          <Chart
            lines={series.map((s) => s.map((x) => x.value))}
            labels={scenarios}
            currency={c}
          />
          {all.some((x) => x.years !== longest) && (
            <small>
              Each line ends at its own duration. Compare endpoints with
              different time horizons carefully.
            </small>
          )}
          {series.map((s, i) => (
            <div className="between wrap" key={i}>
              {scenarios[i]} · {all[i].years} years · {all[i].rate}%
              <span className="mono">{money(s.at(-1)!.value)}</span>
            </div>
          ))}
        </>
      ) : compare ? (
        <p>Correct the other scenarios to compare.</p>
      ) : (
        <Chart
          lines={[rows.map((x) => x.value), rows.map((x) => x.paid)]}
          labels={["Portfolio value", "Contributions"]}
          currency={c}
        />
      )}
      <details open>
        <summary>Annual breakdown</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {["Year", "Value", "Deposits", "Growth", "Real value"].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.year}>
                  <td>{r.year}</td>
                  {[r.value, r.paid, r.gain, r.real].map((n, j) => (
                    <td key={j}>{money(n)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p>
        The monthly factor is the twelfth root of (1 + effective annual return)
        × (1 − annual fee). Deposits arrive at month end. Real values divide by
        compounded inflation. These smooth paths exclude tax and market
        fluctuations.
      </p>
    </>
  );
}
function Histogram({
  stats,
  format,
  title,
}: {
  stats: Output["end"];
  format: (n: number) => string;
  title: string;
}) {
  const { low, high, bins } = stats;
  return (
    <div className="stack">
      <h3>{title}</h3>
      <div className="hist">
        {bins.map((n, i) => (
          <div
            tabIndex={0}
            key={i}
            style={
              {
                "--bin": i,
                height: Math.max(2, (n / Math.max(...bins)) * 100) + "%",
              } as React.CSSProperties
            }
          >
            <span>
              <b>{format(low + (i * (high - low)) / 16)}</b> to{" "}
              <b>{format(low + ((i + 1) * (high - low)) / 16)}</b> · {n} runs
            </span>
          </div>
        ))}
      </div>
      <div className="between wrap mono">
        <small>{format(low)}</small>
        <small>{format(high)}</small>
      </div>
    </div>
  );
}
function Monte({ v, c }: Props) {
  const [result, set] = useState<Output>(),
    [error, fail] = useState(""),
    [run, rerun] = useState(0);
  const locale = useStore((s) => s.prefs.locale),
    money = (n: number) => fmt(n, "$", c, locale),
    pct = (n: number) => fmt(n, "%", "USD", locale);
  useEffect(() => {
    set(undefined);
    fail("");
    const worker = new Worker(
      new URL("../lib/monte.worker.ts", import.meta.url),
    );
    worker.onmessage = (e) => (e.data.error ? fail(e.data.error) : set(e.data));
    worker.onerror = () => fail("Unable to start the simulation worker.");
    const timer = setTimeout(
      () =>
        worker.postMessage({
          ...v,
          seed: Number.isFinite(v.seed) ? v.seed : undefined,
        }),
      160,
    );
    return () => {
      clearTimeout(timer);
      worker.terminate();
    };
  }, [v, run]);
  if (error) return <p className="negative">{error}</p>;
  if (!result) return <p role="status">Simulating paths…</p>;
  const { end, draw, below, cross, paths } = result;
  return (
    <>
      <div className="between">
        <h2>Simulation results</h2>
        <button onClick={() => rerun(run + 1)}>Run again</button>
      </div>
      <Metrics
        items={[
          ["Median outcome", money(end.median)],
          ["Median max drawdown", pct(draw.median)],
          ["Below starting balance", pct(below)],
          ["At or below threshold", pct(cross)],
        ]}
      />
      <p>
        5th–95th percentile · {money(end.p5)} to {money(end.p95)}
        <br />
        Maximum drawdown · {pct(draw.p5)} to {pct(draw.p95)}
      </p>
      <h3>
        First {paths.length} equity paths · {c}
      </h3>
      <Chart
        lines={paths}
        currency={c}
        labels={["Equity"]}
        x="Trade"
        legend={false}
      />
      <Histogram stats={end} title="Final balances" format={money} />
      <Histogram stats={draw} title="Maximum drawdowns" format={pct} />
      <p>
        Each independent trade risks a fraction of current equity. A win gains
        risk × reward multiple and a loss deducts risk. A flat cost applies
        either way. Paths stop at zero. Drawdown tracks the largest percentage
        fall from a running peak. Threshold hits include the initial balance.
      </p>
      <p>
        Percentiles interpolate sorted outcomes. Bars group runs into
        equal-width intervals. Clear the seed for a new random sample.
        Independent simulations cannot predict real trading returns.
      </p>
    </>
  );
}
function Streak({ v, c }: Props) {
  const probabilities = streak(v.win / 100, v.trades, v.length).map(
    (x) => x * 100,
  );
  const loss = 1 - (1 - v.risk / 100) ** v.length,
    rand = random(87),
    locale = useStore((s) => s.prefs.locale);
  return (
    <>
      <Metrics
        items={[
          ["At least one such streak", fmt(probabilities.at(-1)!, "%")],
          ["Loss during streak", fmt(loss * 100, "%")],
          ["After streak", fmt(v.balance * (1 - loss), "$", c, locale)],
          ["Cash loss", fmt(v.balance * loss, "$", c, locale)],
        ]}
      />
      <h2>Probability by trade count</h2>
      <Chart
        lines={[probabilities]}
        currency={c}
        labels={["Streak probability"]}
        x="Trade"
        unit="%"
      />
      <h3>Illustrative paths · first {Math.min(40, v.trades)} trades</h3>
      {[1, 2, 3].map((i) => (
        <div className="sequence" key={i}>
          {Array.from({ length: Math.min(40, v.trades) }, (_, j) => {
            const win = rand() < v.win / 100;
            return (
              <span key={j} className={win ? "positive" : "negative"}>
                {win ? "W" : "L"}
              </span>
            );
          })}
        </div>
      ))}
      <p>
        Assume independent trades with win probability p and loss probability q.
        For a streak of k losses the cumulative probability F is zero before k
        and qᵏ at k. For each later trade n, add (1 − F(n − k − 1)) × p × qᵏ to
        F(n − 1). This counts the first qualifying run once, even when runs
        overlap.
      </p>
      <p>
        The conditional loss uses 1 − (1 − risk)ᵏ with no costs. W means win and
        L means loss. The example paths are seeded illustrations. The chart uses
        the exact recurrence.
      </p>
    </>
  );
}
export default function Simulators({ index }: { index: number }) {
  const ready = useStore((s) => s.ready);
  return <Simulation key={index + String(ready)} index={index} />;
}
function Simulation({ index }: { index: number }) {
  const { prefs: p, ready } = useStore();
  const fs = [portfolioFields, monteFields, streakFields][index],
    base = inputs(fs, p);
  if (index === 1 && p.balance !== null) base.threshold = p.balance * 0.7;
  const [all, set] = useState([
      base,
      { ...base, rate: 5 },
      { ...base, rate: 11 },
    ]),
    [active, choose] = useState(0),
    [c, currency] = useState(p.currency);
  useEffect(() => {
    if (!ready) return;
    const d = useStore.getState().transfer;
    if (d?.id === ["portfolio", "monte", "streak"][index]) {
      set((a) => a.map((x, i) => (i ? x : { ...x, ...d.values })));
      currency(d.currency);
      useStore.setState({ transfer: undefined });
    }
  }, [index, ready]);
  const v = all[active],
    change = (x: Values) => set(all.map((s, i) => (i === active ? x : s))),
    error =
      validate(
        fs.filter((x) => x.key !== "seed" || Number.isFinite(v.seed)),
        v,
      ) ||
      (index === 1 && v.threshold > v.balance
        ? "Set the lower threshold at or below starting balance."
        : "");
  return (
    <div className="simulation" inert={!ready}>
      <section className="panel">
        <div className="between">
          <h2>Assumptions</h2>
          <div className="row">
            <Currency value={c} onChange={currency} />
            <button
              className="icon"
              aria-label="Reset"
              onClick={() => change(base)}
            >
              <RotateCcw />
            </button>
          </div>
        </div>
        {!index && <Tabs items={scenarios} index={active} onChange={choose} />}
        <Fields fields={fs} v={v} change={change} currency={c} />
        <label>
          {index ? "Win probability" : "Duration"}
          <input
            type="range"
            min={index ? 0 : 1}
            max={100}
            value={v[index ? "win" : "years"] || 0}
            onChange={(e) =>
              change({ ...v, [index ? "win" : "years"]: +e.target.value })
            }
          />
        </label>
        <small>Hypothetical inputs in {c}. No currency conversion.</small>
        {!!error && (
          <p className="negative" role="alert">
            {error}
          </p>
        )}
      </section>
      <section className="panel">
        {!error ? (
          index === 0 ? (
            <Portfolio v={v} c={c} all={all} index={active} />
          ) : index === 1 ? (
            <Monte v={v} c={c} />
          ) : (
            <Streak v={v} c={c} />
          )
        ) : (
          <p>Check assumptions to view results.</p>
        )}
      </section>
    </div>
  );
}
