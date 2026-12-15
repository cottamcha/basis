import { brand } from "@/lib/config";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: brand.url + "/sitemap.xml",
  };
}
