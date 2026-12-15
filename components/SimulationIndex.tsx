import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { sims, simPath } from "@/lib/config";
import { simDescriptions } from "@/lib/pages";
function Preview({ index }: { index: number }) {
  return (
    <svg className="simPreview" viewBox="0 0 300 110" aria-hidden="true">
      <defs>
        <linearGradient id={"ink" + index} x2="1" y2=".25">
          <stop stopColor="var(--compare)" />
          <stop offset="1" stopColor="var(--accent)" />
        </linearGradient>
      </defs>
      {index === 0
        ? Array.from({ length: 16 }, (_, i) => (
            <path
              key={i}
              fill="none"
              d={"M6 96Q210 " + (95 - i * 2) + " 292 " + (90 - i * 5.5)}
              stroke="url(#ink0)"
              opacity={0.18 + i / 22}
              strokeWidth={i === 15 ? 3 : 1.1}
            />
          ))
        : index === 1
          ? Array.from({ length: 13 }, (_, i) => {
              let y = 62;
              const points = Array.from({ length: 51 }, (_, n) => {
                y +=
                  Math.sin((n + 2) * 5.14 + i * 3.8) * 4 +
                  Math.cos((n + i) * 2.81) * 3 +
                  Math.sin(i * 8 + n * 0.203) * 2 +
                  (i - 6) / 8;
                return n * 5.8 + "," + y;
              });
              return (
                <polyline
                  key={i}
                  fill="none"
                  points={points.join(" ")}
                  stroke="url(#ink1)"
                  opacity={0.38 + i / 23}
                  strokeWidth={1.5}
                />
              );
            })
          : Array.from({ length: 85 }, (_, i) => (
              <circle
                key={i}
                cx={10 + (i % 17) * 17.5}
                cy={19 + Math.floor(i / 17) * 18}
                r={6}
                fill={i > 38 && i < 46 ? "var(--accent)" : "url(#ink2)"}
                opacity={
                  i > 38 && i < 46 ? 1 : 0.13 + 0.27 * Math.cos(i * 7) ** 2
                }
              />
            ))}
    </svg>
  );
}
import { byId } from "@/lib/tools";
export function SimulationIndex() {
  return (
    <div className="stack">
      <Link className="panel" href="/simulators/compare">
        <h2>
          Compare strategies <ArrowUpRight />
        </h2>
        <p>
          Two strategies, one seed. Compare returns, drawdowns and the impact of
          fees.
        </p>
      </Link>
      <div className="simIndex">
        {sims.map((name, i) => (
          <Link key={name} className="panel" href={simPath(i)}>
            <Preview index={i} />
            <div>
              <h2>
                {name} <ArrowUpRight />
              </h2>
              <p>{simDescriptions[i]}</p>
            </div>
          </Link>
        ))}
      </div>
      <div className="row wrap">
        {["drawdown", "prop", "fees", "ruin"].map(byId).map((t) => (
          <Link key={t.id} href={t.href} className="button">
            <t.icon />
            {t.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
