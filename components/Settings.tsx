"use client";
import { Appearance } from "./Appearance";
import { useState } from "react";
import { useStore, prefer, update, notify, download } from "@/lib/state";
import { prefsSchema, base, empty, migrate } from "@/lib/data";
import { Currency, Select, Zone, Upload } from "./ui";
export default function Settings() {
  const { prefs: p, data, ready } = useStore();
  const [balance, set] = useState(""),
    [risk, edit] = useState("");
  if (!ready) return <p>Loading settings…</p>;
  return (
    <div className="stack">
      <Appearance />
      <div className="two">
        <section className="panel">
          <h2>Region</h2>
          <label>
            Timezone
            <Zone />
          </label>
          <label>
            Number format
            <Select
              items={prefsSchema.shape.locale.options}
              value={p.locale}
              label="Number format"
              onChange={(locale) =>
                prefer({ locale: prefsSchema.shape.locale.parse(locale) })
              }
            />
          </label>
        </section>
        <section className="panel">
          <h2>Calculation defaults</h2>
          <label>
            Default account and display currency
            <Currency
              value={p.currency}
              onChange={(currency) => {
                set("");
                prefer({ currency, balance: null });
              }}
            />
          </label>
          <small>
            Changing currency clears the default balance. Existing records
            retain their currency. No automatic conversions.
          </small>
          <label>
            Account balance · optional
            <input
              type="number"
              min="0"
              placeholder={String(p.balance ?? "Use example balance")}
              value={balance}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <label>
            Risk per trade (%)
            <input
              type="number"
              placeholder={String(p.risk)}
              value={risk}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <div className="row wrap">
            <button
              className="primary"
              onClick={() => {
                const b = balance ? +balance : p.balance,
                  r = risk ? +risk : p.risk;
                if ((b !== null && (b <= 0 || b > 1e12)) || r < 0 || r > 100)
                  return notify(
                    "Use a positive balance up to 1 trillion and 0–100% risk.",
                  );
                prefer({ risk: r, balance: b });
                notify("Defaults saved");
              }}
            >
              Save defaults
            </button>
            <button
              onClick={() => {
                set("");
                prefer({ balance: null });
              }}
            >
              Clear balance
            </button>
          </div>
        </section>
      </div>
      <section id="data" className="panel">
        <h2>Local data</h2>
        <p>
          Clearing browser storage can erase your work. Backups contain
          unencrypted personal records. Keep them in a private location. Import
          replaces this browser’s data.
        </p>
        <div className="row wrap">
          <button
            onClick={() =>
              download(
                JSON.stringify({ prefs: p, data }, null, 2),
                "backup.json",
              )
            }
          >
            Export all data
          </button>
          <Upload
            label="Import backup"
            onFile={(s) => {
              const raw = JSON.parse(s);
              if (!raw.data) throw Error();
              const restored = migrate(raw.data),
                prefs = prefsSchema.parse(raw.prefs);
              if (
                confirm("Replace all settings and records from this backup?")
              ) {
                prefer(prefs);
                update(restored, true);
                set("");
                edit("");
                notify("Backup loaded");
              }
            }}
          />
          <button
            className="negative"
            onClick={async () => {
              if (
                confirm(
                  "Permanently remove all preferences, trades, layouts, notes and scenarios in this browser?",
                )
              ) {
                prefer(base);
                await update(empty, true);
                try {
                  localStorage.removeItem("basis.prefs");
                } catch {
                  return notify("Storage unavailable");
                }
                location.reload();
              }
            }}
          >
            Clear local data
          </button>
        </div>
      </section>
    </div>
  );
}
