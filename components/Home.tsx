"use client";
import { Amount } from "./Amount";
import Link from "next/link";
import {
  ArrowUpRight,
  Calculator,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  TrendingUp,
  TrendingDown,
  ChartSpline,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useStore, inputs, transfer } from "@/lib/state";
import { byId, portfolioFields, evaluate, validate } from "@/lib/tools";
import { growth, type Values } from "@/lib/math";
import { fmt, simPath } from "@/lib/config";
import Chart from "./Chart";
import { Sessions } from "./Sessions";
import { Fields, Tabs, Modal, Zone } from "./ui";
import { Directory } from "./Directory";
import { SearchTrigger } from "./Shell";
function Today() {
  const zone = useStore((s) => s.prefs.zone),
    [now, set] = useState<Date>();
  useEffect(() => {
    set(new Date());
    const id = setInterval(() => set(new Date()), 10000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="today">
      <span>
        {now?.toLocaleDateString("en-GB", {
          timeZone: zone,
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
      </span>
      <i />
      <time>
        {now?.toLocaleTimeString("en-GB", {
          timeZone: zone,
          hour: "2-digit",
          minute: "2-digit",
        })}
      </time>
      <div className="zone" title="Change timezone">
        {zone.split("/").at(-1)?.replaceAll("_", " ")}
        <ChevronDown size={14} />
        <Zone />
      </div>
    </div>
  );
}
function Projection() {
  const p = useStore((s) => s.prefs),
    [v, edit] = useState(inputs(portfolioFields, p)),
    [show, toggle] = useState(false);
  const years = [5, 10, 20, 30],
    data = growth(v),
    a = data.at(-1)!,
    gain = a.paid ? (a.gain / a.paid) * 100 : 0;
  const [draft, set] = useState(v),
    error = validate(portfolioFields.slice(0, 3), draft);
  const value = fmt(a.value, "$", p.currency, p.locale),
    parts = value.match(/^(.*?)([,.]\d\d)([^\d]*)$/);
  const short = (n: number) =>
    new Intl.NumberFormat(p.locale, {
      style: "currency",
      currency: p.currency,
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(n);
  return (
    <section className="projection panel">
      <div className="between projectHead">
        <h2>
          <ChartSpline />
          Portfolio growth
        </h2>
        <Link
          href={simPath(0)}
          onClick={() => transfer("portfolio", v, p.currency)}
          className="arrow"
        >
          Open simulator <ArrowUpRight />
        </Link>
      </div>
      <div className="between summary">
        <div>
          <small>Projected value · Hypothetical</small>
          <div className="row wrap">
            <strong className="big" key={value}>
              <Amount text={value}>
                {parts ? (
                  <>
                    {parts[1]}
                    <span>
                      {parts[2]}
                      {parts[3]}
                    </span>
                  </>
                ) : (
                  value
                )}
              </Amount>
            </strong>
            {!!a.paid && (
              <span
                title="Gain relative to total contributions"
                className={"badge " + (gain < 0 ? "negative" : "positive")}
              >
                {gain < 0 ? <TrendingDown /> : <TrendingUp />}
                {gain >= 0 ? "+" : ""}
                {gain.toFixed(1)}%
              </span>
            )}
          </div>
        </div>
        <Tabs
          items={years.map((n) => n + "Y")}
          index={years.indexOf(v.years)}
          onChange={(i) => edit({ ...v, years: years[i] })}
        />
      </div>
      <Chart
        lines={[data.map((x) => x.value), data.map((x) => x.paid)]}
        labels={["Portfolio value", "Contributions"]}
        currency={p.currency}
      />
      <button
        className="assumptions"
        onClick={() => {
          set(v);
          toggle(true);
        }}
        aria-label="Edit growth assumptions"
      >
        <span>
          <small>Initial investment</small>
          <Amount>{short(v.initial)}</Amount>
        </span>
        <span>
          <small>Monthly deposit</small>
          <Amount>{short(v.monthly)}</Amount>
        </span>
        <span>
          <small>Annual return</small>
          <Amount>{String(v.rate) + "%"}</Amount>
        </span>
        <i className="glass">
          <SlidersHorizontal />
        </i>
      </button>
      {show && (
        <Modal title="Growth assumptions" close={() => toggle(false)}>
          <Fields
            fields={portfolioFields.slice(0, 3)}
            v={draft}
            change={set}
            currency={p.currency}
          />
          <p>
            Hypothetical effective annual return with month-end contributions,
            before fees and taxes. The gain percentage compares growth with
            total deposits.
          </p>
          {error && <p className="negative">{error}</p>}
          <button
            disabled={!!error}
            className="primary"
            onClick={() => {
              edit(draft);
              toggle(false);
            }}
          >
            Apply assumptions
          </button>
        </Modal>
      )}
    </section>
  );
}
function Quick() {
  const p = useStore((s) => s.prefs),
    [index, tab] = useState(0),
    t = byId(["size", "rr", "percentage"][index]);
  const [draft, set] = useState<Values>(),
    v = draft ?? inputs(t.fields, p),
    { rows, error } = evaluate(t, v);
  return (
    <section className="panel quick">
      <div className="between">
        <h2>
          <Calculator />
          Quick calculator
        </h2>
        <button
          className="icon"
          aria-label="Reset calculator"
          title="Reset"
          onClick={() => set(undefined)}
        >
          <RotateCcw />
        </button>
      </div>
      <Tabs
        items={["Position size", "Risk / reward", "% Change"]}
        index={index}
        onChange={(i) => {
          tab(i);
          set(undefined);
        }}
      />
      <Fields
        fields={t.fields.slice(0, index === 1 ? 3 : 4)}
        v={v}
        change={set}
        currency={p.currency}
      />
      <div className="quickResult" aria-live="polite">
        {rows ? (
          <>
            {rows.slice(0, 2).map(([label, n, u], i) => (
              <div key={label}>
                <small>{label}</small>
                <strong key={n} className={i ? "" : "accent"}>
                  <Amount>{fmt(n, u, p.currency, p.locale)}</Amount>
                </strong>
              </div>
            ))}
          </>
        ) : (
          <span className="negative">{error}</span>
        )}
      </div>
      <div className="between quickFoot">
        <small>
          {index === 2
            ? "Absolute baseline"
            : index === 1
              ? "Long · 10 units · No fees"
              : "Long · Before fees"}
        </small>
        <Link
          className="arrow"
          href={t.href}
          onClick={() => transfer(t.id, v, p.currency)}
        >
          Full calculator <ArrowUpRight />
        </Link>
      </div>
    </section>
  );
}
import { AdSlot } from "./AdSlot";
import { Configure, OverviewSection } from "./Overview";
export default function Home() {
  const { overview, displayName } = useStore((s) => s.prefs);
  const c = useStore((s) => s.prefs.currency),
    ready = useStore((s) => s.ready);
  return (
    <div className="home">
      <div className="intro">
        <div>
          <h1>{displayName ? "Welcome, " + displayName : "Overview"}</h1>
          <Today />
        </div>
        <div className="row overviewSearch">
          <SearchTrigger wide />
          <Configure />
        </div>
      </div>
      {overview.map((k, i) => {
        if (k === "Growth" && overview[i + 1] === "Quick calculator")
          return (
            <div key={k} className="dashboard" inert={!ready}>
              <Projection key={c} />
              <Quick key={"quick" + c} />
            </div>
          );
        if (k === "Quick calculator" && overview[i - 1] === "Growth")
          return null;
        if (k === "Growth") return <Projection key={k + c} />;
        if (k === "Quick calculator") return <Quick key={k + c} />;
        if (k === "Sessions") return <Sessions key={k} />;
        return <OverviewSection name={k} key={k} />;
      })}
      <Directory home />
      <article className="editorial">
        <h2>From a risk budget to a trade plan</h2>
        <div>
          <p>
            A wider stop spreads the same risk budget over fewer units. Use the{" "}
            <Link href={byId("size").href}>position size calculator</Link> to
            include costs and quantity increments, then test the exit price in
            the profit and loss tool. A stop cannot guarantee a fill price.
          </p>
          <p>
            For a longer horizon, compare deposits with hypothetical growth in
            the <Link href={simPath(0)}>portfolio simulator</Link>. Change one
            assumption at a time to see how fees and inflation affect buying
            power.
          </p>
        </div>
      </article>
      <AdSlot placement="home" />
    </div>
  );
}
