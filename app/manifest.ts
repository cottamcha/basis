import { brand } from "@/lib/config";
export default function manifest() {
  return {
    name: brand.name,
    short_name: brand.name,
    start_url: "/",
    display: "standalone" as const,
    background_color: "#070c15",
    theme_color: "#152135",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
