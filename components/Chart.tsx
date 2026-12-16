"use client";
import { useId, useState, useRef, useEffect, useMemo } from "react";
import { Amount } from "./Amount";
import { fmt } from "@/lib/config";
import { useStore } from "@/lib/state";
export const colours = [
  "var(--accent)",
  "var(--compare)",
  "var(--third)",
  "var(--fourth)",
];
type Plot = {
  lines: number[][];
  labels: string[];
  x?: string;
  unit?: string;
  currency: string;
  legend?: boolean;
};
function pathFor(line: number[], end: number, y: (n: number) => number) {
  // Piecewise linear for observations, slope-limited cubic segments for projected annual points.
  const step = 1000 / end;
  const ys = line.map(y);
  const slope = (i: number) => {
    const a = ys[i] - ys[i - 1],
      b = ys[i + 1] - ys[i];
    return i === 0
      ? b
      : i === ys.length - 1
        ? a
        : a * b > 0
          ? (2 * a * b) / (a + b)
          : 0;
  };
  return ys
    .map((v, i) => {
      const px = step * i;
      if (!i) return "M0 " + v;
      if (line.length > 101) return "L" + px + " " + v;
      return (
        "C" +
        [
          px - (2 * step) / 3,
          ys[i - 1] + slope(i - 1) / 3,
          px - step / 3,
          v - slope(i) / 3,
          px,
          v,
        ].join(" ")
      );
    })
    .join("");
}
function Curve({
  d,
  stroke,
  dash,
  area,
  animated,
}: {
  d: string;
  stroke: string;
  dash: boolean;
  area?: string;
  animated: boolean;
}) {
  const ref = useRef<SVGPathElement>(null),
    previous = useRef(d);
  useEffect(() => {
    const el = ref.current,
      from = previous.current;
    previous.current = d;
    if (
      !el ||
      !animated ||
      from === d ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.motion === "reduce"
    )
      return;
    if (
      from.split("C").length === d.split("C").length &&
      d.length < 12000 &&
      CSS.supports("d", 'path("M0 0")')
    ) {
      const anim = el.animate(
        [{ d: 'path("' + from + '")' }, { d: 'path("' + d + '")' }],
        { duration: 310, easing: "cubic-bezier(.22,.78,.3,1)" },
      );
      return () => anim.cancel();
    }
    const anim = el.animate([{ opacity: 0.38 }, { opacity: 1 }], {
      duration: 280,
    });
    return () => anim.cancel();
  }, [d, animated]);
  return (
    <path
      ref={ref}
      d={d}
      stroke={area ? "none" : stroke}
      strokeWidth={dash ? 1.8 : animated ? 2.8 : 1.15}
      strokeDasharray={dash ? "6 6" : undefined}
      vectorEffect="non-scaling-stroke"
      fill={area ?? "none"}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}
export default function Chart({
  lines,
  labels,
  x = "Year",
  unit = "$",
  currency,
  legend = true,
}: Plot) {
  const id = useId().replaceAll(":", ""),
    [point, hover] = useState<number | null>(null),
    [hidden, hide] = useState<number[]>([]),
    locale = useStore((s) => s.prefs.locale);
  const extent = useMemo(
    () =>
      lines.map((l) =>
        l.reduce(
          ([low, high], n) => [Math.min(low, n), Math.max(high, n)],
          [0, 0],
        ),
      ),
    [lines],
  );
  const max = Math.max(...extent.map((l) => l[1])),
    min = Math.min(...extent.map((l) => l[0]));
  const raw = (max - min || 1) / 4,
    base = 10 ** Math.floor(Math.log10(raw)),
    step =
      ([1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * base >= raw) ??
        10) * base || raw;
  const floor = Math.floor(min / step) * step,
    top = Math.max(max + step * 0.23, step * 0.2),
    count = Math.floor((top - floor) / step);
  const y = (n: number) => 100 * ((top - n) / (top - floor)),
    end = Math.max(2, ...lines.map((l) => l.length)) - 1;
  const paths = useMemo(
    () =>
      lines.map((l) =>
        pathFor(l, end, (n) => 100 * ((top - n) / (top - floor))),
      ),
    [top, floor, lines, end],
  );
  const idx = point === null ? null : Math.max(0, Math.min(point, end)),
    ticks = Math.min(5, end);
  const number = (v: number) => fmt(v, unit, currency, locale);
  const axis = new Intl.NumberFormat(locale, {
    notation: max - min > 1e14 || step < 0.01 ? "scientific" : "compact",
    maximumFractionDigits: 1,
  });
  const grid = Array.from({ length: count + 1 }, (_, i) => {
    const n = floor + i * step;
    const label =
      axis.format(Math.abs(n) < step * 1e-8 ? 0 : n) +
      (unit === "%" ? "%" : "");
    return { label, top: y(n) + "%" };
  });
  const axisLength = Math.max(...grid.map((tick) => tick.label.length));
  const visible = (i: number) =>
    !legend || !hidden.includes(i) || hidden.length >= lines.length;
  const describe = (at: number | null) =>
    lines
      .slice(0, 3)
      .map(
        (l, i) =>
          (labels[i] || "Path " + (i + 1)) +
          " " +
          number(l[at ?? l.length - 1]),
      )
      .join(", ");
  const desc = describe(idx);
  return (
    <div className={"chartbox " + (!legend ? "paths" : "")}>
      <div
        className="chart"
        style={{ "--axis-length": axisLength } as React.CSSProperties}
        tabIndex={0}
        role="slider"
        aria-label={labels.join(", ") + " by " + x}
        aria-valuemin={0}
        aria-valuemax={end}
        aria-valuenow={idx ?? end}
        aria-valuetext={x + " " + (idx ?? end) + " · " + desc}
        onKeyDown={(e) => {
          if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            hover(
              e.key === "Home"
                ? 0
                : e.key === "End"
                  ? end
                  : Math.min(
                      end,
                      Math.max(
                        0,
                        (idx ?? end) + (e.key === "ArrowLeft" ? -1 : 1),
                      ),
                    ),
            );
          } else if (e.key === "Escape") hover(null);
        }}
        onBlur={() => hover(null)}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") hover(null);
        }}
        onPointerDown={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          hover(Math.round(((e.clientX - b.left) / b.width) * end));
        }}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          hover(Math.round(((e.clientX - b.left) / b.width) * end));
        }}
      >
        {grid.map(({ label, top }, i) => (
          <div key={i} style={{ top }} className="gridline">
            <span>{label}</span>
          </div>
        ))}
        <svg viewBox="0 0 1000 100" aria-hidden preserveAspectRatio="none">
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--sky)" stopOpacity=".44" />
              <stop offset=".62" stopColor="var(--deep)" stopOpacity=".16" />
              <stop offset="1" stopColor="var(--sky)" stopOpacity=".015" />
            </linearGradient>
            <linearGradient id={id + "edge"}>
              <stop stopColor="var(--sky)" />
              <stop offset=".68" stopColor="var(--accent)" />
              <stop offset="1" stopColor="var(--ice)" />
            </linearGradient>
          </defs>
          {legend && visible(0) && (
            <Curve
              animated
              area={"url(#" + id + ")"}
              dash={false}
              stroke=""
              d={
                paths[0] +
                "L" +
                ((lines[0].length - 1) / end) * 1000 +
                " 100H0Z"
              }
            />
          )}
          {lines.map(
            (l, i) =>
              visible(i) && (
                <Curve
                  key={i}
                  animated={legend}
                  d={paths[i]}
                  stroke={
                    legend && !i ? "url(#" + id + "edge)" : colours[i % 4]
                  }
                  dash={labels[i] === "Contributions"}
                />
              ),
          )}
        </svg>
        {legend &&
          lines.map((l, i) => {
            const at = idx ?? l.length - 1;
            return (
              visible(i) &&
              at < l.length && (
                <i
                  key={i}
                  className="chartdot"
                  style={{
                    color: colours[i],
                    left: (at / end) * 100 + "%",
                    top: y(l[at]) + "%",
                  }}
                />
              )
            );
          })}
        <div className="axis">
          {Array.from({ length: ticks + 1 }, (_, i) => (
            <span key={i} style={{ left: (100 * i) / ticks + "%" }}>
              {i === 0 && x === "Year"
                ? "Now"
                : (x === "Year" ? "Yr " : "") + Math.round((i * end) / ticks)}
            </span>
          ))}
        </div>
        {idx !== null && (
          <div
            className="cursor"
            style={
              { "--point": (100 * idx) / end + "%" } as React.CSSProperties
            }
          >
            <div
              className="glass"
              style={
                { "--anchor": (100 * idx) / end + "cqi" } as React.CSSProperties
              }
              data-side={idx / end > 0.5 ? "left" : "right"}
            >
              {x} {idx}
              {lines.slice(0, 3).map(
                (l, i) =>
                  visible(i) &&
                  idx < l.length && (
                    <div key={i}>
                      <span>
                        <i style={{ background: colours[i] }} />
                        {labels[i] || "Path " + (i + 1)}
                      </span>{" "}
                      <strong>
                        <Amount>{number(l[idx])}</Amount>
                      </strong>
                    </div>
                  ),
              )}
            </div>
          </div>
        )}
      </div>
      {legend && (
        <div className="legend">
          {labels.map((n, i) => (
            <button
              key={i}
              disabled={labels.length === 1}
              aria-pressed={visible(i)}
              onClick={() =>
                hide(
                  !visible(i)
                    ? hidden.filter((x) => x !== i)
                    : hidden.length >= labels.length - 1
                      ? []
                      : [...hidden, i],
                )
              }
            >
              <i
                style={{
                  borderColor: colours[i],
                  borderTopStyle: n === "Contributions" ? "dashed" : "solid",
                }}
              />
              {n}
            </button>
          ))}
        </div>
      )}
      <span className="sr-only">End values. {describe(null)}</span>
    </div>
  );
}
