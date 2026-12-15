import { ImageResponse } from "next/og";
import { brand } from "@/lib/config";
export const size = { width: 1200, height: 630 };
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        background: "#0a1424",
        color: "#94ceff",
        height: "100%",
        width: "100%",
        padding: 100,
        fontSize: 120,
        justifyContent: "center",
      }}
    >
      {brand.name}
      <span style={{ color: "white", fontSize: 60 }}>{brand.tagline}</span>
    </div>,
    size,
  );
}
