"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/state";
type Prompt = Event & { prompt: () => Promise<void> };
let available: Prompt | undefined;
export function Worker() {
  const path = usePathname();
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator) ||
      !path.startsWith("/tools/") ||
      !path.endsWith("-calculator") ||
      !navigator.onLine
    )
      return;
    const timer = setTimeout(() => {
      navigator.serviceWorker.ready
        .then((reg) => {
          const assets = performance
            .getEntriesByType("resource")
            .map((x) => new URL(x.name))
            .filter(
              (x) =>
                x.origin === location.origin &&
                x.pathname.startsWith("/_next/static/"),
            )
            .map((x) => x.pathname);
          reg.active?.postMessage({ type: "calculator", path, assets });
        })
        .catch(() => {});
    }, 500);
    return () => clearTimeout(timer);
  }, [path]);
  const [waiting, set] = useState<ServiceWorker>();
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator) ||
      window.top !== window
    )
      return;
    const offer = (e: Event) => {
      e.preventDefault();
      available = e as Prompt;
      window.dispatchEvent(new Event("basis:install"));
    };
    const installed = () => {
      available = undefined;
      track("pwa_installed");
      window.dispatchEvent(new Event("basis:install"));
    };
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", installed);
    navigator.serviceWorker
      .register("/sw.js?v=" + process.env.NEXT_PUBLIC_RELEASE)
      .then((reg) => {
        if (reg.waiting) set(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const w = reg.installing;
          w?.addEventListener("statechange", () => {
            if (w.state === "installed" && navigator.serviceWorker.controller)
              set(w);
          });
        });
      })
      .catch(() => {
        /* Online operation remains available. */
      });
    return () => {
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);
  return waiting ? (
    <div className="toast glass">
      <button
        onClick={() => {
          navigator.serviceWorker.addEventListener(
            "controllerchange",
            () => location.reload(),
            { once: true },
          );
          waiting.postMessage("activate");
        }}
      >
        Update BASIS and reload
      </button>
      <button onClick={() => set(undefined)}>Later</button>
    </div>
  ) : null;
}
export function Install() {
  const [enabled, set] = useState(false);
  useEffect(() => {
    const status = () => set(!!available);
    status();
    window.addEventListener("basis:install", status);
    return () => window.removeEventListener("basis:install", status);
  }, []);
  return (
    <section className="panel">
      <h2>Install BASIS</h2>
      {enabled && (
        <button
          className="primary"
          onClick={async () => {
            await available?.prompt();
            available = undefined;
            set(false);
          }}
        >
          Install app
        </button>
      )}
      <p>
        Use your browser’s install menu where available. On iPhone or iPad, open
        in Safari, tap Share, choose Add to Home Screen and confirm.
      </p>
      <small>
        In the production app, open a calculator while online to make it
        available offline after setup. Private pages need a network connection
        to load. Keep a backup before switching browsers or devices.
      </small>
    </section>
  );
}
