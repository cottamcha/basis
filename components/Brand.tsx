import { useId, memo } from "react";
export function Mark() {
  const id = useId().replaceAll(":", "");
  return (
    <svg
      className="mark"
      viewBox="0 0 46 44"
      width="41"
      height="40"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" x2=".85" y2="1">
          <stop stopColor="var(--ice)" />
          <stop offset=".5" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--deep)" />
        </linearGradient>
      </defs>
      <path
        d="M4 39 17 5H33C44 5 43 18 32 21 43 23 39 39 26 39H4Z"
        fill={"url(#" + id + ")"}
      />
      <path
        d="M11 21 31 14 26 21 6 30ZM4 39 29 29 14 29Z"
        fill="var(--canvas)"
      />
      <path d="M4 39 19 24 33 21 14 32Z" fill="var(--ice)" opacity=".45" />
    </svg>
  );
}
// Broad shaded surfaces and optically thin contours are drawn once per shell.
export const Atmosphere = memo(function Atmosphere() {
  return (
    <div className="atmos" aria-hidden="true">
      <svg
        preserveAspectRatio="none"
        viewBox="0 0 1600 650"
        width="100%"
        height="100%"
      >
        <defs>
          <linearGradient id="w-line" x1="0" y1=".4" x2="1" y2=".2">
            <stop stopColor="var(--spectral)" />
            <stop offset=".26" stopColor="var(--deep)" stopOpacity=".06" />
            <stop offset=".44" stopColor="var(--spectral)" stopOpacity=".32" />
            <stop offset=".62" stopColor="var(--ice)" />
            <stop offset=".79" stopColor="var(--deep)" />
            <stop offset=".91" stopColor="var(--spectral)" />
            <stop offset="1" stopColor="var(--ice)" />
          </linearGradient>
          <linearGradient id="w-film" x1=".5" y1="0" x2=".6" y2=".86">
            <stop stopColor="var(--sky)" stopOpacity=".5" />
            <stop offset=".32" stopColor="var(--deep)" stopOpacity=".16" />
            <stop offset=".74" stopColor="var(--spectral)" stopOpacity=".05" />
            <stop offset="1" stopColor="var(--canvas)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="w-silk" x1=".28" x2="1">
            <stop stopColor="var(--sky)" stopOpacity=".03" />
            <stop offset=".55" stopColor="var(--sky)" stopOpacity=".8" />
            <stop offset=".7" stopColor="var(--ice)" />
            <stop offset=".9" stopColor="var(--deep)" />
            <stop offset="1" stopColor="var(--ice)" />
          </linearGradient>
        </defs>
        {([0, 1, 2] as const).map((j) => {
          function wave(k: number) {
            const t = k / 40;
            return [
              "M-30 " +
                (120 + t * 135) +
                " C340 " +
                (378 + t * 245) +
                " 630 " +
                (258 - t * 115) +
                " 956 " +
                (148 + t * 37) +
                " S1360 " +
                (412 - t * 395) +
                " 1630 " +
                (78 - t * 93),
              "M-30 " +
                (370 - t * 85) +
                " C330 " +
                (93 + t * 55) +
                " 587 " +
                (445 - t * 300) +
                " 1012 " +
                (185 + t * 87) +
                " S1395 " +
                (133 - t * 270) +
                " 1650 " +
                (230 + t * 102),
              "M-30 " +
                (278 + t * 160) +
                " C380 " +
                (484 - t * 170) +
                " 664 " +
                (91 + t * 47) +
                " 977 " +
                (172 + t * 109) +
                " S1440 " +
                (390 - t * 218) +
                " 1650 " +
                (80 + t * 155),
            ][j];
          }
          return (
            <g key={j} opacity={[0.66, 0.44, 0.88][j]}>
              <path d={wave(0) + "L1650 650H-30Z"} fill="url(#w-film)" />
              {Array.from({ length: 41 }, (_, k) => (
                <path
                  key={k}
                  d={wave(k)}
                  fill="none"
                  stroke={j === 1 ? "url(#w-silk)" : "url(#w-line)"}
                  strokeWidth={k === 0 ? 1.6 : 0.85}
                  opacity={k === 0 ? 0.94 : 0.44 * (1 - k / 41) ** 1.5}
                />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
});
