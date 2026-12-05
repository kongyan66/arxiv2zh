# Optional automatic full-text unlock

The user approved a setting that defaults to off and explicitly allows using
current-account credits to unlock arXiv translations, including batch tasks.
Keeping every unlock manual would not meet that request; automatic unlock is
therefore optional and existing installations retain their manual workflow.

## Behavior

Add `autoUnlock: false` to the plugin preferences, with localized checkbox and
credit-spending notice in the task-behavior section. Read it when a task reaches
an unlock requirement and again before sending the request. Disabling the
setting does not undo requests already sent to the server.

Only use the verified arXiv endpoint, `POST /api/arxivUnlock/{id}`, with the
server-provided `unlockQuote.id` as `quoteId` and an `Idempotency-Key`. Do not
invent a quote or call an unverified PDF-file unlock endpoint. A missing quote
falls back to the authenticated website. Successfully unlocked full results are
then checked and imported through the existing download flow.

Before the POST, persist the service, paper, quote, idempotency key and attempt
time in the task. Send at most one automatic request for that stored target.
Duplicate papers in a batch share the recorded attempt. Restarts, local retries,
insufficient credits and unknown request outcomes do not generate additional
spending requests. If the next access check is still locked, preserve the task
in `waiting-unlock` and open the website for manual resolution.

Manual completion still resumes downloading automatically. Enabling the setting
does not purchase credits or subscriptions. It authorizes spending existing
account credits through the normal server unlock flow.

## Validation

Controlled responses cover successful unlocking, disabled/default settings,
already-unlocked results, missing quotes, insufficient credits, expired quotes,
uncertain outcomes, successful-but-lost responses, restarts, duplicate papers,
and disabling the setting before the POST. Preference binding tests verify
explicit opt-in and persistence. No live credit-spending endpoint is exercised.

Run the complete checks, the existing isolated Zotero integration suite with
`autoUnlock` left off, and a production build. Source changes are submitted to
GitHub without creating a new release tag.
