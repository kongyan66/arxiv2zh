# arXiv translation submission compatibility

The approved change restores translation submission after hjfy.top separated
submission from status queries. A status-only fix would improve wording but
would not start a job. The chosen approach adds the explicit submission API
while retaining the existing task manager and Zotero importer.

## Task lifecycle

- Query the remote status before submitting. Reuse finished results and follow
  active or pending jobs without creating another submission.
- Submit idle or failed arXiv jobs through `POST /api/arxivTranslate/{id}`.
  Persist an idempotency key before sending the request. Reuse it after an
  uncertain network result or application restart.
- A confirmed remote failure stops polling. A manual retry clears the previous
  submission marker and key; network, download and import retries retain them.
- HTTP 401 and application status 101 enter the login flow. Permission errors
  direct the user to the website. Full-text access is checked before importing;
  preview documents are not imported as complete translations. A locked result
  enters the nonterminal `waiting-unlock` state. The persistent website viewer
  opens once; the user confirms unlocking there. The task checks access every
  polling interval and automatically downloads once full access is available.
  Waiting survives a restart and can be stopped. After 30 minutes, the task
  reports a timeout with instructions to retry after unlocking. Ordinary HTTP
  permission failures remain separate from the need to unlock a preview.
- Persist the last remote status and failure stage. Preserve the service's
  contradictory failure detail as supporting text rather than displaying it as
  progress. Provide a diagnostic copy action.
- Ignore late status/download responses after the task is stopped.

## Validation

Unit tests cover protocol parsing, POST headers, authentication, permissions,
submission uncertainty, restart recovery, manual resubmission, duplicate retry
clicks, active job reuse, and download recovery. Existing PDF fallback tests
remain in place.

The Zotero integration suite uses its own profile and data directory. Explicit
`-no-remote` startup prevents it from forwarding to the user's running instance.
The suite checks startup, task-panel behavior, the persistent website viewer,
and a live completed translation's PDF download and Zotero attachment import.
New translation POST outcomes are exercised with controlled test responses;
external translation quality and service availability remain server concerns.

Production validation consists of formatting, lint, TypeScript, unit tests,
Zotero integration tests and a production XPI build. This change is a source
submission and does not create a release tag.
