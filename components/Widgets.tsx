"use client";
import { Amount } from "./Amount";
import { useEffect, useState } from "react";
import { applyAppearance, tones } from "@/lib/appearance";
import { byId, defaults, evaluate } from "@/lib/tools";
import { supported } from "@/lib/embed";
import { siteOrigin } from "@/lib/site";
import { brand, currencies, fmt } from "@/lib/config";
import { copy, track } from "@/lib/state";
import { Currency, Fields, Select } from "./ui";
export function Embed({ id }: { id: string }) {
  const t = byId(id),
    [v, edit] = useState(defaults(t.fields)),
    [c, set] = useState("USD"),
    { rows, error } = evaluate(t, v);
  useEffect(() => {
    const params = new URLSearchParams(location.search),
      currency = params.get("currency") || "USD";
    set(currencies.includes(currency) ? currency : "USD");
    applyAppearance(
      {
        preset: "Custom",
        custom: params.get("accent") ?? "",
        theme: params.get("theme") === "light" ? "light" : "dark",
        density:
          params.get("density") === "compact" ? "compact" : "comfortable",
      },
      tones,
    );
  }, []);
  return (
    <section className="panel embed">
      <h2>
        <t.icon />
        {t.name} · {c}
      </h2>
      <Fields fields={t.fields} v={v} change={edit} currency={c} />
      {rows ? (
        <div className="resultGrid" aria-live="polite">
          {rows.map(([k, x, u]) => (
            <div className="result" key={k}>
              <small>{k}</small>
              <strong>
                <Amount>{fmt(x, u, c)}</Amount>
              </strong>
            </div>
          ))}
        </div>
      ) : (
        <p role="alert">{error}</p>
      )}
      <small>{t.assumption}</small>
      <a target="_blank" rel="noopener noreferrer" href={t.href}>
        Powered by BASIS ↗
      </a>
    </section>
  );
}
export default function Widgets() {
  const [origin, setOrigin] = useState(brand.url);
  useEffect(() => setOrigin(siteOrigin(location.origin)), []);
  const [id, select] = useState("compound"),
    [theme, mode] = useState("dark"),
    [accent, color] = useState("#81cfff"),
    [currency, unit] = useState("USD"),
    [density, space] = useState("comfortable"),
    [width, resize] = useState(560);
  const t = byId(id),
    path =
      "/embed/" +
      id +
      "?" +
      new URLSearchParams({ theme, accent, currency, density }),
    src = new URL(path, origin).href;
  const code =
    '<iframe src="' +
    src.replaceAll("&", "&amp;") +
    '" title="' +
    t.title +
    '" width="' +
    width +
    '" height="760" style="border:0;max-width:100%" loading="lazy" referrerpolicy="no-referrer"></iframe>';
  return (
    <div className="two">
      <section className="panel">
        <h2>Configure widget</h2>
        <label>
          Calculator
          <select value={id} onChange={(e) => select(e.target.value)}>
            {supported.map(byId).map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <div className="fields">
          <label>
            Theme
            <Select
              label="Theme"
              items={["dark", "light"]}
              value={theme}
              onChange={mode}
            />
          </label>
          <label>
            Accent
            <input
              type="color"
              value={accent}
              onChange={(e) => color(e.target.value)}
            />
          </label>
          <label>
            Currency
            <Currency value={currency} onChange={unit} />
          </label>
          <label>
            Density
            <Select
              label="Density"
              items={["comfortable", "compact"]}
              value={density}
              onChange={space}
            />
          </label>
        </div>
        <label>
          Width · {width}px
          <input
            type="range"
            min={280}
            max={960}
            value={width}
            onChange={(e) => resize(+e.target.value)}
          />
        </label>
        <textarea aria-label="Embed code" readOnly rows={6} value={code} />
        <button
          className="primary"
          onClick={async () => {
            if (await copy(code)) track("embed_copied");
          }}
        >
          Copy embed code
        </button>
        <small>
          The preview fits this column. Widgets start with example inputs and do
          not open the personal data store.
        </small>
      </section>
      <iframe
        title="Widget preview"
        src={path}
        width={width}
        height={760}
        style={{ borderRadius: 24, maxWidth: "100%" }}
      />
    </div>
  );
}
