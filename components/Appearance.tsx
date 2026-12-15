"use client";
import { Sun, Moon, Monitor, Check, RotateCcw, Palette } from "lucide-react";
import { tones, presets, appearanceDefaults } from "@/lib/appearance";
import { prefer, useStore } from "@/lib/state";
import { Tabs } from "./ui";
import { Mark } from "./Brand";
export function Appearance() {
  const p = useStore((s) => s.prefs);
  return (
    <section id="appearance" className="panel appearance">
      <div className="between wrap">
        <h2>
          <Palette />
          Appearance
        </h2>
        <button
          onClick={() =>
            prefer({ ...appearanceDefaults, theme: "dark", small: false })
          }
        >
          <RotateCcw />
          Reset appearance
        </button>
      </div>
      <div className="two appearanceTop">
        <div className="preview" aria-hidden>
          <div className="previewDock glass">
            <Mark />
            <i />
            <i />
            <i />
          </div>
          <svg viewBox="0 0 500 160" preserveAspectRatio="none">
            <defs>
              <linearGradient id="demo" x2="0" y2="1">
                <stop stopColor="var(--ice)" stopOpacity=".7" />
                <stop offset="1" stopColor="var(--sky)" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <path
              d="M0 140C65 144 108 95 167 99S280 135 343 76S438 63 501 15V165H0Z"
              fill="url(#demo)"
            />
            <path
              d="M0 140C65 144 108 95 167 99S280 135 343 76S438 63 501 15"
              fill="none"
              stroke="var(--ice)"
              strokeWidth="3"
            />
          </svg>
          <strong>{p.preset}</strong>
        </div>
        <div className="stack">
          <div className="modes">
            {(["light", "dark", "system"] as const).map((m, i) => {
              const Icon = [Sun, Moon, Monitor][i];
              return (
                <button
                  key={m}
                  aria-pressed={p.theme === m}
                  onClick={() => prefer({ theme: m })}
                >
                  <Icon />
                  {m[0].toUpperCase() + m.slice(1)}
                </button>
              );
            })}
          </div>
          <div className="swatches">
            {presets.map((n) => {
              const [h, c, s, t] = tones[n];
              return (
                <button
                  key={n}
                  aria-pressed={n === p.preset}
                  onClick={() => prefer({ preset: n })}
                >
                  <i
                    style={{
                      background:
                        "linear-gradient(150deg,oklch(.92 " +
                        c +
                        " " +
                        h +
                        "),oklch(.74 " +
                        c +
                        " " +
                        h +
                        "),oklch(.51 " +
                        t +
                        " " +
                        s +
                        "))",
                    }}
                  >
                    {p.preset === n && <Check />}
                  </i>
                  {n}
                </button>
              );
            })}
          </div>
          <div className="customTone">
            <label className="inline">
              <input
                type="color"
                aria-label="Custom accent"
                value={p.custom}
                onChange={(e) =>
                  prefer({ custom: e.target.value, preset: "Custom" })
                }
              />
              Custom accent
            </label>
            <button
              aria-pressed={p.preset === "Custom"}
              onClick={() => prefer({ preset: "Custom" })}
            >
              {p.custom.toUpperCase()}
            </button>
          </div>
        </div>
      </div>
      <div className="two">
        <div className="stack">
          {(["glass", "illumination"] as const).map((key, i) => (
            <label key={key} className="tuner">
              <span className="between">
                {i ? "Background illumination" : "Glass intensity"}
                <strong>{p[key]}%</strong>
              </span>
              <input
                type="range"
                disabled={key === "glass" && p.reduceGlass}
                aria-label={i ? "Background illumination" : "Glass intensity"}
                value={p[key]}
                onChange={(e) => prefer({ [key]: +e.target.value })}
              />
            </label>
          ))}
          <small>
            Accent tones adapt for contrast. Gains and losses keep their own
            colours.
          </small>
        </div>
        <div className="stack">
          <Tabs
            items={["Comfortable", "Compact"]}
            index={Number(p.density === "compact")}
            onChange={(i) => prefer({ density: i ? "compact" : "comfortable" })}
          />
          <label className="inline">
            <input
              type="checkbox"
              checked={p.reduceGlass}
              onChange={() => prefer({ reduceGlass: !p.reduceGlass })}
            />
            Reduce transparency
          </label>
          <label className="inline">
            <input
              type="checkbox"
              checked={p.reduceMotion}
              onChange={() => prefer({ reduceMotion: !p.reduceMotion })}
            />
            Reduce motion
          </label>
        </div>
      </div>
      <h3>Wallpaper</h3>
      <div className="wallpapers">
        {(
          [
            "Waves",
            "Aurora",
            "Mesh",
            "Gradient",
            "Contours",
            "Space",
            "Grid",
            "Solid",
          ] as const
        ).map((name) => (
          <button
            aria-label={name + " wallpaper"}
            key={name}
            aria-pressed={name === p.wallpaper}
            onClick={() => prefer({ wallpaper: name })}
          >
            <i data-wall={name} />
            {name}
          </button>
        ))}
      </div>
      <label>
        Background blur · {p.blur}px
        <input
          type="range"
          min={0}
          max={30}
          value={p.blur}
          onChange={(e) => prefer({ blur: +e.target.value })}
        />
      </label>
      <label className="inline">
        <input
          type="checkbox"
          checked={p.moving}
          onChange={() => prefer({ moving: !p.moving })}
        />
        Ambient motion
      </label>
    </section>
  );
}
