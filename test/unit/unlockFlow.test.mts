import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import {
  createTranslationTask,
  isTerminalTask,
} from "../../src/modules/taskTypes.ts";
import type { TaskManager as Manager } from "../../src/modules/taskManager.ts";

// Bundle the manager and client together so their error classes share identity,
// just as they do in the production plugin.
const result = await build({
  stdin: {
    contents:
      'export {TaskManager} from "./src/modules/taskManager"; export {HjfyClient,HjfyError} from "./src/modules/hjfyClient";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
  define: { __env__: '"production"' },
});
const { TaskManager, HjfyClient, HjfyError } = await import(
  `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`
);

for (const scenario of ["unlock", "restart", "stop", "network", "forbidden"]) {
  test(`waits for user unlock: ${scenario}`, async () => {
    const previous = (globalThis as { Zotero?: unknown }).Zotero;
    let locked = true,
      fileChecks = 0,
      opens = 0,
      downloads = 0,
      imports = 0,
      closed = 0;
    const states: string[] = [];
    const task = {
      ...createTranslationTask({
        arxivId: "2602.23893",
        baseArxivId: "2602.23893",
        libraryID: 1,
        targetItemID: 1,
        sourceURL: "https://hjfy.top/arxiv/2602.23893",
        mode: "file",
        sourceFileName: "paper.pdf",
      }),
      remoteID: "2602.23893",
      remoteKind: "arxiv" as const,
      status: "translating" as const,
    };
    let saved: unknown[] = [task];
    (globalThis as { Zotero?: unknown }).Zotero = {
      Items: { get: () => ({ id: 1, libraryID: 1 }) },
      Promise: {
        delay: async () => {
          await new Promise((r) => setTimeout(r, 2));
        },
      },
    };
    const client = new HjfyClient("https://hjfy.top", {
      getText: async () => "",
      async getJSON(url: string) {
        if (url.includes("Status"))
          return { status: 0, data: { status: "finished" } };
        fileChecks++;
        if (scenario === "network" && fileChecks === 2)
          throw new HjfyError("remote-error", "HTTP 503");
        if (scenario === "forbidden" && fileChecks === 2)
          throw new HjfyError("access-required", "HTTP 403");
        return {
          status: 0,
          data: {
            id: "2602.23893",
            origin: "https://files/original.pdf",
            zhCN: "https://files/translated.pdf",
            isPreview: locked,
            unlocked: !locked,
            canReadFullPdf: !locked,
          },
        };
      },
      async getBytes() {
        assert.equal(locked, false);
        downloads++;
        return new TextEncoder().encode("%PDF-1.7\nbody\n%%EOF");
      },
      async postJSON() {
        throw new Error("must not submit or unlock automatically");
      },
    });
    function createManager(): Manager {
      const manager = new TaskManager({
        getClient: () => client,
        getPollIntervalSeconds: () => 5,
        getHistoryRetentionDays: () => 7,
        getOpenAfterSingle: () => false,
        store: {
          load: async () => saved,
          prune: (v: unknown) => v,
          save: async (v: unknown[]) => {
            saved = structuredClone(v);
          },
        } as never,
        session: {
          openForTask: (url: string) => {
            assert.equal(url, task.sourceURL);
            opens++;
          },
          closeTaskLogin: () => {
            closed++;
          },
          closeAll: () => {},
        } as never,
        importer: {
          importPDF: async () => {
            imports++;
            return { id: 3 };
          },
        } as never,
      });
      manager.subscribe((t) => states.push(t.status));
      return manager;
    }
    let manager = createManager();
    async function until(predicate: () => boolean) {
      for (let i = 0; i < 500; i++) {
        if (predicate()) return;
        await new Promise((r) => setTimeout(r, 2));
      }
      throw new Error("unlock flow did not settle");
    }
    try {
      await manager.initialize();
      await until(() => manager.getTasks()[0]?.status === "waiting-unlock");
      assert.equal(isTerminalTask(manager.getTasks()[0].status), false);
      assert.equal(downloads, 0);
      assert.equal(imports, 0);
      assert.equal(opens, 1);
      assert.equal(closed, 0);
      assert.equal(manager.getTasks()[0].completedAt, undefined);
      assert.equal(manager.getTasks()[0].error, undefined);
      if (scenario === "restart") {
        manager.destroy();
        await new Promise((r) => setTimeout(r, 8));
        assert.equal((saved[0] as { status: string }).status, "waiting-unlock");
        locked = false;
        manager = createManager();
        await manager.initialize();
      } else if (scenario === "stop") {
        await manager.stop(task.id);
        locked = false;
        await new Promise((r) => setTimeout(r, 8));
        assert.equal(manager.getTasks()[0].status, "stopped");
        assert.equal(downloads, 0);
        return;
      } else if (scenario === "forbidden") {
        await until(() => manager.getTasks()[0].status === "failed");
        assert.equal(downloads, 0);
        return;
      } else {
        // Allow several checks (and a transient failure), while the user has not
        // unlocked. The website must not be closed or repeatedly reopened.
        await until(() => fileChecks >= 3);
        assert.equal(opens, 1);
        assert.equal(closed, 0);
        assert.equal(downloads, 0);
        locked = false;
      }
      await until(() => manager.getTasks()[0].status === "completed");
      assert.equal(downloads, 1);
      assert.equal(imports, 1);
      assert.equal(opens, 1);
      assert.ok(closed >= 1);
      assert.equal(states.includes("failed"), false);
    } finally {
      manager.destroy();
      (globalThis as { Zotero?: unknown }).Zotero = previous;
    }
  });
}
