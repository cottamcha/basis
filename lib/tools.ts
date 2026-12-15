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
];
export const byId = (id: string) => tools.find((t) => t.id === id)!;
export const usesFx = (t: Tool) => t.fields.some((f) => f.key === "fx");
