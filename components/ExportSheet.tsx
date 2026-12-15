import { useEffect, useRef, useState } from "react";
import { Modal, Select } from "./ui";
import { fmt } from "@/lib/config";
import { type Tool } from "@/lib/tools";
import { growth, type Values } from "@/lib/math";
import { copy, download, track } from "@/lib/state";
const dimensions = {
  Square: [1080, 1080],
  Landscape: [1200, 630],
  Story: [1080, 1920],
  Transparent: [1080, 1080],
};
export function ExportSheet({
  t,
  v,
  c,
  q,
  close,
}: {
  t: Tool;
  v: Values;
  c: string;
  q: string;
  close: () => void;
}) {
  const [shape, resize] = useState<keyof typeof dimensions>("Square"),
    [privacy, hide] = useState(true),
    [date, stamp] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [w, h] = dimensions[shape],
    rows = t.calculate(v);
  const assumptions = t.fields
    .filter(
      (f) =>
        !privacy ||
        [
          "rate",
          "risk",
          "years",
          "side",
          "frequency",
          "apr",
          "win",
          "ratio",
          "inflation",
          "fee",
          "drop",
        ].includes(f.key),
    )
    .map((f) => [
      f.label,
      f.options?.[v[f.key]] ??
        fmt(
          v[f.key],
          f.unit,
          ["amount", "entry", "exit"].includes(f.key) ? q : c,
        ),
    ]);
  const summary = rows.map(([k, n, u]) => [k, fmt(n, u, c)]);
  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#193452");
    gradient.addColorStop(0.55, "#0b1627");
    gradient.addColorStop(1, "#1e2143");
    ctx.clearRect(0, 0, w, h);
    if (shape !== "Transparent") {
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
    }
    const text = (
      s: string,
      y: number,
      size: number,
      color = "#eef6ff",
      x = 66,
      width = w - 132,
    ) => {
      ctx.fillStyle = color;
      ctx.font = "600 " + size + "px system-ui";
      ctx.fillText(s, x, y, width);
    };
    const aqua = "#89ddff";
    text(
      "B A S I S" + (date ? "   /   " + new Date().toLocaleDateString() : ""),
      h * 0.105,
      29,
      aqua,
    );
    text(t.name + "   ·   " + c, h * 0.208, 39);
    text(summary[0][1], h * 0.36, Math.min(108, h * 0.128));
    text(summary[0][0], h * 0.435, 32, aqua);
    const series = t.chart
      ? growth(
          t.id === "investment" ? v : { ...v, monthly: 0, rate: rows[2][1] },
        ).map((x) => x.value)
      : null;
    if (series) {
      const scale = Math.max(...series, 1);
      ctx.beginPath();
      series.forEach((x, i) =>
        ctx.lineTo(
          66 + ((w - 132) * i) / (series.length - 1),
          h * (0.69 - (0.18 * x) / scale),
        ),
      );
      ctx.strokeStyle = aqua;
      ctx.lineWidth = 6;
      ctx.stroke();
      text("Start", h * 0.74, 24);
      text(v.years + " years", h * 0.74, 24, aqua, w - 205, 140);
    } else {
      const same = rows.filter((r) => r[2] === rows[0][2]).slice(0, 3);
      const max = Math.max(...same.map((r) => Math.abs(r[1])), 1e-12);
      same.forEach(([label, n, u], i) => {
        const y = h * (0.52 + i * 0.089);
        text(label + "   " + fmt(n, u, c), y, 25, "#eef6ff", 66, w * 0.46);
        ctx.fillStyle = i ? "#bba7ff" : aqua;
        ctx.fillRect(w * 0.54, y - 18, (w * 0.39 * Math.abs(n)) / max, 17);
      });
    }
    text(
      assumptions
        .slice(0, 3)
        .map((a) => a.join(" "))
        .join("    /    ") || "Private inputs omitted",
      h * 0.84,
      26,
    );
    text(
      "Hypothetical calculation   ·   Check assumptions independently",
      h * 0.942,
      23,
      aqua,
    );
  });
  function save(url: string, ext: string) {
    const a = document.createElement("a");
    a.href = url;
    a.download = "BASIS-" + t.id + "." + ext;
    a.click();
    track("export_completed");
  }
  async function pdf() {
    const { PDFDocument } = await import("pdf-lib");
    const doc = await PDFDocument.create(),
      page = doc.addPage([w, h]);
    page.drawRectangle({
      width: w,
      height: h,
      color: (await import("pdf-lib")).rgb(0.04, 0.08, 0.14),
    });
    page.drawImage(await doc.embedPng(canvas.current!.toDataURL()), {
      width: w,
      height: h,
    });
    save(await doc.saveAsBase64({ dataUri: true }), "pdf");
  }
  const all = [...summary, ...assumptions];
  return (
    <Modal title="Export calculation" close={close}>
      <Select
        label="Image layout"
        value={shape}
        items={Object.keys(dimensions)}
        onChange={(s) => resize(s as typeof shape)}
      />
      <canvas
        aria-label={t.title + " preview"}
        ref={canvas}
        width={w}
        height={h}
        style={{
          width: "100%",
          maxHeight: "42dvh",
          objectFit: "contain",
          background: "#0a1425",
        }}
      />
      <label className="inline">
        <input
          type="checkbox"
          checked={privacy}
          onChange={() => hide(!privacy)}
        />
        Hide amounts in assumptions
      </label>
      <label className="inline">
        <input type="checkbox" checked={date} onChange={() => stamp(!date)} />
        Include date on image
      </label>
      <small>
        Results remain visible and can reveal inputs. Graphics include up to
        three assumptions. Transparent PNG uses light text.
      </small>
      <div className="row wrap">
        <button
          className="primary"
          onClick={() => save(canvas.current!.toDataURL(), "png")}
        >
          PNG
        </button>
        <button onClick={pdf}>Download PDF</button>
        <button
          onClick={() => {
            window.print();
            track("export_completed");
          }}
        >
          Print
        </button>
      </div>
      <details>
        <summary>Text and data preview</summary>
        <p>
          {t.title} · {c} / {q}
        </p>
        {all.map(([k, x], i) => (
          <div className="between wrap" key={i}>
            <small>{k}</small>
            {x}
          </div>
        ))}
        <div className="row wrap">
          <button
            onClick={() =>
              copy(
                [
                  t.title,
                  c,
                  ...all.map((a) => a.join(" · ")),
                  "Hypothetical",
                ].join("\n"),
              )
            }
          >
            Copy text
          </button>
          <button
            onClick={() =>
              download(
                all
                  .map((a) => a.map((x) => JSON.stringify(x)).join(","))
                  .join("\r\n"),
                t.slug + ".csv",
              )
            }
          >
            CSV
          </button>
          <button
            onClick={() =>
              download(
                JSON.stringify(
                  {
                    tool: t.name,
                    currency: c,
                    quote: q,
                    inputs: privacy ? Object.fromEntries(assumptions) : v,
                    results: rows,
                  },
                  null,
                  2,
                ),
                t.slug + ".json",
              )
            }
          >
            JSON
          </button>
        </div>
      </details>
    </Modal>
  );
}
