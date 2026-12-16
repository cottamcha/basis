import { owner } from "@/lib/site";
import { guides } from "@/lib/learn";
import { SimulationIndex } from "@/components/SimulationIndex";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand, sims, simPath, categories } from "@/lib/config";
import { tools, byId } from "@/lib/tools";
import { pages, privatePaths, info } from "@/lib/pages";
import { Directory } from "@/components/Directory";
import { CalculatorPage } from "@/components/Calculator";
import { Sessions } from "@/components/Sessions";
import { Modules } from "@/components/Modules";
import { AdSlot } from "@/components/AdSlot";
import type { Metadata } from "next";
type Props = { params: Promise<{ route: string[] }> };
export function generateStaticParams() {
  return Object.keys(pages).map((path) => ({
    route: path.slice(1).split("/"),
  }));
}
function lookup(path: string) {
  if (process.env.NODE_ENV === "development" && path === "/dev/diagnostics")
    return [
      "Development diagnostics",
      "Local checks for this browser session.",
    ];
  if (!Object.hasOwn(pages, path)) notFound();
  return pages[path];
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = "/" + (await params).route.join("/"),
    [title, description] = lookup(path);
  const images = [
    {
      url: brand.url + "/opengraph-image",
      width: 1200,
      height: 630,
      alt: brand.name + " — " + brand.tagline,
    },
  ];
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: privatePaths.includes(path)
      ? { index: false, follow: false }
      : undefined,
    openGraph: {
      title,
      description,
      url: path,
      siteName: brand.name,
      images,
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export default async function Page({ params }: Props) {
  const path = "/" + (await params).route.join("/"),
    [title, description] = lookup(path);
  const t = tools.find((t) => t.href === path),
    index = sims.findIndex((_, i) => simPath(i) === path),
    category = categories.find((c) => "/tools/" + c.toLowerCase() === path);
  const guide = guides.find((g) => "/learn/" + g[0] === path);
  const crumbs = [
    ["Overview", "/"],
    ...(t || category
      ? [["All tools", "/tools"]]
      : index >= 0
        ? [["Simulators", "/simulators"]]
        : []),
    ...(t ? [[t.category, "/tools/" + t.category.toLowerCase()]] : []),
    [title, path],
  ];
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([name, p], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item: brand.url + p,
      })),
    },
    ...(t || index >= 0
      ? [
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: title,
            description,
            applicationCategory: "FinanceApplication",
            operatingSystem: "Web",
            url: brand.url + path,
            offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          },
        ]
      : []),
  ];
  return (
    <div className="stack route">
      {!privatePaths.includes(path) && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <div className="crumbs row wrap" aria-label="Breadcrumbs">
        {crumbs.slice(0, -1).map(([name, p]) => (
          <span key={p}>
            <Link prefetch={false} href={p}>
              {name}
            </Link>{" "}
            /{" "}
          </span>
        ))}
        {title}
      </div>
      <div className="stack heading">
        <h1>{title}</h1>
        {!info[path] && <p>{description}</p>}
      </div>
      {path === "/learn" && (
        <div className="two">
          {guides.map(([slug, label, id, intro]) => {
            const Icon = byId(id).icon;
            return (
              <Link
                prefetch={false}
                className="panel"
                key={slug}
                href={"/learn/" + slug}
              >
                <h2>
                  <Icon />
                  {label}
                </h2>
                <p>{intro}</p>
              </Link>
            );
          })}
        </div>
      )}
      {guide && (
        <>
          <article className="panel reading">
            <p>{guide[4]}</p>
            <h2>Work through the numbers</h2>
            <p>{guide[5]}</p>
            <h2>Try it yourself</h2>
            <p>{guide[6]}</p>
            <div className="row wrap">
              <Link prefetch={false} href={byId(guide[2]).href}>
                {byId(guide[2]).title} →
              </Link>
              <Link prefetch={false} href="/learn">
                All guides
              </Link>
            </div>
          </article>
          <AdSlot placement="editorial" />
        </>
      )}
      {category && <AdSlot placement="category" />}
      {(category || path === "/tools" || path === "/favourites") && (
        <Directory category={category} favourites={path === "/favourites"} />
      )}
      {t && (
        <>
          <CalculatorPage id={t.id} />
          <AdSlot placement="results" />
          <article className="panel stack">
            <h2>How to use the {t.name.toLowerCase()} calculator</h2>
            <p>
              Replace the example values for{" "}
              {t.fields.map((x) => x.label.toLowerCase()).join(", ")}. Check the
              updated result as you change one input at a time.
            </p>
            <h3>Formula</h3>
            <p>{t.formula}</p>
            <h3>Worked example</h3>
            <p>{t.example}</p>
            <h3>Assumptions and limitations</h3>
            <p>{t.assumption}</p>
            <h3>Common mistake</h3>
            <p>{t.mistake}</p>
            <h2>Frequently asked questions</h2>
            <details open>
              <summary>{t.question}</summary>
              <p>{t.answer}</p>
            </details>
            <Link prefetch={false} href="/methodology">
              Calculation methodology →
            </Link>
          </article>
          {guides
            .filter((g) => g[2] === t.id)
            .map((g) => (
              <Link prefetch={false} key={g[0]} href={"/learn/" + g[0]}>
                {g[1]} →
              </Link>
            ))}
          <h2>Related calculators</h2>
          <div className="toolList">
            {t.related.map(byId).map((r) => (
              <div key={r.id}>
                <Link prefetch={false} href={r.href}>
                  <r.icon />
                  {r.title}
                </Link>
              </div>
            ))}
          </div>
        </>
      )}
      {path === "/simulators" && <SimulationIndex />}
      {path === "/markets/sessions" && <Sessions full />}
      {info[path] && (
        <article className="panel">
          <p>{description}</p>
          {path === "/contact" &&
            (owner.contact ? (
              <a href={"mailto:" + owner.contact}>{owner.contact}</a>
            ) : (
              <Link href="/methodology">Calculation methodology</Link>
            ))}
          <div className="row wrap">
            <Link prefetch={false} href="/tools">
              Browse tools
            </Link>
            <Link prefetch={false} href="/glossary">
              Glossary
            </Link>
          </div>
        </article>
      )}
      <Modules path={path} index={index} />
    </div>
  );
}
