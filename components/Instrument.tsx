"use client";
import { Amount } from "./Amount";
import type { Values } from "@/lib/math";
import { fmt } from "@/lib/config";
import { useStore } from "@/lib/state";
import Chart from "./Chart";
export function Instrument({
  id,
  v,
  change,
  c,
}: {
  id: string;
  v: Values;
  change: (x: Values) => void;
  c: string;
}) {
  const locale = useStore((s) => s.prefs.locale);
  const money = (n: number) => fmt(n, "$", c, locale);
  function slider(
    key: string,
    label: string,
    min: number,
    max: number,
    step: number,
    value: string,
  ) {
    return (
      <label className="tuner">
        <span className="between">
          {label}
          <strong>{value}</strong>
        </span>
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={v[key]}
          onChange={(e) => change({ ...v, [key]: +e.target.value })}
        />
      </label>
    );
  }
  if (id === "drawdown") {
    const at = Math.min(99, Math.max(50, Math.ceil(v.drop)));
    const pts = Array.from({ length: at + 1 }, (_, i) => (i * 100) / (100 - i));
    return (
      <>
        <Chart
          lines={[pts]}
          labels={["Recovery required"]}
          x="Drawdown %"
          unit="%"
          currency={c}
        />
        {slider("drop", "Model a decline", 0, 99.9, 0.1, fmt(v.drop, "%"))}
        <small>
          Each point shows the recovery needed after that percentage loss.
          Explore whole percentages up to {at}% on the curve.
        </small>
      </>
    );
  }
  if (id === "risk")
    return (
      <>
        {slider(
          "risk",
          "Adjust budget",
          0,
          Math.max(10, v.risk),
          0.1,
          fmt(v.risk, "%"),
        )}
      </>
    );
  if (!["size", "rr"].includes(id)) return null;
  const risk = Math.abs(v.entry - v.stop),
    reward = Math.abs(v.target - v.entry),
    percent =
      id === "size"
        ? (100 * risk) / Math.max(risk, v.entry * 0.2)
        : (100 * risk) / (reward + risk);
  const tick = Math.min(
    0.01,
    10 ** Math.floor(Math.log10(v.entry) - 3),
    risk / 10,
    id === "rr" ? reward / 10 : risk / 10,
  );
  return (
    <section className="distance">
      <div className="between">
        <small>{v.side === 1 ? "Long" : "Short"} · Price distance</small>
        <strong>
          <Amount>{fmt(risk)}</Amount> to stop ·{" "}
          <Amount>{fmt((100 * risk) / v.entry, "%")}</Amount>
        </strong>
      </div>
      <div
        className={
          "priceBand " +
          (id === "size" ? "sizeBand " : "") +
          (v.side === -1 ? "reverse" : "")
        }
      >
        <div
          className="loss"
          style={{ width: percent + "%" }}
          title={fmt(risk) + " from entry to stop"}
        />
        {id === "rr" && <div className="gain" />}
      </div>
      <div className={"levels " + (v.side === -1 ? "reverse" : "")}>
        <div>
          Stop<strong>{money(v.stop)}</strong>
        </div>
        <div>
          Entry<strong>{money(v.entry)}</strong>
        </div>
        {id === "rr" && (
          <div>
            Target<strong>{money(v.target)}</strong>
          </div>
        )}
      </div>
      {id === "size"
        ? slider(
            "stop",
            "Adjust stop price",
            v.side === 1 ? Math.min(v.stop, v.entry * 0.8) : v.entry + tick,
            v.side === 1 ? v.entry - tick : Math.max(v.stop, v.entry * 1.2),
            tick,
            money(v.stop),
          )
        : slider(
            "target",
            "Adjust target",
            v.side === 1 ? v.entry + tick : 0,
            v.side === 1
              ? Math.max(v.entry + risk * 6, v.target)
              : v.entry - tick,
            tick,
            money(v.target),
          )}
    </section>
  );
}
