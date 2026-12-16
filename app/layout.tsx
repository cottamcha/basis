import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { brand } from "@/lib/config";
import { bootScript } from "@/lib/appearance";
import Shell from "@/components/Shell";
import "./globals.css";
import "./materials.css";
import "./navigation.css";
import "./overview.css";
import "./instruments.css";
import "./workbench.css";
import "./plus.css";
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#edf2f8" },
    { media: "(prefers-color-scheme: dark)", color: "#070c15" },
  ],
};
export const metadata = {
  icons: { apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "BASIS" },
  metadataBase: new URL(brand.url),
  title: {
    default: brand.name + " — " + brand.tagline,
    template: "%s | " + brand.name,
  },
  description:
    "Free, private trading calculators, financial simulators and a local trading journal.",
  openGraph: { url: brand.url, siteName: brand.name, type: "website" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      suppressHydrationWarning
      lang="en"
      className={GeistSans.variable + " " + GeistMono.variable}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript() }} />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
