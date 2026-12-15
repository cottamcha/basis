import { guides } from "./learn";
import { brand, categories, sims, simPath } from "./config";
import { tools } from "./tools";
export const info: Record<string, [string, string]> = {
  "/about": [
    "About " + brand.name,
    brand.name +
      " is a browser-based collection of financial calculators, probability models and personal planning tools. Calculations run on your device. No account or market feed is required.",
  ],
  "/contact": [
    "Contact",
    "For a calculation question, include the name of the tool and a fictional example. Keep private financial data, backups and account identifiers out of correspondence.",
  ],
  "/privacy": [
    "Privacy information",
    "Preferences, Overview notes, favourites, recent tools and the last five selected searches use local storage. Clear searches in the command palette. Offline storage may keep public calculator pages and static application assets. Your portfolio, profiles, history, journal, scenarios and workspaces use IndexedDB. They stay in this browser unless you export or explicitly share data. The hosting provider may receive ordinary request metadata such as your IP address. Avoid using a shared browser profile for sensitive information.",
  ],
  "/cookies": [
    "Cookies and storage",
    "Core tools require no advertising cookies. Local browser storage remembers your preferences and records. Clearing it removes saved data. Optional advertising and analytics are disabled in the default installation.",
  ],
  "/terms": [
    "Terms · Draft",
    "These tools are for personal educational use. Verify results independently before relying on them. You control your inputs and backups. Availability and uninterrupted storage cannot be guaranteed. These draft terms require owner review before public release.",
  ],
  "/disclaimer": [
    "Financial information disclaimer",
    "This software provides illustrative calculations only. It offers no personal recommendations, trading signals or guarantees. Hypothetical returns are uncertain. Leverage can cause losses beyond posted collateral. Confirm prices, costs and contract specifications independently.",
  ],
  "/methodology": [
    "Calculation methodology",
    "All prices and exchange rates are examples or manually supplied. Calculations use floating-point arithmetic with rounding at display time, except that quantities are rounded down to the chosen step. Profit is signed price movement × quantity × multiplier × manual conversion, less account fees. Growth uses month-end deposits and effective annual factors unless the tool specifies nominal APR. Results exclude unmodelled taxes, fills and changes in rates.",
  ],
};
export const privatePaths = [
  "/profiles",
  "/library",
  "/portfolio",
  "/insights",
  "/journal",
  "/workspace",
  "/settings",
  "/favourites",
  "/dev/diagnostics",
];
export const simDescriptions = [
  "Project regular contributions, fees and inflation under three editable scenarios.",
  "Explore possible equity paths, downside thresholds and drawdowns across repeated random sequences.",
  "Calculate the chance of consecutive losses over a fixed trade count.",
];
const details = [
  "Plan stops, size positions and explore the effect of costs on trading outcomes.",
  "Compare deposits, income and the real purchasing power of long-term savings.",
  "Work with pip distances, lot increments and explicit manual exchange rates.",
  "Calculate token costs, rewards and implied market value using your own prices.",
  "Solve percentage changes and saving targets for everyday decisions.",
];
export const pages: Record<string, [string, string]> = {
  "/profiles": [
    "Financial profiles",
    "Set account defaults locally. Choose which inputs to apply on each calculator.",
  ],
  "/library": [
    "Calculation library",
    "Review, restore or compare your private calculations.",
  ],
  "/portfolio": [
    "Portfolio",
    "Manual prices and transactions · Each currency is tracked separately.",
  ],
  "/insights": [
    "BASIS Insights",
    "Observations from your own records, calculated on this device.",
  ],
  "/widgets": [
    "Embeddable calculators",
    "Configure a standalone BASIS calculator and copy a responsive iframe for your website.",
  ],
  "/learn": [
    "Learn",
    "Eight practical guides with worked examples and calculators to try.",
  ],
  "/tools": [
    "All tools",
    "Find a calculator by name, financial term or category.",
  ],
  "/simulators/compare": [
    "Compare strategies",
    "Run two hypothetical strategies on identical random draws and compare their distributions.",
  ],
  "/simulators": [
    "Strategy Lab",
    "Explore investment assumptions, trading uncertainty and losing streaks.",
  ],
  "/markets/sessions": [
    "Market sessions",
    "Compare four conventional forex sessions and three additional business windows across seven financial centres.",
  ],
  "/workspace": [
    "My Workspace",
    "Arrange your calculators, watchlist and private notes.",
  ],
  "/journal": ["Trading journal", "Record and review trades in this browser."],
  "/settings": ["Settings", "Choose defaults and manage local backups."],
  "/favourites": ["Favourites", "Your starred calculators in one place."],
  "/glossary": [
    "Financial glossary",
    "Search definitions for the concepts used throughout the calculators.",
  ],
  ...info,
};
categories.forEach(
  (c, i) =>
    (pages["/tools/" + c.toLowerCase()] = [c + " calculators", details[i]]),
);
sims.forEach(
  (name, i) => (pages[simPath(i)] = [name + " simulator", simDescriptions[i]]),
);
tools.forEach((t) => (pages[t.href] = [t.seo.title, t.seo.description]));

for (const [slug, title, , description] of guides)
  pages["/learn/" + slug] = [title, description];
