import { check, type Values } from "./math";
export function amortize(v: Values, extra = 0) {
  const { principal, apr, months } = v,
    i = apr / 1200;
  const payment = i
    ? (principal * i) / -Math.expm1(-months * Math.log1p(i))
    : principal / months;
  let debt = principal,
    interest = 0,
    paid = 0;
  const path = [debt];
  while (debt > 0 && paid < months) {
    const charge = debt * i;
    interest += charge;
    paid++;
    // Discount the remaining scheduled payments, then deduct the
    // accumulated overpayments. Avoid cancellation at high rates and long terms.
    const baseline = i
      ? (payment * -Math.expm1(-(months - paid) * Math.log1p(i))) / i
      : payment * (months - paid);
    const reduction = extra * (i ? Math.expm1(paid * Math.log1p(i)) / i : paid);
    debt = Math.max(0, baseline - reduction);
    if (debt < principal * 1e-12 || paid === months) debt = 0;
    path.push(debt);
  }
  return { payment, interest, paid, path };
}
export function payoff(v: Values, avalanche: boolean) {
  const debts = [v.first, v.second],
    rates = [v.apr / 1200, v.other / 1200],
    mins = [v.minA, v.minB];
  check(
    v.payment >= v.minA + v.minB,
    "Combined minimums exceed payment budget.",
  );
  let interest = 0,
    months = 0;
  while (debts.some((n) => n > 1e-12)) {
    check(
      ++months <= 1200,
      "Debt exceeds the 100-year payoff window. Raise the payment budget.",
    );
    const priority = avalanche
      ? Number(rates[1] > rates[0])
      : Number(debts[1] < debts[0]);
    let cash = v.payment;
    for (let i = 0; i < 2; i++) {
      const cost = debts[i] * rates[i];
      interest += cost;
      debts[i] += cost;
      const pay = Math.min(debts[i], mins[i]);
      cash -= pay;
      debts[i] -= pay;
    }
    for (const i of [priority, 1 - priority]) {
      const pay = Math.min(debts[i], cash);
      cash -= pay;
      debts[i] -= pay;
    }
  }
  return { interest, months };
}
export function riskStats(v: Values) {
  const xs = Array.from({ length: 6 }, (_, i) => v["r" + i] - v.benchmark);
  const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
  const deviation = Math.sqrt(
    xs.reduce((s, x) => s + (x - mean) ** 2, 0) / (xs.length - 1),
  );
  const downside = Math.sqrt(
    xs.reduce((s, x) => s + Math.min(0, x) ** 2, 0) / xs.length,
  );
  return { mean, deviation, downside };
}
// Probability of a first hit of zero before the upper absorbing boundary.
// Scale negative log odds directly and positive log odds from the upper boundary.
export function ruin({ win, bank, target }: Values) {
  check(target > bank, "Target must exceed starting risk units.");
  if (win === 0) return 1;
  if (win === 100) return 0;
  if (win === 50) return 1 - bank / target;
  const a = Math.log((100 - win) / win);
  return a > 0
    ? Math.expm1(-a * (target - bank)) / Math.expm1(-a * target)
    : (Math.exp(a * bank) * Math.expm1(a * (target - bank))) /
        Math.expm1(a * target);
}
export function challenge(v: Values) {
  let states = new Map<number, number>([[0, 1]]),
    pass = 0,
    fail = 0;
  const path = [0];
  for (let i = 0; i < v.days; i++) {
    const next = new Map<number, number>();
    for (const [points, mass] of states)
      for (const outcome of [v.reward, -1]) {
        const n = points + outcome,
          p = mass * (outcome < 0 ? 1 - v.win / 100 : v.win / 100);
        if (!p) continue;
        if (n >= v.goal) pass += p;
        else if (n <= -v.floor || (outcome < 0 && v.daily <= 1)) fail += p;
        else next.set(n, (next.get(n) ?? 0) + p);
      }
    states = next;
    path.push(Math.min(100, 100 * pass));
  }
  return {
    pass: Math.min(100, 100 * pass),
    fail: Math.min(100, 100 * fail),
    path,
  };
}
