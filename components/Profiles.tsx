"use client";
import { Amount } from "./Amount";
import { useState } from "react";
import {
  Wallet,
  CandlestickChart,
  GraduationCap,
  ChartPie,
  Bitcoin,
} from "lucide-react";
import { useStore, update, download, notify, track } from "@/lib/state";
import { type Profile, profileSchema } from "@/lib/data";
import { fmt } from "@/lib/config";
import { Currency, Modal, Select } from "./ui";
const symbols = {
  Wallet,
  Trading: CandlestickChart,
  Practice: GraduationCap,
  Investing: ChartPie,
  Crypto: Bitcoin,
};
export function ProfileSwitch() {
  const { profiles, activeProfile } = useStore((s) => s.data);
  return profiles.length ? (
    <label>
      Active profile
      <select
        value={activeProfile}
        onChange={(e) => update({ activeProfile: e.target.value })}
      >
        <option value="">No profile</option>
        {profiles.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name} · {x.currency}
          </option>
        ))}
      </select>
    </label>
  ) : null;
}
export default function Profiles() {
  const { data: d, prefs: p, ready } = useStore();
  const [v, edit] = useState<Profile>();
  async function save(x: Profile) {
    const parsed = profileSchema.safeParse(x);
    if (!parsed.success)
      return alert(
        parsed.error.issues[0].path.join(".") +
          " · " +
          parsed.error.issues[0].message,
      );
    const found = d.profiles.some((a) => a.id === x.id);
    const ok = await update({
      profiles: found
        ? d.profiles.map((a) => (a.id === x.id ? parsed.data : a))
        : [...d.profiles, parsed.data],
      activeProfile: x.id,
    });
    if (!found) track("profile_created");
    edit(undefined);
    notify(
      ok
        ? "Profile saved and selected"
        : "Only held in this tab. Export a backup.",
    );
  }
  return (
    <div className="stack" inert={!ready}>
      <div className="between wrap">
        <ProfileSwitch />
        <button
          className="primary"
          onClick={() =>
            edit({
              id: crypto.randomUUID(),
              name: "",
              currency: p.currency,
              balance: p.balance ?? 10000,
              starting: p.balance ?? 10000,
              fees: 0,
              leverage: 1,
              precision: 2,
              risk: p.risk,
              limit: null,
              color: "#74c9ed",
              icon: "Wallet",
              notes: "",
            })
          }
        >
          New profile
        </button>
      </div>
      {!d.profiles.length && (
        <section className="panel">
          <h2>Plan with separate balances</h2>
          <p>
            Keep a practice account alongside personal savings. Select a profile
            here or in Navigation, then apply it inside a calculator. Switching
            never changes an open calculation.
          </p>
        </section>
      )}
      <div className="two">
        {d.profiles.map((x) => {
          const Icon = symbols[x.icon];
          return (
            <article
              key={x.id}
              className="panel"
              id={"profile-" + x.id}
              style={{ borderTop: "3px solid " + x.color }}
            >
              <div className="between wrap">
                <h2>
                  <Icon />
                  {x.name}
                </h2>
                <button
                  aria-pressed={d.activeProfile === x.id}
                  onClick={() => update({ activeProfile: x.id })}
                >
                  {d.activeProfile === x.id ? "Selected" : "Select"}
                </button>
              </div>
              <strong className="heroValue">
                <Amount>
                  {x.currency +
                    " " +
                    x.balance.toLocaleString(p.locale, {
                      minimumFractionDigits: x.precision,
                      maximumFractionDigits: x.precision,
                    })}
                </Amount>
              </strong>
              <p>
                Started at {fmt(x.starting, "$", x.currency)} · {x.risk}% risk ·{" "}
                {x.leverage}× leverage
              </p>
              {x.limit !== null && (
                <small>
                  Personal risk ceiling {fmt(x.limit, "$", x.currency)}
                </small>
              )}
              <p>{x.notes}</p>
              <div className="row wrap">
                <button onClick={() => edit(x)}>Edit</button>
                <button
                  onClick={() =>
                    edit({
                      ...x,
                      id: crypto.randomUUID(),
                      name: x.name.slice(0, 63) + " copy",
                    })
                  }
                >
                  Duplicate
                </button>
                <button
                  onClick={() =>
                    download(JSON.stringify(x, null, 2), "profile.json")
                  }
                >
                  Export
                </button>
                <button
                  className="negative"
                  onClick={() => {
                    if (
                      confirm(
                        "Delete profile? Saved calculations retain their inputs.",
                      )
                    )
                      update({
                        profiles: d.profiles.filter((a) => a !== x),
                        activeProfile:
                          x.id === d.activeProfile ? "" : d.activeProfile,
                      });
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {v && (
        <Modal title="Financial profile" close={() => edit(undefined)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              save(v);
            }}
          >
            <label>
              Profile name
              <input
                data-initial-focus
                required
                maxLength={70}
                value={v.name}
                onChange={(e) => edit({ ...v, name: e.target.value })}
              />
            </label>
            <div className="fields">
              <label>
                Colour
                <input
                  type="color"
                  value={v.color}
                  onChange={(e) => edit({ ...v, color: e.target.value })}
                />
              </label>
              <label>
                Icon
                <Select
                  label="Icon"
                  items={profileSchema.shape.icon.options}
                  value={v.icon}
                  onChange={(icon) =>
                    edit({ ...v, icon: profileSchema.shape.icon.parse(icon) })
                  }
                />
              </label>
              <label>
                Currency
                <Currency
                  value={v.currency}
                  onChange={(currency) => edit({ ...v, currency })}
                />
              </label>
              {Object.entries({
                starting: "Starting balance",
                balance: "Current balance",
                risk: "Risk per trade (%)",
                fees: "Flat trade fees",
                leverage: "Leverage",
                precision: "Display decimals",
                limit: "Risk ceiling (optional)",
              }).map(([key, label]) => {
                const k = key as "balance" | "limit";
                return (
                  <label key={key}>
                    {label}
                    <input
                      type="number"
                      required={k !== "limit"}
                      min={0}
                      max={
                        key === "precision" ? 10 : key === "risk" ? 100 : 1e12
                      }
                      step={key === "precision" ? 1 : "any"}
                      value={Number.isFinite(v[k]) ? v[k]! : ""}
                      onChange={(e) =>
                        edit({
                          ...v,
                          [k]:
                            k === "limit" && !e.target.value
                              ? null
                              : e.target.valueAsNumber,
                        })
                      }
                    />
                  </label>
                );
              })}
            </div>
            <label>
              Personal notes
              <textarea
                maxLength={10000}
                value={v.notes}
                onChange={(e) => edit({ ...v, notes: e.target.value })}
              />
            </label>
            <button className="primary">Save profile</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
