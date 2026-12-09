# Digiplus GI — Cloudflare Pages migration preview

Baseline: 2c0d65ea7d4a6415567b4005b15a03a2e0e7b9ee (original production frontend plus background heartbeat fix). No changes to src/, original API handlers or existing database. No credentials are committed.

## Setup
1. In Cloudflare, Workers & Pages > create application > Pages > import existing GitHub repository. Authorize the Cloudflare GitHub app only for this repository.
2. Select branch `migration/cloudflare-pages-preview-20261209`. Use framework Vite, build command `npm run build`, output directory `dist`, root repository, Node.js 22 or supported newer. Project name is a suggestion; use an available name and keep wrangler.jsonc consistent. Do not change the Vercel production domain.
3. Protect the test environment with Cloudflare Access before enabling APIs. The existing frontend can read store data directly from Google Sheets; use authorized testers only. Do not circulate a test URL until protection is verified.
4. In Cloudflare dashboard set the required server secrets privately for the appropriate environment. Never use VITE_ prefixes for credentials or commit them. Set DIGIPLUS_API_ENABLED=true only after configuration and access protection are verified. API is disabled by default to prevent unintentional access to live data.

## Server configuration inventory
GOOGLE_SERVICE_ACCOUNT_JSON, ADMIN_SESSION_SECRET, ADMIN_ACCESS_LOG_PASSWORD, PRICE_LIST_UPLOAD_ADMIN_KEY (if used), STAFF_DIRECTORY_JSON, FEEDBACK_STAFF_CREDENTIALS_JSON, FEEDBACK_PIC_IDS, PROMO_SPREADSHEET_ID, PROMO_DRIVE_FOLDER_ID, GEMINI_API_KEY, PROMO_AI_MODEL, BLOB_READ_WRITE_TOKEN. Configure only required values using Cloudflare encrypted secrets. Use a distinct strong session secret from the admin password. Do not set VERCEL_ENV=production in a test; inventory mappings then use INVENTORY_MAPPING_PREVIEW. Never assume preview isolates all other data: several APIs point to existing live sheets. Test write paths only with approved test data and a verified isolated backend, or in an approved test window.

## Compatibility and remaining work
Pages Functions maps 12 original API handlers to Fetch API requests/responses. Node compatibility provides crypto and process.env. No handlers rewritten and no secrets copied. Vercel Blob document/catalog endpoints still use the original SDK and storage token; they require separate verification and potentially migration to R2. Existing Blob quota/availability is not resolved by moving hosting. Do not create paid storage resources without approval. Worker Free CPU restrictions can affect scrypt, XLSX parsing, AI and other intensive operations. Existing auth, data access, and upload controls require review before public deployment.

## Acceptance tests (not yet run)
Build and route smoke tests; protected preview; staff/admin login and cookie isolation; read sales, traffic, inventory, prices and feedback; test writes only with explicit approval; compare desktop/mobile and light/dark UI to existing baseline; raw sales and PDF/Excel uploads; Blob catalog listing/download/upload; export PPTX; check CPU and request quotas. Do not replace production until passing. 

## Temporary password gate (alternative to Zero Trust during testing)
The root middleware and catch-all routes protect the new deployment with HTTP Basic authentication. Set encrypted DIGIPLUS_PREVIEW_PASSWORD to a unique, randomly generated 24–128 printable ASCII character password, in both Production and Preview; username admin. Set Settings > Runtime > Fail open / closed to Fail closed in both environments before publishing actual assets. Keep the placeholder build, copy public/_routes.json into dist, and verify unauthorized home, API, and deployment alias requests fail. Never share this password in chat, source or logs. Do not enable DIGIPLUS_API_ENABLED or publish real sales assets yet. This test gate is not final staff authentication; audit direct Google Sheets access, individual staff identity, authorization and dependencies first. Older deployments are not retroactively protected; they must remain placeholder only or be removed safely. All protected asset requests count against Workers quotas.

## Private dashboard read path

The migration frontend restores identity from `/api/dashboard-session` and uses the existing per-person staff credential verifier. The server allows Store Leader sessions to read the four configured dashboard tabs. Staff and PIC sessions receive only sales rows matching their signed staff ID. Financing, targets and prior-year data remain Store Leader only.

For a protected test environment, set `DIGIPLUS_DASHBOARD_SHEET_ID` to a separate private test spreadsheet and store `DIGIPLUS_DASHBOARD_READER_JSON` as an encrypted runtime Secret. This Google service account needs Viewer access to the test spreadsheet only. Where the test tab grid IDs differ, set `DIGIPLUS_DASHBOARD_TAB_IDS` to a JSON object with numeric IDs for `sales`, `financing`, `targets` and `previousYear`. The reader requests the read-only Google Sheets OAuth scope. Leave live API flags and the Production placeholder unchanged during verification.
