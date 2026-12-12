# ScholarShift — 20-hour execution guide

## What is required

### Accounts and tools
- Node.js 20+ (Node 22 recommended) and npm
- VS Code
- Git and a public GitHub repository
- Adaption account and API key (recommended for AI semantic comparison)
- Render account for the Express API
- Vercel account for the React frontend
- Optional: one verified, publicly accessible, direct PDF URL from an official scholarship authority for the monitoring worker

### What is not required for the first demo
- MongoDB account (the current MVP uses browser local storage and a small JSON file for monitor state)
- Student Aadhaar, bank details or personal certificates
- WhatsApp API or SMS provider

## Start locally

```bash
# From the project root
npm install
npm run install:all
cp server/.env.example server/.env
```

Edit `server/.env` and add the Adaption key:

```env
ADAPTION_API_KEY=your_key_here
ADAPTION_MODEL=qwen3.5-397b
CLIENT_URL=http://localhost:5173
```

Run the app:

```bash
npm run dev
```

Open `http://localhost:5173` and check `http://localhost:5000/api/health`.

## End-to-end PDF test

Use the bundled fictional files:

- `sample-data/previous-sample-notification.pdf`
- `sample-data/updated-sample-notification.pdf`

In the UI:
1. Save a sample student profile.
2. Open New analysis.
3. Upload the previous and updated sample PDFs.
4. Enter `Sample Merit Scholarship` and year `2026-27`.
5. Select Analyse real PDFs.
6. Review policy changes, evidence references, personal impact, checklist and downloadable PDF report.

The sample files are fictional test data and must be labelled that way in a demo. Without an Adaption key, the fallback checks only common income, marks, deadline and document patterns. With an Adaption key, semantic extraction/comparison is enabled; manually verify every result against the original notification.

## Configure the direct PDF monitoring worker (optional)

Only configure URLs you have verified as official public direct PDF files. Add the exact host to the allowlist:

```env
MONITORED_PDF_URLS=Sample scheme|https://official.gov.in/notifications/scheme.pdf
MONITOR_ALLOWED_HOSTS=official.gov.in
MONITOR_INTERVAL_MINUTES=60
MONITOR_ADMIN_TOKEN=use_a_long_random_secret
```

Restart the backend. The first check establishes a file-hash baseline; a later changed PDF creates a `pending_review` candidate. A hash change is not a policy change, and candidates do not automatically notify students. Do not configure homepages or arbitrary URLs; this prototype fetches direct PDF URLs only and rejects redirects.

## GitHub

From the project root:

```bash
git init
git add .
git commit -m "Build ScholarShift policy intelligence MVP"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/scholarshift.git
git push -u origin main
```

Never commit `server/.env`, API keys, personal documents or real student data. The included `.gitignore` excludes environment files, node_modules and monitor state.

## Deploy backend to Render

Create a Node web service with:
- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Health-check path: `/api/health`

Set environment variables in Render:
- `CLIENT_URL` = your deployed Vercel origin
- `ADAPTION_API_KEY` = Adaption API key
- `ADAPTION_MODEL` = `qwen3.5-397b`
- `MAX_PDF_PAGES` = `30`
- Optional monitoring variables after a direct official PDF URL is verified

If monitoring is enabled, set `MONITOR_DATA_DIR` to a persistent disk mount. Without persistent storage, the monitor's baseline and downloaded PDF versions can be lost on restart/redeploy.

## Deploy frontend to Vercel

Create a Vercel project with:
- Root directory: `client`
- Framework: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL` = `https://YOUR-RENDER-SERVICE.onrender.com/api`

After deploying, update the backend `CLIENT_URL` to the Vercel site origin and redeploy/restart the backend.

## Remaining 20-hour priority order

1. Install dependencies and confirm both local services start.
2. Test the bundled PDF pair end to end.
3. Add and validate the Adaption key; verify all returned policy changes and page quotes manually.
4. Improve profile matching and show criterion-level impact, not overall eligibility.
5. Confirm generated document checklist and in-app notifications update after analysis.
6. If a verified direct official PDF URL is available, test the monitoring baseline and hash-change candidate flow. Otherwise keep the clearly labelled simulation; do not fake live monitoring.
7. Test malformed, scanned, large and textless PDFs and API failure handling.
8. Push to GitHub.
9. Deploy backend and frontend; test the live upload flow with sample documents.
10. Prepare the official Rack It Up PPT and a maximum 3-minute demo recording.

## Demo safety rules

- Use public notification PDFs or fictional test PDFs; never upload private student certificates.
- Label fictional test values as fictional.
- Never say ScholarShift monitors all Indian scholarship sites or sends instant government alerts.
- Explain that direct-PDF monitoring is configurable and a detected file change is only a review candidate.
- A policy criterion result is not complete eligibility or approval.
