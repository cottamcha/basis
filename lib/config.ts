export const brand = {
  name: "BASIS",
  tagline: "Tools for traders.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  contact: process.env.NEXT_PUBLIC_CONTACT || "",
  version: "1.5.0",
};
export const currencies = [
  "USD",
  "GBP",
  "EUR",
  "JPY",
  "AUD",
  "CAD",
  "CHF",
  "NZD",
  "HKD",
  "SGD",
  "INR",
  "ZAR",
  "SEK",
  "NOK",
  "AED",
  "CNY",
  "BRL",
  "MXN",
  "PLN",
];
export const categories = [
  "Trading",
  "Investing",
  "Forex",
  "Crypto",
  "General",
] as const;
export const sims = [
  "Portfolio growth",
  "Monte Carlo trading",
  "Losing streak",
];
export const simPath = (i: number) =>
  "/simulators/" + ["portfolio-growth", "monte-carlo", "losing-streak"][i];
export const symbol = (c: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: c,
    currencyDisplay: "narrowSymbol",
  })
    .formatToParts(0)
    .find((p) => p.type === "currency")?.value || c;
export function fmt(n: number, unit = "", currency = "USD", locale = "en-US") {
  if (!Number.isFinite(n)) return "—";
  const money = unit === "$";
  const tiny = n !== 0 && Math.abs(n) < 0.01;
  return (
    new Intl.NumberFormat(locale, {
      ...(money ? { style: "currency", currency } : {}),
      minimumFractionDigits: money ? 2 : 0,
      maximumFractionDigits: tiny ? 10 : money ? 2 : unit === "%" ? 3 : 10,
      ...((tiny && Math.abs(n) < 1e-9) || Math.abs(n) > 1e16
        ? { notation: "scientific" }
        : {}),
    }).format(n) + (money ? "" : unit)
  );
}
