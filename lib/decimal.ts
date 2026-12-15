import type { Values } from "./math";
type Decimal = { units: bigint; scale: number };
// Convert the decimal representations of the inputs before subtracting nearby prices.
function dec(n: number): Decimal {
  const [digits, exp = "0"] = String(n).split("e");
  return {
    units: BigInt(digits.replace(".", "")),
    scale: (digits.split(".")[1]?.length ?? 0) - Number(exp),
  };
}
function product(...values: Decimal[]) {
  return values.reduce((a, b) => ({
    units: a.units * b.units,
    scale: a.scale + b.scale,
  }));
}
function subtract(a: Decimal, b: Decimal) {
  const scale = Math.max(a.scale, b.scale);
  return {
    units:
      a.units * 10n ** BigInt(scale - a.scale) -
      b.units * 10n ** BigInt(scale - b.scale),
    scale,
  };
}
function value(a: Decimal) {
  return Number(a.units + "e" + -a.scale);
}
function floorRatio(a: Decimal, b: Decimal, increment: number) {
  const step = dec(increment),
    unitCost = product(b, step),
    shift = unitCost.scale - a.scale;
  if (a.units < 0n || unitCost.units <= 0n)
    throw Error("Adjust the risk budget or increment.");
  const steps =
    (a.units * 10n ** BigInt(Math.max(0, shift))) /
    (unitCost.units * 10n ** BigInt(Math.max(0, -shift)));
  if (steps >= BigInt(Number.MAX_SAFE_INTEGER))
    throw Error("Quantity is too large for this increment.");
  return value({ units: steps * step.units, scale: step.scale });
}
export function roundDown(q: number, step: number) {
  return floorRatio(dec(q), dec(1), step);
}
export function sizeForRisk(v: Values, forex = false) {
  const available = subtract(
    product(dec(v.balance), dec(v.risk), dec(0.01)),
    dec(v.fees),
  );
  const distance = forex
    ? product(dec(v.distance), dec(v.lot), dec(v.pip), dec(v.fx))
    : product(subtract(dec(v.entry), dec(v.stop)), dec(v.side));
  return floorRatio(available, distance, v.step);
}
export function pnl(
  entry: number,
  exit: number,
  qty: number,
  side: number,
  fees: number,
  mult = 1,
  fx = 1,
) {
  const gross = product(
    subtract(dec(exit), dec(entry)),
    dec(qty),
    dec(side),
    dec(mult),
    dec(fx),
  );
  return value(subtract(gross, dec(fees)));
}
