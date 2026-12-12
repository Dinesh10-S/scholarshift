# Product additions from the expanded ScholarShift concept

The uploaded concept introduced the autonomous monitoring and student assistance direction. The current build incorporates part of it:

| Concept from team notes | Current build status |
|---|---|
| Scholarship discovery/watchlist | Prototype page with local watchlist |
| Autonomous monitoring | Optional scheduled checks for configured direct PDF URLs; no general portal crawling |
| Policy change intelligence | Implemented for uploaded PDFs using Adaption or limited local rule extraction |
| Student impact engine | Implemented for simple extracted income/marks thresholds; complex rules require review |
| Smart notifications | Local in-app alerts created from uploaded analysis and fictional demo event; no email/push delivery |
| Document readiness assistant | Interactive checklist generated from extracted document mentions; mandatory status must be verified |
| Policy version history | Source PDF hash and file baseline for configured monitor; full historical policy database not implemented |
| Admin verification | Production token-protected API for candidate status; reviewer UI not implemented |

## Important product decision

The central product flow remains:

`Discover → Monitor → Version → Compare → Verify → Match student → Notify → Update checklist`

For the 24-hour MVP, uploaded-policy comparison is the reliable end-to-end demo. The monitor checks only direct, allowlisted HTTPS PDF URLs. A new hash creates a candidate for human review; it does not automatically trigger a student alert or establish that a policy rule changed.

## Primary demo story

Use the bundled fictional sample notifications or real verified public policy documents:

1. Student profile has been saved.
2. Upload previous and updated notifications.
3. Extract page-wise policy text.
4. Identify changes in income limit, marks, deadline and document mentions.
5. Compare simple extracted criteria against the student profile.
6. Show evidence pages and explain limitations.
7. Generate in-app alerts and a document checklist.
8. Download a PDF report.

Never present the bundled fictional sample as a government notification.
