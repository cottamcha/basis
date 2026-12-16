"use client";
import { Amount } from "./Amount";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import {
  Plus,
  Check,
  SlidersHorizontal,
  Grid2X2,
  Globe2,
  NotebookPen,
  ChartSpline,
  Star,
  Timer,
  ListChecks,
  ArrowDown,
  ArrowUp,
  ChevronsLeftRight,
  ChevronDown,
  ChevronUp,
  GripVertical,
  X,
} from "lucide-react";
import { byId, evaluate, tools, usesFx } from "@/lib/tools";
import { type Widget, extras, starter, summary } from "@/lib/data";
import { inputs, notify, useStore, update, track, transfer } from "@/lib/state";
import { currencies, fmt } from "@/lib/config";
import { Fields, Select, Modal } from "./ui";
import { Sessions } from "./Sessions";
import { List } from "./Directory";
type WidgetProps = { item: Widget; patch: (p: Partial<Widget>) => void };
function Countdown({ item, patch }: WidgetProps) {
  const [now, set] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const secs = Math.floor((new Date(item.text || "").getTime() - now) / 1000);
  return (
    <>
      <label>
        Deadline · device time
        <input
          type="datetime-local"
          value={item.text ?? ""}
          onChange={(e) => patch({ text: e.target.value })}
        />
      </label>
      <strong className="mono">
        {Number.isNaN(secs)
          ? "Set a date and time"
          : secs <= 0
            ? "Time reached"
            : Math.floor(secs / 86400) +
              "d " +
              (Math.floor(secs / 3600) % 24) +
              "h " +
              (Math.floor(secs / 60) % 60) +
              "m " +
              (secs % 60) +
              "s"}
      </strong>
    </>
  );
}
function Content({ item, patch }: WidgetProps) {
  const { prefs: p, data } = useStore();
  const [symbol, set] = useState(""),
    [price, edit] = useState("");
  const watch = item.watch ?? [],
    t = byId(item.kind);
  if (t) {
    const [code, source] = item.text?.split(" ") ?? [];
    const c = currencies.includes(code) ? code : p.currency,
      q = currencies.includes(source) ? source : c;
    const v = {
      ...inputs(t.fields, p),
      ...Object.fromEntries(
        Object.entries(item.values ?? {}).map(([k, n]) => [k, n ?? NaN]),
      ),
    };
    if (usesFx(t) && c === q) v.fx = 1;
    const { rows, error } = evaluate(t, v);
    return (
      <>
        <small>
          {c} {usesFx(t) ? "· Quote " + q : ""} · Inputs saved with widget
        </small>
        <Fields
          fields={t.fields.filter((x) => x.key !== "fx" || q !== c)}
          v={v}
          currency={c}
          quote={q}
          change={(n) => {
            if (Object.values(n).every(Number.isFinite))
              patch({ values: n, text: c + " " + q });
            else
              patch({
                values: Object.fromEntries(
                  Object.entries(n).map(([k, x]) => [
                    k,
                    Number.isFinite(x) ? x : null,
                  ]),
                ),
                text: c + " " + q,
              });
          }}
        />
        {rows ? (
          <div className="result">
            <small>{rows[0][0]}</small>
            <strong className="lime">
              <Amount>{fmt(rows[0][1], rows[0][2], c, p.locale)}</Amount>
            </strong>
          </div>
        ) : (
          <p className="negative">{error}</p>
        )}
        <div className="between">
          <button onClick={() => patch({ values: undefined, text: undefined })}>
            Reset
          </button>
          <Link href={t.href} onClick={() => transfer(t.id, v, c, q)}>
            Full calculator ↗
          </Link>
        </div>
      </>
    );
  }
  switch (item.kind) {
    case "Market sessions":
      return <Sessions />;
    case "Personal notes":
      return (
        <textarea
          aria-label="Personal notes"
          maxLength={10000}
          rows={7}
          placeholder="Write a private note…"
          value={item.text ?? ""}
          onChange={(e) => patch({ text: e.target.value })}
        />
      );
    case "Favourite tools":
      return p.fav.length ? (
        <List items={p.fav.map(byId)} />
      ) : (
        <Link href="/tools">Star tools to pin them here →</Link>
      );
    case "Countdown":
      return <Countdown {...{ item, patch }} />;
    case "Journal summary": {
      const s = summary(data.trades.filter((t) => t.currency === p.currency));
      return (
        <>
          {s.closed.length ? (
            <div className="result">
              {s.closed.length} closed · {fmt(s.rate, "%")} wins
              <strong>
                <Amount>
                  {fmt(s.total, "$", p.currency, p.locale) + " " + p.currency}
                </Amount>
              </strong>
            </div>
          ) : (
            <p>No closed trades in {p.currency}.</p>
          )}
          <Link href="/journal">Open journal →</Link>
        </>
      );
    }
    default:
      return (
        <>
          <small>Manual prices only · New prices in {p.currency}</small>
          {watch.map((a, i) => (
            <div className="row" key={i}>
              <span className="grow">
                {a.name} · {a.currency}
              </span>
              <label>
                Manual price
                <input
                  type="number"
                  step="any"
                  value={a.price}
                  min={0}
                  onChange={(e) => {
                    const price = e.target.valueAsNumber;
                    if (price >= 0 && price <= 1e15)
                      patch({
                        watch: watch.map((b, j) =>
                          j === i ? { ...b, price } : b,
                        ),
                      });
                  }}
                />
              </label>
              <button
                aria-label="Remove instrument"
                onClick={() => patch({ watch: watch.filter((x) => x !== a) })}
              >
                <X />
              </button>
            </div>
          ))}
          <div className="fields">
            <label>
              Symbol
              <input
                maxLength={40}
                value={symbol}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <label>
              Manual price
              <input
                step="any"
                type="number"
                value={price}
                onChange={(e) => edit(e.target.value)}
              />
            </label>
          </div>
          <button
            disabled={!symbol.trim() || !price || +price < 0 || +price > 1e15}
            onClick={() => {
              patch({
                watch: [
                  ...watch,
                  { name: symbol.trim(), price: +price, currency: p.currency },
                ],
              });
              set("");
              edit("");
            }}
          >
            Add instrument
          </button>
        </>
      );
  }
}
export default function Workspace() {
  const {
    data: { spaces, active },
    ready,
  } = useStore();
  const [kind, choose] = useState("Position Size"),
    [editing, toggle] = useState(false),
    [gallery, show] = useState(false),
    [q, query] = useState(""),
    [over, highlight] = useState(""),
    [drag, dragging] = useState("");
  const grid = useRef<HTMLDivElement>(null);
  if (!ready) return <div className="loading">Loading workspace…</div>;
  const space = spaces[active],
    ws = space.widgets;
  const save = (widgets: Widget[]) =>
    update({
      spaces: spaces.map((s, i) => (i === active ? { ...s, widgets } : s)),
    });
  function animate(action: () => void) {
    const cards = Array.from(grid.current?.children ?? []);
    const before = cards.map((el) => el.getBoundingClientRect());
    action();
    if (
      useStore.getState().prefs.reduceMotion ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    requestAnimationFrame(() =>
      cards.forEach((el, i) => {
        const rect = el.getBoundingClientRect(),
          x = before[i].left - rect.left,
          y = before[i].top - rect.top;
        if (x || y)
          el.animate(
            [
              { transform: "translate(" + x + "px," + y + "px)" },
              { transform: "translate(0,0)" },
            ],
            { duration: 280, easing: "cubic-bezier(.2,.85,.3,1)" },
          );
      }),
    );
  }
  function move(from: number, to: number) {
    if (from < 0 || from >= ws.length || to < 0 || to >= ws.length) return;
    const copy = ws.slice();
    copy.splice(to, 0, ...copy.splice(from, 1));
    animate(() => save(copy));
  }
  function add(name: string) {
    const id = crypto.randomUUID();
    save([
      ...ws,
      {
        kind: tools.find((t) => t.name === name)?.id ?? name,
        id,
        wide: name === "Market sessions",
        closed: false,
      },
    ]);
    track("widget_added");
    show(false);
    query("");
    notify(name + " added");
    requestAnimationFrame(() =>
      document
        .getElementById("widget-" + id)
        ?.scrollIntoView({ block: "center" }),
    );
  }
  const items = [...extras, ...tools.map((t) => t.name)];
  return (
    <div className="stack">
      <div className="workbar glass between wrap">
        <div className="row wrap">
          <select
            aria-label="Workspace"
            value={active}
            onChange={(e) => update({ active: +e.target.value })}
          >
            {spaces.map((s, i) => (
              <option key={i} value={i}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            className="icon"
            aria-label="New workspace"
            title="New workspace"
            onClick={() => {
              const name = prompt("Workspace name")?.trim().slice(0, 80);
              if (name) {
                update({
                  spaces: [...spaces, { name, widgets: starter() }],
                  active: spaces.length,
                });
                track("workspace_created");
              }
            }}
          >
            <Plus />
          </button>
          <button aria-pressed={editing} onClick={() => toggle(!editing)}>
            {editing ? <Check /> : <SlidersHorizontal />}
            {editing ? "Done" : "Edit layout"}
          </button>
        </div>
        <div className="row wrap">
          <Select label="Widget" items={items} value={kind} onChange={choose} />
          <button className="primary" onClick={() => add(kind)}>
            <Plus />
            Add widget
          </button>
          <button
            aria-label="Widget gallery"
            title="Widget gallery"
            onClick={() => show(true)}
            className="icon"
          >
            <Grid2X2 />
          </button>
        </div>
      </div>
      {editing && (
        <div className="between wrap">
          <p>
            Drag a heading or use the arrows to reorder. Changes save on this
            device.
          </p>
          <div className="row wrap">
            <button onClick={() => show(true)}>Browse gallery</button>
            <button
              onClick={() => {
                if (
                  confirm(
                    "Replace this layout and its widget data with the starter layout?",
                  )
                )
                  save(starter());
              }}
            >
              Reset layout
            </button>
          </div>
        </div>
      )}
      {!ws.length && (
        <section className="panel empty">
          <Grid2X2 />
          <h2>Build your workspace</h2>
          <p>Start with a calculator, a countdown or space for your ideas.</p>
          <button className="primary" onClick={() => show(true)}>
            Explore widgets
          </button>
        </section>
      )}
      <div ref={grid} className={"two widgets " + (editing ? "editing" : "")}>
        {ws.map((item, i) => {
          const patch = (p: Partial<Widget>) =>
            save(ws.map((w) => (w === item ? { ...w, ...p } : w)));
          return (
            <section
              id={"widget-" + item.id}
              key={active + "-" + item.id}
              className={
                "panel " +
                (item.wide ? "wide " : "") +
                (over === item.id ? "over " : "") +
                (drag === item.id ? "dragging" : "")
              }
              onDragOver={(e) => {
                e.preventDefault();
                if (drag) highlight(item.id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                move(
                  ws.findIndex(
                    (w) =>
                      w.id === e.dataTransfer.getData("application/widget"),
                  ),
                  i,
                );
                highlight("");
                dragging("");
              }}
            >
              <div className="between wrap widgetHead">
                <h3
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("application/widget", item.id);
                    dragging(item.id);
                  }}
                  onDragEnd={() => {
                    dragging("");
                    highlight("");
                  }}
                >
                  <GripVertical size={17} />
                  {byId(item.kind)?.name ?? item.kind}
                </h3>
                <div className="controls">
                  <button
                    className="icon"
                    aria-label="Move up"
                    disabled={!i}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    className="icon"
                    aria-label="Move down"
                    disabled={i === ws.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown />
                  </button>
                  {editing && (
                    <>
                      <button
                        className="icon resize"
                        aria-label="Toggle width"
                        title={item.wide ? "Half width" : "Full width"}
                        onClick={() =>
                          animate(() => patch({ wide: !item.wide }))
                        }
                      >
                        <ChevronsLeftRight />
                      </button>
                      <button
                        className="icon negative"
                        aria-label="Remove widget"
                        onClick={() => {
                          if (confirm("Remove this widget and its contents?"))
                            save(ws.filter((w) => w !== item));
                        }}
                      >
                        <X />
                      </button>
                    </>
                  )}
                  <button
                    className="icon"
                    aria-label={item.closed ? "Expand" : "Collapse"}
                    onClick={() => patch({ closed: !item.closed })}
                  >
                    {item.closed ? <ChevronDown /> : <ChevronUp />}
                  </button>
                </div>
              </div>
              {!item.closed && <Content {...{ item, patch }} />}
              {editing && (
                <button
                  className="resize widthHandle"
                  onClick={() => animate(() => patch({ wide: !item.wide }))}
                >
                  <ChevronsLeftRight />
                  {item.wide ? "Half width" : "Full width"}
                </button>
              )}
            </section>
          );
        })}
      </div>
      {gallery && (
        <Modal title="Widget gallery" close={() => show(false)}>
          <input
            type="search"
            aria-label="Find widgets"
            data-initial-focus
            placeholder="Find widgets…"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
          <div className="gallery">
            {items
              .filter((n) => n.toLowerCase().includes(q.toLowerCase()))
              .map((n, i) => {
                const tool = tools.find((t) => t.name === n),
                  Icon =
                    tool?.icon ??
                    [Globe2, NotebookPen, ChartSpline, Star, Timer, ListChecks][
                      extras.indexOf(n)
                    ] ??
                    Grid2X2;
                return (
                  <button key={i} onClick={() => add(n)}>
                    <Icon />
                    <strong>{n}</strong>
                    <small>{tool?.category ?? "Personal"}</small>
                    <Plus />
                  </button>
                );
              })}
            {!items.some((n) => n.toLowerCase().includes(q.toLowerCase())) && (
              <p>No matching widgets.</p>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
