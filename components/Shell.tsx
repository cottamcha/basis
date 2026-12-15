"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  PanelsTopLeft,
  Grid2X2,
  ChartCandlestick,
  TrendingUp,
  ArrowRightLeft,
  Bitcoin,
  ChartNoAxesCombined,
  Globe2,
  NotebookPen,
  Star,
  Settings,
  Ellipsis,
  ArrowUpRight,
  Search,
  Sun,
  Moon,
  Menu,
  ChevronDown,
  BookOpen,
  Command,
} from "lucide-react";
import { applyAppearance, tones } from "@/lib/appearance";
import { rank, arithmetic } from "@/lib/search";
import { entries } from "./Glossary";
import { copy } from "@/lib/state";
import { Worker } from "./Install";
import { ProfileSwitch } from "./Profiles";
import { Wallet, BookMarked, ChartPie, Lightbulb } from "lucide-react";
import { Atmosphere, Mark } from "./Brand";
import { tools } from "@/lib/tools";
import { brand, categories, sims, simPath } from "@/lib/config";
import { useStore, init, prefer, track } from "@/lib/state";
import { Currency, Zone, Modal } from "./ui";
const groups = [
  [
    ["Overview", "/", LayoutDashboard],
    ["My Workspace", "/workspace", PanelsTopLeft],
    ["All Tools", "/tools", Grid2X2],
  ],
  [
    ["Trading", "/tools/trading", ChartCandlestick],
    ["Investing", "/tools/investing", TrendingUp],
    ["Forex", "/tools/forex", ArrowRightLeft],
    ["Crypto", "/tools/crypto", Bitcoin],
    ["Simulators", "/simulators", ChartNoAxesCombined],
    ["Market Sessions", "/markets/sessions", Globe2],
  ],
  [
    ["Journal", "/journal", NotebookPen],
    ["Portfolio", "/portfolio", ChartPie],
    ["Library", "/library", BookMarked],
    ["Profiles", "/profiles", Wallet],
    ["BASIS Insights", "/insights", Lightbulb],
    ["Favourites", "/favourites", Star],
  ],
  [
    ["Learn", "/learn", BookOpen],
    ["Widgets", "/widgets", Grid2X2],
    ["Glossary", "/glossary", BookOpen],
    ["Settings", "/settings", Settings],
  ],
] as const;
const links = groups.flat();
const searchItems = [
  ...links.map(([name, href]) => ({ name, href, description: "Navigation" })),
  { name: categories[4], href: "/tools/general", description: "Category" },
  ...tools.map((t) => ({
    name: t.title,
    href: t.href,
    description: t.category + " " + t.keywords,
  })),
  ...sims.map((name, i) => ({
    name,
    href: simPath(i),
    description: "Simulator",
  })),
  { name: "Switch theme", href: "#theme", description: "Action" },
  { name: "New trade", href: "/journal#new", description: "Action" },
  {
    name: "Export or restore data",
    href: "/settings#data",
    description: "Action",
  },
];
function theme() {
  prefer({
    theme: document.documentElement.dataset.mode === "dark" ? "light" : "dark",
  });
}
function SearchBox({ close }: { close: () => void }) {
  const router = useRouter(),
    [q, query] = useState(""),
    [focus, setFocus] = useState(0);
  const { data, prefs } = useStore(),
    answer = arithmetic(q);
  const all = [
    ...searchItems,
    {
      name: "Compare strategies",
      href: "/simulators/compare",
      description: "Simulation",
    },
    {
      name: "Appearance and wallpaper",
      href: "/settings#appearance",
      description: "Settings",
    },
    ...entries.map(([name]) => ({
      name,
      description: "Glossary",
      href: "/glossary#" + name.toLowerCase().replaceAll(" ", "-"),
    })),
    ...data.profiles.map((x) => ({
      name: x.name,
      href: "/profiles#profile-" + encodeURIComponent(x.id),
      description: "Profile",
    })),
    ...data.scenarios.map((s, i) => ({
      name: s.name,
      href: "/library#saved-" + i,
      description: "Scenario " + s.name,
    })),
  ];
  const matches =
    answer !== undefined
      ? [{ name: "= " + answer, description: "Copy", href: "#math" }]
      : q.trim()
        ? all
            .map((item) => ({
              ...item,
              score: rank(item.name + " " + item.description, q),
            }))
            .filter((x) => x.score < 100)
            .sort((a, b) => a.score - b.score)
        : [
            ...prefs.searches.map((name, i) => ({
              name,
              href: "#recent" + i,
              description: "Recent",
            })),
            ...searchItems,
          ];
  function go(href: string) {
    if (href.startsWith("#recent")) {
      query(prefs.searches[+href.slice(7)]);
      setFocus(0);
      return;
    }
    if (href === "#math") {
      copy(String(answer));
      close();
      return;
    }
    if (q.trim() && q.length <= 120)
      prefer({
        searches: [
          q.trim(),
          ...prefs.searches.filter((x) => x !== q.trim()),
        ].slice(0, 5),
      });
    track("search_selected");

    track("search_performed");
    close();
    if (href === "#theme") theme();
    else router.push(href);
  }
  useEffect(() => {
    document
      .getElementById("match-" + focus)
      ?.scrollIntoView({ block: "nearest" });
  }, [focus]);
  return (
    <Modal title={"Search " + brand.name} close={close}>
      <div className="paletteInput">
        <Search />
        <input
          data-initial-focus
          placeholder="Tools, saved work or 15% of 3500…"
          aria-label="Search"
          role="combobox"
          aria-expanded="true"
          aria-controls="matches"
          aria-activedescendant={matches.length ? "match-" + focus : undefined}
          value={q}
          onChange={(e) => {
            query(e.target.value);
            setFocus(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches[focus]) go(matches[focus].href);
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setFocus(
                Math.max(
                  0,
                  Math.min(
                    matches.length - 1,
                    focus + (e.key === "ArrowDown" ? 1 : -1),
                  ),
                ),
              );
            }
          }}
        />
      </div>
      {!q && !!prefs.searches.length && (
        <button onClick={() => prefer({ searches: [] })}>
          Clear recent searches
        </button>
      )}
      <div className="matches" id="matches" role="listbox" aria-label="Results">
        {matches.map((item, i) => {
          const Icon =
            tools.find((t) => t.href === item.href)?.icon ??
            links.find((l) => l[1] === item.href)?.[2] ??
            ArrowUpRight;
          return (
            <button
              role="option"
              aria-selected={i === focus}
              tabIndex={-1}
              key={item.href + i}
              id={"match-" + i}
              className={i === focus ? "active" : ""}
              onClick={() => go(item.href)}
            >
              <Icon />
              {item.name}
              <small>{item.description.split(" ")[0]}</small>
            </button>
          );
        })}
        {!matches.length && <p>No matches. Try a shorter term.</p>}
      </div>
    </Modal>
  );
}
const primary = [links[0], links[2], links[7], links[1], links[9]] as const;
export function SearchTrigger({ wide = false }: { wide?: boolean }) {
  return (
    <button
      className={wide ? "search glass" : "glass icon spy"}
      aria-label="Search tools (Ctrl or Command + K)"
      onClick={() => window.dispatchEvent(new Event("basis:search"))}
    >
      <Search />
      {wide && (
        <>
          <span>Search tools and calculators</span>
          <kbd>
            <Command /> K
          </kbd>
        </>
      )}
    </button>
  );
}
export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  if (path.startsWith("/embed/")) return children;
  return <Application>{children}</Application>;
}
function Application({ children }: { children: ReactNode }) {
  const path = usePathname(),
    p = useStore((s) => s.prefs),
    error = useStore((s) => s.error),
    saving = useStore((s) => s.saving),
    notice = useStore((s) => s.notice);
  const [menu, open] = useState(false),
    [search, show] = useState(false),
    [scrolled, scroll] = useState(false);
  useEffect(() => {
    void init();
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open(false);
        show((s) => !s);
      }
    };
    const invoke = () => show(true),
      move = () => scroll(window.scrollY > 120);
    const system = matchMedia("(prefers-color-scheme: light)");
    const change = () => applyAppearance(useStore.getState().prefs, tones);
    window.addEventListener("keydown", keys);
    window.addEventListener("basis:search", invoke);
    window.addEventListener("scroll", move, { passive: true });
    system.addEventListener("change", change);
    move();
    return () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("basis:search", invoke);
      window.removeEventListener("scroll", move);
      system.removeEventListener("change", change);
    };
  }, []);
  useEffect(() => {
    open(false);
    if (!location.hash) window.scrollTo(0, 0);
  }, [path]);
  const active = (href: string) =>
    href === path || (href !== "/" && path.startsWith(href + "/"));
  return (
    <div
      className={[
        "app",
        p.theme,
        p.small ? "condensed" : "",
        scrolled ? "scrolled" : "",
        path === "/" ? "overview" : "",
      ].join(" ")}
    >
      <Worker />
      <Atmosphere />
      <header className="shell">
        <div className="top">
          <Link
            prefetch={false}
            className="wordmark"
            href="/"
            aria-label={brand.name}
          >
            <Mark />
            <strong>{brand.name}</strong>
          </Link>
          <nav className="dock glass" aria-label="Main">
            {primary.map(([name, href, Icon]) => (
              <Link
                prefetch={false}
                key={href}
                href={href}
                title={name}
                aria-label={name}
                aria-current={active(href) ? "page" : undefined}
              >
                <Icon />
                <span>{name.replace("All ", "").replace("My ", "")}</span>
              </Link>
            ))}
            <button
              title="More destinations"
              className="icon"
              aria-label="Open navigation"
              onClick={() => open(true)}
            >
              <Ellipsis />
            </button>
          </nav>
          <div className="utilities">
            <SearchTrigger />
            <div className="currency glass">
              {p.currency}
              <ChevronDown />
              <Currency
                label="Default display currency"
                value={p.currency}
                onChange={(currency) => prefer({ currency, balance: null })}
              />
            </div>
            <button
              className="glass icon"
              aria-label="Switch theme"
              title="Switch theme"
              onClick={theme}
            >
              <Sun className="sun" />
              <Moon className="moon" />
            </button>
            <Link
              prefetch={false}
              className="glass icon"
              aria-label="Settings"
              title="Settings and appearance"
              href="/settings"
            >
              <Settings />
            </Link>
            <button
              className="glass icon mobileMenu"
              aria-label="Open navigation"
              onClick={() => open(true)}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      {error && (
        <div className="warning" role="alert">
          {error}
        </div>
      )}
      <main>{children}</main>
      <footer>
        <span>
          <Mark />
          {brand.name} · {brand.tagline}
        </span>
        {[
          "Learn",
          "Widgets",
          "About",
          "Methodology",
          "Privacy",
          "Cookies",
          "Terms",
          "Disclaimer",
          "Contact",
        ].map((x) => (
          <Link prefetch={false} key={x} href={"/" + x.toLowerCase()}>
            {x}
          </Link>
        ))}
      </footer>
      <nav className="bottom glass" aria-label="Mobile">
        {primary.map(([name, href, Icon]) => (
          <Link
            prefetch={false}
            key={href}
            href={href}
            aria-current={active(href) ? "page" : undefined}
          >
            <Icon />
            {name === "Simulators"
              ? "Simulate"
              : name === "My Workspace"
                ? "Space"
                : name.replace("All ", "")}
          </Link>
        ))}
      </nav>
      {menu && (
        <Modal title="Navigation" close={() => open(false)}>
          <ProfileSwitch />
          <nav className="navList">
            {links.map(([name, href, Icon]) => (
              <Link
                prefetch={false}
                key={href}
                href={href}
                aria-current={path === href ? "page" : undefined}
                onClick={() => open(false)}
              >
                <Icon />
                {name}
              </Link>
            ))}
          </nav>
          <div className="between wrap">
            <label>
              Timezone
              <Zone />
            </label>
            <label>
              Currency
              <Currency
                label="Menu currency"
                value={p.currency}
                onChange={(currency) => prefer({ currency, balance: null })}
              />
            </label>
          </div>
          <label className="inline compactNav">
            <input
              type="checkbox"
              checked={p.small}
              onChange={() => prefer({ small: !p.small })}
            />
            Compact navigation
          </label>
        </Modal>
      )}
      {search && <SearchBox close={() => show(false)} />}
      {saving && (
        <div className="saveProgress" role="status">
          Saving locally…
        </div>
      )}
      {!saving && notice && (
        <div className="toast glass" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
