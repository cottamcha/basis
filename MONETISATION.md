# Optional commercial integrations

Advertising and external analytics ship disabled. No publisher account, consent management service or reporting endpoint has been provisioned.

## Advertising

1. Check site ownership, public contact information, content eligibility, jurisdiction-specific disclosures, and applicable provider terms. Complete publisher review and deploy any required ads.txt entry using the approved publisher identity.
2. Configure a certified consent provider for the markets you serve. Review [Google’s consent requirements](https://support.google.com/adsense/answer/13554116?hl=en). The operator must implement the provider callback. An application event alone is not a consent mechanism.
3. Set the public AdSense client ID, a numeric slot ID for each enabled placement and an HTTPS ad adapter URL. This URL must be an isolated provider-approved integration that accepts placement, slot and client parameters and respects the iframe sandbox. Confirm the chosen network permits this rendering arrangement before enabling. There is no bundled AdSense loader or live ad endpoint.
4. Results use the mobile override at phone widths if supplied. Category, educational and homepage placements opt in separately. Blank slots remain disabled. The sidebar identifier is reserved for future layout use. Development previews show placement labels only. No ad slots exist inside forms, profile screens, the journal, private portfolio, workspaces, embeds or export files.
5. Enable NEXT_PUBLIC_ADS_ENABLED only after the above work. Rebuild. From a valid consent callback after application startup dispatch `window.dispatchEvent(new CustomEvent("basis:ads-consent",{detail:true}))`. Dispatch false on withdrawal. Missing permission prevents loading. Test refusal, revocation, navigation, empty fills and layout stability on staging. The adapter reserves vertical space for configured placements.

## Analytics

Set NEXT_PUBLIC_ANALYTICS_ENDPOINT to an HTTPS endpoint controlled by the owner. Allow plain-text POST from the application origin, validate the event names from lib/state.ts and avoid retaining request metadata. Dispatch a separate basis:analytics-consent custom event with a boolean detail after the corresponding consent decision. Credentials and referrers are omitted. Only named actions are sent. There are no balance, instrument, profile, query, search result, holdings, input, notes or exported-content fields. Confirm the payloads and network policies on staging. No external tracking is needed for core functionality.

Development diagnostics are local to the current tab at /dev/diagnostics. Production returns 404. Future owner tools need authenticated server-side authorisation before they can access any operational data.
