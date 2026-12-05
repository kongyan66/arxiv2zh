export type TaskStatus =
  | "waiting-login"
  | "waiting-unlock"
  | "queued"
  | "translating"
  | "downloading"
  | "importing"
  | "completed"
  | "failed"
  | "stopped";

export interface TranslationTask {
  id: string;
  dedupeKey: string;
  arxivId: string;
  baseArxivId: string;
  libraryID: number;
  targetItemID?: number;
  attachmentID?: number;
  title?: string;
  sourceURL: string;
  mode?: "arxiv" | "file";
  sourceAttachmentID?: number;
  sourceFileName?: string;
  remoteKind?: "arxiv" | "file";
  remoteID?: string;
  submissionKey?: string;
  submittedAt?: string;
  remoteFailed?: boolean;
  unlockKey?: string;
  unlockQuoteId?: string;
  unlockTarget?: string;
  unlockAttemptedAt?: string;
  unlockSubmitted?: boolean;
  unlockDetail?: string;
  stage?: "metadata" | "submit" | "translation" | "download" | "import";
  remoteState?: string;
  status: TaskStatus;
  detail: string;
  error?: string;
  attempts: number;
  forceDownload: boolean;
  batchID?: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  completedAt?: string;
}

const TERMINAL_STATES = new Set<TaskStatus>(["completed", "failed", "stopped"]);

export function isTerminalTask(status: TaskStatus): boolean {
  return TERMINAL_STATES.has(status);
}

export function taskDedupeKey(
  libraryID: number,
  targetItemID: number | undefined,
  baseArxivId: string,
  sourceAttachmentID?: number,
): string {
  const source = baseArxivId
    ? baseArxivId.toLowerCase()
    : `file:${sourceAttachmentID ?? "missing"}`;
  return `${libraryID}:${targetItemID ?? "new"}:${source}`;
}

export function createTranslationTask(input: {
  arxivId: string;
  baseArxivId: string;
  libraryID: number;
  targetItemID?: number;
  sourceURL: string;
  mode?: "arxiv" | "file";
  sourceAttachmentID?: number;
  sourceFileName?: string;
  forceDownload?: boolean;
  batchID?: string;
  now?: Date;
  random?: string;
}): TranslationTask {
  const now = input.now || new Date();
  const timestamp = now.toISOString();
  return {
    id: `${now.getTime()}-${input.random || Math.random().toString(36).slice(2, 10)}`,
    dedupeKey: taskDedupeKey(
      input.libraryID,
      input.targetItemID,
      input.baseArxivId,
      input.sourceAttachmentID,
    ),
    arxivId: input.arxivId,
    baseArxivId: input.baseArxivId,
    libraryID: input.libraryID,
    targetItemID: input.targetItemID,
    sourceURL: input.sourceURL,
    mode: input.mode || "arxiv",
    sourceAttachmentID: input.sourceAttachmentID,
    sourceFileName: input.sourceFileName,
    status: "queued",
    detail: "等待处理",
    attempts: 0,
    forceDownload: input.forceDownload === true,
    batchID: input.batchID,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function updateTask(
  task: TranslationTask,
  status: TaskStatus,
  detail: string,
  now = new Date(),
): TranslationTask {
  const timestamp = now.toISOString();
  return {
    ...task,
    status,
    detail,
    updatedAt: timestamp,
    startedAt: task.startedAt || (status !== "queued" ? timestamp : undefined),
    completedAt: isTerminalTask(status) ? timestamp : undefined,
  };
}
