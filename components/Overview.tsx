"use client";
import { Amount } from "./Amount";
import { useState } from "react";
import Link from "next/link";
import { ArrowUp, ArrowDown, SlidersHorizontal } from "lucide-react";
import { initialSections, sections, summary } from "@/lib/data";
import { prefer, useStore } from "@/lib/state";
import { ledger } from "@/lib/ledger";
import { fmt } from "@/lib/config";
import { byId } from "@/lib/tools";
import { Modal } from "./ui";
import { List } from "./Directory";
import { Clocks } from "./Atlas";
import Insights from "./Insights";
import { Restore } from "./Library";
export function Configure() {
  const [open, set] = useState(false),
    { overview: o, displayName } = useStore((s) => s.prefs);
  function move(i: number, j: number) {
    const next = o.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    prefer({ overview: next });
  }
  return (
    <>
      <button
        className="icon glass"
        aria-label="Customise overview"
        onClick={() => set(true)}
      >
        <SlidersHorizontal />
      </button>
      {open && (
        <Modal title="Customise overview" close={() => set(false)}>
          <label>
            Display name
            <input
              value={displayName}
              maxLength={40}
              onChange={(e) => prefer({ displayName: e.target.value })}
            />
          </label>
          {[...o, ...sections.filter((k) => !o.includes(k))].map((k, i) => (
            <div key={k} className="between wrap">
              <label className="inline">
                <input
                  type="checkbox"
                  checked={o.includes(k)}
                  onChange={() =>
                    prefer({
                      overview: o.includes(k)
                        ? o.filter((x) => x !== k)
                        : [...o, k],
                    })
                  }
                />
                {k}
              </label>
              {i < o.length && (
                <div className="row">
                  <button
                    className="icon"
                    aria-label={"Raise " + k}
                    disabled={!i}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    className="icon"
                    aria-label={"Lower " + k}
                    disabled={i === o.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown />
                  </button>
                </div>
              )}
            </div>
          ))}
          <button onClick={() => prefer({ overview: initialSections })}>
            Restore sections
          </button>
        </Modal>
      )}
    </>
  );
}
export function OverviewSection({ name }: { name: string }) {
  const { data: d, prefs: p } = useStore(),
    c = p.currency,
    head = <h2>{name === "Insights" ? "BASIS Insights" : name}</h2>;
  if (name === "Favourites" || name === "Frequent tools") {
    const ids =
      name === "Favourites"
        ? p.fav
        : Object.keys(p.counts)
            .filter(
              (k) => !p.overview.includes("Favourites") || !p.fav.includes(k),
            )
            .sort((a, b) => p.counts[b] - p.counts[a])
            .slice(0, 6);
    if (!ids.length)
      return name === "Favourites" ? null : (
        <p>Open a calculator to start tracking frequent tools.</p>
      );
    return (
      <div className="stack">
        {head}
        <List items={ids.map(byId)} />
      </div>
    );
  }
  if (name === "Portfolio") {
    const a = ledger(d.transactions, d.quotes, c);
    return (
      <section className="panel">
        {head}
        <strong className="heroValue">
          <Amount>
            {a.value === null ? "Awaiting marks" : fmt(a.value, "$", c)}
          </Amount>
        </strong>
        <small>
          Manual value · {c} · Net contributions {fmt(a.contributed, "$", c)}
        </small>
        <Link href="/portfolio">Manage holdings →</Link>
      </section>
    );
  }
  if (name === "Journal") {
    const s = summary(d.trades.filter((t) => t.currency === c));
    return (
      <section className="panel">
        {head}
        <strong className="heroValue">
          <Amount>{fmt(s.total, "$", c)}</Amount>
        </strong>
        <small>
          {s.closed.length} realised trades · {c}
        </small>
        <Link href="/journal">Review journal →</Link>
      </section>
    );
  }
  if (name === "Insights")
    return (
      <div className="stack">
        {head}
        <Insights compact />
      </div>
    );
  if (name === "Clocks")
    return (
      <section className="panel">
        <Clocks />
      </section>
    );
  if (name === "Notes")
    return (
      <section className="panel">
        <label>
          Personal notes
          <textarea
            value={p.overviewNote ?? d.notes}
            maxLength={10000}
            onChange={(e) => prefer({ overviewNote: e.target.value })}
          />
        </label>
      </section>
    );
  const items = name === "Saved scenarios" ? d.scenarios : d.history;
  return (
    <section className="panel">
      {head}
      {!items.length && (
        <p>
          {name === "Saved scenarios"
            ? "Save a calculation to pin it here."
            : "Enable history in the library to record completed edits."}
        </p>
      )}
      {items
        .slice(-4)
        .reverse()
        .map((s, i) => (
          <div className="between wrap" key={i}>
            {s.name} · {s.currency}
            <Restore s={s} />
          </div>
        ))}
      <Link href="/library">Open library →</Link>
    </section>
  );
}
