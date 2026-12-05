<p align="center">
  <img src="addon/content/icons/arxiv2zh.svg" width="72" alt="arxiv2zh icon">
</p>

<h1 align="center">arxiv2zh</h1>

<p align="center">
  Prefer arXiv source in Zotero, fall back to PDF upload when needed, and archive the Chinese translation.
</p>

<p align="center">
  <a href="https://github.com/kongyan66/arxiv2zh/actions/workflows/ci.yml"><img src="https://github.com/kongyan66/arxiv2zh/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/kongyan66/arxiv2zh/releases"><img src="https://img.shields.io/github/v/release/kongyan66/arxiv2zh" alt="GitHub Release"></a>
  <a href="https://github.com/kongyan66/arxiv2zh/releases"><img src="https://img.shields.io/github/downloads/kongyan66/arxiv2zh/arxiv2zh.xpi?logo=github&amp;displayAssetName=false&amp;label=Total%20downloads" alt="Total plugin downloads"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/kongyan66/arxiv2zh" alt="AGPL-3.0-or-later"></a>
  <a href="https://zoteroplugins.org/p/arxiv2zh"><img src="https://zoteroplugins.org/badge/arxiv2zh.svg" alt="Zotero Plugins independent grade (see report for reviewed version)"></a>
  <a href="https://www.zotero.org/download/"><img src="https://img.shields.io/badge/Zotero-7-CC2936?logo=zotero&amp;logoColor=white" alt="Zotero 7"></a>
  <a href="https://www.zotero.org/download/"><img src="https://img.shields.io/badge/Zotero-8-E76F2E?logo=zotero&amp;logoColor=white" alt="Zotero 8"></a>
  <a href="https://www.zotero.org/download/"><img src="https://img.shields.io/badge/Zotero-9-F2C94C?logo=zotero&amp;logoColor=white" alt="Zotero 9"></a>
  <a href="https://www.zotero.org/download/"><img src="https://img.shields.io/badge/Zotero-10-2E86AB?logo=zotero&amp;logoColor=white" alt="Zotero 10"></a>
</p>

<p align="center"><a href="README.md">简体中文</a></p>

<p align="center">
  <a href="https://kongyan66.github.io/arxiv2zh/tutorial.html">Visual quickstart (Chinese)</a>
</p>

arxiv2zh is a lightweight paper translation plugin for Zotero 7-10. No API key
or local translation environment is required: install the plugin, sign in to
[hjfy.top](https://hjfy.top/), and submit translation tasks directly from
Zotero. The plugin prefers translation from arXiv TeX source and recompiles the
paper for the best layout experience. If it cannot find an arXiv ID or source,
it uploads the item's attached PDF instead. PDF translation is usually slower.
The resulting Chinese PDF is attached to the corresponding Zotero item.

> [!IMPORTANT]
> arxiv2zh is an independent community project. It is not affiliated with or
> endorsed by Zotero, arXiv, or hjfy.top. hjfy.top does not provide a stable,
> public plugin API, so server-side changes may temporarily break the plugin.

## Backend service and costs

**The arxiv2zh plugin is free and open source. Its third-party backend, hjfy.top,
now uses paid credits and arXiv Pass subscriptions.**

- **Credits:** PDF document translation, individual arXiv full-text unlocks,
  and other services consume account credits under the website's billing rules.
  Gift credits, when available, can be used toward eligible services.
- **arXiv Pass:** During its validity period and within the website's supported
  scope, it provides access to source-translatable arXiv papers without
  unlocking each paper individually.
- **Preview and full text:** Locked papers may offer only a preview. The plugin
  downloads and imports the complete translation after full-text access is
  granted.
- **Automatic unlocking:** Off by default. Enabling it authorizes spending
  current-account credits, including for batch tasks. Insufficient credits or
  uncertain unlock outcomes fall back to manual action on the website.

Prices, gift allowances, billing rules, and eligibility may change. Consult the
[hjfy.top billing page](https://hjfy.top/pay) and your account for current terms.
The plugin's Preferences pane shows your credit balance, pass status, and expiry.

## Features

- Finds arXiv IDs in item URLs, DOIs, Extra fields, and PDF attachment metadata.
- Supports modern, legacy, and versioned IDs, plus arXiv, DOI, and alphaXiv URLs.
- Prefers arXiv source and uploads an attached PDF when no arXiv ID or usable
  source is available.
- Handles batch submission, task recovery, retries, and forced re-downloads.
- Creates a preprint item from arXiv metadata when no target item exists.
- Validates the PDF header and trailer before importing it into Zotero storage.
- Shows progress in a toolbar badge and a compact task panel.
- Opens the first-party hjfy.top page for sign-in and reuses cookies stored by
  the Zotero profile.

## Requirements

- Zotero 7, 8, 9, or 10.
- Network access to hjfy.top and the PDF download URL returned by the service.
- Processable arXiv source, or a local PDF (up to 50 MB) attached to a regular
  Zotero item.
- A hjfy.top account: submitting translations requires sign-in, and complete
  translations require the corresponding credits or access rights.

## Installation

1. Download `arxiv2zh.xpi` from the latest
   [GitHub Release](https://github.com/kongyan66/arxiv2zh/releases).
2. In Zotero, open **Tools → Plugins**.
3. Open the gear menu, choose **Install Plugin From File**, and select the XPI.
4. Restart Zotero.

Install a newer XPI over the existing version to upgrade while retaining local
preferences and task history.

## Usage

### Translate an existing item

Select a regular item or one of its PDF attachments, then choose
**arxiv2zh → Translate to Chinese** from the context menu. Multiple selected
items can be submitted as a batch.

The plugin first searches the item URL, DOI, Extra field, and attachment
metadata for an arXiv ID. When found, it prefers arXiv source translation for
better layout. If no ID is found, or the service explicitly reports no LaTeX
source, it uploads the item's source PDF to hjfy.top document mode. Processing
the PDF usually takes longer, and the layout depends on the source PDF. A
missing PDF prompts you to add one or enter an arXiv ID. Uploads require
sign-in and are limited to 50 MB. Identical files may share translation results;
do not upload private documents.

### Enter an arXiv address

Choose **Tools → arxiv2zh → Enter arXiv URL** and paste an arXiv URL or ID. When
there is no target item, the plugin retrieves metadata and creates a preprint
item.

### Sign-in and task status

The first submission may open the first-party hjfy.top page. After sign-in, the
task continues polling. Closing the window does not delete cookies retained by
the current Zotero profile.

When a task is waiting for unlocking, confirm full-text unlocking in the website
window. Downloading resumes automatically after access is granted. Review the
[backend costs](#backend-service-and-costs) before enabling automatic unlocking.

Use the `译` button on the left side of the item toolbar to open the task panel.
Click it again, use the close button, or press `Esc` to dismiss the panel. A
completed attachment is named `Chinese Translation - arxiv2zh`, with a file name
such as `{arxiv-id}_zh_CN.pdf`. PDF upload mode uses
`{source-name-without-.pdf}_zh_CN.pdf`.

## Preferences

The **arxiv2zh** pane in Zotero Settings provides:

- The hjfy.top service URL.
- Automatic opening of a completed single PDF.
- Automatic arXiv full-text unlocking, off by default. Enabling allows spending
  current-account credits, including for batch tasks. Insufficient credits or
  unlock errors fall back to the website; downloading resumes after unlocking.
- A polling interval of at least five seconds.
- Local task-history retention.
- Live account credit balance and arXiv Pass status/expiry, with manual refresh.
- Account-page access and removal of cookies for the configured service host.

The service URL must use HTTPS. HTTP is accepted only for local development.

## Data and privacy

arxiv2zh contains no telemetry or advertising and does not store passwords.

| Data                                                     | Location and purpose                                                                           |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| arXiv ID, title, Zotero item IDs, status, and timestamps | `arxiv2zh/tasks.json` inside the Zotero data directory, for task recovery                      |
| Sign-in cookies                                          | Zotero's built-in Firefox profile storage, to retain the service session                       |
| Translated PDF                                           | Zotero attachment storage                                                                      |
| Source PDF (fallback only)                               | Uploaded to the configured hjfy.top service for translation; identical files may share results |
| Service URL and behavior settings                        | Zotero plugin preferences                                                                      |

The plugin sends an arXiv ID that you explicitly submit to the configured
service and accesses the PDF URL returned by that service. The download URL may
belong to a separate third-party storage domain. See the full
[Privacy Notice](PRIVACY.md).

## Known limitations

- hjfy.top does not publish a versioned API contract.
- Local PDF fallback requires a source attachment on a regular Zotero item.
- Stopping a task only stops local polling because there is no known public
  remote cancellation endpoint.
- Task history is not synchronized through Zotero Sync.
- Translation quality and output content are controlled by the third-party
  service.

## Troubleshooting

- **Blank sign-in page:** update the plugin and verify that hjfy.top opens in a
  regular browser.
- **No LaTeX source:** attach a local source PDF to the item and retry.
- **Waiting for sign-in:** open the account page in Preferences, or clear the
  session and sign in again.
- **Invalid response or download failure:** retry later and confirm that the
  service website is available before opening an issue.

Bug reports should include the Zotero version, plugin version, arXiv ID,
reproduction steps, and sanitized errors. Never submit cookies, account data,
signed download URLs, or logs containing private local paths. Use the
[bug report form](https://github.com/kongyan66/arxiv2zh/issues/new?template=bug_report.yml).

## Development

Node.js 20 or later is required. Use a dedicated Zotero profile and data
directory for development.

```bash
git clone https://github.com/kongyan66/arxiv2zh.git
cd arxiv2zh
npm ci
cp .env.example .env
```

Set the Zotero binary, development profile, and optional data directory in
`.env`, then run:

```bash
npm start                 # Development mode
npm test                  # Node unit tests
npm run test:integration  # Isolated Zotero/network integration tests
npm run check             # Formatting, ESLint, types, and unit tests
npm run build             # Production XPI
```

The XPI is written to `.scaffold/build/arxiv2zh.xpi`. Integration tests access
hjfy.top and may create Zotero items and attachments in the configured test data
directory. Never point them at your everyday Zotero data.

See the [design specification](docs/superpowers/specs/2026-08-24-arxiv2zh-design.md),
[contribution guide](CONTRIBUTING.md), and [security policy](SECURITY.md).

## Release process

The project uses Semantic Versioning and `v*` Git tags. Maintainers update the
[changelog](CHANGELOG.md), complete local integration tests, and push a tag.
GitHub Actions builds the XPI and update manifests and creates the release.

## Independent review

[Zotero Plugins](https://zoteroplugins.org/p/arxiv2zh) graded **v0.2.0** **A+**.
This is an independent third-party assessment, not an official Zotero
certification, and does not imply that later versions have been reviewed.
The badge updates with the provider's rating; consult the report for the
reviewed version and findings.

## Acknowledgements

- [Zotero](https://www.zotero.org/) provides the reference manager and plugin
  APIs.
- [hjfy.top](https://hjfy.top/) provides the translation service.
- This project recognizes and thanks the [LINUX DO](https://linux.do/) open-source
  community for discussion and feedback.
- The project is built from
  [zotero-plugin-template](https://github.com/windingwind/zotero-plugin-template)
  and Zotero's native plugin APIs.
- The interaction design was informed by
  [zotero-pdf2zh](https://github.com/guaguastandup/zotero-pdf2zh).

See [Third-Party Notices](THIRD_PARTY_NOTICES.md) for details.

## License

Copyright (C) 2026 kongyan66.

This project is licensed under the
[GNU Affero General Public License v3.0 or later](LICENSE). By contributing, you
agree that your contribution is released under the same license.
