"use client";
import { useState, useEffect } from "react";
import { Star } from "lucide-react";
import { useStore, prefer } from "@/lib/state";
import { zones } from "@/lib/data";
import { markets, local, active, transition } from "@/lib/sessions";
import { Select } from "./ui";
const coordinates = [
  [151, -34],
  [140, 36],
  [0, 51.5],
  [-74, 40.7],
  [8.7, 50.1],
  [114.1, 22.3],
  [103.8, 1.3],
];
export function Clocks({ time }: { time?: number }) {
  const { clocks, centres } = useStore((s) => s.prefs),
    [now, tick] = useState(0),
    [chosen, set] = useState("UTC");
  useEffect(() => {
    if (time) return;
    tick(Date.now());
    const id = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(id);
  }, [time]);
  const list = Array.from(
    new Set([
      ...markets.filter((m) => centres.includes(m[0])).map((m) => m[1]),
      ...clocks,
    ]),
  );
  return (
    <div className="stack">
      <h3>Personal clocks</h3>
      <div className="row wrap">
        {list.map((z) => {
          const x = local(time || now, z);
          return (
            <div key={z} className="clockTile">
              <small>{z.replaceAll("_", " ")}</small>
              <strong>
                {x.day} · {x.time}
              </strong>
              {clocks.includes(z) && (
                <button
                  onClick={() =>
                    prefer({ clocks: clocks.filter((k) => k !== z) })
                  }
                >
                  Remove
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="row wrap">
        <Select
          label="Custom clock"
          items={zones}
          value={chosen}
          onChange={set}
        />
        <button
          disabled={list.includes(chosen)}
          onClick={() => prefer({ clocks: [...clocks, chosen] })}
        >
          Add clock
        </button>
      </div>
    </div>
  );
}
export function Atlas({ time }: { time: number }) {
  const [index, set] = useState(2),
    fav = useStore((s) => s.prefs.centres);
  const [name, z] = markets[index],
    clock = local(time, z),
    minutes = Math.ceil((transition(time, index) - time) / 60000),
    open = active(time, index);
  const day = time / 86400000,
    longitude = 180 - 360 * (day % 1),
    declination = 23.44 * Math.sin((2 * Math.PI * (day - 79)) / 365.2422);
  return (
    <>
      <div className="atlas">
        <div className="land" />
        {[-360, 0, 360].map((offset) => (
          <div
            className="sunlight"
            key={offset}
            style={{
              left: (180 + longitude + offset) / 3.6 + "%",
              top: (90 - declination) / 1.8 + "%",
            }}
          />
        ))}
        {coordinates.map(([x, y], i) => (
          <button
            key={i}
            title={markets[i][0]}
            aria-label={"Inspect " + markets[i][0]}
            aria-pressed={index === i}
            onClick={() => set(i)}
            style={{ left: (180 + x) / 3.6 + "%", top: (90 - y) / 1.8 + "%" }}
          />
        ))}
      </div>
      <div className="between wrap">
        <div className="row wrap">
          <select
            aria-label="Financial centre"
            value={index}
            onChange={(e) => set(+e.target.value)}
          >
            {markets.map(([city], i) => (
              <option key={city} value={i}>
                {city}
              </option>
            ))}
          </select>
          <button
            className="icon"
            aria-label={"Favourite " + name}
            aria-pressed={fav.includes(name)}
            onClick={() =>
              prefer({
                centres: fav.includes(name)
                  ? fav.filter((x) => x !== name)
                  : [...fav, name],
              })
            }
          >
            <Star fill={fav.includes(name) ? "currentColor" : "none"} />
          </button>
        </div>
        <strong>
          {clock.day} · {clock.time}
        </strong>
        <p>
          {open ? "Closes" : "Opens"} in {Math.floor(minutes / 60)}h{" "}
          {minutes % 60}m
        </p>
      </div>
      <small>
        Approximate daylight glow · Map data from Natural Earth · Times follow
        the timeline below. Additional centres use illustrative weekday business
        hours.
      </small>
    </>
  );
}
