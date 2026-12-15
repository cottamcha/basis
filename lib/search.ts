const aliases: Record<string, string> = {
  "how much can i lose": "risk per trade",
  "how many lots": "forex lot size",
  "btc profit": "crypto profit",
  compound: "compound interest",
  fire: "financial independence",
  "strategy lab": "simulators",
  "market cap price": "market capitalisation",
  sharpe: "return statistics",
  sortino: "return statistics",
  "standard deviation": "return statistics",
};
export function rank(text: string, query: string) {
  const input = query.trim().toLowerCase(),
    q = aliases[input] ?? input,
    s = text.toLowerCase();
  if (!q || s.startsWith(q)) return 0;
  if (s.includes(q)) return 1;
  const words = s.split(/[^a-z0-9]+/);
  if (q.split(/\s+/).every((k) => words.some((w) => w.startsWith(k)))) return 2;
  if (q.length < 4 || q.length > 60) return 100;
  // Subsequence matches tolerate omitted letters.
  let i = 0;
  for (const ch of s.slice(0, 65)) if (ch === q[i]) i++;
  return i === q.length ? 3 : 100;
}
export function arithmetic(source: string) {
  const s = source.trim().replaceAll("×", "*").replaceAll("÷", "/");
  if (s.length > 100) return;
  const match = s.match(
    /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(% *of|[+*/-])\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(%)?$/i,
  );
  if (!match) return;
  const a = +match[1],
    op = match[2],
    n = +match[3],
    b = match[4] ? (n / 100) * (op === "+" || op === "-" ? a : 1) : n;
  const result =
    op === "+"
      ? a + b
      : op === "-"
        ? a - b
        : op === "*"
          ? a * b
          : op === "/"
            ? a / b
            : (a * b) / 100;
  if (Number.isFinite(result)) return +result.toPrecision(14);
}
