"use client";
import { useEffect, useState } from "react";
export type Placement = "sidebar" | "results" | "editorial" | "mobile";
export function AdSlot({ placement }: { placement: Placement }) {
  const [consent, set] = useState(false);
  const url = process.env.NEXT_PUBLIC_AD_FRAME,
    client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  useEffect(() => {
    const listen = (e: Event) => set((e as CustomEvent).detail === true);
    window.addEventListener("basis:ads-consent", listen);
    return () => window.removeEventListener("basis:ads-consent", listen);
  }, []);
  if (
    !consent ||
    process.env.NEXT_PUBLIC_ADS_ENABLED !== "true" ||
    !url?.startsWith("https://") ||
    !client
  )
    return null;
  return (
    <div className="panel">
      <small>Advertisement</small>
      <iframe
        title="Advertisement"
        referrerPolicy="no-referrer"
        height={250}
        width="100%"
        sandbox="allow-scripts allow-popups"
        src={
          url +
          "?placement=" +
          placement +
          "&client=" +
          encodeURIComponent(client)
        }
      />
    </div>
  );
}
