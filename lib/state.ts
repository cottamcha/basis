"use client";
import { applyAppearance, tones } from "./appearance";
import { create } from "zustand";
import {
  base,
  empty,
  prefsSchema,
  loadData,
  saveData,
  zones,
  type Prefs,
  type Data,
} from "./data";
import { brand } from "./config";
import type { Values } from "./math";
import { defaults, type Field } from "./tools";
type EventName =
  | "tool_opened"
  | "calculation_completed"
  | "tool_favourited"
  | "workspace_created"
  | "widget_added"
  | "scenario_compared"
  | "export_completed"
  | "search_performed";
type State = {
  prefs: Prefs;
  data: Data;
  ready: boolean;
  error: string;
  notice: string;
  events: string[];
  transfer?: { id: string; values: Values; currency: string; quote?: string };
};
export const useStore = create<State>(() => ({
  prefs: base,
  data: empty,
  ready: false,
  error: "",
  notice: "",
  events: [],
}));
const set = useStore.setState,
  get = useStore.getState;
let analyticsConsent = false;
if (typeof window !== "undefined") {
  window.addEventListener("basis:analytics-consent", (e) => {
    analyticsConsent = (e as CustomEvent).detail === true;
  });
}
export function track(event: EventName) {
  const endpoint = process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT;
  if (analyticsConsent && endpoint?.startsWith("https://")) {
    void fetch(endpoint, {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "text/plain" },
      redirect: "error",
      body: event,
    }).catch(() => {
      /* Optional telemetry must never block an action. */
    });
  }
  if (process.env.NODE_ENV === "development")
    set({
      events: [new Date().toISOString() + " " + event, ...get().events].slice(
        0,
        100,
      ),
    });
}
let timer: ReturnType<typeof setTimeout>;
export function notify(notice: string) {
  set({ notice });
  clearTimeout(timer);
  timer = setTimeout(() => set({ notice: "" }), 3600);
}
const failure = () =>
  set({
    error:
      "Browser storage unavailable. Changes may be temporary. Export a backup before leaving.",
  });
let blocked = false,
  queue = Promise.resolve();
let initializing: Promise<void> | undefined;
export function init() {
  return (initializing ??= hydrate());
}
async function hydrate() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const json = localStorage.getItem("basis.prefs");
    set({
      prefs: json
        ? prefsSchema.parse(JSON.parse(json))
        : { ...base, zone: zones.includes(zone) ? zone : "UTC" },
    });
  } catch {
    failure();
  }
  applyAppearance(get().prefs, tones);
  try {
    set({ data: await loadData() });
  } catch {
    blocked = true;
    failure();
  }
  set({ ready: true });
}
export function prefer(update: Partial<Prefs>) {
  const prefs = prefsSchema.safeParse({ ...get().prefs, ...update });
  if (!prefs.success) return notify("Check your preferences.");
  applyAppearance(prefs.data, tones);
  set({ prefs: prefs.data });
  try {
    localStorage.setItem("basis.prefs", JSON.stringify(prefs.data));
  } catch {
    failure();
  }
}
export function update(patch: Partial<Data>, restore = false) {
  const data = { ...get().data, ...patch };
  set({ data });
  if (restore) blocked = false;
  if (!blocked) queue = queue.then(() => saveData(data)).catch(failure);
  return queue;
}
export function inputs(fs: Field[], prefs: Prefs) {
  const v = defaults(fs);
  if ("balance" in v && prefs.balance) v.balance = prefs.balance;
  if ("risk" in v) v.risk = prefs.risk;
  return v;
}
export function download(content: string, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], {
      type: name.endsWith("csv")
        ? "text/csv;charset=utf-8"
        : "application/json",
    }),
  );
  a.download = brand.name + "-" + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  track("export_completed");
}
export async function copy(s: string) {
  try {
    await navigator.clipboard.writeText(s);
    notify("Copied to clipboard");
  } catch {
    window.prompt("Copy this text", s);
  }
}
export function transfer(
  id: string,
  values: Values,
  currency: string,
  quote?: string,
) {
  set({ transfer: { id, values, currency, quote } });
}
