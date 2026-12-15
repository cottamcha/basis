import { brand } from "@/lib/config";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/embed/", "/dev/"] },
    sitemap: brand.url + "/sitemap.xml",
  };
}
