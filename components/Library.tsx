"use client";
import { Amount } from "./Amount";
import { useState } from "react";
import Link from "next/link";
import { BookMarked } from "lucide-react";
import {
  useStore,
  update,
  prefer,
  download,
  notify,
  track,
  transfer,
} from "@/lib/state";
import { type Scenario } from "@/lib/data";
import { byId } from "@/lib/tools";
import { fmt } from "@/lib/config";
import { Modal, Tabs } from "./ui";
import { growth } from "@/lib/math";
import Chart from "./Chart";
export function Comparison({ a, b }: { a: Scenario; b: Scenario }) {
  const t = byId(a.id),
    c = a.currency;
  if (a.id !== b.id || c !== b.currency || a.quote !== b.quote)
    return <p>Match both currencies and the calculator before comparing.</p>;
  const rows = t.calculate(a.values),
    other = t.calculate(b.values);
  return (
    <div className="stack">
      <div className="comparePair">
        <h3>
          A ·{" "}
          <span>
            {a.name} · {c}
          </span>
        </h3>
        <h3>
          B · {b.name} · {c}
        </h3>
      </div>
      {rows.map(([label, n, u]) => {
        const match = other.find((r) => r[0] === label);
        if (!match) return <p key={label}>{label} · unavailable for B</p>;
        const m = match[1],
          max = Math.max(Math.abs(n), Math.abs(m), 1e-12);
        return (
          <div className="stack" key={label}>
            <div className="between wrap">
              <strong>{label}</strong>
              <small>Δ {fmt(m - n, u === "%" ? " pp" : u, c)}</small>
            </div>
            <div className="comparePair">
              {[n, m].map((x, j) => (
                <div key={j} className="compareBar">
                  <i
                    style={{
                      width: (Math.abs(x) * 100) / max + "%",
                      background: j ? "var(--compare)" : "var(--accent)",
                    }}
                  />
                  <Amount>{(j ? "B" : "A") + " · " + fmt(x, u, c)}</Amount>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      <small>
        A is the first selection. Bars show magnitude. Only metrics available
        for A are listed. Differences use B minus A.
      </small>
      {t.chart && (
        <Chart
          currency={c}
          labels={["A", "B"]}
          lines={[a, b].map((s, i) =>
            growth(
              t.id === "investment"
                ? s.values
                : { ...s.values, monthly: 0, rate: (i ? other : rows)[2][1] },
            ).map((p) => p.value),
          )}
        />
      )}
    </div>
  );
}
export function Restore({ s }: { s: Scenario }) {
  return (
    <Link
      prefetch={false}
      className="button"
      href={byId(s.id).href}
      onClick={() => transfer(s.id, s.values, s.currency, s.quote, s.profile)}
    >
      Restore inputs
    </Link>
  );
}
export default function Library() {
  const { prefs: p, data: d, ready } = useStore();
  const [tab, switchTab] = useState(0),
    [q, query] = useState(""),
    [tool, filter] = useState(""),
    [profile, who] = useState(""),
    [date, when] = useState(""),
    [chosen, choose] = useState<Scenario>(),
    [second, pair] = useState<Scenario>();
  const key = tab ? "history" : "scenarios",
    list = d[key];
  const items = list
    .filter(
      (x) =>
        (!profile || x.profile === profile) &&
        (!tool || x.id === tool) &&
        (!date || (x.created && localDate(x.created) === date)) &&
        [x.name, x.notes, byId(x.id).title]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .slice()
    .reverse();
  function change(s: Scenario, patch?: Partial<Scenario>) {
    update({
      [key]: patch
        ? list.map((x) => (x === s ? { ...s, ...patch } : x))
        : list.filter((x) => x !== s),
    });
    choose(undefined);
  }
  return (
    <div className="stack" inert={!ready}>
      <div className="between wrap">
        <Tabs
          items={["Saved", "History"]}
          index={tab}
          onChange={(i) => {
            switchTab(i);
            choose(undefined);
          }}
        />
        <label className="inline">
          <input
            type="checkbox"
            checked={p.history}
            onChange={() => prefer({ history: !p.history })}
          />
          Keep last 100 calculations
        </label>
      </div>
      <div className="row wrap vfilters">
        <input
          aria-label="Search calculations"
          placeholder="Search names, tools or notes…"
          value={q}
          onChange={(e) => query(e.target.value)}
        />
        <select
          aria-label="Filter tool"
          value={tool}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">Every tool</option>
          {Array.from(new Set(list.map((s) => s.id)), (id) => (
            <option key={id} value={id}>
              {byId(id).name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter profile"
          value={profile}
          onChange={(e) => who(e.target.value)}
        >
          <option value="">All profiles</option>
          {d.profiles.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          aria-label="Calculation date"
          value={date}
          onChange={(e) => when(e.target.value)}
        />
      </div>
      {!items.length && (
        <div className="panel">
          <h2>
            <BookMarked />
            No matching calculations
          </h2>
          <p>
            {tab
              ? "With history enabled, valid changes on a calculator page are recorded after two seconds of inactivity."
              : "Choose Save in a calculator to keep a scenario. Clear filters to see all saved work."}
          </p>
          <Link prefetch={false} href="/tools">
            Explore calculators →
          </Link>
        </div>
      )}
      {chosen && (
        <div className="panel">
          <div className="between wrap">
            <h2>Compare with {chosen.name}</h2>
            <button onClick={() => choose(undefined)}>Close comparison</button>
          </div>
          <p>Choose another calculation with the same tool and currencies.</p>
        </div>
      )}
      {chosen && second && (
        <Modal title="Scenario comparison" close={() => pair(undefined)}>
          <Comparison a={chosen} b={second} />
        </Modal>
      )}
      {items.map((s, i) => {
        const t = byId(s.id),
          r = t.calculate(s.values)[0],
          compatible =
            chosen &&
            chosen !== s &&
            chosen.id === s.id &&
            chosen.currency === s.currency &&
            chosen.quote === s.quote;
        return (
          <section
            className="panel"
            id={tab ? undefined : "saved-" + d.scenarios.indexOf(s)}
            key={i}
          >
            <div className="between wrap">
              <h2>
                <t.icon />
                {s.name}
              </h2>
              <strong className="accent">
                <Amount>{fmt(r[1], r[2], s.currency, p.locale)}</Amount>
              </strong>
            </div>
            <small>
              {t.name} · {s.currency} ·{" "}
              {s.created ? new Date(s.created).toLocaleString() : "Legacy save"}{" "}
              {s.profile
                ? " · " +
                  (d.profiles.find((x) => x.id === s.profile)?.name ??
                    "Deleted profile")
                : ""}
            </small>
            <p>{s.notes}</p>
            <div className="row wrap">
              <Restore s={s} />
              <button
                disabled={!!chosen && !compatible}
                onClick={() => (chosen ? pair(s) : choose(s))}
              >
                {chosen === s ? "Selected" : "Compare"}
              </button>
              <button
                onClick={() => {
                  const name = prompt(
                    tab ? "Save as" : "Duplicate as",
                    s.name + (tab ? "" : " copy"),
                  )
                    ?.trim()
                    .slice(0, 100);
                  if (name) {
                    update({
                      scenarios: [
                        ...d.scenarios,
                        { ...s, name, created: new Date().toISOString() },
                      ],
                    });
                    track("scenario_saved");
                    notify("Scenario saved");
                  }
                }}
              >
                {tab ? "Save" : "Duplicate"}
              </button>
              {!tab && (
                <button
                  onClick={() => {
                    const name = prompt("Scenario name", s.name)
                      ?.trim()
                      .slice(0, 100);
                    if (name) change(s, { name });
                  }}
                >
                  Rename
                </button>
              )}
              <button
                onClick={() => {
                  const notes = prompt("Calculation notes", s.notes);
                  if (notes !== null)
                    change(s, { notes: notes.slice(0, 10000) });
                }}
              >
                Notes
              </button>
              <button
                onClick={() =>
                  download(
                    JSON.stringify(
                      { ...s, results: t.calculate(s.values) },
                      null,
                      2,
                    ),
                    "calculation.json",
                  )
                }
              >
                Export
              </button>
              <button
                className="negative"
                onClick={() => {
                  if (confirm("Delete this calculation?")) change(s);
                }}
              >
                Delete
              </button>
            </div>
          </section>
        );
      })}
      {!!items.length && (
        <div className="row wrap">
          <button
            onClick={() =>
              download(JSON.stringify(items, null, 2), "library.json")
            }
          >
            Export matches
          </button>
          {!!tab && (
            <button
              onClick={() => {
                if (confirm("Clear all automatic history?")) {
                  update({ history: [] });
                  choose(undefined);
                }
              }}
            >
              Clear history
            </button>
          )}
        </div>
      )}
    </div>
  );
}
function localDate(stamp: string) {
  const d = new Date(stamp);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
