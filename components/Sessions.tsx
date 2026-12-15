"use client";
import { useMemo, useState, useEffect } from "react";
import { Globe2, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import {
  markets,
  civilOffset,
  transition,
  timeline,
  local,
  active,
  H,
} from "@/lib/sessions";
import { useStore } from "@/lib/state";
import { Zone } from "./ui";
import { Atlas, Clocks } from "./Atlas";
function Flag({ i }: { i: number }) {
  return (
    <svg className="flag" viewBox="0 0 24 16" aria-hidden>
      <rect
        width="24"
        height="16"
        fill={i === 0 || i === 2 ? "#153986" : "white"}
      />
      {i === 1 ? (
        <circle cx="12" cy="8" r="4.8" fill="#d62343" />
      ) : i === 3 ? (
        <>
          <path
            stroke="#cc3348"
            strokeWidth="1.25"
            d="M0 .6h24M0 3h24M0 5.4h24M0 7.8h24M0 10.2h24M0 12.6h24M0 15h24"
          />
          <path fill="#29498c" d="M0 0h11v8H0z" />
          <path stroke="white" strokeDasharray="1 1" d="M1 2h9M1 4h9M1 6h9" />
        </>
      ) : (
        <>
          <g transform={i === 0 ? "scale(.5)" : ""}>
            <path stroke="white" strokeWidth="3" d="m0 0 24 16M24 0 0 16" />
            <path stroke="#e53447" strokeWidth="1" d="m0 0 24 16M24 0 0 16" />
            <path stroke="white" strokeWidth="5" d="M0 8h24M12 0v16" />
            <path stroke="#e53447" strokeWidth="3" d="M0 8h24M12 0v16" />
          </g>
          {!i && (
            <path
              fill="white"
              d="m6 10 2 2-2 2-2-2zm12-8 1 1-1 1-1-1zm-3 5 1 1-1 1-1-1zm6-2 1 1-1 1-1-1zm-3 6 1 1-1 1-1-1z"
            />
          )}
        </>
      )}
    </svg>
  );
}
function Dial({ minute }: { minute: number }) {
  return (
    <svg width="54" height="54" viewBox="0 0 60 60" aria-hidden>
      <circle
        cx="30"
        cy="30"
        r="29"
        stroke="var(--highlight)"
        fill="var(--wash)"
      />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          transform={"rotate(" + i * 30 + " 30 30)"}
          stroke="var(--muted)"
          d="M30 5v3"
        />
      ))}
      <path
        transform={"rotate(" + minute * 0.5 + " 30 30)"}
        strokeWidth="3"
        strokeLinecap="round"
        stroke="currentColor"
        d="M30 30V17"
      />
      <path
        transform={"rotate(" + minute * 6 + " 30 30)"}
        strokeWidth="2"
        strokeLinecap="round"
        stroke="var(--accent)"
        d="M30 30V10"
      />
      <circle cx="30" cy="30" r="2.5" fill="var(--accent)" />
    </svg>
  );
}
function Bars({ row, color }: { row: boolean[]; color: string }) {
  return row.map((on, j) => {
    if (!on || row[j - 1]) return null;
    let k = j;
    while (row[k]) k++;
    return (
      <b
        key={j}
        style={{
          background: color,
          left: (j / 96) * 100 + "%",
          width: ((k - j) / 96) * 100 + "%",
        }}
      />
    );
  });
}
export function Sessions({ full = false }: { full?: boolean }) {
  const zone = useStore((s) => s.prefs.zone);
  const [time, set] = useState(0),
    [offset, move] = useState(0),
    [pick, select] = useState<number>();
  useEffect(() => {
    set(Date.now());
    const timer = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const minute = civilOffset(Math.floor(time / 60000) * 60000, zone, offset);
  const { start, stamps, rows, overlap } = useMemo(
    () => timeline(minute, zone, full),
    [minute, zone, full],
  );
  if (!time)
    return (
      <section className="panel sessions loading">Market sessions</section>
    );
  const cursor = pick ?? (offset ? minute : time),
    position = ((cursor - start) / 24 / H) * 100;
  return (
    <section className={"panel sessions " + (full ? "fullSession" : "")}>
      <div className="between">
        <h2>
          <Globe2 />
          {full ? "World clock" : "Market sessions"}
        </h2>
        <div className="row">
          {full ? (
            <Zone />
          ) : (
            <>
              <span className="sessionZone">
                <Zone />
              </span>
              <Link
                href="/markets/sessions"
                aria-label="Full market sessions"
                className="icon"
              >
                <ArrowUpRight />
              </Link>
            </>
          )}
        </div>
      </div>
      {full && (
        <div className="row wrap">
          <button
            aria-label="Previous day"
            onClick={() => {
              move(offset - 1);
              select(undefined);
            }}
          >
            <ChevronLeft />
          </button>
          {new Date(start).toLocaleDateString("en-GB", {
            timeZone: zone,
            dateStyle: "medium",
          })}
          <button
            aria-label="Next day"
            onClick={() => {
              move(offset + 1);
              select(undefined);
            }}
          >
            <ChevronRight />
          </button>
          <button
            onClick={() => {
              move(0);
              select(undefined);
            }}
          >
            Now
          </button>
        </div>
      )}
      {full && <Atlas time={cursor} />}
      <div className="timeline">
        <div className="tracks">
          <div className="sharedHours">
            <Bars row={overlap} color="var(--accent)" />
          </div>
          <div className="ticks">
            {stamps.map(
              (t, i) =>
                i % 12 === 0 && (
                  <span
                    key={t}
                    style={{
                      visibility:
                        Math.abs((i / 96) * 100 - position) < 6
                          ? "hidden"
                          : "visible",
                    }}
                  >
                    {i === 96 && local(t, zone).minute === 0
                      ? "24:00"
                      : local(t, zone).time}
                  </span>
                ),
            )}
          </div>
          {rows.map((row, i) => (
            <div className="track" key={i}>
              <Bars
                row={row}
                color={
                  [
                    "var(--compare)",
                    "var(--third)",
                    "var(--accent)",
                    "var(--fourth)",
                  ][i] ?? markets[i][3]
                }
              />
            </div>
          ))}
          {full && (
            <div className="track">
              <Bars row={overlap} color="var(--lime)" />
            </div>
          )}
          {position >= 0 && position <= 100 && (
            <div className="now" style={{ left: position + "%" }}>
              <span>{local(cursor, zone).time}</span>
              <i />
            </div>
          )}
          <input
            aria-label="Inspect timeline"
            aria-valuetext={local(cursor, zone).time + " " + zone}
            type="range"
            min={0}
            max={95}
            value={Math.max(0, Math.min(95, Math.floor(position * 0.96)))}
            onChange={(e) => select(stamps[+e.target.value])}
            onDoubleClick={() => select(undefined)}
          />
        </div>
        {markets.slice(0, rows.length).map(([city, z], i) => {
          const open = active(cursor, i),
            mins = Math.ceil((transition(cursor, i) - cursor) / 60000);
          return (
            <div className="market" key={z}>
              {i < 4 ? <Flag i={i} /> : <Globe2 size={16} />}
              <strong>{city}</strong>
              <span className="mono">{local(cursor, z).time}</span>
              <small className={open ? "positive" : ""}>
                <i />
                {open ? "Open" : "Closed"}
              </small>
              <span className="eta">
                {open ? "Closes" : "Opens"} in {Math.floor(mins / 60)}h{" "}
                {mins % 60}m
              </span>
            </div>
          );
        })}
        {full && <div className="market">Overlap</div>}
      </div>
      <div className="between wrap">
        <small>
          Estimated forex windows · Weekdays · No holiday adjustments
        </small>
        {(pick !== undefined || offset !== 0) && (
          <button
            onClick={() => {
              move(0);
              select(undefined);
            }}
          >
            Back to clock
          </button>
        )}
      </div>
      {full && (
        <>
          <p>
            Drag across the timeline or use arrow keys to convert the selected
            time into each city’s local clock. Hours follow each city’s daylight
            saving rules. The chart covers 24 elapsed hours, so a clock change
            may shift the last label.
          </p>
          <Clocks time={cursor} />
          <div className="clocks">
            {markets.map(([city, z, h]) => {
              const clock = local(cursor, z);
              return (
                <div className="row" key={city}>
                  <Dial minute={clock.minute} />
                  <div>
                    <small>
                      {city} · {clock.day}
                    </small>
                    <strong>{clock.time}</strong>
                    <small>
                      {h}:00–{h + 9}:00 local
                    </small>
                  </div>
                </div>
              );
            })}
          </div>
          <p>
            These conventional reference sessions are estimates. They do not
            confirm exchange hours, broker availability or holiday closures.
          </p>
        </>
      )}
    </section>
  );
}
