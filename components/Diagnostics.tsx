"use client";
import { tools, defaults, evaluate } from "@/lib/tools";
import { slots } from "./AdSlot";
import { owner } from "@/lib/site";
import { brand, sims } from "@/lib/config";
import { useStore } from "@/lib/state";
export default function Diagnostics() {
  const { events, error, ready } = useStore();
  return (
    <div className="panel">
      <h2>Version {brand.version}</h2>
      <p>Workspace · Journal · Sessions · {sims.join(" · ")}</p>
      <p>
        Storage {error || String(ready)} · Ad configuration{" "}
        {process.env.NEXT_PUBLIC_ADS_ENABLED === "true" ? "requested" : "off"} ·
        Contact {owner.contact ? "set" : "unset"} · External analytics endpoint{" "}
        {process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT ? "configured" : "off"}
      </p>
      <p>
        {tools.length} registered tools · Profiles · Portfolio · Library ·
        Insights · Widgets · {Object.values(slots).filter(Boolean).length}{" "}
        configured ad slots
      </p>
      <h2>Local session events only</h2>
      <pre>{events.join("\n") || "None recorded"}</pre>
      <h2>Registry checks</h2>
      {tools.map((t) => (
        <div key={t.id}>
          {t.title} ·{" "}
          {evaluate(t, defaults(t.fields)).rows &&
          t.seo.title &&
          t.seo.description &&
          t.href
            ? "Valid"
            : "Check defaults"}
        </div>
      ))}
    </div>
  );
}
