import { net, summary, type Trade } from "./data";
import { type ledger } from "./ledger";
import { fmt } from "./config";
export type Insight = {
  title: string;
  metric: string;
  period: string;
  n: number;
  detail: string;
  href: string;
};
export function review(trades: Trade[]) {
  const { closed } = summary(trades);
  let fees = 0,
    grossPositive = 0,
    win = 0,
    loss = 0,
    up = 0,
    down = 0,
    maxUp = 0,
    maxDown = 0,
    followed = 0,
    checked = 0;
  const durations: number[] = [],
    rs: number[] = [];
  for (const t of closed) {
    const result = net(t);
    fees += t.fees;
    grossPositive += Math.max(0, result + t.fees);
    if (result > 0) win++;
    if (result < 0) loss++;
    up = result > 0 ? up + 1 : 0;
    down = result < 0 ? down + 1 : 0;
    maxUp = Math.max(maxUp, up);
    maxDown = Math.max(maxDown, down);
    if (t.discipline === "Followed" || t.discipline === "Breach") {
      checked++;
      if (t.discipline === "Followed") followed++;
    }
    if (t.opened)
      durations.push((Date.parse(t.date) - Date.parse(t.opened)) / 60000);
    const gap = t.stop === null ? 0 : (t.entry - t.stop) * t.side;
    if (gap > 0) rs.push(result / (gap * t.mult * t.qty * t.fx + t.fees));
  }
  const average = (xs: number[]) =>
    xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
  return {
    closed,
    fees,
    grossPositive,
    win,
    loss,
    flat: closed.length - win - loss,
    maxUp,
    maxDown,
    followed,
    checked,
    minutes: average(durations),
    timed: durations.length,
    r: average(rs),
    sized: rs.length,
  };
}
export function journalInsights(trades: Trade[]): Insight[] {
  const s = review(trades),
    n = s.closed.length;
  if (n < 5) return [];
  const period =
      s.closed[0].date.slice(0, 10) + " – " + s.closed[n - 1].date.slice(0, 10),
    href = "/journal#records";
  const out: Insight[] = [];
  if (s.grossPositive > 0)
    out.push({
      title: "Fees as a share of gross positive results",
      metric: fmt((100 * s.fees) / s.grossPositive, "%"),
      detail:
        "All recorded fees divided by the sum of profitable trades before fees. Losses do not reduce this denominator.",
      n,
      period,
      href,
    });
  out.push({
    title: "Longest sequence of net losses",
    metric: s.maxDown + (s.maxDown === 1 ? " trade" : " trades"),
    detail: "Ordered by recorded close time. Flat outcomes break a sequence.",
    n,
    period,
    href,
  });
  if (s.timed >= 5)
    out.push({
      title: "Mean holding time",
      metric: fmt(Math.round(s.minutes!), " min"),
      detail: "Only trades with both timestamps are included.",
      n: s.timed,
      period,
      href,
    });
  if (s.sized >= 5)
    out.push({
      title: "Mean net result per unit risked",
      metric: fmt(Number(s.r!.toFixed(3)), "R"),
      detail:
        "Net result divided by initial stop distance in account money plus fees, averaged across valid stops.",
      n: s.sized,
      period,
      href,
    });
  if (s.checked >= 5)
    out.push({
      title: "Recorded rule adherence",
      metric: fmt((100 * s.followed) / s.checked, "%"),
      detail: "Share marked Followed among reviewed decisions.",
      n: s.checked,
      period,
      href,
    });
  return out;
}
export function concentration(p: ReturnType<typeof ledger>): Insight[] {
  const holdings = p.positions
    .filter((x) => x.units > 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  if (!p.value || holdings.length < 3) return [];
  return [
    {
      title: "Largest holding · " + holdings[0].symbol,
      metric: fmt((100 * holdings[0].value!) / p.value, "%"),
      period: "Current manual marks",
      n: holdings.length,
      detail:
        "Largest non-cash position divided by total value including cash. Prices may have different timestamps.",
      href: "/portfolio",
    },
  ];
}
