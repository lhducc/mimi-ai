# Cinema location — security & privacy audit (2026-11-25)

## npm dependencies

Before (`docs/security/npm-audit-before.json`): **5 high, 0 critical**. After (`npm-audit-after.json`): **0**.

| Package | Type | Affected | Advisories (summary) | Exploitability here | Fix |
|---|---|---|---|---|---|
| react-router / react-router-dom | direct (runtime) | 7.0.0-pre – 7.11 / ≤ 7.17 | open redirects (GHSA-2w69-qvjg-hvjx, GHSA-9jcx-v3wj-wh4m, GHSA-wrjc-x8rr-h8h6, GHSA-2j2x-hqr9-3h42), XSS (GHSA-3cgp-3xvw-98x8…), SSR/turbo-stream issues (GHSA-49rj-9fvp-4h2h, GHSA-337j-9hxr-rhxg…), DoS | SPA without SSR: SSR/turbo-stream items not reachable; open-redirect/XSS items relevant in principle | 7.6.0 → **7.18.7** (same major, no API changes needed) |
| vite | direct (dev) | ≤ 6.4.3 | dev-server file disclosure / path traversal / fs.deny bypass on Windows (GHSA-g4jq-h2w9-997c, GHSA-jqfw-vq24-v9c3, GHSA-93m4-6634-74q7, GHSA-4w7w-66w2-5vf9, GHSA-p9ff-h696-f583), launch-editor NTLM leak (GHSA-v6wh-96g9-6wx3) | dev server only, but this is a Windows dev machine | 6.3.5 → **6.4.6** |
| playwright / @playwright/test | direct (dev) | < 1.55.1 | browser download without TLS verification (GHSA-7mvr-c777-76hp) | CI/dev supply chain | 1.52.0 → **1.65.1** (browsers re-installed) |

No `npm audit fix --force` was used. After updating: install, typecheck, production build, backend tests and
Playwright all pass. Added: `leaflet.markercluster@1.5.3` (MIT), `@types/leaflet.markercluster@1.5.6`.
Not updated (outdated but not vulnerable, majors): vite 8, @vitejs/plugin-react 6, TypeScript 7.

## Location privacy

| Check | Result |
|---|---|
| GPS stored in DB / audit log | no (no column, no audit call on geo endpoints) |
| GPS in localStorage / sessionStorage / URL / history | no — memory store only (`lib/geo.ts`); tests assert URLs contain no coordinates |
| GPS in application logs | no — `GeoProxyIntegrationTest.reverseIsApproximateAndCoordinatesNeverReachLogs` captures all output and asserts the coordinates are absent; provider errors log only a fixed message |
| Coordinates in query strings | new `POST /api/cinemas/nearby`, `/api/geo/*` carry them in the body. Legacy `GET /api/cinemas/nearby` kept for compatibility; **not used by the frontend** |
| Access logs | Tomcat access log is off (Spring Boot default). If a reverse proxy logs URLs, only the legacy GET would expose coordinates — disable it at the proxy or remove it after clients migrate |
| Third parties | browser → tile server only (no coordinates are sent; tile x/y reveal the viewed area, as with any web map). Geocoding/routing go through our server; user IP not forwarded; no cookies |
| Reverse-geocoded labels | shown, never stored; marked "(gần đúng)" |
| Caching | only free-text search results (≤ 500 entries, 10 min). Reverse and route responses (personal points) are not cached |
| Request limits to providers | validation + 20 req/min/IP per geo endpoint + timeout + 5 MB response cap + no redirects |
| Secrets | none in `VITE_*`; `.env.example` documents server-side keys |
| Login rate limit | unchanged (20/min per IP). E2E now logs each account in once (`e2e/global-setup.ts`, storageState) instead of disabling it |

## Remaining risks

- Public demo providers (OSM tiles, Photon, OSRM/FOSSGIS) must be replaced before production traffic.
- Legacy `GET /api/cinemas/nearby` still accepts coordinates in the URL.
- The in-memory rate limiter is per node; a multi-node deployment needs a shared limiter.
