export type Values = Record<string, number>;
export function check(test: boolean, message: string) {
  if (!test) throw Error(message);
}
export { pnl, roundDown, sizeForRisk } from "./decimal";
export function growth({
  initial,
  monthly,
  rate,
  years,
  inflation = 0,
  fee = 0,
}: Values) {
  const factor = ((1 + rate / 100) * (1 - fee / 100)) ** (1 / 12);
  let value = initial;
  return Array.from({ length: years + 1 }, (_, i) => {
    if (i) for (let j = 0; j < 12; j++) value = value * factor + monthly;
    const paid = initial + monthly * 12 * i;
    return {
      year: i,
      value,
      paid,
      gain: value - paid,
      real: value / (1 + inflation / 100) ** i,
    };
  });
}
export function streak(pWin: number, n: number, k: number) {
  const q = 1 - pWin,
    a = [0];
  for (let i = 1; i <= n; i++)
    a.push(
      i < k
        ? 0
        : i === k
          ? q ** k
          : Math.min(1, a[i - 1] + (1 - a[i - k - 1]) * pWin * q ** k),
    );
  return a;
}
export function random(seed: number) {
  return () => {
    let t = (seed = (seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function monte({
  balance,
  trades,
  win,
  ratio,
  risk,
  cost,
  runs,
  threshold,
  seed,
}: Values) {
  const rand = random(seed ?? crypto.getRandomValues(new Uint32Array(1))[0]);
  const paths: number[][] = [],
    draws: number[] = [],
    ends: number[] = [];
  let sum = 0,
    below = 0,
    cross = 0;
  for (let i = 0; i < runs; i++) {
    let v = balance,
      peak = v,
      dd = 0,
      hit = v <= threshold;
    const path = [v];
    for (let t = 0; t < trades; t++) {
      v = Math.max(
        0,
        v + ((v * risk) / 100) * (rand() < win / 100 ? ratio : -1) - cost,
      );
      check(
        Number.isFinite(v) && v < 1e100,
        "Extreme outcome. Reduce risk, reward or trade count.",
      );
      if (i < 16) path.push(v);
      peak = Math.max(peak, v);
      dd = Math.max(dd, 1 - v / peak);
      hit ||= v <= threshold;
    }
    if (i < 16) paths.push(path);
    if (v < balance) below++;
    if (hit) cross++;
    sum += v;
    ends.push(v);
    draws.push(dd * 100);
  }
  function stats(xs: number[]) {
    xs.sort((a, b) => a - b);
    function pct(p: number) {
      const i = p * (runs - 1),
        f = Math.floor(i);
      return xs[f] + (xs[Math.ceil(i)] - xs[f]) * (i - f);
    }
    const low = xs[0],
      high = xs[runs - 1],
      bins = Array<number>(16).fill(0);
    for (const v of xs)
      bins[Math.min(15, Math.floor((16 * (v - low)) / (high - low || 1)))]++;
    return { low, high, bins, median: pct(0.5), p5: pct(0.05), p95: pct(0.95) };
  }
  return {
    mean: sum / runs,
    paths,
    draw: stats(draws),
    end: stats(ends),
    below: (below / runs) * 100,
    cross: (cross / runs) * 100,
  };
}
