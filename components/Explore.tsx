import { byId, evaluate } from "@/lib/tools";
import { type Values } from "@/lib/math";
import { challenge, amortize } from "@/lib/models";
import Chart from "./Chart";
import { fmt } from "@/lib/config";
const dimensions: Record<string, string> = {
  kelly: "win",
  ruin: "win",
  fib: "second",
  pivot: "close",
  flat: "fees",
  fees: "fills",
  liquidation: "leverage",
  cagr: "final",
  drip: "years",
  rebalance: "weight",
  opportunity: "years",
  fi: "withdraw",
  retirement: "years",
  statistics: "r5",
  emergency: "months",
  debt: "payment",
  savingrate: "expenses",
  worth: "debt",
  options: "spot",
  funding: "intervals",
  staking: "years",
  cap: "supply",
  expectancy: "win",
};
export function Explore({
  id,
  v,
  c,
  change,
}: {
  id: string;
  v: Values;
  c: string;
  change: (v: Values) => void;
}) {
  const t = byId(id),
    f = t.fields.find((f) => f.key === dimensions[id]);
  if (id === "loan" || id === "mortgage")
    return (
      <Chart
        lines={[
          amortize(v).path,
          ...(id === "mortgage" ? [amortize(v, v.extra).path] : []),
        ]}
        currency={c}
        labels={
          id === "loan" ? ["Balance"] : ["Standard", "With extra payments"]
        }
        x="Month"
      />
    );
  if (id === "prop")
    return (
      <Chart
        currency={c}
        lines={[challenge(v).path]}
        labels={["Passed by day"]}
        x="Day"
        unit="%"
      />
    );
  if (!f) return null;
  const lo =
    id === "pivot"
      ? v.low
      : f.min < 0
        ? Math.min(-10, v[f.key])
        : f.integer
          ? 1
          : id === "liquidation"
            ? 1
            : id === "debt"
              ? v.minA + v.minB
              : f.min;
  const hi =
    id === "pivot"
      ? v.high
      : Math.min(
          f.max,
          Math.max(
            v[f.key],
            id === "options"
              ? 2 * v.strike
              : f.unit === "%" && f.max === 100
                ? 100
                : f.key === "years"
                  ? 40
                  : Math.max(10, v[f.key] * 2),
          ),
        );
  const unit = t.calculate(v)[0][2] ?? "";
  const axis = Array.from({ length: 41 }, (_, i) => lo + ((hi - lo) * i) / 40);
  const values = axis.map(
    (x) =>
      evaluate(t, { ...v, [f.key]: f.integer ? Math.round(x) : x })
        .rows?.[0][1],
  );
  return (
    <details className="breakdown">
      <summary>Explore {f.label.toLowerCase()}</summary>
      {values.every((n) => n !== undefined && Math.abs(n) < 1e150) &&
        hi > lo && (
          <>
            <Chart
              lines={[values as number[]]}
              labels={[t.calculate(v)[0][0]]}
              currency={c}
              x="Step"
              unit={unit}
            />
            <small>
              Steps 0–40 vary {f.label.toLowerCase()} evenly from{" "}
              {fmt(lo, f.unit, c)} to {fmt(hi, f.unit, c)}. Other inputs stay
              fixed.
            </small>
          </>
        )}
      <label>
        {f.label} · {fmt(v[f.key], f.unit, c)}
        <input
          type="range"
          aria-label={"Explore " + f.label}
          min={lo}
          max={hi}
          step={f.integer ? 1 : "any"}
          value={v[f.key]}
          onChange={(e) => change({ ...v, [f.key]: +e.target.value })}
        />
      </label>
    </details>
  );
}
