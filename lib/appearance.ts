export const tones = {
  Arctic: [239, 0.114, 271, 0.156],
  Aurora: [162, 0.132, 188, 0.13],
  Amethyst: [289, 0.128, 322, 0.14],
  Solar: [70, 0.157, 40, 0.16],
  Rose: [355, 0.129, 16, 0.16],
  Ocean: [202, 0.122, 248, 0.183],
  Graphite: [249, 0.01, 250, 0.025],
  Electric: [126, 0.19, 94, 0.157],
} as const;
export const appearanceDefaults = {
  preset: "Arctic",
  wallpaper: "Waves" as const,
  blur: 0,
  moving: false,
  custom: "#649ff5",
  glass: 68,
  illumination: 80,
  reduceMotion: false,
  reduceGlass: false,
  density: "comfortable" as "compact" | "comfortable",
};
export const presets = Object.keys(tones) as (keyof typeof tones)[];
// Self-contained to run unchanged in the pre-paint script and on preference updates.
export function applyAppearance(
  p: Partial<Omit<typeof appearanceDefaults, "wallpaper">> & {
    theme?: string;
    wallpaper?: string;
  },
  palettes: typeof tones,
) {
  const el = document.documentElement,
    style = el.style;
  const light =
    p.theme === "light" ||
    (p.theme === "system" &&
      matchMedia("(prefers-color-scheme: light)").matches);
  let [h, c, second, sat]: readonly number[] =
    palettes[p.preset as keyof typeof palettes] || palettes.Arctic;
  if (p.preset === "Custom" && /^#[0-9a-f]{6}$/i.test(p.custom || "")) {
    const [r, g, b] = p
      .custom!.slice(1)
      .match(/../g)!
      .map((s) => parseInt(s, 16) / 255)
      .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    const l = Math.cbrt(0.412221 * r + 0.536333 * g + 0.051446 * b),
      m = Math.cbrt(0.211904 * r + 0.6807 * g + 0.107396 * b),
      s = Math.cbrt(0.088302 * r + 0.281719 * g + 0.629979 * b);
    const a = 1.977998 * l - 2.428592 * m + 0.450594 * s,
      d = 0.025904 * l + 0.782772 * m - 0.808676 * s;
    h = (Math.atan2(d, a) * 180) / Math.PI;
    c = Math.min(0.16, Math.hypot(a, d) * 1.08);
    second = h + 34;
    sat = Math.min(0.18, c * 1.25);
  }
  el.dataset.wall = p.wallpaper ?? "Waves";
  el.dataset.moving = p.moving ? "yes" : "no";
  style.setProperty(
    "--wallBlur",
    Math.min(30, Math.max(0, Number(p.blur) || 0)) + "px",
  );
  el.dataset.mode = light ? "light" : "dark";
  el.dataset.density = p.density === "compact" ? "compact" : "comfortable";
  el.dataset.motion = p.reduceMotion ? "reduce" : "full";
  el.dataset.glass = p.reduceGlass || p.glass === 0 ? "flat" : "on";
  const clamp = (v: number | undefined, fallback: number) =>
    Math.max(0, Math.min(100, Number.isFinite(v) ? v! : fallback)) / 100;
  for (const [key, value] of Object.entries({
    h,
    c,
    second,
    sat,
    glassAmount: clamp(p.glass, 68),
    lightAmount: clamp(p.illumination, 80),
  }))
    style.setProperty("--" + key, String(value));
}
export function bootScript() {
  return (
    "if(!location.pathname.startsWith('/embed/'))try{(" +
    applyAppearance.toString() +
    ')(JSON.parse(localStorage.getItem("basis.prefs")||"{}"),' +
    JSON.stringify(tones) +
    ")}catch{}"
  );
}
