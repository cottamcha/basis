import { z } from "zod";
import {
  Crosshair,
  Scale,
  ChartCandlestick,
  Equal,
  FlaskConical,
  TrendingDown,
  ShieldCheck,
  Layers,
  Coins,
  ChartNoAxesCombined,
  ArrowRightLeft,
  Globe,
  ChartSpline,
  TrendingUp,
  Wallet,
  ShoppingBasket,
  CalendarRange,
  Landmark,
  Bitcoin,
  Boxes,
  Sprout,
  Database,
  Percent,
  Target,
  type LucideIcon,
} from "lucide-react";
import { categories } from "./config";
import { check, sizeForRisk, pnl, growth, type Values } from "./math";
export const field = (
  key: string,
  label: string,
  value: number,
  unit = "",
  min = 0,
  max = 1e12,
  options?: Record<number, string>,
  integer = false,
) => ({ key, label, value, unit, min, max, options, integer });
export type Field = ReturnType<typeof field>;
export const pos = 1e-10;
const f = field,
  m = (k: string, l: string, v: number, min = 0) => f(k, l, v, "$", min),
  p = (k: string, l: string, v: number, min = 0, max = 100) =>
    f(k, l, v, "%", min, max);
const balance = m("balance", "Account balance", 10000, pos),
  risk = p("risk", "Risk per trade", 1),
  entry = m("entry", "Entry price", 100, pos),
  stop = m("stop", "Stop loss", 98),
  target = m("target", "Target price", 106),
  exit = m("exit", "Exit price", 120),
  qty = f("qty", "Quantity", 10, "", pos),
  side = f("side", "Direction", 1, "", -1, 1, { 1: "Long", [-1]: "Short" }),
  fees = m("fees", "Total fees", 0),
  cost = m("cost", "Cost per trade", 0),
  step = f("step", "Quantity step", 1, "", pos),
  win = p("win", "Win probability", 50),
  ratio = f("ratio", "Reward per 1 risked", 2, "R", 0, 1e4),
  loss = m("loss", "Average loss", 100, pos),
  initial = m("initial", "Initial investment", 1000),
  monthly = m("monthly", "Monthly contribution", 200),
  years = f("years", "Duration", 10, "yr", 1, 100, undefined, true),
  rate = p("rate", "Annual return", 8, -99, 1000),
  fee = p("fee", "Annual fee", 0, 0, 99),
  inflation = p("inflation", "Annual inflation", 2, -50, 100),
  frequency = f("frequency", "Compounding", 12, "", 1, 365, {
    1: "Annually",
    4: "Quarterly",
    12: "Monthly",
    365: "Daily",
  }),
  fx = f("fx", "Account per quote unit", 1, "", pos),
  pip = f("pip", "Pip size", 0.0001, "", pos),
  lot = f("lot", "Units per lot", 100000, "", pos),
  lots = f("lots", "Lots", 1, "", pos),
  price = m("price", "Unit price", 50, pos);
export const portfolioFields = [
  { ...initial, value: 10000 },
  { ...monthly, value: 500 },
  rate,
  { ...years, value: 20 },
  inflation,
  fee,
];
export const monteFields = [
  balance,
  f("trades", "Trades", 100, "", 1, 2000, undefined, true),
  win,
  { ...ratio, max: 50 },
  { ...risk, min: 0 },
  cost,
  f("runs", "Simulations", 1000, "", 10, 10000, undefined, true),
  m("threshold", "Lower threshold", 7000),
  f("seed", "Seed (optional)", 42, "", 0, 4294967295, undefined, true),
];
export const streakFields = [
  win,
  f("trades", "Trades", 100, "", 1, 5000, undefined, true),
  f("length", "Consecutive losses", 5, "", 1, 5000, undefined, true),
  risk,
  balance,
];
export const defaults = (fs: Field[]) =>
  Object.fromEntries(fs.map((x) => [x.key, x.value])) as Values;
export function schemaFor(fields: Field[]) {
  return z.object(
    Object.fromEntries(
      fields.map((x) => [
        x.key,
        z
          .number()
          .min(x.min)
          .max(x.max)
          .refine(
            (v) =>
              (!x.integer || Number.isInteger(v)) &&
              (!x.options || Object.hasOwn(x.options, v)),
          ),
      ]),
    ),
  );
}
export function validate(fields: Field[], values: Values) {
  const bad = fields.find(
    (x) =>
      !Number.isFinite(values[x.key]) ||
      values[x.key] < x.min ||
      values[x.key] > x.max ||
      (x.integer && !Number.isInteger(values[x.key])) ||
      (x.options && !Object.hasOwn(x.options, values[x.key])),
  );
  if (bad)
    return (
      bad.label +
      ": enter " +
      (bad.integer ? "a whole number " : "a value ") +
      (bad.min === pos ? "above zero" : "from " + bad.min + " to " + bad.max) +
      "."
    );
}
type Outputs = [string, number, string?][];
function tool(
  id: string,
  name: string,
  cat: number,
  icon: LucideIcon,
  keywords: string,
  fields: Field[],
  calc: (v: Values) => Outputs,
  description: string,
  formula: string,
  example: string,
  assumption: string,
  mistake: string,
  question: string,
  answer: string,
  related: string[],
  slug = name.toLowerCase().replaceAll(" ", "-").replace("/", "-") +
    "-calculator",
) {
  const schema = schemaFor(fields);
  const title = name + " Calculator";
  function calculate(input: Values) {
    const parsed = schema.safeParse(input);
    check(parsed.success, validate(fields, input) || "Invalid inputs");
    const rows = calc(parsed.data as Values);
    check(
      rows.every((r) => Number.isFinite(r[1])),
      "These inputs exceed the supported range.",
    );
    return rows;
  }
  return {
    id,
    name,
    title,
    slug,
    href: "/tools/" + slug,
    category: categories[cat],
    icon,
    keywords,
    fields,
    schema,
    calculate,
    description,
    formula,
    example,
    assumption,
    mistake,
    question,
    answer,
    related,
    workspace: true,
    seo: { title, description },
    chart: ["investment", "compound"].includes(id),
  };
}
export type Tool = ReturnType<typeof tool>;
export function evaluate(t: Tool, v: Values) {
  try {
    return { rows: t.calculate(v) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
const avgFields = [
  f("a", "First quantity", 5, "", pos),
  m("first", "First unit price", 100),
  f("b", "Second quantity", 10, "", pos),
  m("second", "Second unit price", 70),
  fees,
];
function average(v: Values): Outputs {
  const total = v.first * v.a + v.second * v.b + v.fees;
  return [
    ["Average cost", total / (v.a + v.b), "$"],
    ["Total quantity", v.a + v.b],
    ["Total paid", total, "$"],
  ];
}
function profit(v: Values): Outputs {
  const gross = pnl(v.entry, v.exit, v.qty, v.side, 0);
  const afterFees = pnl(v.entry, v.exit, v.qty, v.side, v.fees);
  return [
    ["Net profit / loss", afterFees, "$"],
    ["Gross return", (gross / (v.entry * v.qty)) * 100, "%"],
    ["Gross profit / loss", gross, "$"],
    ["Net return", (afterFees / (v.entry * v.qty)) * 100, "%"],
  ];
}
import { amortize, challenge, payoff, riskStats, ruin } from "./models";
const count = (key: string, label: string, n: number, max = 1000000) =>
  f(key, label, n, "", 1, max, undefined, true);
const debtFields = [
  m("principal", "Principal", 10000, pos),
  p("apr", "Nominal APR", 8),
  count("months", "Term in months", 10, 600),
];
export const tools = [
  tool(
    "size",
    "Position Size",
    0,
    Crosshair,
    "units shares stop money management",
    [balance, risk, entry, stop, side, fees, step],
    (v) => {
      const d = (v.entry - v.stop) * v.side,
        b = (v.balance * v.risk) / 100;
      check(d > 0, "Set a stop below long entry or above short entry.");
      check(v.fees <= b, "Fees exceed the risk budget.");
      const n = sizeForRisk(v);
      return [
        ["Position size", n, " units"],
        ["Risk budget", b, "$"],
        ["Planned loss", n * d + (n ? v.fees : 0), "$"],
        ["Exposure", n * v.entry, "$"],
      ];
    },
    "Size a trade around a stop price and a fixed percentage of account equity.",
    "Subtract round-trip fees from balance × risk / 100. Divide by the absolute price gap and round down to the quantity step.",
    "With 10,000 at 1% risk, an entry at 100 and stop at 98 allow 50 whole units before costs.",
    "Each unit moves one account currency unit per price point. Gaps can push losses past the stop.",
    "Using lot size as a price increment. The step here controls quantity.",
    "Why is the result zero?",
    "A single increment may cost more at the stop than the available budget.",
    ["risk", "rr", "pnl"],
  ),
  tool(
    "rr",
    "Risk/Reward",
    0,
    Scale,
    "ratio target multiple",
    [entry, stop, target, side, qty, fees],
    (v) => {
      const d = (v.entry - v.stop) * v.side,
        g = (v.target - v.entry) * v.side;
      check(
        d > 0 && g > 0,
        "Long requires stop < entry < target. Reverse for short.",
      );
      const r = d * v.qty + v.fees,
        w = g * v.qty - v.fees;
      check(w >= 0, "Fees exceed potential profit.");
      return [
        ["Reward per 1 risked", w / r, "R"],
        ["Potential loss", r, "$"],
        ["Potential gain", w, "$"],
        ["Break-even wins", (100 * r) / (r + w), "%"],
      ];
    },
    "Compare the planned downside with the potential net payoff at a target.",
    "Divide the target gain after costs by the stop loss including costs. Both price moves scale with quantity.",
    "Buying ten units at 100 with a 98 stop and 106 target risks 20 to make 60 before fees, or 3R.",
    "One full exit at either level. Partial exits and slippage change the ratio.",
    "Treating a large payoff as evidence of a high win probability.",
    "How does direction affect the target?",
    "A short needs a lower target because falling prices generate the gain.",
    ["size", "breakeven", "expectancy"],
  ),
  tool(
    "pnl",
    "Trading Profit and Loss",
    0,
    ChartCandlestick,
    "p&l shares returns short",
    [entry, exit, qty, side, fees],
    profit,
    "Find the net result of buying or shorting a fixed number of units.",
    "Multiply exit minus entry by quantity and direction (+1 long, −1 short), then deduct costs. Divide by entry notional for return.",
    "A single unit bought at 100 and sold at 120 earns 20%, or 18% after a fee of 2.",
    "No contract multiplier. Include financing in total fees. Return uses exposure, not margin.",
    "Entering only the closing commission. Include both sides.",
    "Can a falling market produce a gain?",
    "A short from 100 to 90 earns 10 per unit before charges.",
    ["size", "forexprofit", "margin"],
  ),
  tool(
    "breakeven",
    "Break-even Win Rate",
    0,
    Equal,
    "minimum probability",
    [ratio, loss, cost],
    (v) => {
      check(v.loss * v.ratio > v.cost, "Net wins must be positive.");
      return [
        [
          "Break-even wins",
          (100 * (v.loss + v.cost)) / (v.loss * (1 + v.ratio)),
          "%",
        ],
        ["Net winning trade", v.loss * v.ratio - v.cost, "$"],
      ];
    },
    "Estimate the win frequency needed to cover losses and fixed trading costs.",
    "Divide gross loss plus costs by the sum of gross win and gross loss. Gross win equals loss × reward multiple.",
    "At 2R and a loss of 100, winning one trade in three covers two losses before costs.",
    "The same flat cost applies to every trade. Variable outcomes require representative averages.",
    "Counting costs twice by entering a net loss and separate fees.",
    "What happens at 1R?",
    "Identical gains and losses require 50% wins before fees.",
    ["rr", "expectancy"],
  ),
  tool(
    "expectancy",
    "Trading Expectancy",
    0,
    FlaskConical,
    "edge EV",
    [win, m("gain", "Average win", 200), loss, cost],
    (v) => [
      [
        "Expected net per trade",
        ((v.gain + v.loss) * v.win) / 100 - v.loss - v.cost,
        "$",
      ],
      ["Gross per trade", ((v.gain + v.loss) * v.win) / 100 - v.loss, "$"],
    ],
    "Weight average gains and losses by their probabilities to estimate the mean trade.",
    "Probability × average win − (1 − probability) × average loss − fixed cost.",
    "At 40% wins of 200 and 60% losses of 100 the expected gross gain is 20 per trade.",
    "Two outcomes with stable averages. A small sample can give a poor estimate.",
    "Entering a negative loss. Supply the magnitude only.",
    "Does positive expectancy prevent drawdowns?",
    "No. Clusters of losses are possible even with a positive mean.",
    ["breakeven", "risk"],
  ),
  tool(
    "drawdown",
    "Drawdown Recovery",
    0,
    TrendingDown,
    "loss rebound",
    [p("drop", "Drawdown", 20, 0, 99.999999), balance],
    (v) => [
      ["Required recovery", (100 * v.drop) / (100 - v.drop), "%"],
      ["Remaining balance", v.balance * (1 - v.drop / 100), "$"],
      ["Loss", (v.balance * v.drop) / 100, "$"],
    ],
    "Measure the percentage gain required to return to a previous equity peak.",
    "Divide the loss percentage by the percentage remaining and multiply by 100. Enter the previous peak as account balance.",
    "A 20% fall leaves 80 of every 100. Gaining 20 on 80 requires 25%.",
    "No deposits or withdrawals. A total loss has no finite recovery rate.",
    "Applying the recovery percentage to the old peak.",
    "Why does a 50% loss require 100%?",
    "The remaining half must double to restore the original balance.",
    ["risk", "percentage"],
  ),
  tool(
    "risk",
    "Risk Per Trade",
    0,
    ShieldCheck,
    "budget capital",
    [balance, risk],
    (v) => [
      ["Risk budget", (v.balance * v.risk) / 100, "$"],
      ["Balance after loss", v.balance * (1 - v.risk / 100), "$"],
    ],
    "Translate a chosen fraction of current equity into a cash risk budget.",
    "Multiply equity by the chosen percentage divided by 100.",
    "A balance of 10,000 at 1% gives a budget of 100 and leaves 9,900 after a full planned loss.",
    "This is a planning amount. Execution prices and costs can increase losses.",
    "Using available leverage as the balance. Enter equity.",
    "Does the amount stay constant?",
    "Recalculating after a loss reduces the amount for a fixed risk percentage.",
    ["size", "drawdown"],
  ),
  tool(
    "margin",
    "Leverage and Margin",
    0,
    Layers,
    "collateral notional",
    [price, qty, f("leverage", "Leverage", 5, "×", 1)],
    (v) => [
      ["Initial margin", (v.price * v.qty) / v.leverage, "$"],
      ["Notional exposure", v.price * v.qty, "$"],
      ["Value of 1% move", (v.price * v.qty) / 100, "$"],
    ],
    "Estimate collateral for a position under a flat initial margin requirement.",
    "Divide unit price times quantity by the leverage multiple.",
    "At 5× leverage, exposure of 500 requires 100 of initial margin.",
    "Maintenance rules, financing and tiered margin are excluded. Losses may exceed the deposit.",
    "Treating posted margin as a limit on losses.",
    "Does leverage change cash P&L at fixed quantity?",
    "The same price move on the same units has the same gross result.",
    ["pnl", "risk"],
  ),

  tool(
    "pip",
    "Pip Value",
    2,
    Coins,
    "forex tick",
    [lots, lot, pip, fx],
    (v) => [
      ["Account per pip", v.lot * v.lots * v.pip * v.fx, "$"],
      ["Quote per pip", v.lot * v.lots * v.pip],
    ],
    "Translate one pip of movement into quote and account currency amounts.",
    "Lots × units per lot × pip size gives the quote amount. Multiply by account units per quote unit.",
    "One lot of 100,000 at a 0.0001 pip moves 10 quote units. A conversion of 0.8 gives 8 account units.",
    "Linear contracts and a constant manual rate. Check the pip convention with your provider.",
    "Confusing the last fractional pip digit with one pip.",
    "How do I handle a 0.01 pip?",
    "Replace the pip size with 0.01 without changing the lot definition.",
    ["lot", "forexprofit"],
    "forex-pip-value-calculator",
  ),
  tool(
    "lot",
    "Forex Lot Size",
    2,
    ChartNoAxesCombined,
    "fx position",
    [
      balance,
      risk,
      f("distance", "Stop distance", 20, " pips", pos),
      lot,
      pip,
      fx,
      f("step", "Lot increment", 0.01, "", pos),
      fees,
    ],
    (v) => {
      const budget = (v.balance * v.risk) / 100 - v.fees;
      check(budget >= 0, "Fees exceed risk budget.");
      const n = sizeForRisk(v, true);
      return [
        ["Lot size", n, " lots"],
        ["Base units", n * v.lot],
      ];
    },
    "Convert a stop in pips into a position rounded down to a tradable lot increment.",
    "Divide cash risk after fees by stop pips × pip size × lot units × conversion.",
    "A 100 budget and 20 pip stop at 10 per pip per lot allow 0.5 lots.",
    "Uses a single conversion rate and flat fees. Stop execution can vary.",
    "Typing a stop price into the distance field.",
    "What if my broker uses mini lots?",
    "Enter the broker’s units per lot and permitted lot increment.",
    ["pip", "size"],
  ),
  tool(
    "convert",
    "Currency Conversion",
    2,
    ArrowRightLeft,
    "fx exchange rate",
    [m("amount", "Source amount", 100), fx, fees],
    (v) => {
      check(v.amount * v.fx >= v.fees, "Fee exceeds converted value.");
      return [
        ["Received", v.amount * v.fx - v.fees, "$"],
        ["Before fees", v.amount * v.fx, "$"],
        ["Inverse rate", 1 / v.fx],
      ];
    },
    "Convert a source amount using your own exchange rate and destination fees.",
    "Multiply the quote amount by destination units per source unit, then subtract fees in the destination currency.",
    "Converting 100 at 0.8 with a destination fee of 1 leaves 79.",
    "No live quotes. Use an executable rate including any spread.",
    "Reversing the rate. The source currency belongs in the denominator.",
    "Where do I enter a source fee?",
    "Subtract it from the amount you are converting first.",
    ["forexprofit", "pip"],
  ),
  tool(
    "forexprofit",
    "Forex Profit",
    2,
    Globe,
    "fx pips",
    [
      { ...entry, value: 1.1 },
      { ...exit, value: 1.105 },
      side,
      lots,
      lot,
      pip,
      fx,
      fees,
    ],
    (v) => [
      [
        "Net result",
        pnl(v.entry, v.exit, v.lots, v.side, v.fees, v.lot, v.fx),
        "$",
      ],
      ["Signed move", ((v.exit - v.entry) * v.side) / v.pip, " pips"],
    ],
    "Measure the signed pip movement and converted outcome of a currency trade.",
    "Price difference × direction × lots × lot units × conversion, less account costs.",
    "A long from 1.1000 to 1.1050 on 100,000 units gains 500 quote units before charges.",
    "The rate converts the entire exit result. Include rollover costs manually.",
    "Multiplying by the pip size again after using the price difference.",
    "Are spreads included?",
    "Using the actual filled entry and exit captures the spread.",
    ["pip", "convert"],
  ),
  tool(
    "compound",
    "Compound Interest",
    1,
    ChartSpline,
    "APR APY savings",
    [initial, p("apr", "Nominal APR", 10, -99, 1000), years, frequency],
    (v) => {
      const y = (1 + v.apr / 100 / v.frequency) ** v.frequency,
        end = v.initial * y ** v.years;
      return [
        ["Final balance", end, "$"],
        ["Interest earned", end - v.initial, "$"],
        ["Effective annual yield", (y - 1) * 100, "%"],
      ];
    },
    "Explore how the frequency of compounding affects a lump sum at a nominal annual rate.",
    "Multiply principal by (1 + APR / periods) raised to periods × years, with APR in decimal form.",
    "At 10% compounded annually, 1,000 grows to 1,210 in two years.",
    "Interest is reinvested at a constant rate without deposits, tax or account charges.",
    "Entering an effective yield as a nominal APR with monthly compounding.",
    "Why can yield exceed APR?",
    "Earlier interest earns additional interest within the year.",
    ["investment", "savings"],
  ),
  tool(
    "investment",
    "Investment Growth",
    1,
    TrendingUp,
    "portfolio return contributions",
    portfolioFields,
    (v) => {
      const a = growth(v).at(-1)!;
      return [
        ["Final value", a.value, "$"],
        ["Deposited", a.paid, "$"],
        ["Net growth", a.gain, "$"],
        ["Today’s money", a.real, "$"],
      ];
    },
    "Model regular deposits alongside net returns, recurring charges and inflation.",
    "Use the twelfth root of (1 + effective annual return) × (1 − annual fee) each month, then add the deposit. Discount by cumulative inflation.",
    "With 1,000 upfront, 100 monthly and zero return or fees, two years give 3,400.",
    "Fixed end-of-month payments and smooth growth. Market volatility and taxes are excluded.",
    "Dividing an effective annual percentage by twelve instead of taking the equivalent monthly factor.",
    "Does the first payment earn a full year?",
    "The first monthly payment earns eleven months of growth during year one.",
    ["compound", "inflation"],
  ),
  tool(
    "dividend",
    "Dividend Income",
    1,
    Wallet,
    "yield payout",
    [
      qty,
      price,
      m("div", "Annual payout per share", 2),
      p("tax", "Withholding rate", 0),
    ],
    (v) => [
      ["Annual net income", v.qty * v.div * (1 - v.tax / 100), "$"],
      ["Monthly equivalent", (v.qty * v.div * (1 - v.tax / 100)) / 12, "$"],
      ["Gross yield", (100 * v.div) / v.price, "%"],
    ],
    "Estimate annual distributions from a shareholding after a flat withholding rate.",
    "Shares × annual distribution per share × (1 − withholding). Gross yield divides annual distribution by share price.",
    "Ten shares paying 2 each on a price of 50 give 20 annually and a 4% gross yield.",
    "Unchanged payouts and no reinvestment. Monthly amounts are averages.",
    "Entering a single quarterly payment as the annual amount.",
    "Is yield the total return?",
    "Price movements also affect total return.",
    ["investment", "average"],
  ),
  tool(
    "average",
    "Average Purchase Price",
    1,
    ShoppingBasket,
    "weighted basis",
    avgFields,
    average,
    "Combine two purchases into a single quantity-weighted entry price.",
    "Divide both purchase amounts plus acquisition fees by the total units acquired.",
    "Five units at 100 and ten at 70 cost 1,200, or 80 per unit.",
    "Assumes both lots are held. Tax lot selection and corporate actions are excluded.",
    "Taking a simple mean of prices when quantities differ.",
    "Can I combine more purchases?",
    "Use the combined quantity and average as the next first lot. Do not add prior fees twice.",
    ["dca", "pnl"],
  ),
  tool(
    "dca",
    "Dollar Cost Averaging",
    1,
    CalendarRange,
    "DCA regular investing",
    [
      m("amount", "Budget per purchase", 100, pos),
      m("first", "First price", 50, pos),
      m("second", "Second price", 25, pos),
      m("third", "Third price", 40, pos),
      m("fees", "Fee per purchase", 0),
    ],
    (v) => {
      check(v.fees < v.amount, "Fee must be below each budget.");
      const n =
        (v.amount - v.fees) * (1 / v.first + 1 / v.second + 1 / v.third);
      return [
        ["Cost per unit", (3 * v.amount) / n, "$"],
        ["Units acquired", n],
        ["Total deposited", 3 * v.amount, "$"],
      ];
    },
    "Compare three equal cash purchases at different prices with fractional units.",
    "For each date divide the budget after fees by price. Divide all cash spent by the units accumulated.",
    "At prices 50, 25 and 40, three purchases of 100 buy 8.5 units before costs.",
    "Exactly three periods with fractional fills and no sale. Timing can change the outcome.",
    "Assuming equal cash buys the same number of units.",
    "Why is average cost below the mean price?",
    "Lower prices buy more units and carry greater weight before costs.",
    ["average", "investment"],
  ),
  tool(
    "inflation",
    "Inflation Purchasing Power",
    1,
    Landmark,
    "real terms CPI",
    [initial, inflation, years],
    (v) => [
      [
        "Future cash in today’s money",
        v.initial / (1 + v.inflation / 100) ** v.years,
        "$",
      ],
      [
        "Future equivalent needed",
        v.initial * (1 + v.inflation / 100) ** v.years,
        "$",
      ],
    ],
    "See how a fixed cash amount and the cost of a basket diverge over time.",
    "Divide cash by (1 + inflation) raised to years. Multiply by that factor to estimate replacement cost.",
    "At 10% inflation over one year, a 100 basket costs 110, while 100 buys about 90.91 in today’s terms.",
    "One constant annual rate. Personal expenses can change differently.",
    "Subtracting each annual percentage from the starting value.",
    "Can I model falling prices?",
    "A negative inflation rate increases the buying power of unchanged cash.",
    ["investment", "savings"],
  ),
  tool(
    "crypto",
    "Crypto Profit",
    3,
    Bitcoin,
    "bitcoin token gain",
    [entry, exit, qty, side, fees],
    profit,
    "Measure a token trade in one settlement currency after exchange and network costs.",
    "Signed change per token × tokens − total costs. Return uses the full entry value.",
    "Two tokens bought at 100 and sold at 120 with 3 of charges earn 37 net.",
    "Linear exposure only. Convert all fees into the settlement currency before entry.",
    "Ignoring charges paid in another token.",
    "What about funding payments?",
    "Add net funding costs to fees. Rebates and inverse contracts are outside this model.",
    ["cryptoavg", "cap"],
  ),
  tool(
    "cap",
    "Market Capitalisation",
    3,
    Boxes,
    "market cap supply",
    [price, f("supply", "Circulating supply", 1000000, "", pos, 1e18)],
    (v) => [
      ["Market cap", v.price * v.supply, "$"],
      ["Value at half price", (v.price * v.supply) / 2, "$"],
    ],
    "Calculate the implied market value of tokens currently circulating.",
    "Multiply circulating tokens by the price of a single token.",
    "One million tokens priced at 2 imply a market cap of two million.",
    "One observed price is applied to all units. This says nothing about available liquidity.",
    "Using maximum supply to estimate circulating market cap.",
    "Can I estimate fully diluted value?",
    "Substitute the eventual total supply and keep the assumed price explicit.",
    ["crypto", "staking"],
  ),
  tool(
    "staking",
    "Staking Rewards",
    3,
    Sprout,
    "APY tokens APR",
    [
      qty,
      p("apr", "Reward APR", 5, 0, 1000),
      frequency,
      years,
      p("fee", "Reward commission", 0),
    ],
    (v) => {
      const y =
        (1 + ((v.apr / 100) * (1 - v.fee / 100)) / v.frequency) ** v.frequency;
      return [
        ["Net rewards", v.qty * (y ** v.years - 1), " tokens"],
        ["Total tokens", v.qty * y ** v.years],
        ["Net APY", 100 * (y - 1), "%"],
      ];
    },
    "Project token rewards when net distributions are staked again.",
    "Reduce nominal APR by reward commission before compounding at the chosen frequency.",
    "At 5% APR and yearly reinvestment, 100 tokens generate five in one year before commission.",
    "Fixed reward schedule. Slashing, lockups and token price changes are excluded.",
    "Interpreting token yield as a cash return.",
    "When is commission taken?",
    "It reduces each reward before that reward joins the principal.",
    ["cap", "compound"],
  ),
  tool(
    "cryptoavg",
    "Crypto Average Cost",
    3,
    Database,
    "token basis",
    avgFields,
    average,
    "Track blended cost across two token purchases including network fees.",
    "Sum cash spent on both fills and all fees, then divide by tokens received.",
    "One token at 100 and two at 70 plus 3 fees have a blended cost of 81.",
    "All values use one currency. Supply net quantities if fees reduced the tokens received.",
    "Adding a fee in cash that is already reflected in your purchase amount.",
    "Can I mix different tokens?",
    "Only combine identical assets measured in the same denomination.",
    ["crypto", "average"],
  ),
  tool(
    "percentage",
    "Percentage Change",
    4,
    Percent,
    "increase decrease",
    [
      f("start", "Starting value", 100, "", -1e12),
      f("end", "Ending value", 120, "", -1e12),
    ],
    (v) => {
      check(v.start !== 0, "Starting value cannot be zero.");
      return [
        [
          "Percentage change",
          ((v.end - v.start) / Math.abs(v.start)) * 100,
          "%",
        ],
        ["Difference", v.end - v.start],
      ];
    },
    "Express an increase or decrease relative to the magnitude of a starting value.",
    "Divide the signed difference by the absolute starting value and multiply by 100.",
    "From 100 to 120 the increase is 20%. From −100 to −80 the improvement is also 20% by this convention.",
    "Negative baselines use magnitude. Zero has no defined relative change.",
    "Swapping the start and end when calculating a decline.",
    "Is a percentage point the same thing?",
    "A move from 4% to 5% is one percentage point but a 25% relative increase.",
    ["drawdown", "inflation"],
  ),
  tool(
    "savings",
    "Savings Goal",
    4,
    Target,
    "monthly target",
    [initial, m("goal", "Savings target", 25000, pos), years, rate],
    (v) => {
      const r = Math.expm1(Math.log1p(v.rate / 100) / 12),
        g = (1 + v.rate / 100) ** v.years,
        annuity =
          r === 0
            ? 12 * v.years
            : Math.expm1(v.years * Math.log1p(v.rate / 100)) / r;
      return [
        [
          "Monthly deposit",
          Math.max(0, (v.goal - v.initial * g) / annuity),
          "$",
        ],
        ["Without new deposits", v.initial * g, "$"],
      ];
    },
    "Solve for the monthly deposit needed to meet a future cash goal.",
    "Subtract the future value of current savings from the target and divide by the future value of a unit monthly annuity.",
    "Saving 12,000 over five years from zero at 0% requires 200 each month.",
    "End-of-month contributions at a fixed effective annual rate after fees. No inflation adjustment.",
    "Using a nominal rate without accounting for compounding.",
    "Why can the payment be zero?",
    "Projected current savings may already cover the goal.",
    ["investment", "inflation"],
  ),
  tool(
    "kelly",
    "Kelly Criterion",
    0,
    Scale,
    "fractional optimal stake",
    [win, { ...ratio, min: pos }, p("fraction", "Fraction of Kelly", 50)],
    (v) => {
      const k = v.win - (100 - v.win) / v.ratio;
      return [
        ["Unconstrained Kelly fraction", k, "%"],
        ["Scaled positive fraction", (Math.max(0, k) * v.fraction) / 100, "%"],
      ];
    },
    "Explore the growth-optimal fraction in a binary model and how sensitive it is to estimated odds.",
    "For net odds b and win probability p, full Kelly is p − (1 − p) / b. The scaled illustration floors negative values at zero.",
    "At even odds and 55% wins the raw fraction is 10%. Half of that is 5%.",
    "Independent repeated outcomes with known probabilities and divisible stakes. Estimation errors can dominate. This is not a sizing recommendation.",
    "Using a gross payout including the returned stake as net odds.",
    "What does a negative result mean?",
    "The specified side has negative expectation under the assumptions.",
    ["expectancy", "size"],
  ),
  tool(
    "ruin",
    "Risk of Ruin",
    0,
    ShieldCheck,
    "gambler bankruptcy",
    [
      win,
      count("bank", "Starting risk units", 5),
      count("target", "Target units", 10),
    ],
    (v) => [
      ["Ruin before target", 100 * ruin(v), "%"],
      ["Reach target first", 100 * (1 - ruin(v)), "%"],
    ],
    "Estimate the probability of exhausting a fixed stake before reaching a specified target.",
    "For odds r = loss probability / win probability, ruin from i before N is (rⁱ − rᴺ) / (1 − rᴺ). At even odds use 1 − i/N.",
    "Starting at 5 with a target of 10 and fair even-money outcomes gives 50% ruin.",
    "Independent steps of exactly +1 or −1. Both endpoints stop play. No time limit or position resizing.",
    "Applying this to percentage risk, which changes the cash stake.",
    "Can the win probability be zero?",
    "Yes. Every step then loses one unit until ruin.",
    ["kelly", "risk"],
  ),
  tool(
    "fib",
    "Fibonacci Retracement",
    0,
    Layers,
    "swing levels",
    [m("first", "Swing start", 100), m("second", "Swing end", 200)],
    (v) => {
      check(v.first !== v.second, "Use a positive swing distance.");
      return [23.6, 38.2, 50, 61.8, 78.6].map((n) => [
        n + "% level",
        v.second + ((v.first - v.second) * n) / 100,
        "$",
      ]);
    },
    "Map common retracement levels for a rising or falling price swing.",
    "Move from the end toward the start by the selected fraction of the signed swing.",
    "A rise from 100 to 200 places a 38.2% retracement at 161.8.",
    "Linear price scale. The midpoint is a convention, not a Fibonacci ratio.",
    "Reversing the chronological order of prices.",
    "Do the levels predict reversals?",
    "They only mark proportions of the move.",
    ["pivot", "rr"],
  ),
  tool(
    "pivot",
    "Pivot Point",
    0,
    Target,
    "support resistance classic",
    [
      m("high", "Previous high", 110),
      m("low", "Previous low", 90),
      m("close", "Previous close", 100),
    ],
    (v) => {
      check(
        v.low <= v.close && v.close <= v.high,
        "Close cannot exceed the prior range.",
      );
      const a = (v.high + v.low + v.close) / 3,
        d = v.high - v.low;
      return [
        ["Classic pivot", a, "$"],
        ["Resistance 1", 2 * a - v.low, "$"],
        ["Support 1", 2 * a - v.high, "$"],
        ["Resistance 2", a + d, "$"],
        ["Support 2", a - d, "$"],
      ];
    },
    "Compute classic reference levels from a previous high, low and close.",
    "Pivot is the mean of the three prices. Double it and subtract the low or high for R1 or S1. Add or subtract the full range for R2 or S2.",
    "High 110, low 90 and close 100 give pivot 100 and first support 90.",
    "Use one complete interval. Outputs may extend outside tradable prices.",
    "Combining a weekly high with a daily low.",
    "Which pivot variant is used?",
    "The classic floor method gives equal weight to high, low and close.",
    ["fib", "rr"],
  ),
  tool(
    "flat",
    "Break-even Price",
    0,
    Equal,
    "exit scratch",
    [entry, qty, side, fees],
    (v) => {
      const n = v.entry + (v.side * v.fees) / v.qty;
      check(n >= 0, "Fees exceed maximum short gain.");
      return [
        ["Break-even exit", n, "$"],
        ["Cost per unit", v.fees / v.qty, "$"],
      ];
    },
    "Find the exit price that offsets the total cash cost of a long or short trade.",
    "Add total fees per unit to long entry or subtract them from short entry.",
    "A short at 100 for 10 units with total charges of 5 breaks even at 99.50.",
    "Fixed quantity, single currency, no contract multiplier.",
    "Forgetting a fixed closing fee.",
    "Will variable commissions change this?",
    "Yes. The model takes the total cost as a known cash amount.",
    ["pnl", "fees"],
  ),
  tool(
    "fees",
    "Trading Fee Comparison",
    0,
    Coins,
    "venue costs commission basis points",
    [
      m("volume", "Notional per fill", 10000),
      count("fills", "Number of fills", 10),
      p("a", "Rate A", 0.1),
      p("b", "Rate B", 0.05),
      m("fixedA", "Flat fee A", 0),
      m("fixedB", "Flat fee B", 0),
    ],
    (v) => {
      const a = (v.fixedA + (v.volume * v.a) / 100) * v.fills,
        b = (v.fixedB + (v.volume * v.b) / 100) * v.fills;
      return [
        ["A minus B", a - b, "$"],
        ["Cost A", a, "$"],
        ["Cost B", b, "$"],
      ];
    },
    "Compare two trading tariffs over the same number of executions.",
    "For each tariff multiply fill count by flat charge plus fill notional times the percentage rate.",
    "Ten fills of 10,000 at 0.10% cost 100 versus 50 at 0.05%.",
    "Equal fill sizes. Excludes spreads, minimums, tax and tiering.",
    "Counting a round trip as one fill.",
    "What does a negative difference show?",
    "A costs less than B by the absolute difference.",
    ["flat", "expectancy"],
  ),
  tool(
    "liquidation",
    "Liquidation Price Estimate",
    3,
    TrendingDown,
    "isolated maintenance margin",
    [
      entry,
      side,
      f("leverage", "Leverage", 10, "×", 1, 1000),
      p("maintenance", "Maintenance margin", 0.5, 0, 99),
    ],
    (v) => {
      const m = v.maintenance / 100,
        l = 1 / v.leverage;
      check(l > m, "Initial margin must exceed maintenance.");
      const mark = (v.entry * (1 - v.side * l)) / (1 - v.side * m);
      return [
        ["Estimated mark", mark, "$"],
        ["Adverse distance", (100 * Math.abs(mark - v.entry)) / v.entry, "%"],
      ];
    },
    "Estimate an isolated linear contract threshold under a constant maintenance fraction.",
    "Set initial margin per unit plus signed price movement equal to maintenance rate times mark. Long mark = entry × (1 − 1/leverage)/(1 − rate). Reverse both signs for shorts.",
    "At 10× on a 100 long with zero maintenance, the simplified threshold is 90.",
    "Indicative only. Exchange rules, mark calculations, collateral, fee reserves, tiers and funding can change liquidation materially.",
    "Using this for cross margin or inverse contracts.",
    "Is this an exchange liquidation quote?",
    "No. Verify the actual threshold with the exchange.",
    ["margin", "funding"],
  ),
  tool(
    "prop",
    "Prop Firm Challenge",
    0,
    FlaskConical,
    "simulation probability rules evaluation",
    [
      win,
      count("reward", "Win size in R", 2, 10),
      count("goal", "Profit target in R", 4, 100),
      count("floor", "Static loss limit in R", 3, 100),
      p("daily", "Daily loss limit in R", 2, pos, 100),
      count("days", "Trading days", 10, 200),
    ].map((x) => (x.key === "daily" ? { ...x, unit: "R" } : x)),
    (v) => {
      const r = challenge(v);
      return [
        ["Reach target", r.pass, "%"],
        ["Breach limit", r.fail, "%"],
        ["Unresolved", Math.max(0, 100 - r.pass - r.fail), "%"],
      ];
    },
    "Simulate your own static evaluation rules with an exact daily probability tree.",
    "Move remaining probability mass up by the reward or down by one R each day. Stop at a target or a touched loss limit.",
    "At 50% wins, one day, 2R wins and a 2R target, the pass probability is 50%.",
    "One independent trade per day. Daily limit resets each day. No trailing drawdown, time extensions or provider rules are assumed.",
    "Interpreting unresolved paths as passes.",
    "What happens at a daily cap of 1R?",
    "A single loss touches the cap and ends that path.",
    ["ruin", "expectancy"],
  ),
  tool(
    "cagr",
    "CAGR",
    1,
    TrendingUp,
    "annualised geometric rate",
    [
      m("initial", "Starting capital", 1000, pos),
      m("final", "Ending capital", 1210),
      f("duration", "Years elapsed", 2, "yr", pos, 200),
    ],
    (v) => [
      [
        "Annualised growth",
        100 * ((v.final / v.initial) ** (1 / v.duration) - 1),
        "%",
      ],
      ["Total return", 100 * (v.final / v.initial - 1), "%"],
    ],
    "Convert a start and end value into an equivalent compound annual rate.",
    "Take the end-to-start ratio to the power of one divided by elapsed years and subtract one.",
    "1,000 becoming 1,210 over two years implies 10% annually.",
    "No intervening contributions or withdrawals. A positive start and elapsed period are required.",
    "Taking the arithmetic average of annual returns.",
    "Can the result be negative?",
    "Yes. A final value of zero corresponds to −100%.",
    ["compound", "investment"],
  ),
  tool(
    "drip",
    "Dividend Reinvestment",
    1,
    Sprout,
    "drip income",
    [
      qty,
      price,
      m("div", "Annual dividend per share", 2),
      p("tax", "Withholding rate", 0),
      years,
    ],
    (v) => {
      const final =
        v.qty * (1 + (v.div * (1 - v.tax / 100)) / v.price) ** v.years;
      return [
        ["Ending shares", final],
        ["Additional shares", final - v.qty],
        ["Final value", final * v.price, "$"],
      ];
    },
    "See how annual distributions can build fractional share ownership.",
    "Increase shares each year by net distributions divided by reinvestment price.",
    "Ten shares at 50 paying 2 per year buy 0.4 new shares in year one before tax.",
    "One payment per year at a fixed price and dividend. Fractional reinvestment, no fees.",
    "Including dividends again in price appreciation.",
    "When do new shares earn income?",
    "A reinvested share participates from the next annual distribution.",
    ["dividend", "investment"],
  ),
  tool(
    "rebalance",
    "Portfolio Rebalancing",
    1,
    Scale,
    "allocation weights contributions",
    [
      m("a", "Holding A", 6000),
      m("b", "Holding B", 4000),
      m("cash", "New capital", 0),
      p("weight", "Target weight A", 50),
    ],
    (v) => {
      const total = v.a + v.b + v.cash,
        a = (total * v.weight) / 100;
      return [
        ["Trade A", a - v.a, "$"],
        ["Trade B", total - a - v.b, "$"],
        ["Target A", a, "$"],
        ["Target B", total - a, "$"],
      ];
    },
    "Calculate buy and sell amounts to bring two holdings back to target weights.",
    "Multiply combined value including new cash by the desired weight, then subtract the existing position.",
    "With 6,000 and 4,000 and no new cash, a 50/50 split means selling 1,000 of A and buying 1,000 of B.",
    "Fractional trades, immediate execution and no tax or transaction cost.",
    "Counting the same deposit both in a holding and in new capital.",
    "What is a negative trade?",
    "It is a sale in the two-asset model.",
    ["average", "investment"],
  ),
  tool(
    "opportunity",
    "Opportunity Cost",
    1,
    ArrowRightLeft,
    "alternative forgone growth",
    [
      initial,
      rate,
      p("alternative", "Alternative annual return", 5, -99, 1000),
      years,
    ],
    (v) => {
      const a = v.initial * (1 + v.rate / 100) ** v.years,
        b = v.initial * (1 + v.alternative / 100) ** v.years;
      return [
        ["Alternative minus chosen", b - a, "$"],
        ["Chosen outcome", a, "$"],
        ["Alternative outcome", b, "$"],
      ];
    },
    "Compare the future values of two mutually exclusive uses of the same capital.",
    "Compound the initial amount separately at both annual rates and subtract the chosen value from the alternative.",
    "At 8% versus 5%, choosing 8% on 1,000 for a year gives a difference of −30.",
    "Constant net effective returns, ignoring differences in volatility and liquidity.",
    "Using returns from different horizons.",
    "Can the opportunity cost be negative?",
    "A negative gap means the chosen path finished higher.",
    ["cagr", "investment"],
  ),
  tool(
    "fi",
    "Financial Independence",
    1,
    Wallet,
    "fire spending withdrawal",
    [
      m("expenses", "Annual spending", 40000),
      m("income", "Other annual income", 10000),
      p("withdraw", "Withdrawal assumption", 4, pos),
      initial,
    ],
    (v) => {
      const need = Math.max(0, v.expenses - v.income),
        goal = (100 * need) / v.withdraw;
      return [
        ["Illustrative capital target", goal, "$"],
        ["Spending gap", need, "$"],
        ["Additional capital", Math.max(goal - v.initial, 0), "$"],
      ];
    },
    "Translate a spending gap into a capital target under a chosen withdrawal assumption.",
    "Divide positive spending net of other income by the annual withdrawal fraction.",
    "A 30,000 gap divided by 4% gives 750,000.",
    "Use consistent purchasing power. No withdrawal rate is guaranteed sustainable.",
    "Mixing monthly spending with annual income.",
    "Does this estimate a retirement date?",
    "It gives a target only. Model the saving period separately.",
    ["retirement", "savings"],
  ),
  tool(
    "retirement",
    "Retirement Planning",
    1,
    Landmark,
    "annuity decumulation",
    [
      initial,
      monthly,
      years,
      rate,
      inflation,
      count("retired", "Years drawing income", 20, 100),
      p("realRate", "Real return in retirement", 0, -90, 100),
    ],
    (v) => {
      const real = growth(v).at(-1)!.real,
        r = Math.expm1(Math.log1p(v.realRate / 100) / 12),
        months = v.retired * 12;
      return [
        [
          "Monthly draw in today’s money",
          r ? (real * r) / -Math.expm1(-months * Math.log1p(r)) : real / months,
          "$",
        ],
        ["Real starting fund", real, "$"],
      ];
    },
    "Combine a contribution period with a fixed-length drawdown in constant purchasing power.",
    "Grow month-end savings, discount by inflation, then divide by the present value of a monthly annuity at the chosen real rate.",
    "A 120,000 real fund at zero real return pays 500 monthly for 20 years.",
    "End-of-month draws deplete capital. No variability, tax or longevity buffer.",
    "Entering a nominal rate in the real retirement field.",
    "Is the payment sustainable indefinitely?",
    "The last modelled payment uses the remaining fund.",
    ["fi", "inflation"],
  ),
  tool(
    "statistics",
    "Return Statistics",
    1,
    FlaskConical,
    "sharpe sortino standard deviation volatility",
    [
      ...[-2, 0, 2, -2, 0, 2].map((n, i) =>
        p("r" + i, "Return " + (i + 1), n, -100, 1000),
      ),
      p("benchmark", "Target per period", 0, -100, 1000),
      f("periods", "Observations per year", 12, "", 1, 252, {
        1: "Annual",
        4: "Quarterly",
        12: "Monthly",
        52: "Weekly",
        252: "Trading day",
      }),
    ],
    (v) => {
      const { mean, deviation, downside } = riskStats(v),
        scale = Math.sqrt(v.periods);
      return [
        ["Sample standard deviation", deviation, "%"],
        ["Annualised volatility", deviation * scale, "%"],
        ["Mean excess", mean, "%"],
        ["Downside deviation", downside, "%"],
        ...(deviation
          ? [
              [
                "Annualised Sharpe",
                (mean * scale) / deviation,
              ] as Outputs[number],
            ]
          : []),
        ...(downside
          ? [
              [
                "Annualised Sortino",
                (mean * scale) / downside,
              ] as Outputs[number],
            ]
          : []),
      ];
    },
    "Measure sample dispersion, Sharpe and Sortino ratios across six equally spaced returns.",
    "Subtract a constant periodic benchmark. Divide mean excess by sample standard deviation (n − 1) or root mean squared negative excess (all n). Scale ratios by √periods.",
    "Two repetitions of −2%, 0%, 2% have sample deviation √(16/5) percentage points and zero Sharpe against zero.",
    "Use the same risk-free and minimum acceptable return. Annualisation assumes independent stationary increments. Six points are illustrative only.",
    "Using an annual benchmark alongside monthly observations.",
    "Why is a ratio missing?",
    "Zero variance or no negative deviations leave the corresponding ratio undefined.",
    ["cagr", "expectancy"],
  ),
  tool(
    "mortgage",
    "Mortgage Overpayment",
    4,
    Landmark,
    "early repayment",
    [...debtFields, m("extra", "Extra monthly amount", 100)],
    (v) => {
      const a = amortize(v),
        b = amortize(v, v.extra);
      return [
        ["Interest saved", a.interest - b.interest, "$"],
        ["Months saved", a.paid - b.paid],
        ["Standard payment", a.payment, "$"],
        ["Accelerated term", b.paid, " months"],
      ];
    },
    "Estimate the reduction in interest and term from a recurring extra payment.",
    "Roll the balance forward by monthly interest less the scheduled and extra payments until paid. Compare with the original loan.",
    "For 1,200 over 12 months at 0%, adding 100 each month halves the term to six months.",
    "Fixed nominal APR, monthly arrears, no penalties or recasting. The final payment is capped at the balance due.",
    "Including tax and insurance in principal.",
    "Does the required payment fall?",
    "The model keeps it constant to shorten the term.",
    ["loan", "opportunity"],
  ),
  tool(
    "loan",
    "Loan Repayment",
    4,
    Coins,
    "payment amortization",
    [...debtFields],
    (v) => {
      const a = amortize(v);
      return [
        ["Monthly payment", a.payment, "$"],
        ["Interest", a.interest, "$"],
        ["Total repaid", v.principal + a.interest, "$"],
      ];
    },
    "Calculate the level monthly instalment on a fully amortising loan.",
    "Multiply principal by monthly rate and divide by 1 − (1 + monthly rate) raised to minus the term. At zero interest divide principal by months.",
    "10,000 at 8% nominal for ten months costs about 1,037.03 each month.",
    "Fixed nominal APR divided by twelve with payments at month end. No fees or balloon.",
    "Entering years in the monthly term.",
    "How is interest allocated?",
    "Each payment first covers accrued interest on the prior balance.",
    ["mortgage", "debt"],
  ),
  tool(
    "emergency",
    "Emergency Fund",
    4,
    ShieldCheck,
    "reserve months cover",
    [
      m("expenses", "Essential monthly outgoings", 2000, pos),
      count("months", "Months of cover", 3, 120),
      m("cash", "Accessible savings", 1000),
    ],
    (v) => [
      ["Reserve gap", Math.max(0, v.expenses * v.months - v.cash), "$"],
      ["Target reserve", v.expenses * v.months, "$"],
      ["Existing cover", v.cash / v.expenses, " months"],
    ],
    "Estimate how many months of essential costs your accessible savings cover.",
    "Multiply essentials by chosen months and deduct accessible cash, flooring the gap at zero.",
    "Three months at 2,000 less 1,000 held leaves a 5,000 gap.",
    "Stable essential expenses and no interest or other income. Choose your own horizon.",
    "Including inaccessible funds in available cash.",
    "Why can the gap be zero?",
    "Existing cash may exceed the chosen target.",
    ["savingrate", "savings"],
  ),
  tool(
    "debt",
    "Debt Snowball vs Avalanche",
    4,
    Scale,
    "minimum interest payoff",
    [
      m("first", "Debt A", 1000, pos),
      p("apr", "APR A", 5),
      m("minA", "Minimum A", 30),
      m("second", "Debt B", 2000, pos),
      p("other", "APR B", 15),
      m("minB", "Minimum B", 50),
      m("payment", "Monthly budget", 200, pos),
    ],
    (v) => {
      const a = payoff(v, false),
        b = payoff(v, true);
      return [
        ["Snowball minus avalanche interest", a.interest - b.interest, "$"],
        ["Snowball interest", a.interest, "$"],
        ["Avalanche interest", b.interest, "$"],
        ["Snowball months", a.months],
        ["Avalanche months", b.months],
      ];
    },
    "Compare targeting the smaller balance with targeting the higher rate on two debts.",
    "Accrue APR/12 monthly, pay both fixed minimums, then apply spare budget by priority. Roll unused money to the other debt immediately.",
    "At 0% on both debts, 1,000 and 2,000 with a budget of 200 take 15 months either way.",
    "Monthly priority by opening balances or APR. No new spending. Ties favour A. Payoff must fit 1,200 months.",
    "Adding minimums to a budget that already includes them.",
    "What if a minimum exceeds the amount due?",
    "Only the amount due is paid, freeing cash that month.",
    ["loan", "mortgage"],
  ),
  tool(
    "savingrate",
    "Savings Rate",
    4,
    Wallet,
    "income budget",
    [
      m("income", "Net monthly income", 4000, pos),
      m("expenses", "Monthly spending", 3000),
    ],
    (v) => [
      ["Savings rate", (100 * (v.income - v.expenses)) / v.income, "%"],
      ["Monthly surplus", v.income - v.expenses, "$"],
      ["Annualised surplus", 12 * (v.income - v.expenses), "$"],
    ],
    "Measure the share of take-home pay left after monthly spending.",
    "Divide net income less spending by net income. Multiply by 100 for percent.",
    "4,000 net less 3,000 expenses leaves 25% available.",
    "Treat transfers to savings as retained income. The annual figure assumes twelve equal months.",
    "Counting a transfer as an expense.",
    "Can the rate fall below zero?",
    "Spending more than income creates a negative rate.",
    ["emergency", "fi"],
  ),
  tool(
    "worth",
    "Net Worth",
    4,
    Layers,
    "assets liabilities equity",
    [
      m("cash", "Cash", 5000),
      m("investments", "Investments", 20000),
      m("property", "Property and other assets", 150000),
      m("debt", "Secured debt", 100000),
      m("other", "Other liabilities", 2000),
    ],
    (v) => [
      [
        "Net worth",
        v.cash + v.investments + v.property - v.debt - v.other,
        "$",
      ],
      ["Assets", v.cash + v.investments + v.property, "$"],
      ["Liabilities", v.debt + v.other, "$"],
    ],
    "Build a balance sheet from a single-date estimate of assets and obligations.",
    "Add cash, investments and other property, then subtract both debt balances.",
    "Assets of 175,000 less 102,000 of debt leave net worth of 73,000.",
    "All valuations are user estimates in one currency. Disposal costs and tax are excluded.",
    "Using home equity as property value and deducting the mortgage twice.",
    "Does net worth measure liquidity?",
    "It includes assets that may take time to sell.",
    ["emergency", "fi"],
  ),
  tool(
    "options",
    "Options Profit and Loss",
    0,
    ChartSpline,
    "call put expiration payoff",
    [
      f("kind", "Contract", 1, "", -1, 1, { 1: "Call", [-1]: "Put" }),
      side,
      m("strike", "Strike", 100, pos),
      m("premium", "Premium per unit", 5),
      m("spot", "Price at expiration", 120),
      count("contracts", "Contracts", 1),
      f("mult", "Units per contract", 100, "", pos),
      fees,
    ],
    (v) => {
      const intrinsic = Math.max(0, v.kind * (v.spot - v.strike));
      return [
        [
          "Expiration P&L",
          (intrinsic - v.premium) * v.side * v.mult * v.contracts - v.fees,
          "$",
        ],
        ["Intrinsic per unit", intrinsic, "$"],
        ["Total premium", v.premium * v.mult * v.contracts, "$"],
      ];
    },
    "Calculate a single long or short call or put payoff at expiration.",
    "Use positive spot minus strike for calls or positive strike minus spot for puts. Subtract premium, multiply by direction, multiplier and contracts, then deduct fees.",
    "One long 100 call at 5 with multiplier 100 and expiration price 120 earns 1,500 before fees.",
    "Expiration only. No theoretical pre-expiry valuation, early exercise or settlement effects. Uncovered short calls can have unlimited losses.",
    "Entering a full contract premium as a per-unit amount.",
    "What happens out of the money?",
    "Intrinsic value is zero. The signed premium and fees determine P&L.",
    ["pnl", "flat"],
  ),
  tool(
    "funding",
    "Funding Fee",
    3,
    ArrowRightLeft,
    "perpetual swap",
    [
      m("notional", "Position notional", 10000),
      side,
      p("funding", "Rate per interval", 0.01, -100),
      count("intervals", "Funding events", 3),
    ],
    (v) => [
      [
        "Net funding cash flow",
        (-v.side * v.notional * v.funding * v.intervals) / 100,
        "$",
      ],
      ["Per event", (-v.side * v.notional * v.funding) / 100, "$"],
    ],
    "Model periodic transfers between long and short perpetual positions.",
    "Multiply notional by interval rate and event count. Negate for longs under the positive-rate convention.",
    "Three 0.01% payments on a 10,000 long give a −3 cash flow.",
    "Static linear notional and rate, held across every event. Actual venue schedules and rates vary.",
    "Entering an annual rate instead of an interval rate.",
    "What does a positive cash flow mean?",
    "The selected side receives funding under these assumptions.",
    ["liquidation", "crypto"],
  ),
];
export const byId = (id: string) => tools.find((t) => t.id === id)!;
export const usesFx = (t: Tool) => t.fields.some((f) => f.key === "fx");
