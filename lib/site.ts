// Static pages and copied links must have a public origin even on local builds.
const production = "https://basis-puce.vercel.app";

function publicOrigin(value?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    // Require a DNS name. URL also normalises numeric forms of loopback.
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      !/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(url.hostname) ||
      /(^|\.)(localhost|local|internal)(\.|$)/i.test(url.hostname)
    )
      return;
    return url.origin;
  } catch {
    return;
  }
}

export function resolveSite(
  configured?: string,
  deployment?: string,
  runtime?: string,
) {
  return (
    publicOrigin(configured) ??
    publicOrigin(deployment && "https://" + deployment) ??
    publicOrigin(runtime) ??
    production
  );
}

export function siteOrigin(runtime?: string) {
  return resolveSite(
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_PRODUCTION_HOST,
    runtime,
  );
}

const email = process.env.NEXT_PUBLIC_CONTACT?.trim() ?? "";
export const owner = {
  contact: /^[a-z0-9._+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(email)
    ? email
    : "",
  terms:
    "These tools are for personal educational use. Verify results independently before relying on them. You control your inputs and backups. Availability and uninterrupted storage cannot be guaranteed.",
};
