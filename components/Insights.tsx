"use client";
import { Amount } from "./Amount";
import Link from "next/link";
import { Lightbulb } from "lucide-react";
import { useState } from "react";
import { useStore } from "@/lib/state";
import { journalInsights, concentration, type Insight } from "@/lib/insights";
import { ledger } from "@/lib/ledger";
import { Currency } from "./ui";
export function Observations({ items }: { items: Insight[] }) {
  return (
    <div className="stack">
      {items.length ? (
        <div className="insightGrid">
          {items.map((x) => (
            <article className="panel insight" key={x.title}>
              <h3>
                <Lightbulb />
                {x.title}
              </h3>
              <strong className="heroValue">
                <Amount>{x.metric}</Amount>
              </strong>
              <small>
                {x.period} · n = {x.n}
              </small>
              <p>{x.detail}</p>
              <Link href={x.href}>Review records →</Link>
            </article>
          ))}
        </div>
      ) : (
        <section className="panel">
          <h2>
            <Lightbulb />
            Build your first insight
          </h2>
          <p>
            Five closed trades in one currency unlock fee and streak analysis.
            Three priced holdings unlock a concentration breakdown.
          </p>
          <div className="row wrap">
            <Link className="button" href="/journal">
              Open journal
            </Link>
            <Link className="button" href="/portfolio">
              Add holdings
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
export default function Insights({ compact = false }: { compact?: boolean }) {
  const { data: d, prefs: p } = useStore(),
    [currency, set] = useState(""),
    c = currency || p.currency;
  const items = [
    ...journalInsights(d.trades.filter((x) => x.currency === c)),
    ...concentration(ledger(d.transactions, d.quotes, c)),
  ];
  return (
    <div className="stack">
      {!compact && (
        <div className="row wrap">
          <Currency value={c} onChange={set} />
          <small>
            Historical observations only. Includes any demo trades you added.
          </small>
        </div>
      )}
      <Observations items={compact ? items.slice(0, 2) : items} />
    </div>
  );
}
