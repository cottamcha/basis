"use client";
import { memo, useEffect, useRef, type ReactNode } from "react";
import { Star, X, Plus, Minus } from "lucide-react";
import { currencies, symbol } from "@/lib/config";
import { type Field } from "@/lib/tools";
import { zones } from "@/lib/data";
import { useStore, prefer, track } from "@/lib/state";
import type { Values } from "@/lib/math";
export function Select({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly string[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {items.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
export function Currency({
  value,
  onChange,
  label = "Account currency",
}: {
  value: string;
  onChange: (s: string) => void;
  label?: string;
}) {
  return <Select {...{ value, onChange, label }} items={currencies} />;
}
export const Zone = memo(function Zone() {
  const zone = useStore((s) => s.prefs.zone);
  return (
    <Select
      label="Timezone"
      items={zones}
      value={zone}
      onChange={(zone) => prefer({ zone })}
    />
  );
});
export function Fields({
  fields,
  v,
  change,
  currency,
  quote,
}: {
  fields: Field[];
  v: Values;
  change: (v: Values) => void;
  currency: string;
  quote?: string;
}) {
  return (
    <div className="fields">
      {fields.map((x) => {
        const c =
          quote && ["entry", "exit", "amount"].includes(x.key)
            ? quote
            : currency;
        const step = x.integer
          ? 1
          : x.unit === "%"
            ? 0.1
            : x.key === "pip"
              ? 0.0001
              : x.unit === "$" && Math.abs(v[x.key]) < 10
                ? 0.01
                : 1;
        const bump = (delta: number) =>
          edit(
            Math.max(
              x.min,
              Math.min(
                x.max,
                Number(
                  (
                    (Number.isFinite(v[x.key]) ? v[x.key] : x.value) +
                    step * delta
                  ).toPrecision(14),
                ),
              ),
            ),
          );
        const edit = (n: number) => change({ ...v, [x.key]: n });
        return (
          <div
            className={
              "field" +
              (!x.options && String(v[x.key]).length > 8 ? " longInput" : "")
            }
            key={x.key}
          >
            <span>{x.label}</span>
            {x.key === "side" && x.options ? (
              <div className="direction" role="group" aria-label={x.label}>
                {[1, -1].map((n) => (
                  <button
                    key={n}
                    aria-pressed={v[x.key] === n}
                    onClick={() => edit(n)}
                  >
                    {x.options![n]}
                  </button>
                ))}
              </div>
            ) : x.options ? (
              <select
                aria-label={x.label}
                value={v[x.key]}
                onChange={(e) => edit(+e.target.value)}
              >
                {Object.entries(x.options).map(([k, n]) => (
                  <option key={k} value={k}>
                    {n}
                  </option>
                ))}
              </select>
            ) : (
              <div className="input">
                {x.unit === "$" && <span aria-hidden>{symbol(c)}</span>}
                <input
                  type="number"
                  inputMode={
                    x.min < 0 ? undefined : x.integer ? "numeric" : "decimal"
                  }
                  aria-label={x.label}
                  min={x.min}
                  max={x.max}
                  step={x.integer ? 1 : "any"}
                  value={Number.isFinite(v[x.key]) ? v[x.key] : ""}
                  onChange={(e) => edit(e.target.valueAsNumber)}
                />
                {x.unit !== "$" && x.unit && <span aria-hidden>{x.unit}</span>}
                <div
                  className="steppers"
                  role="group"
                  title={x.label + " precision controls"}
                >
                  <button
                    type="button"
                    aria-label={"Decrease by " + step}
                    title={"Decrease " + x.label}
                    onClick={() => bump(-1)}
                  >
                    <Minus />
                  </button>
                  <button
                    type="button"
                    aria-label={"Increase by " + step}
                    title={"Increase " + x.label}
                    onClick={() => bump(1)}
                  >
                    <Plus />
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
export function Favourite({ id }: { id: string }) {
  const fav = useStore((s) => s.prefs.fav),
    on = fav.includes(id);
  return (
    <button
      className={"icon " + (on ? "lime" : "")}
      aria-label={on ? "Remove favourite" : "Add favourite"}
      aria-pressed={on}
      onClick={() => {
        prefer({ fav: on ? fav.filter((x) => x !== id) : [...fav, id] });
        if (!on) track("tool_favourited");
      }}
    >
      <Star fill={on ? "currentColor" : "none"} />
    </button>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLInputElement>("[data-initial-focus]")?.focus({
      preventScroll: true,
    });
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section className="stack">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Tabs({
  items,
  index,
  onChange,
}: {
  items: string[];
  index: number;
  onChange: (i: number) => void;
}) {
  return (
    <div
      className="tabs"
      style={
        { "--index": index, "--count": items.length } as React.CSSProperties
      }
    >
      {items.map((x, i) => (
        <button key={x} aria-pressed={i === index} onClick={() => onChange(i)}>
          {x}
        </button>
      ))}
    </div>
  );
}
export function Upload({
  label,
  onFile,
}: {
  label: string;
  onFile: (s: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button onClick={() => ref.current?.click()}>{label}</button>
      <input
        hidden
        ref={ref}
        type="file"
        aria-label={label}
        accept=".csv,.json"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file)
            try {
              if (file.size > 100000000) throw Error();
              await onFile(await file.text());
            } catch {
              alert(
                "Invalid file. Check the format, schema and size (100 MB maximum).",
              );
            }
        }}
      />
    </>
  );
}
