import { brand } from "@/lib/config";
import { pages, privatePaths } from "@/lib/pages";
export default function sitemap() {
  return ["/", ...Object.keys(pages)]
    .filter((p) => !privatePaths.includes(p))
    .map((p) => ({ url: brand.url + p }));
}
