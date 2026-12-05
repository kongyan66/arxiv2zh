# Account status in preferences

Add the two read-only fields requested in the existing hjfy.top account section:
available translation credits and arXiv Pass status, including expiry when the
service supplies it. Keep the existing layout and add a refresh button beside
the account actions. Localization covers both Chinese and English.

Use the same authenticated Zotero HTTP transport as translation requests, with
GET `/api/billing/balance` and GET `/api/billing/arxiv-pass`. These billing
endpoints return plain records, unlike the older translation status envelope.
Select only the `translation_pages` balance and validate numeric values. Missing
or malformed data must not become a zero balance or an inactive subscription.
Use the server's boolean `active` field as authoritative, with valid expiry data
to distinguish expired membership from never activated.

Load when preferences open and when the user returns to that window. The manual
refresh button is disabled while requests are in flight. Handle the two endpoint
results independently. Show login-required and unavailable states explicitly.
Do not store account data or credentials in preferences. Clear displayed values
when the session is cleared. Ignore responses from older refreshes or before a
logout; dispose old listeners when reopening or closing preferences.

Validate parsing, partial failures, zero balances, expiry, refresh behavior,
logout races and listener lifecycle with unit tests. A Zotero integration test
renders the localized fields using controlled responses, while the existing
suite verifies startup, viewer and live translated-PDF import. All account
operations are read-only. Build an updated XPI and submit source changes without
creating a release tag.

## Preference layout correction

Register a dedicated `preferences.css` through `PreferencePanes.register`'s
`stylesheets` option. Stylesheet links embedded in the pane fragment did not
apply in the actual settings window. Keep all preference selectors scoped to
the plugin root and separate from main-library/task-panel styling.

Use a two-column account summary with reset definition-list margins, baseline
alignment and tabular numerals. Place equal-height buttons on a wrapping row;
the session-clearing action is visually secondary. Preserve the native Zotero
font, keyboard focus and system light/dark colors. Integration validation opens
the actual preference window and checks column alignment and computed styles,
with a rendered example-value snapshot for visual review when available.
