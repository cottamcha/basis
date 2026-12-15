"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Star,
  History,
  Compass,
  Search,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";
import { tools, byId, type Tool } from "@/lib/tools";
import { categories } from "@/lib/config";
import { useStore } from "@/lib/state";
import { Favourite } from "./ui";
export function List({
  items,
  describe = false,
}: {
  items: Tool[];
  describe?: boolean;
}) {
  return (
    <div className="toolList">
      {items.map((t) => (
        <div key={t.id}>
          <Link prefetch={false} href={t.href}>
            <span className={"toolIcon " + t.category}>
              <t.icon />
            </span>
            <div>
              <span>{t.name}</span>
              {describe && <small>{t.description}</small>}
            </div>
          </Link>
          <Favourite id={t.id} />
        </div>
      ))}
    </div>
  );
}
export function Directory({
  category,
  home = false,
  favourites = false,
}: {
  category?: string;
  home?: boolean;
  favourites?: boolean;
}) {
  const { fav, recent, overview, counts } = useStore((s) => s.prefs);
  const [q, query] = useState(""),
    [filter, choose] = useState("All");
  const matches = tools.filter(
    (t) =>
      (!category || category === t.category) &&
      (filter === "All" || filter === t.category) &&
      [t.title, t.keywords, t.description]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const frequent = overview.includes("Frequent tools")
    ? Object.keys(counts)
        .filter((id) => !overview.includes("Favourites") || !fav.includes(id))
        .sort((a, b) => counts[b] - counts[a])
        .slice(0, 6)
    : [];
  const seen = recent.filter(
      (id) => !fav.includes(id) && !frequent.includes(id),
    ),
    ids = [
      ...frequent,
      ...(overview.includes("Favourites") ? fav : []),
      ...seen,
    ];
  if (favourites)
    return fav.length ? (
      <List items={fav.map(byId)} describe />
    ) : (
      <div className="empty panel">
        <Star />
        <h2>Your favourite tools</h2>
        <p>
          Use the star beside a calculator to pin it here and on your overview.
        </p>
        <Link className="primary" href="/tools">
          Explore tools
        </Link>
      </div>
    );
  return (
    <div className="directory stack">
      {home ? (
        <>
          <div className="between">
            <h2>
              {seen.length ? (
                <>
                  <History />
                  Recently used
                </>
              ) : (
                <>
                  <Compass />
                  Explore tools
                </>
              )}
            </h2>
            <Link className="arrow" href="/tools">
              All tools <ArrowUpRight />
            </Link>
          </div>
          <List
            items={(seen.length
              ? seen
              : [
                  "compound",
                  "pip",
                  "expectancy",
                  "savings",
                  "drawdown",
                  "crypto",
                ]
            )
              .filter((id) => !frequent.includes(id) && !fav.includes(id))
              .map(byId)}
          />

          <div className="between">
            <h2>Browse by category</h2>
            <Link className="arrow" href="/favourites">
              Favourites <Star />
            </Link>
          </div>
        </>
      ) : (
        <div className="between wrap">
          <div className="paletteInput">
            <Search />
            <input
              type="search"
              aria-label="Filter calculators"
              placeholder="Filter calculators…"
              value={q}
              onChange={(e) => query(e.target.value)}
            />
          </div>
          {!category && (
            <div className="row wrap filterChips">
              {["All", ...categories].map((c) => (
                <button
                  key={c}
                  aria-pressed={filter === c}
                  onClick={() => choose(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {!matches.length && <p>No tools match your search.</p>}
      <div className="directoryGroups">
        {categories.map((c) => {
          const items = matches.filter((t) => t.category === c);
          if (!items.length) return null;
          if (home)
            return (
              <details key={c}>
                <summary>
                  <span>{c}</span>
                  <small>{items.length} tools</small>
                  <ChevronDown />
                </summary>
                <List items={items.filter((t) => !ids.includes(t.id))} />
                <Link className="arrow" href={"/tools/" + c.toLowerCase()}>
                  All {c.toLowerCase()} tools <ArrowUpRight />
                </Link>
              </details>
            );
          return (
            <section className="stack" key={c}>
              {!category && (
                <h2>
                  <Link href={"/tools/" + c.toLowerCase()}>{c} ↗</Link>
                </h2>
              )}
              <List items={items} describe />
            </section>
          );
        })}
      </div>
    </div>
  );
}
