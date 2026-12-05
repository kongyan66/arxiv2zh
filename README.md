<p align="center">
  <img src="addon/content/icons/arxiv2zh.svg" width="72" alt="arxiv2zh 图标">
</p>

<h1 align="center">arxiv2zh</h1>

<p align="center">
  在 Zotero 中优先翻译 arXiv 源码，缺少源码时改用 PDF 上传，并自动归档中文译文。
</p>

<p align="center">
  <a href="https://github.com/kongyan66/arxiv2zh/actions/workflows/ci.yml"><img src="https://github.com/kongyan66/arxiv2zh/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/kongyan66/arxiv2zh/releases"><img src="https://img.shields.io/github/v/release/kongyan66/arxiv2zh" alt="GitHub Release"></a>
  <a href="https://github.com/kongyan66/arxiv2zh/releases"><img src="https://img.shields.io/github/downloads/kongyan66/arxiv2zh/arxiv2zh.xpi?logo=github&amp;displayAssetName=false&amp;label=%E7%B4%AF%E8%AE%A1%E4%B8%8B%E8%BD%BD" alt="插件累计下载次数"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/kongyan66/arxiv2zh" alt="AGPL-3.0-or-later"></a>
  <a href="https://zoteroplugins.org/p/arxiv2zh"><img src="https://zoteroplugins.org/badge/arxiv2zh.svg" alt="Zotero Plugins 第三方评分（受评版本见报告）"></a>
  <a href="https://www.zotero.org/download/"><img src="https://img.shields.io/badge/Zotero-7-CC2936?logo=zotero&amp;logoColor=white" alt="Zotero 7"></a>
  <a href="https://www.zotero.org/download/"><img src="https://img.shields.io/badge/Zotero-8-E76F2E?logo=zotero&amp;logoColor=white" alt="Zotero 8"></a>
  <a href="https://www.zotero.org/download/"><img src="https://img.shields.io/badge/Zotero-9-F2C94C?logo=zotero&amp;logoColor=white" alt="Zotero 9"></a>
  <a href="https://www.zotero.org/download/"><img src="https://img.shields.io/badge/Zotero-10-2E86AB?logo=zotero&amp;logoColor=white" alt="Zotero 10"></a>
</p>

<p align="center"><a href="README.en-US.md">English</a></p>

<p align="center">
  <a href="https://kongyan66.github.io/arxiv2zh/tutorial.html">图文快速上手</a>
</p>

arxiv2zh 是一款面向 Zotero 7-10 的轻量级论文翻译插件。无需配置 API Key，
也无需部署本地翻译环境；安装插件并登录 [hjfy.top](https://hjfy.top/)
后，即可在 Zotero 中提交翻译任务。插件优先使用 arXiv 提供的 TeX 源码翻译并
重新编译，以获得更好的公式、图表和版式体验。找不到 arXiv ID 或源码时，
插件会改用条目已附的 PDF 上传翻译；这一模式通常比源码翻译更慢。
译文会自动归档到对应的 Zotero 条目。

> [!IMPORTANT]
> arxiv2zh 是独立社区项目，与 Zotero、arXiv 和 hjfy.top 均无隶属或官方认可
> 关系。hjfy.top 未提供稳定的公开插件 API，服务端变化可能导致插件暂时不可用。

## 后端服务与费用

**arxiv2zh 插件本身免费开源，第三方后端 hjfy.top 已开始采用积分与畅读卡收费机制。**

- **积分**：PDF 文档翻译、单篇 arXiv 译文全文解锁等服务按官网规则消耗账户积分。
  若账户有赠送积分，可先使用相应额度。
- **arXiv 畅读卡**：在有效期及官网支持范围内，阅读可源码翻译的 arXiv 论文，
  无需逐篇解锁。
- **预览与完整译文**：未解锁时，官网可能只提供预览。插件取得全文访问权限后，
  才会下载并导入完整译文。
- **自动解锁**：默认关闭。开启后允许使用当前账户积分自动解锁，包含批量任务；
  余额不足或解锁结果不明时，会转为官网手动处理。

具体价格、赠送额度、计费方式及适用范围可能调整，请以
[hjfy.top 充值与套餐页面](https://hjfy.top/pay)和账户显示为准。
插件设置页可以查看积分余额、畅读卡状态及到期时间。

## 功能

- 从条目的 URL、DOI、Extra 或 PDF 附件信息中识别 arXiv ID。
- 支持新版、旧版、版本化 arXiv ID，以及 arXiv、DOI 和 alphaXiv 地址。
- 优先使用 arXiv 源码；无 arXiv ID 或无可处理源码时，自动上传条目已附的 PDF。
- 支持多选条目批量提交、任务恢复、失败重试和强制重新下载。
- 没有目标条目时，根据 arXiv 元数据创建预印本条目。
- 检查 PDF 文件头和文件尾，再导入 Zotero 存储。
- 通过工具栏角标和右侧任务面板显示状态。
- 在 hjfy.top 第一方页面登录，并复用 Zotero 配置中持久保存的 Cookie。

## 环境要求

- Zotero 7、8、9 或 10。
- 可访问 hjfy.top 及其返回的 PDF 下载地址。
- 论文有可处理的 arXiv 源码，或普通 Zotero 条目已附有本地 PDF（不超过 50MB）。
- hjfy.top 账号；提交翻译需要登录，获取完整译文需具备相应额度或访问权限。

## 安装

1. 从 [GitHub Releases](https://github.com/kongyan66/arxiv2zh/releases)
   下载最新的 `arxiv2zh.xpi`。
2. 在 Zotero 中打开“工具 → 插件”。
3. 点击齿轮菜单，选择“从文件安装插件”，然后选择下载的 XPI。
4. 重启 Zotero。

升级时直接安装新版 XPI，即可覆盖旧版本并保留设置与任务历史。

## 使用

### 翻译现有条目

选中普通条目或其原始 PDF 附件，右键选择
“arxiv2zh → 翻译为中文”。可以多选条目批量提交。

插件先从条目的 URL、DOI、Extra 和附件来源中查找 arXiv ID。找到后优先使用
arXiv 源码翻译，以获得更好的排版体验。没有识别到 ID，或服务明确报告论文
没有 LaTeX 源码时，插件会自动将该条目已附的原始 PDF 上传到 hjfy.top 的
本地文档模式。PDF 模式需要处理页面内容，速度通常会下降，译文版式也取决于
原始 PDF。没有可用附件时，插件会提示补充 PDF 或输入 arXiv ID。PDF 上传需
登录，文件不得超过 50MB；相同文件可能共享翻译结果，私密文档请勿上传。

### 直接输入地址

选择“工具 → arxiv2zh → 输入 arXiv 地址”，粘贴 arXiv URL 或 ID。如果当前没有
目标条目，插件会读取论文元数据并创建一个预印本条目。

### 登录与任务状态

首次提交任务时，插件可能打开 hjfy.top 第一方页面。登录完成后，任务会继续轮询。
登录窗口可关闭，Cookie 仍由当前 Zotero 配置保存。

若任务显示“等待解锁”，请在官网窗口确认解锁全文；获得访问权限后，插件会自动
继续下载。启用“自动解锁”前，请先了解上方的[费用说明](#后端服务与费用)。

点击条目工具栏左侧的“译”图标可打开任务面板。再次点击、点击面板关闭按钮或按
`Esc` 可收起面板。任务完成后，附件标题为 `中文翻译 - arxiv2zh`，文件名为
`{arxiv-id}_zh_CN.pdf`；PDF 上传模式使用 `{原文件名（不含 .pdf）}_zh_CN.pdf`。

## 设置

在 Zotero 设置的“arxiv2zh”页面中可以配置：

- hjfy.top 服务地址。
- 单篇完成后是否自动打开 PDF。
- 自动解锁 arXiv 译文全文：默认关闭；开启后允许使用当前账户积分，包含批量任务。
  余额不足或解锁异常时，会打开网站供手动处理，完成后自动继续下载。
- 状态轮询间隔，最短 5 秒。
- 本地任务历史保留天数。
- 显示当前账户积分余额和 arXiv 畅读卡状态及到期时间，可手动刷新。
- 打开账户页面或清除目标服务域名的登录 Cookie。

服务地址必须使用 HTTPS；仅本机开发地址允许 HTTP。

## 数据与隐私

arxiv2zh 不包含遥测或广告，也不保存账号密码。插件处理以下数据：

| 数据                                               | 位置与用途                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------ |
| arXiv ID、论文标题、Zotero 条目 ID、任务状态和时间 | 保存在 Zotero 数据目录下的 `arxiv2zh/tasks.json`，用于恢复任务     |
| 登录 Cookie                                        | 由 Zotero 内置 Firefox 配置存储管理，用于保持目标服务登录状态      |
| 中文 PDF                                           | 导入 Zotero 的附件存储                                             |
| 原始 PDF（仅回退时）                               | 上传到配置的 hjfy.top 服务进行翻译；服务可能共享相同文件的翻译结果 |
| 服务地址及行为设置                                 | 保存在 Zotero 插件偏好设置                                         |

插件会向配置的服务地址发送用户主动提交的 arXiv ID，并访问该服务返回的 PDF 下载
地址。下载地址可能属于不同的第三方存储域。完整说明见
[隐私说明](PRIVACY.md)。

## 已知限制

- hjfy.top 的接口没有正式版本承诺，协议变化需要更新插件。
- PDF 上传回退需要普通 Zotero 条目下的本地原始 PDF 附件，不支持独立附件。
- 停止任务只停止本地轮询；服务端当前没有公开的取消接口。
- 任务历史不会通过 Zotero Sync 同步。
- 翻译质量和输出内容由第三方服务决定。

## 故障排查

- **登录页为空白**：确认已安装最新版本，并检查 hjfy.top 是否可在浏览器中访问。
- **提示没有 LaTeX 源码**：给条目添加本地原始 PDF 附件后重试，插件会改用上传模式。
- **一直等待登录**：在设置中打开账户页面完成登录，或清除会话后重新登录。
- **下载失败或响应无效**：稍后重试，并在提交 Issue 前确认服务网站本身可用。

报告问题时请提供 Zotero 版本、插件版本、arXiv ID、复现步骤和脱敏后的错误信息。
不要提交 Cookie、账号信息、签名下载地址或包含私人目录的完整日志。参见
[缺陷报告](https://github.com/kongyan66/arxiv2zh/issues/new?template=bug_report.yml)。

## 开发

需要 Node.js 20 或更新版本。建议使用单独的 Zotero 配置与数据目录进行调试。

```bash
git clone https://github.com/kongyan66/arxiv2zh.git
cd arxiv2zh
npm ci
cp .env.example .env
```

在 `.env` 中填写 Zotero 可执行文件、开发配置目录和可选的数据目录，然后运行：

```bash
npm start                 # 启动开发模式
npm test                  # Node 单元测试
npm run test:integration  # 隔离的 Zotero/网络集成测试
npm run check             # 格式、ESLint、类型和单元测试
npm run build             # 生成生产 XPI
```

构建产物位于 `.scaffold/build/arxiv2zh.xpi`。真实集成测试会访问 hjfy.top，并可能在
开发数据目录中创建 Zotero 条目和附件，不应使用日常 Zotero 数据目录。

架构说明见[设计规格](docs/superpowers/specs/2026-08-24-arxiv2zh-design.md)。参与
开发前请阅读 [贡献指南](CONTRIBUTING.md)和[安全政策](SECURITY.md)。

## 发布

项目使用语义化版本和 `v*` Git 标签。维护者更新版本与
[CHANGELOG](CHANGELOG.md)，完成本地集成测试后推送标签，GitHub Actions 会构建
XPI、更新清单并创建 Release。

## 第三方评估

[Zotero Plugins](https://zoteroplugins.org/p/arxiv2zh) 对 **v0.2.0** 的评估为 **A+**。
这是独立第三方评估，并非 Zotero 官方认证，也不表示后续版本均已评估。
评分徽章会随对方更新，具体受评版本和评估结果请以报告页面为准。

## 致谢

- [Zotero](https://www.zotero.org/) 提供文献管理平台和插件接口。
- [hjfy.top](https://hjfy.top/) 提供论文翻译服务。
- 本项目认可并感谢 [LINUX DO](https://linux.do/) 开源社区提供交流与反馈平台。
- 项目基于
  [zotero-plugin-template](https://github.com/windingwind/zotero-plugin-template)
  和 Zotero 原生插件 API 构建。
- 交互设计参考
  [zotero-pdf2zh](https://github.com/guaguastandup/zotero-pdf2zh)。

更多信息见[第三方声明](THIRD_PARTY_NOTICES.md)。

## 许可证

Copyright (C) 2026 kongyan66.

本项目采用 [GNU Affero General Public License v3.0 or later](LICENSE)。提交贡献即
表示同意按相同许可证发布贡献内容。
