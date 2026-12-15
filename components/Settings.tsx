"use client";
import { Install } from "./Install";
import { Appearance } from "./Appearance";
import { useState, useEffect } from "react";
import { useStore, prefer, update, notify, download } from "@/lib/state";
import { prefsSchema, base, empty, migrate } from "@/lib/data";
import { Currency, Select, Zone, Upload } from "./ui";
export default function Settings() {
  const { prefs: p, data, ready } = useStore();
  const [balance, set] = useState(""),
    [risk, edit] = useState("");
  const [usage, show] = useState(""),
    [due, remind] = useState(false);
  useEffect(() => {
    remind(!p.backupAt || Date.now() - Date.parse(p.backupAt) > 30 * 86400000);
    navigator.storage
      ?.estimate?.()
      .then((x) =>
        show(
          ((x.usage ?? 0) / 1048576).toFixed(1) +
            " MB used across this site, including caches",
        ),
      )
      .catch(() => show("Storage estimate unavailable"));
  }, [p.backupAt]);
  if (!ready) return <p>Loading settings…</p>;
  return (
    <div className="stack">
      <Appearance />
      <Install />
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
          Keep backups below the 100 MB import limit. Large attachments increase
          local storage use.
        </p>
        <small>
          {usage} · {data.trades.length} trades · {data.transactions.length}{" "}
          transactions · {data.scenarios.length} scenarios
        </small>
        {due && (
          <p>
            Backup reminder · Export a private copy every month and before
            clearing browser data.
          </p>
        )}
        {p.backupAt && (
          <small>
            Last export requested {new Date(p.backupAt).toLocaleString()}
          </small>
        )}
        <details>
          <summary>Remove selected data</summary>
          <div className="row wrap">
            {Object.entries({
              Journal: { trades: [], rules: "" },
              Portfolio: { transactions: [], quotes: [], snapshots: [] },
              Library: { history: [], scenarios: [] },
              Profiles: { profiles: [], activeProfile: "" },
              Workspaces: { spaces: empty.spaces, active: 0 },
              "Overview notes": { notes: "" },
            }).map(([k, patch]) => (
              <button
                key={k}
                onClick={() => {
                  if (confirm("Erase " + k + " from this browser?")) {
                    if (k === "Overview notes") prefer({ overviewNote: "" });
                    update(patch);
                    notify(k + " removed");
                  }
                }}
              >
                {k}
              </button>
            ))}
          </div>
        </details>
        <p>
          Clearing browser storage can erase your work. Backups contain
          unencrypted personal records. Keep them in a private location. Import
          replaces this browser’s data.
        </p>
        <div className="row wrap">
          <button
            onClick={() => {
              const backupAt = new Date().toISOString();
              download(
                JSON.stringify(
                  { version: 3, prefs: { ...p, backupAt }, data },
                  null,
                  2,
                ),
                "backup.json",
              );
              prefer({ backupAt });
            }}
          >
            Export all data
          </button>
          <Upload
            label="Import backup"
            onFile={async (s) => {
              const raw = JSON.parse(s);
              if (!raw.data || (raw.version !== undefined && raw.version !== 3))
                throw Error();
              const restored = migrate(raw.data),
                prefs = prefsSchema.parse(raw.prefs);
              if (
                confirm("Replace all settings and records from this backup?")
              ) {
                if (!(await update(restored, true)))
                  return notify(
                    "Backup only loaded in memory. Storage unavailable.",
                  );
                prefer({
                  ...prefs,
                  overviewNote: prefs.overviewNote ?? restored.notes,
                });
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
                  "Permanently remove every BASIS preference and record, including portfolio, profiles, journal, library and workspaces, in this browser?",
                )
              ) {
                if (!(await update(empty, true)))
                  return notify("Unable to clear stored records.");
                prefer({ ...base, overviewNote: "" });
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
