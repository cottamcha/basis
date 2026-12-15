"use client";
import { useState, useEffect } from "react";
import { monteFields, defaults, validate } from "@/lib/tools";
import { type monte, type Values } from "@/lib/math";
import { fmt } from "@/lib/config";
import { Fields, Currency } from "./ui";
import Chart from "./Chart";
import { useStore } from "@/lib/state";
const shared = monteFields.filter((f) =>
    ["trades", "runs", "seed", "balance"].includes(f.key),
  ),
  own = monteFields.filter((f) =>
    ["win", "ratio", "risk", "cost"].includes(f.key),
  );
type Output = ReturnType<typeof monte>;
export default function Strategies() {
  const [common, edit] = useState(defaults(shared)),
    [a, setA] = useState<Values>({ ...defaults(own), win: 45 }),
    [b, setB] = useState<Values>({
      ...defaults(own),
      win: 60,
      risk: 0.5,
      ratio: 1,
    });
  const [results, set] = useState<Output[]>([]),
    [error, fail] = useState(""),
    [code, change] = useState(""),
    c = useStore((s) => code || s.prefs.currency);
  useEffect(() => {
    set([]);
    const issue =
      validate(shared, common) || validate(own, a) || validate(own, b);
    fail(issue ?? "");
    if (issue) return;
    const worker = new Worker(
      new URL("../lib/monte.worker.ts", import.meta.url),
    );
    const queue = [a, b, { ...a, cost: 0 }, { ...b, cost: 0 }];
    const run = () =>
      worker.postMessage({ ...common, ...queue.shift(), threshold: 0 });
    const values: Output[] = [];
    worker.onmessage = (e) => {
      if (e.data.error) {
        fail(e.data.error);
        return;
      }
      values.push(e.data);
      if (queue.length) run();
      else set(values);
    };
    worker.onerror = () => fail("Simulation worker unavailable.");
    const timer = setTimeout(run, 250);
    return () => {
      clearTimeout(timer);
      worker.terminate();
    };
  }, [a, b, common]);
  const money = (x: number) => fmt(x, "$", c);
  return (
    <div className="stack">
      <section className="panel">
        <div className="between wrap">
          <h2>Shared assumptions</h2>
          <Currency value={c} onChange={change} />
        </div>
        <Fields
          fields={shared.map((f) =>
            f.key === "seed" ? { ...f, label: "Seed" } : f,
          )}
          currency={c}
          v={common}
          change={edit}
        />
      </section>
      <div className="two">
        {[a, b].map((v, i) => (
          <section
            aria-label={"Strategy " + (i ? "B" : "A")}
            key={i}
            className="panel"
          >
            <h2>Strategy {i ? "B" : "A"}</h2>
            <Fields fields={own} currency={c} v={v} change={i ? setB : setA} />
          </section>
        ))}
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !results.length ? (
        <p role="status">Running paired paths…</p>
      ) : (
        <section className="panel">
          <h2>Hypothetical equity · first paired path</h2>
          <Chart
            lines={results.slice(0, 2).map((r) => r.paths[0])}
            labels={["Strategy A", "Strategy B"]}
            x="Trade"
            currency={c}
          />
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Across {common.runs} paths</th>
                  <th>A</th>
                  <th>B</th>
                </tr>
              </thead>
              <tbody>
                {[
                  "Median ending",
                  "Mean ending",
                  "End P5 – P95",
                  "Below start",
                  "Median max drawdown",
                  "Drawdown P5 – P95",
                  "Mean ending cost impact",
                ].map((k, j) => (
                  <tr key={k}>
                    <th>{k}</th>
                    {results
                      .slice(0, 2)
                      .map(({ mean, end, draw, below }, i) => (
                        <td key={i}>
                          {
                            [
                              money(end.median),
                              money(mean),
                              money(end.p5) + " – " + money(end.p95),
                              fmt(below, "%"),
                              fmt(draw.median, "%"),
                              fmt(draw.p5, "%") + " – " + fmt(draw.p95, "%"),
                              money(results[i + 2].mean - mean),
                            ][j]
                          }
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Each path risks a fixed percentage of remaining equity. Independent
            wins pay the specified multiple. Fixed costs apply each trade and
            equity stops at zero. Cost impact compares the same paths without
            fees, including compounding. The seed reproduces the sample. No path
            is a forecast.
          </p>
        </section>
      )}
    </div>
  );
}
