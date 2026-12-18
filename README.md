# ScholarShift — scholarship policy intelligence prototype

ScholarShift helps students understand scholarship policy updates. It compares previous and updated scholarship notification PDFs, identifies potential changes, evaluates selected conditions against a student profile, and creates a document-preparation checklist and report.

## Current end-to-end capabilities

- React workspace with dashboard, profile, analysis, report, watchlist, monitoring, notifications and checklist pages.
- Real multipart PDF upload for two policy versions (maximum 10 MB per PDF).
- Server-side, page-by-page PDF text extraction using PDF.js.
- Adaption Responses API integration when `ADAPTION_API_KEY` is configured.
- Local fallback extraction for common family-income thresholds, academic-mark thresholds, deadline clauses and common document mentions when no Adaption key is configured.
- Policy change output with added / removed / modified / unchanged categories.
- Student impact assessment for extracted numeric income and marks rules in local fallback mode; AI-assisted impact explanations when Adaption is enabled.
- Source quote/page evidence is checked against extracted page text before it is displayed.
- Report page and downloadable PDF report.
- Local student checklist and in-app notifications created from uploaded-document analysis.
- Optional scheduled checks for explicitly configured direct HTTPS PDF URLs; changed file hashes are queued as candidates for human review.
- Fictional demo analysis and source-change event for predictable demos.

## Important limits — do not overclaim

- The local fallback is deliberately limited. It can miss paraphrased rules, complex tables, footnotes, exceptions, OCR-only scans and rules expressed in unusual formats.
- Scanned/image-only PDFs are detected but OCR is not enabled yet. Use text-selectable PDFs for this build.
- The Adaption model output must be reviewed. AI analysis is not official policy interpretation.
- A criterion-level match is not complete scholarship eligibility. The final eligibility and award decision remain with the scholarship authority.
- Automatic monitoring checks only direct PDF URLs explicitly configured in the backend. It does not crawl or discover all PDFs on a government portal.
- A changed PDF hash only creates a pending review candidate. It does not prove a policy rule changed. The candidate must be reviewed and compared before any student alert is sent.
- Student profiles, watchlists, demo notifications and checklist status are stored in the browser's local storage. The monitor's source state and downloaded public PDFs are stored on the server filesystem. MongoDB authentication and cross-user targeting are not implemented in this MVP.
- Real email, WhatsApp and push delivery are not implemented. Uploaded files are processed in memory and are not saved by the analysis route.

## Requirements

- Node.js 20 or newer (Node 22 recommended)
- npm
- Internet access for `npm install`
- Optional Adaption API key for semantic AI comparison
- Optional verified direct public PDF URLs for the source-monitor worker

## Local setup

From the project root:

```bash
npm install
npm run install:all
```

Copy the environment example:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
MONGODB_DB_NAME=scholarshift
ADAPTION_API_KEY=your_adaption_api_key
ADAPTION_MODEL=qwen3.5-397b
MAX_PDF_MB=10
MAX_PDF_PAGES=30
```

When `MONGODB_URI` is configured, the backend exits if it cannot connect instead of silently switching to a temporary in-memory database. In development, the in-memory database is used only when no MongoDB URI is configured.

If `ADAPTION_API_KEY` is empty, real uploaded PDFs are still processed using the limited local rule-extraction fallback. The report will clearly state that semantic AI comparison was not run.

Start the frontend and backend:

```bash
npm run dev
```

Open:

- Frontend: http://localhost:5173
- Backend health: http://localhost:5000/api/health

## Test with the bundled fictional PDFs

Use the two sample files in `sample-data/`:

- `previous-sample-notification.pdf`
- `updated-sample-notification.pdf`

They contain deliberately fictional rules for testing income, marks, deadline and document changes. They are not real government scholarship notifications and must never be presented as such.

Open the app → New analysis → choose both PDFs → enter a sample name and year → click **Analyse real PDFs**. The result should show the extracted thresholds and document mentions with page numbers. Without an Adaption key, it runs the limited local fallback. With a key, it uses Adaption and validates returned quotes against extracted page text.

## Adaption API

The backend calls the Adaption Responses API from the server only:

- Endpoint: `https://api.prod.adaptionlabs.ai/api/v1/responses`
- Model default: `qwen3.5-397b`
- Key variable: `ADAPTION_API_KEY`

Create an API key in your Adaption account and store it in `server/.env` (or your deployment provider's secret environment variables). Never place the API key in React/Vite variables and never commit `.env`.

Official docs:

- https://docs.adaptionlabs.ai/inference-stacks/quickstart/
- https://docs.adaptionlabs.ai/api/resources/responses/methods/create

## Optional direct-PDF monitoring

The monitoring worker supports explicitly configured direct PDF URLs only. It does not perform general website crawling or discover PDFs linked from HTML pages.

In `server/.env`, configure a comma-separated list using this format:

```env
MONITORED_PDF_URLS=Scheme A|https://official.example/scheme-a/notification.pdf,Scheme B|https://official.example/scheme-b/notification.pdf
MONITOR_ALLOWED_HOSTS=official.example,another-official.example
MONITOR_INTERVAL_MINUTES=60
MONITOR_DATA_DIR=
MONITOR_ADMIN_TOKEN=replace_with_a_long_random_secret
```

Only HTTPS URLs whose host exactly matches or is a subdomain of an entry in `MONITOR_ALLOWED_HOSTS` are accepted. Redirects are rejected. Use official public PDFs and respect site terms, robots guidance and rate limits. Do not configure arbitrary user-provided URLs.

When the backend starts with `MONITORED_PDF_URLS` configured, it performs an initial check and repeats at the configured interval (minimum 15 minutes). The first successful check establishes a baseline. A later different SHA-256 hash creates a `pending_review` candidate and stores the public PDF version under `server/data/`. It does **not** automatically publish a policy change or notify students.

A separate worker can be run with:

```bash
npm run worker --prefix server
```

Run either the API's built-in scheduler or the separate worker for a given source configuration, not both, to avoid duplicate checks. In production, manual check and candidate review endpoints require `MONITOR_ADMIN_TOKEN` through the `x-monitor-token` request header.

## API endpoints

- `GET /api/health` — backend health
- `POST /api/analysis` — upload `previousPdf`, `updatedPdf`, `scholarshipName`, `academicYear` and JSON `studentProfile` as multipart form data
- `POST /api/analysis/demo` — fictional deterministic demonstration
- `GET /api/monitoring/sources` — source directory and monitor status
- `GET /api/monitoring/status` — configured source-check status
- `GET /api/monitoring/candidates` — pending hash-change candidates
- `POST /api/monitoring/run-check` — run configured direct PDF checks (local only or production with admin token)
- `POST /api/monitoring/candidates/:id/review` — approve/reject a file-change candidate (production with admin token)
- `POST /api/monitoring/demo-check` — creates a fictional sample notification; does not fetch a website
- `GET /api/monitoring/demo-notifications` — fictional demo notification events

## Test and validation

Run the included rule-engine tests:

```bash
npm test
```

The tests cover simple income/marks changes, deadline clause changes, newly mentioned documents and AI JSON response parsing. They do not replace manual tests with real notification PDFs.

## Privacy and trust

- Use public scholarship notification PDFs for the demo, not private certificates.
- Do not collect Aadhaar numbers, bank credentials or full personal certificates.
- Profile values are kept in the browser in this MVP; do not use shared/public computers for sensitive data.
- Uploaded analysis PDFs are kept in memory for processing and are not persisted by the upload route.
- Treat all PDF text as untrusted input to the AI model.
- Keep evidence quotes short and validate them against the cited page.
- Mark uncertain rules for human verification.
- Do not claim official eligibility, document authenticity, scholarship approval or instant government alerts.
