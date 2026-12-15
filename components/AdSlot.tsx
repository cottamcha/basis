"use client";
import { useEffect, useState } from "react";
export type Placement =
  "sidebar" | "results" | "editorial" | "category" | "home" | "mobile";
export const slots = {
  results: process.env.NEXT_PUBLIC_AD_RESULTS,
  category: process.env.NEXT_PUBLIC_AD_CATEGORY,
  editorial: process.env.NEXT_PUBLIC_AD_EDITORIAL,
  home: process.env.NEXT_PUBLIC_AD_HOME,
  mobile: process.env.NEXT_PUBLIC_AD_MOBILE,
  sidebar: process.env.NEXT_PUBLIC_AD_SIDEBAR,
};
let granted = false;
if (typeof window !== "undefined")
  window.addEventListener("basis:ads-consent", (e) => {
    granted = (e as CustomEvent).detail === true;
  });
export function AdSlot({ placement }: { placement: Placement }) {
  const [phone, mobile] = useState(false);
  useEffect(() => {
    const media = matchMedia("(max-width:760px)");
    const change = () => mobile(media.matches);
    change();
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  if (placement === "results" && phone && slots.mobile) placement = "mobile";
  const [consent, set] = useState(false);
  const url = process.env.NEXT_PUBLIC_AD_FRAME,
    client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  useEffect(() => {
    set(granted);
    const listen = (e: Event) => set((e as CustomEvent).detail === true);
    window.addEventListener("basis:ads-consent", listen);
    return () => window.removeEventListener("basis:ads-consent", listen);
  }, []);
  const slot = slots[placement];
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_AD_PREVIEW === "true"
  )
    return (
      <div className="panel" style={{ minHeight: 300 }}>
        Layout preview · {placement}
      </div>
    );
  if (
    !slot ||
    !/^\d+$/.test(slot) ||
    !/^ca-pub-\d{16}$/.test(client || "") ||
    process.env.NEXT_PUBLIC_ADS_ENABLED !== "true" ||
    !url?.startsWith("https://") ||
    !client
  )
    return null;
  return (
    <div className="panel" style={{ minHeight: 350 }}>
      {consent && (
        <>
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
              "&slot=" +
              slot +
              "&client=" +
              encodeURIComponent(client)
            }
          />
        </>
      )}
    </div>
  );
}
