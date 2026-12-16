# Deploying BASIS

## Hosting and release

Use a Node-capable server or container under a plan that allows commercial, ad-supported sites. No external database or account service is required.

1. Copy `.env.example` to `.env.local` for local overrides or set public variables in the host build environment. Set NEXT_PUBLIC_SITE_URL to the production HTTPS origin with no trailing slash. Set NEXT_PUBLIC_CONTACT to the monitored public email address. Never put a secret in a NEXT_PUBLIC variable.
2. Install with `pnpm install --frozen-lockfile`. Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Rebuild whenever public variables change.
3. Use `pnpm start` behind an HTTPS reverse proxy. Route the canonical origin consistently. Browser records belong to a specific origin and cannot be moved automatically between staging and production. Do not expose the development server.
4. Check the production sitemap, robots file, social image, page titles and canonicals. Journal, workspace, settings and favourites carry noindex metadata and are excluded from the sitemap. They are client-side pages without a server account. The diagnostics URL must return 404 in production.
5. Run `pnpm e2e` against a clean local production instance. Test backups in an isolated profile. Check deployment headers and prevent the host from injecting tracking scripts or recording sensitive request content. Add deployment-specific CSP restrictions and HSTS after validating the chosen host, assets and worker.
6. Retain the previous build and lockfile for rollback. Test storage migrations with copies of anonymised fixtures before releasing schema changes. An older client may be unable to read newer records.

## Public URLs and owner details

Set NEXT_PUBLIC_SITE_URL explicitly for a custom domain. Static metadata and generated links use this HTTPS origin, then Vercel’s project production hostname, then the current public HTTPS origin for browser actions, with https://basis-puce.vercel.app as the final fallback. Invalid or local origins are ignored. Update any previously distributed iframe snippets after redeploying.

The public contact address and terms are managed in `lib/site.ts`. Without a valid NEXT_PUBLIC_CONTACT, the contact page directs visitors to calculation help. Review and replace the usage terms there as appropriate before release. Page titles do not indicate legal approval.

## Application updates and embeds

Use HTTPS for service worker installation. Each build uses NEXT_PUBLIC_RELEASE or a generated build-time stamp. Choose a unique value per build when overriding it. Serve /sw.js without caching. Only parameter-free public calculator documents, public static assets and the offline fallback are eligible for caching. Private records remain client-side. Check update prompts with two successive releases. Verify a visited calculator offline, test the fallback and confirm private pages are absent from Cache Storage. Test native install and uninstallation on target devices. Back up first.

The /embed/[id] routes allow external framing and send noindex headers. Verify the proxy preserves those exceptions and keeps the main application protected by DENY and frame-ancestors. Check an actual cross-origin embed before distributing code. Profiles, portfolio, library and insights also use private metadata and stay out of the sitemap.

## Advertising setup

Follow [MONETISATION.md](MONETISATION.md) for publisher review, consent integration, the independent HTTPS adapter, placements and release checks.

## Optional owner analytics

Development diagnostics report up to 100 in-memory events from the current tab. These counts cannot measure global use. Production exports no telemetry by default.

To attach an owner-controlled endpoint, set NEXT_PUBLIC_ANALYTICS_ENDPOINT to an HTTPS URL accepting a plain text POST and allowing the app origin. Review the allowlisted names in `lib/state.ts`. Emit `basis:analytics-consent` in the same manner as ad consent, independently and only after analytics permission. Revoke with false. The adapter sends the event name alone and omits credentials and referrer. The endpoint can still observe network metadata. Avoid IP retention, validate the allowlist server-side and report aggregate counts. Disable unrelated page tracking, form capture and replay. No third-party account is connected.

## Owner review before launch

Review terms, disclaimer, local storage and cookie disclosures, contact details, jurisdiction, privacy obligations, retention and consent with qualified advisers. These pages are drafts. Verify calculation assumptions, rounding and examples independently before relying on the tools. If market data is added later, confirm licensing, timestamp provenance and handling for stale prices. The current version supplies no live quotes.
