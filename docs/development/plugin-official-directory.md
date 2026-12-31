# Free official plugin catalog · local preview

Run `npm run build` and `node scripts/plugins/catalog-preview.mjs`, then open `http://127.0.0.1:19109/`.
Use that exact origin and a dedicated browser profile for testing. A profile stores its own plugins, authorizations and projects.
The Windows debug build made with `OFICINA_CATALOG_PREVIEW=1` and the custom protocol uses the same loopback server.
The local mirror substitutes for the unpublished distribution site. It exercises network failures without sending projects.
The experimental index expires 30 days after issuance. Installed commands continue to work when it expires.

## Catalog policy

The initial official-only index lists Oficina Setup Sheet. For community and paid offers see [review instructions](plugin-submissions.md).
The combined local preview serves the signed market fixture as its index. Set `CAM_MARKET=1` for that browser test.
The first preview reserves the namespace, publisher, fingerprint and package filename.
`ofcatalog-key/1` authenticates a purpose-limited P-256 issuer and time window. `ofcatalog/1` authenticates the compact
UTF-8 payload. Signatures use the domain, LF and exact JSON bytes with SHA-256 and fixed-width r and s.
The root and issuer are independent of the publisher. No key suggested by a package can become trusted.
The preview generator refuses to replace its public root. Disposable private keys never leave the generating process.
Before public distribution use a separately protected root, delegate a short-lived release key and use a protected
publisher key. Pin the package revision to a full Git commit. Publish only the production index and reviewed artifacts.
Release hosts read the fixed raw GitHub repository over HTTPS. Redirects, credentials, user URLs and unbounded responses
are forbidden. The web host also requires CORS. A production release needs a real end-to-end host test.

The directory snapshot, current and previous signed receipts and packages share one atomic transaction.
The v1 record upgrades to v2 on the first authenticated refresh. Old hosts reject the new schema. Existing file installs
retain their trust rules. Never convert a catalog approval into broad publisher trust. Keep the signed snapshot even after
removal to prevent sequence regression. Lower sequence numbers and divergent content at the same number fail.
Each signed snapshot lists the complete set of suspensions by publisher, package, or package@version.
Refreshing cancels old leases and disables affected records. Clearing a suspension does not re-enable them.
Withdrawal alone leaves existing installs intact. Local revocations remain in effect.

## Web and offline use

The service worker precaches hash-checked host modules, including QuickJS, verification and command workers.
The PWA must have finished caching before going offline. Catalog and package URLs are outside its allowlist.
Signed packages persist in IndexedDB under the site's origin. Restore verifies both slots without fetching code.
The last verified directory can be shown as stale. Revalidation and acquisition require a live connection and
explicit review. Suspensions reach an offline browser on its next successful refresh. Clearing browser storage,
private browsing, eviction or switching profiles can remove access. Keep independent project backups.

SDK 1 local commands, compatible geometry, importers and validated planners use their existing mediators and capability
checks. Optional actions may be unavailable. Wasm requires browser support. Remote project connectors depend on the
network, CORS and, where applicable, interactive authorization. SDK 2 Setup Sheet reads a bounded summary.
Printing uses the device print dialog. Saving to PDF requires support from the browser or OS.
Standalone single-file HTML does not include plugins. The local preview is for loopback only.

Run `npm run test:plugins` and `node tests/browser/plugin-catalog-offline.cjs` after building.
For touch tests set `CAM_BROWSER` to a Chromium-family executable and provide Playwright Core.
`SHEET_EVIDENCE` optionally selects an existing output folder for PDF and screenshot captures.
