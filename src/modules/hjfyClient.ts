import type { ArxivIdentifier } from "./arxiv";

export type HjfyRemoteState =
  | "init"
  | "start"
  | "processing"
  | "finished"
  | "failed"
  | "error"
  | "fault";

export type HjfyStatus =
  | { kind: "login-required" }
  | { kind: "idle"; state: "init"; info: string }
  | { kind: "active"; state: "start" | "processing"; info: string }
  | {
      kind: "finished";
      state: "finished";
      info: string;
    }
  | {
      kind: "failed";
      state: "failed" | "error" | "fault";
      info: string;
    };

export interface HjfyInfo {
  atomXML: string;
  hasSource: boolean;
}

export interface HjfyFiles {
  id: string;
  title: string;
  originalURL: string;
  translatedURL: string;
  sourceArchiveURL?: string;
  isDeepSeek: boolean;
}

export interface HjfyTransport {
  getText(url: string): Promise<string>;
  getJSON(url: string): Promise<unknown>;
  getBytes(url: string): Promise<Uint8Array>;
  postJSON?(
    url: string,
    body: unknown,
    idempotencyKey: string,
  ): Promise<unknown>;
  postPDF?(url: string, fileName: string, bytes: Uint8Array): Promise<unknown>;
}

export type HjfyErrorCode =
  | "invalid-base-url"
  | "invalid-response"
  | "remote-error"
  | "access-required"
  | "login-required"
  | "unlock-required"
  | "unlock-failed"
  | "submit-failed"
  | "missing-source"
  | "upload-failed"
  | "download-failed";

export class HjfyError extends Error {
  readonly code: HjfyErrorCode;
  readonly quoteId?: string;

  constructor(code: HjfyErrorCode, message: string, quoteId?: string) {
    super(message);
    this.name = "HjfyError";
    this.code = code;
    this.quoteId = quoteId;
  }
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function responseEnvelope(value: unknown): {
  status: number;
  data?: JsonRecord;
  message?: string;
} {
  if (!isRecord(value) || typeof value.status !== "number") {
    throw new HjfyError("invalid-response", "服务返回了无法识别的响应");
  }
  return {
    status: value.status,
    data: isRecord(value.data) ? value.data : undefined,
    message:
      typeof value.msg === "string"
        ? value.msg
        : typeof value.message === "string"
          ? value.message
          : undefined,
  };
}

export function normalizeServiceURL(value: string): string {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new HjfyError("invalid-base-url", "服务地址格式无效");
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new HjfyError(
      "invalid-base-url",
      "服务地址必须使用 HTTPS；本机开发地址可以使用 HTTP",
    );
  }
  url.pathname = url.pathname.replace(/\/+$/, "");
  url.search = "";
  url.hash = "";
  return url.toString().replace(/\/$/, "");
}

function requiredString(
  data: JsonRecord | undefined,
  field: string,
  context: string,
): string {
  const value = data?.[field];
  if (typeof value !== "string" || !value.trim()) {
    throw new HjfyError("invalid-response", `${context}响应缺少字段 ${field}`);
  }
  return value;
}

function optionalString(data: JsonRecord | undefined, field: string): string {
  const value = data?.[field];
  return typeof value === "string" ? value.trim() : "";
}

function endpointLabel(url: string): string {
  try {
    return new URL(url).pathname.split("/").filter(Boolean).pop() || "请求";
  } catch {
    return "请求";
  }
}

function accountRecord(raw: unknown): JsonRecord {
  if (!isRecord(raw)) throw new HjfyError("invalid-response", "账户响应无效");
  if (raw.status === 101 || raw.error === "LOGIN_REQUIRED") {
    throw new HjfyError("login-required", "请先登录账户");
  }
  if (typeof raw.status === "number" && raw.status !== 0) {
    throw new HjfyError("remote-error", "无法读取账户信息");
  }
  return isRecord(raw.data) ? raw.data : raw;
}

function accountNumber(value: unknown): number {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && !value.trim())
  ) {
    throw new HjfyError("invalid-response", "积分余额字段无效");
  }
  const result = Number(value);
  if (!Number.isFinite(result))
    throw new HjfyError("invalid-response", "积分余额字段无效");
  return result;
}

export class HjfyClient {
  readonly baseURL: string;
  private readonly transport: HjfyTransport;

  constructor(baseURL: string, transport: HjfyTransport) {
    this.baseURL = normalizeServiceURL(baseURL);
    this.transport = transport;
  }

  private endpoint(path: string): string {
    return `${this.baseURL}${path}`;
  }

  async getCreditBalance(): Promise<number> {
    const data = accountRecord(
      await this.transport.getJSON(this.endpoint("/api/billing/balance")),
    );
    if (!Array.isArray(data.balances))
      throw new HjfyError("invalid-response", "账户响应缺少积分余额");
    const credits = data.balances.find(
      (value) => isRecord(value) && value.resource === "translation_pages",
    );
    if (!isRecord(credits))
      throw new HjfyError("invalid-response", "账户响应缺少积分余额");
    return accountNumber(credits.available);
  }

  async getArxivPass(): Promise<{ active: boolean; expiresAt?: string }> {
    const data = accountRecord(
      await this.transport.getJSON(this.endpoint("/api/billing/arxiv-pass")),
    );
    if (typeof data.active !== "boolean")
      throw new HjfyError("invalid-response", "畅读卡状态字段无效");
    const expiresAt = data.expiresAt;
    if (
      expiresAt !== null &&
      expiresAt !== undefined &&
      (typeof expiresAt !== "string" || !Number.isFinite(Date.parse(expiresAt)))
    ) {
      throw new HjfyError("invalid-response", "畅读卡到期时间无效");
    }
    return {
      active: data.active,
      expiresAt: typeof expiresAt === "string" ? expiresAt : undefined,
    };
  }

  async getArxivAtom(identifier: ArxivIdentifier): Promise<string> {
    const url = new URL("https://export.arxiv.org/api/query");
    url.searchParams.set("id_list", identifier.id);
    url.searchParams.set("max_results", "1");
    const atomXML = await this.transport.getText(url.toString());
    if (!atomXML.trim()) {
      throw new HjfyError("invalid-response", "arXiv 未返回论文元数据");
    }
    return atomXML;
  }

  async getInfo(identifier: ArxivIdentifier): Promise<HjfyInfo> {
    const raw = await this.transport.getJSON(
      this.endpoint(`/api/arxivInfo/${encodeURIComponent(identifier.apiId)}`),
    );
    const envelope = responseEnvelope(raw);
    if (envelope.status !== 0) {
      throw new HjfyError(
        "remote-error",
        envelope.message || "无法读取 arXiv 元数据",
      );
    }
    const hasSource =
      envelope.data?.hasSrc === undefined || Boolean(envelope.data.hasSrc);
    return {
      atomXML: hasSource
        ? requiredString(envelope.data, "meta", "arxivInfo")
        : optionalString(envelope.data, "meta"),
      hasSource,
    };
  }

  async uploadPDF(
    fileName: string,
    bytes: Uint8Array,
  ): Promise<
    | { kind: "login-required" }
    | { kind: "file"; id: string }
    | { kind: "arxiv"; id: string }
  > {
    if (!this.transport.postPDF) {
      throw new HjfyError("upload-failed", "当前传输层不支持 PDF 上传");
    }
    const raw = await this.transport.postPDF(
      this.endpoint("/api/uploadFiles"),
      fileName,
      bytes,
    );
    const envelope = responseEnvelope(raw);
    if (envelope.status === 101) return { kind: "login-required" };
    if (envelope.status === 302 && isRecord(raw)) {
      const id = raw.arxivId;
      if (typeof id === "string" && id.trim()) {
        return { kind: "arxiv", id: id.trim() };
      }
      throw new HjfyError("invalid-response", "上传响应缺少 arxivId");
    }
    if (envelope.status !== 0) {
      throw new HjfyError("upload-failed", envelope.message || "PDF 上传失败");
    }
    return {
      kind: "file",
      id: requiredString(envelope.data, "fileKey", "uploadFiles"),
    };
  }

  async submitTranslation(
    id: string,
    key: string,
  ): Promise<"submitted" | "login-required"> {
    if (!this.transport.postJSON) {
      throw new HjfyError("submit-failed", "当前传输层不支持提交翻译");
    }
    const raw = await this.transport.postJSON(
      this.endpoint(`/api/arxivTranslate/${encodeURIComponent(id)}`),
      {},
      key,
    );
    const envelope = responseEnvelope(raw);
    if (envelope.status === 101) return "login-required";
    if (envelope.status !== 0) {
      throw new HjfyError(
        "submit-failed",
        envelope.message || "提交翻译失败，请在网站查看详情",
      );
    }
    return "submitted";
  }

  async unlockTranslation(
    id: string,
    quoteId: string,
    key: string,
  ): Promise<void> {
    if (!quoteId.trim() || !key.trim() || !this.transport.postJSON) {
      throw new HjfyError("unlock-failed", "解锁报价不可用，请在网站确认");
    }
    const raw = await this.transport.postJSON(
      this.endpoint(`/api/arxivUnlock/${encodeURIComponent(id)}`),
      { quoteId },
      key,
    );
    const envelope = responseEnvelope(raw);
    if (envelope.status === 101)
      throw new HjfyError("unlock-failed", "请在网站登录后解锁全文");
    if (envelope.status !== 0)
      throw new HjfyError(
        "unlock-failed",
        envelope.message || "自动解锁未成功，请在网站确认余额和权限",
      );
  }

  async getStatus(
    identifier: ArxivIdentifier | string,
    kind: "arxiv" | "file" = "arxiv",
  ): Promise<HjfyStatus> {
    const id = typeof identifier === "string" ? identifier : identifier.apiId;
    const raw = await this.transport.getJSON(
      this.endpoint(`/api/${kind}Status/${encodeURIComponent(id)}`),
    );
    const envelope = responseEnvelope(raw);
    if (envelope.status === 101) return { kind: "login-required" };
    if (envelope.status !== 0 || !envelope.data) {
      throw new HjfyError(
        "remote-error",
        envelope.message || "无法读取翻译状态",
      );
    }

    const state = envelope.data.status;
    const info =
      typeof envelope.data.info === "string" ? envelope.data.info : "";
    if (state === "finished") {
      return { kind: "finished", state, info };
    }
    if (envelope.data.pending === true) {
      return {
        kind: "active",
        state: "processing",
        info: info || "任务已提交，等待翻译",
      };
    }
    if (state === "init") return { kind: "idle", state, info };
    if (state === "failed" || state === "error" || state === "fault") {
      return { kind: "failed", state, info };
    }
    if (state === "start" || state === "processing") {
      return { kind: "active", state, info };
    }
    throw new HjfyError(
      "invalid-response",
      `无法识别的翻译状态: ${String(state)}`,
    );
  }

  async getFiles(
    identifier: ArxivIdentifier | string,
    kind: "arxiv" | "file" = "arxiv",
  ): Promise<HjfyFiles> {
    const id = typeof identifier === "string" ? identifier : identifier.apiId;
    const raw = await this.transport.getJSON(
      this.endpoint(`/api/${kind}Files/${encodeURIComponent(id)}`),
    );
    const envelope = responseEnvelope(raw);
    if (envelope.status !== 0) {
      throw new HjfyError(
        "remote-error",
        envelope.message || "无法读取翻译结果",
      );
    }
    if (
      envelope.data?.isPreview === true ||
      (envelope.data?.unlocked === false &&
        envelope.data?.canReadFullPdf === false)
    ) {
      throw new HjfyError(
        "unlock-required",
        "译文尚未解锁，请在网站确认访问权限后重试",
        isRecord(envelope.data?.unlockQuote)
          ? optionalString(envelope.data.unlockQuote, "id")
          : undefined,
      );
    }
    return {
      id:
        kind === "file"
          ? optionalString(envelope.data, "id") || id
          : requiredString(envelope.data, "id", `${kind}Files`),
      title: optionalString(envelope.data, "title"),
      originalURL: requiredString(envelope.data, "origin", `${kind}Files`),
      translatedURL: requiredString(envelope.data, "zhCN", `${kind}Files`),
      sourceArchiveURL:
        typeof envelope.data?.zhCNTar === "string"
          ? envelope.data.zhCNTar
          : undefined,
      isDeepSeek: envelope.data?.isDeepSeek === true,
    };
  }

  async downloadTranslatedPDF(url: string): Promise<Uint8Array> {
    try {
      const bytes = await this.transport.getBytes(url);
      if (!bytes.byteLength) {
        throw new HjfyError("download-failed", "下载的 PDF 文件为空");
      }
      return bytes;
    } catch (error) {
      if (error instanceof HjfyError) throw error;
      throw new HjfyError("download-failed", "下载中文 PDF 失败");
    }
  }

  paperURL(identifier: ArxivIdentifier): string {
    return this.endpoint(`/arxiv/${encodeURIComponent(identifier.apiId)}`);
  }

  fileURL(id: string): string {
    return this.endpoint(`/file/${encodeURIComponent(id)}`);
  }
}

export function encodePDFMultipart(
  fileName: string,
  bytes: Uint8Array,
  boundary: string,
): Uint8Array {
  const encoder = new TextEncoder();
  const safeName = fileName.replace(/[\r\n"]/g, "_");
  const prefix = encoder.encode(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${safeName}"\r\nContent-Type: application/pdf\r\n\r\n`,
  );
  const middle = encoder.encode(
    `\r\n--${boundary}\r\nContent-Disposition: form-data; name="fileName"\r\n\r\n${fileName}\r\n--${boundary}--\r\n`,
  );
  const body = new Uint8Array(prefix.length + bytes.length + middle.length);
  body.set(prefix);
  body.set(bytes, prefix.length);
  body.set(middle, prefix.length + bytes.length);
  return body;
}

export function createZoteroTransport(): HjfyTransport {
  async function request(
    url: string,
    responseType: "text" | "arraybuffer",
    timeout: number,
    code: HjfyErrorCode,
    acceptAuth = false,
  ) {
    try {
      return await Zotero.HTTP.request("GET", url, {
        responseType,
        timeout,
        successCodes: acceptAuth ? [200, 401, 403] : undefined,
        errorDelayIntervals: [1_000, 2_000, 5_000],
        errorDelayMax: 10_000,
      });
    } catch (error) {
      const statusMatch =
        error instanceof Error
          ? error.message.match(/status code (\d+)/i)
          : null;
      const detail = statusMatch
        ? `HTTP ${statusMatch[1]}`
        : error instanceof Error && /timed? out|timeout/i.test(error.message)
          ? "请求超时"
          : "网络请求失败";
      throw new HjfyError(code, `${endpointLabel(url)} ${detail}`);
    }
  }

  return {
    async getText(url) {
      const xhr = await request(url, "text", 30_000, "remote-error");
      return xhr.responseText || "";
    },
    async getJSON(url) {
      const xhr = await request(url, "text", 30_000, "remote-error", true);
      if (xhr.status === 401) return { status: 101 };
      if (xhr.status === 403)
        throw new HjfyError(
          "access-required",
          "访问被拒绝，请在网站确认登录和访问权限",
        );
      try {
        return JSON.parse(xhr.responseText || "");
      } catch {
        throw new HjfyError("invalid-response", "服务返回了无效 JSON");
      }
    },
    async getBytes(url) {
      const xhr = await request(url, "arraybuffer", 60_000, "download-failed");
      const response = xhr.response as unknown;
      if (!response || typeof response !== "object") {
        throw new HjfyError("download-failed", "服务未返回二进制 PDF");
      }
      if (ArrayBuffer.isView(response)) {
        return new Uint8Array(
          response.buffer,
          response.byteOffset,
          response.byteLength,
        ).slice();
      }
      if ("byteLength" in response && typeof response.byteLength === "number") {
        return new Uint8Array(response as ArrayBuffer);
      }
      throw new HjfyError("download-failed", "服务未返回二进制 PDF");
    },
    async postJSON(url, body, idempotencyKey) {
      try {
        const xhr = await Zotero.HTTP.request("POST", url, {
          body: JSON.stringify(body),
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": idempotencyKey,
          },
          responseType: "text",
          timeout: 30_000,
          errorDelayMax: 0,
          logBodyLength: 0,
          successCodes: [200, 201, 202, 400, 401, 402, 403, 409, 422, 429],
        });
        if (xhr.status === 401) return { status: 101 };
        if (xhr.status === 403)
          throw new HjfyError(
            "access-required",
            "请求被拒绝，请在网站确认登录和访问权限",
          );
        try {
          const parsed: unknown = JSON.parse(xhr.responseText || "");
          if (xhr.status >= 400) {
            return {
              status: xhr.status,
              msg: isRecord(parsed)
                ? optionalString(parsed, "msg") ||
                  optionalString(parsed, "message") ||
                  `HTTP ${xhr.status}`
                : `HTTP ${xhr.status}`,
            };
          }
          return parsed;
        } catch {
          throw new HjfyError("invalid-response", "提交服务返回了无效 JSON");
        }
      } catch (error) {
        if (error instanceof HjfyError) throw error;
        throw new HjfyError(
          "submit-failed",
          "提交结果未知，请重试或在网站确认任务状态",
        );
      }
    },
    async postPDF(url, fileName, bytes) {
      const boundary = `arxiv2zh-${crypto.randomUUID()}`;
      try {
        const xhr = await Zotero.HTTP.request("POST", url, {
          body: encodePDFMultipart(fileName, bytes, boundary),
          headers: {
            "Content-Type": `multipart/form-data; boundary=${boundary}`,
          },
          responseType: "text",
          timeout: 120_000,
          errorDelayMax: 0,
          logBodyLength: 0,
        });
        try {
          return JSON.parse(xhr.responseText || "");
        } catch {
          throw new HjfyError("invalid-response", "上传服务返回了无效 JSON");
        }
      } catch (error) {
        if (error instanceof HjfyError) throw error;
        throw new HjfyError("upload-failed", "PDF 上传网络请求失败");
      }
    },
  };
}
