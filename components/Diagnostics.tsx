"use client";
import { tools, defaults } from "@/lib/tools";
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
        Contact {brand.contact ? "set" : "unset"} · External analytics endpoint{" "}
        {process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT ? "configured" : "off"}
      </p>
      <h2>Local session events only</h2>
      <pre>{events.join("\n") || "None recorded"}</pre>
      <h2>Registry checks</h2>
      {tools.map((t) => (
        <div key={t.id}>
          {t.title} ·{" "}
          {t.schema.safeParse(defaults(t.fields)).success
            ? "Valid"
            : "Check defaults"}
        </div>
      ))}
    </div>
  );
}
