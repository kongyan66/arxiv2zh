# Changelog

All notable changes to arxiv2zh are documented here. The project follows
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.0] - 2026-12-05

### Added

- Display live credit balance and arXiv Pass status/expiry in preferences, with
  automatic loading, refresh on return, and explicit login/unavailable states.
- Add an opt-in automatic arXiv full-text unlock setting, off by default, with
  an explicit credit-spending notice for single and batch tasks. Save the quote
  and idempotency key before each request, share attempts for duplicate papers,
  and fall back to manual action on insufficient credits or uncertain outcomes.

### Fixed

- Load preference styling through Zotero's registered stylesheet mechanism.
  Align account labels and values in two columns, remove default value indents,
  and use consistent spacing and action-button sizes.
- Keep first-time translations in a resumable waiting-for-unlock state. Open
  the authenticated website once and automatically download after the user
  unlocks full text; do not classify a preview as a failed translation.
- Submit arXiv translation tasks through the current explicit submission API.
  Preserve idempotency keys across uncertain requests and restarts; generate a
  new key only when explicitly retrying a failed remote translation.
- Recognize idle and pending states, resume after login, and keep full-text
  permission errors separate from download failures. Never import a preview as
  the complete translated paper.
- Show failure stages and remote status, and allow copying a diagnostic summary
  without login credentials or signed download links.
- Explicitly isolate development and integration Zotero instances from the
  user's running instance.

## [0.2.0] - 2026-09-24

### Added

- Upload an item's local source PDF to hjfy.top document translation when no
  arXiv ID is found or the service reports that arXiv has no LaTeX source.
- Resume uploaded document tasks and import their translated PDFs into Zotero.

### Changed

- Document that PDF fallback sends the complete source attachment to the
  configured service, where identical files may share translation results.
- Prefer arXiv source for the best layout experience; PDF upload fallback may
  take longer and depends on the original PDF's layout.

## [0.1.5] - 2026-09-08

### Fixed

- Complete and import translations when the hjfy result omits the paper title,
  using the title already retrieved from arXiv metadata.

## [0.1.4] - 2026-08-26

### Changed

- Mark the plugin as compatible with Zotero 10.

### Fixed

- Avoid the Zotero 10 single-library selection API when manually submitting an
  arXiv ID without a selected target item.

## [0.1.3] - 2026-08-26

### Fixed

- Fall back to the public arXiv Atom API when `hjfy.top` cannot return
  `arxivInfo`, and show concise network errors instead of raw server output.

## [0.1.2] - 2026-08-25

### Added

- Initial public release for Zotero 7-9.
- arXiv ID discovery from selected items and PDF attachments.
- Single and batch translation tasks through hjfy.top.
- Persistent first-party sign-in using the Zotero profile cookie store.
- Task recovery, retry, stop, removal, and forced re-download actions.
- arXiv metadata import and automatic preprint creation.
- PDF validation before importing translated attachments.
- Toolbar status badge, closable task panel, and preferences pane.
- Simplified Chinese and English interface strings.

### Fixed

- Open the hjfy.top sign-in page with Zotero's supported viewer so the page is
  rendered instead of appearing blank.
- Place the task shortcut in the left item-toolbar group.
- Provide a working task-panel close button and `Esc` dismissal.

### Known limitations

- hjfy.top does not provide a stable public plugin API.
- Only arXiv papers with processable source and Chinese PDF output are supported.
- Stopping a task does not cancel remote service processing.

[Unreleased]: https://github.com/kongyan66/arxiv2zh/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/kongyan66/arxiv2zh/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/kongyan66/arxiv2zh/compare/v0.1.5...v0.2.0
[0.1.5]: https://github.com/kongyan66/arxiv2zh/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/kongyan66/arxiv2zh/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/kongyan66/arxiv2zh/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/kongyan66/arxiv2zh/releases/tag/v0.1.2
