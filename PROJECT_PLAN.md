# ScholarShift — build plan and implementation status

## Product definition

**ScholarShift: Autonomous Scholarship Policy Intelligence & Personalised Student Assistance Platform**

Track scholarship sources, discover new/updated notifications, extract and compare policy versions, assess possible effects against student profiles, notify relevant students, and convert verified changes into document-readiness tasks.

Central product workflow:

`Discover → Monitor → Version → Compare → Verify → Match student → Notify → Update checklist`

## Implemented in this build

### P0 — policy comparison core
- React landing page, workspace dashboard and profile page.
- Previous/updated scholarship PDF uploads (multipart API, memory-only).
- PDF.js page-wise text extraction.
- Scanned/image-only PDF detection and clear unsupported-file response.
- Adaption Responses API integration using `ADAPTION_API_KEY`.
- Limited local fallback extraction when Adaption is not configured.
- Income and marks threshold comparison.
- Deadline clause detection.
- Common document-name mention detection.
- Added/removed/modified/unchanged result categories.
- Student-specific criterion impact for extracted numeric thresholds.
- Evidence quote validation against page text before page/quote display.
- PDF report download and generated document checklist.
- In-app notification creation after uploaded-file analysis.
- Fictional demo data and sample PDFs for repeatable testing.

### P1 — direct PDF monitoring foundation
- Separate monitoring service and optional scheduled worker.
- Direct HTTPS PDF URL checks only; exact/subdomain host allowlist.
- SHA-256 file-version detection and baseline tracking.
- Store public PDF versions locally for candidate review.
- Create `pending_review` candidate when a source PDF hash changes.
- Admin-token protection for production manual check/review endpoints.

## Not implemented yet

- General HTML portal crawling and discovery of linked PDFs.
- Semantic comparison automatically triggered from monitor candidates.
- Human reviewer UI to inspect/approve extracted policy changes.
- Persistent MongoDB user accounts, profiles and policy history.
- Multi-user targeted notification matching from registered student watchlists.
- Real email, WhatsApp or push notification delivery.
- OCR for scanned PDFs.
- Production storage for monitor documents (local server disk is used in this prototype).
- Source-specific publication-date extraction and official update verification.

## Recommended next steps

1. Test two actual text-based official notification PDFs and compare results with manual review.
2. Configure Adaption API key and verify model output, evidence quotes and response handling.
3. Add OCR only if required for the selected source documents.
4. Persist users, watchlists, schemes, policy versions and notification records in MongoDB.
5. Add a reviewer screen for `pending_review` source candidates and extracted policy changes.
6. Only after reviewer approval, calculate impacts for opted-in students who track the scheme.
7. Add targeted notification delivery, starting with in-app and email.
8. Add portal-page discovery only after source-by-source terms/access review and allowlist design.
9. Deploy frontend, API and monitoring worker as separately configured services; store secrets only in backend deployment variables.

## Reliability rules

- Do not treat a changed page timestamp or PDF hash as proof that policy meaning changed.
- Keep original and updated versions; do not overwrite historical policy data.
- Verify numeric thresholds/dates deterministically where possible.
- Validate evidence quotes against their cited page.
- Flag exceptions, tables, missing context and ambiguous wording for manual review.
- Match criterion-level impact, not overall scholarship eligibility.
- Display last checked time, source freshness and failures honestly.
- A notification is generated only after a policy change has been verified and matched to an opted-in student.

## Data model direction

- `users`: minimum profile, consent and notification preferences.
- `scholarships`: scheme, authority, category and official application URL.
- `sources`: registered source URL, host allowlist, frequency and status.
- `policy_versions`: document hash, URL, published/retrieved timestamps, file metadata and extraction status.
- `policy_rules`: normalized condition, raw quote, page, applicant type, confidence and review state.
- `policy_changes`: old/new rule references, change type, severity and explanation.
- `student_watchlist`: student-to-scheme subscriptions.
- `impact_assessments`: criterion-level before/after results and reasons.
- `notifications`: targeted alert, evidence, delivery and read status.
- `document_checklists`: required/conditional/recommended items and preparation status.
- `monitoring_logs`: attempt, success/failure, freshness and deduplication state.

## Product disclaimer

ScholarShift is a student assistance and decision-support platform. It is not a scholarship authority, it does not issue certificates, verify document authenticity or submit official applications, and it cannot guarantee eligibility or scholarship approval.
