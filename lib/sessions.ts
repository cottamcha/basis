export const markets = [
  ["Sydney", "Australia/Sydney", 7, "#9c91ff"],
  ["Tokyo", "Asia/Tokyo", 9, "#f5ae67"],
  ["London", "Europe/London", 8, "#63b5ff"],
  ["New York", "America/New_York", 8, "#52d49a"],
  ["Frankfurt", "Europe/Berlin", 8, "#ffac70"],
  ["Hong Kong", "Asia/Hong_Kong", 9, "#ea9cd0"],
  ["Singapore", "Asia/Singapore", 9, "#67dce8"],
] as const;
const formats = new Map<string, Intl.DateTimeFormat>();
export function local(t: number, zone: string) {
  if (!formats.has(zone))
    formats.set(
      zone,
      new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    );
  const s = formats.get(zone)!.format(t),
    time = s.slice(-5);
  return {
    time,
    day: s.slice(0, 3),
    minute: Number(time.slice(0, 2)) * 60 + Number(time.slice(3)),
  };
}
export const H = 3600000;
export function active(t: number, i: number) {
  const [, zone, start] = markets[i],
    { day, minute } = local(t, zone);
  return (
    !["Sat", "Sun"].includes(day) &&
    minute >= start * 60 &&
    minute < (start + 9) * 60
  );
}
export function transition(t: number, i: number) {
  let next = Math.floor(t / H) * H + H;
  while (active(next, i) === active(t, i) && next - t < 96 * H) next += H;
  return next;
}
export function timeline(t: number, zone: string, full = true) {
  // Find the first minute in this local day, including offset transitions.
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const day = date.format(t);
  let lo = Math.floor(t / 60000) - 27 * 60,
    hi = Math.floor(t / 60000);
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (date.format(mid * 60000) === day) hi = mid;
    else lo = mid;
  }
  const midnight = hi * 60000;
  const start = t >= midnight + 24 * H ? midnight + H : midnight;
  const stamps = Array.from({ length: 97 }, (_, i) => start + (i * H) / 4);
  const rows = markets
    .slice(0, full ? markets.length : 4)
    .map((_, i) => stamps.slice(0, -1).map((s) => active(s, i)));
  return {
    start,
    stamps,
    rows,
    overlap: stamps
      .slice(0, -1)
      .map((_, i) => rows.filter((row) => row[i]).length > 1),
  };
}

export function civilOffset(t: number, zone: string, days: number) {
  if (!days) return t;
  // Anchor a different calendar date near local noon to avoid crossing midnight on DST weekends.
  return t + days * 24 * H + (720 - local(t, zone).minute) * 60000;
}
