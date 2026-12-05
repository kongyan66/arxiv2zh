import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { createTranslationTask } from "../../src/modules/taskTypes.ts";
import type { TaskManager as Manager } from "../../src/modules/taskManager.ts";

const bundled = await build({
  entryPoints: ["src/modules/taskManager.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
  define: { __env__: '"production"' },
});
const { TaskManager } = await import(
  `data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`
);
const pdf = new TextEncoder().encode("%PDF-1.7\nbody\n%%EOF");

for (const scenario of [
  "initial",
  "finished",
  "processing",
  "login",
  "submission-timeout",
  "remote-failure",
  "processing-failure",
  "download-failure",
  "file-lookup-failure",
  "stop",
]) {
  test(`arXiv task lifecycle: ${scenario}`, async () => {
    const globals = globalThis as { Zotero?: unknown };
    const previous = globals.Zotero;
    let posts = 0,
      queries = 0,
      imports = 0,
      opened = 0,
      downloads = 0;
    const keys: string[] = [];
    let timedOut = false;
    let manager: Manager;
    globals.Zotero = {
      Items: { get: () => ({ id: 1, libraryID: 1 }) },
      Promise: {
        delay: async () => {
          await new Promise((r) => setTimeout(r, 1));
        },
      },
    };
    const task = {
      ...createTranslationTask({
        arxivId: "2612.04209",
        baseArxivId: "2612.04209",
        libraryID: 1,
        targetItemID: 1,
        sourceURL: "https://hjfy.top/arxiv/2612.04209",
        mode: "file",
        sourceFileName: "paper.pdf",
      }),
      remoteID: "2612.04209",
      remoteKind: "arxiv" as const,
    };
    const client = {
      paperURL: () => task.sourceURL,
      async getStatus() {
        queries++;
        if (scenario === "login" && queries === 1)
          return { kind: "login-required" };
        if (scenario === "stop") {
          await manager.stop(task.id);
          return { kind: "failed", state: "failed", info: "正在翻译" };
        }
        if (
          scenario === "finished" ||
          (posts > 0 &&
            !(scenario === "remote-failure" && posts === 1) &&
            !(scenario === "login" && posts === 1))
        )
          return { kind: "finished", state: "finished", info: "" };
        if (scenario === "processing-failure" && posts === 0)
          return queries === 1
            ? { kind: "active", state: "processing", info: "翻译中" }
            : { kind: "failed", state: "failed", info: "正在翻译" };
        if (scenario === "processing")
          return queries === 1
            ? { kind: "active", state: "processing", info: "翻译中" }
            : { kind: "finished", state: "finished", info: "" };
        if (scenario === "remote-failure" && posts === 1)
          return { kind: "failed", state: "failed", info: "正在翻译" };
        return { kind: "idle", state: "init", info: "" };
      },
      async submitTranslation(_id: string, key: string) {
        posts++;
        keys.push(key);
        if (scenario === "login" && posts === 1) return "login-required";
        if (scenario === "submission-timeout" && !timedOut) {
          timedOut = true;
          posts--;
          throw new Error("timeout");
        }
        return "submitted";
      },
      async getFiles() {
        if (scenario === "file-lookup-failure") {
          // The real client's permission error is covered in hjfyClient tests.
          throw new Error("译文尚未解锁");
        }
        return {
          translatedURL: "https://example.test/result.pdf",
          title: "Paper",
        };
      },
      async downloadTranslatedPDF() {
        downloads++;
        if (scenario === "download-failure" && downloads === 1)
          throw new Error("download error");
        return pdf;
      },
    };
    let saved: (typeof task)[] = [];
    manager = new TaskManager({
      getClient: () => client,
      getPollIntervalSeconds: () => 5,
      getHistoryRetentionDays: () => 7,
      getOpenAfterSingle: () => false,
      store: {
        load: async () => [task],
        prune: (v: unknown) => v,
        save: async (v: (typeof task)[]) => {
          saved = structuredClone(v);
        },
      } as never,
      session: {
        openForTask: () => {
          opened++;
        },
        closeTaskLogin: () => {},
        closeAll: () => {},
      } as never,
      importer: {
        importPDF: async () => {
          imports++;
          return { id: 3 };
        },
      } as never,
    });
    async function terminal() {
      for (let i = 0; i < 300; i++) {
        const t = manager.getTasks()[0];
        if (t && ["failed", "completed", "stopped"].includes(t.status))
          return t;
        await new Promise((r) => setTimeout(r, 2));
      }
      throw new Error("task timed out");
    }
    try {
      await manager.initialize();
      let result = await terminal();
      if (scenario === "stop") {
        assert.equal(result.status, "stopped");
        assert.equal(posts, 0);
        return;
      }
      if (
        [
          "submission-timeout",
          "remote-failure",
          "processing-failure",
          "download-failure",
        ].includes(scenario)
      ) {
        assert.equal(result.status, "failed");
        if (scenario === "remote-failure")
          assert.match(result.error!, /服务端报告翻译失败/);
        if (scenario === "processing-failure") assert.equal(posts, 0);
        const savedKey = result.submissionKey;
        if (scenario === "submission-timeout") {
          // Simulate a restart after the request outcome was lost.
          manager.destroy();
          Object.assign(task, saved[0], { status: "queued" });
          manager = new TaskManager({
            getClient: () => client,
            getPollIntervalSeconds: () => 5,
            getHistoryRetentionDays: () => 7,
            getOpenAfterSingle: () => false,
            store: {
              load: async () => [task],
              prune: (v: unknown) => v,
              save: async () => {},
            } as never,
            session: { closeTaskLogin: () => {}, closeAll: () => {} } as never,
            importer: {
              importPDF: async () => {
                imports++;
                return { id: 3 };
              },
            } as never,
          });
          await manager.initialize();
        } else {
          await manager.retry(task.id);
          await manager.retry(task.id);
        }
        result = await terminal();
        if (scenario === "submission-timeout") assert.equal(keys[1], savedKey);
        if (scenario === "remote-failure") assert.notEqual(keys[1], savedKey);
        if (scenario === "download-failure") assert.equal(posts, 1);
      }
      if (scenario === "file-lookup-failure") {
        assert.equal(result.status, "failed");
        assert.equal(downloads, 0);
        assert.equal(imports, 0);
        return;
      }
      assert.equal(result.status, "completed", result.error);
      assert.equal(imports, 1);
      if (["finished", "processing"].includes(scenario)) assert.equal(posts, 0);
      if (scenario === "login") {
        assert.equal(opened, 2);
        assert.equal(keys[0], keys[1]);
      }
    } finally {
      manager.destroy();
      globals.Zotero = previous;
    }
  });
}
