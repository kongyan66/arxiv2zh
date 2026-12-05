import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { createTranslationTask } from "../../src/modules/taskTypes.ts";
import type { TaskManager as Manager } from "../../src/modules/taskManager.ts";

const built = await build({
  stdin: {
    contents:
      'export {TaskManager} from "./src/modules/taskManager"; export {HjfyClient} from "./src/modules/hjfyClient"; export {registerPrefsScripts} from "./src/modules/preferenceScript";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
  define: { __env__: '"production"' },
});
const { TaskManager, HjfyClient, registerPrefsScripts } = await import(
  `data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString("base64")}`
);

for (const scenario of [
  "enabled",
  "disabled",
  "missing-quote",
  "insufficient-credits",
  "timeout",
  "restart",
  "batch",
  "toggle-off",
  "already-unlocked",
  "accepted-timeout",
]) {
  test(`automatic full-text unlock: ${scenario}`, async () => {
    const previous = (globalThis as { Zotero?: unknown }).Zotero;
    let enabled = scenario !== "disabled",
      unlocked = scenario === "already-unlocked",
      opens = 0,
      unlocks = 0,
      imports = 0;
    const states: string[] = [];
    const keys: string[] = [];
    const draft = () => ({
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
    });
    let saved: unknown[] = [draft()];
    if (scenario === "batch")
      saved.push({ ...draft(), id: "second-task", targetItemID: 2 });
    (globalThis as { Zotero?: unknown }).Zotero = {
      Items: { get: (id: number) => ({ id, libraryID: 1 }) },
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
        return {
          status: 0,
          data: {
            id: "2602.23893",
            origin: "https://files/original.pdf",
            zhCN: "https://files/translated.pdf",
            isPreview: !unlocked,
            unlocked,
            canReadFullPdf: unlocked,
            unlockQuote:
              scenario === "missing-quote" ? null : { id: "quote-id" },
          },
        };
      },
      async getBytes() {
        assert.equal(unlocked, true);
        return new TextEncoder().encode("%PDF-1.7\nbody\n%%EOF");
      },
      async postJSON(url: string, body: unknown, key: string) {
        assert.equal(url, "https://hjfy.top/api/arxivUnlock/2602.23893");
        assert.deepEqual(body, { quoteId: "quote-id" });
        assert.ok(key);
        keys.push(key);
        unlocks++;
        const persisted = saved as {
          unlockKey?: string;
          unlockAttemptedAt?: string;
          unlockQuoteId?: string;
        }[];
        assert.ok(
          persisted.some(
            (t) =>
              t.unlockKey === key &&
              t.unlockAttemptedAt &&
              t.unlockQuoteId === "quote-id",
          ),
          "persist before spending request",
        );
        if (scenario === "insufficient-credits")
          return { status: 400, msg: "积分不足" };
        if (scenario === "timeout" || scenario === "restart")
          throw new Error("response lost");
        unlocked = true;
        if (scenario === "accepted-timeout")
          throw new Error("response lost after success");
        return { status: 0, data: { unlocked: true } };
      },
    });
    function managerFactory(): Manager {
      const manager = new TaskManager({
        getClient: () => client,
        getPollIntervalSeconds: () => 5,
        getHistoryRetentionDays: () => 7,
        getOpenAfterSingle: () => false,
        getAutoUnlock: () => enabled,
        store: {
          load: async () => saved,
          prune: (v: unknown) => v,
          save: async (v: unknown[]) => {
            saved = structuredClone(v);
            if (
              scenario === "toggle-off" &&
              (v as { unlockAttemptedAt?: string }[]).some(
                (t) => t.unlockAttemptedAt,
              )
            )
              enabled = false;
          },
        } as never,
        session: {
          openForTask: () => {
            opens++;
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
      manager.subscribe((t) => states.push(t.status));
      return manager;
    }
    let manager = managerFactory();
    async function until(predicate: () => boolean) {
      for (let i = 0; i < 500; i++) {
        if (predicate()) return;
        await new Promise((r) => setTimeout(r, 2));
      }
      throw new Error("auto unlock did not settle");
    }
    try {
      await manager.initialize();
      if (
        ["enabled", "batch", "already-unlocked", "accepted-timeout"].includes(
          scenario,
        )
      ) {
        await until(() =>
          manager.getTasks().every((t) => t.status === "completed"),
        );
        assert.equal(unlocks, scenario === "already-unlocked" ? 0 : 1);
        assert.equal(imports, scenario === "batch" ? 2 : 1);
        assert.equal(opens, 0);
      } else {
        await until(() => opens > 0);
        await new Promise((r) => setTimeout(r, 12));
        assert.equal(manager.getTasks()[0].status, "waiting-unlock");
        assert.equal(
          unlocks,
          ["disabled", "missing-quote", "toggle-off"].includes(scenario)
            ? 0
            : 1,
        );
        if (scenario === "insufficient-credits")
          assert.match(manager.getTasks()[0].detail, /积分不足/);
        if (scenario === "restart") {
          manager.destroy();
          await new Promise((r) => setTimeout(r, 8));
          manager = managerFactory();
          await manager.initialize();
          await until(() => opens > 1);
          await new Promise((r) => setTimeout(r, 12));
          assert.equal(unlocks, 1, "restart must not spend again");
        }
        if (scenario === "toggle-off") {
          // The preference was disabled while the pre-request save yielded.
          await new Promise((r) => setTimeout(r, 8));
          assert.equal(unlocks, 0);
        }
        unlocked = true;
        await until(() => manager.getTasks()[0].status === "completed");
        assert.equal(imports, 1);
      }
      assert.equal(states.includes("failed"), false);
      assert.equal(new Set(keys).size, keys.length);
    } finally {
      manager.destroy();
      (globalThis as { Zotero?: unknown }).Zotero = previous;
    }
  });
}

test("auto unlock setting loads and persists an explicit opt-in", async () => {
  const previous = (globalThis as { Zotero?: unknown }).Zotero;
  const prefs = new Map<string, unknown>();
  const listeners = new Map<string, () => void>();
  const checkbox = {
    checked: true,
    addEventListener: (event: string, listener: () => void) =>
      listeners.set(event, listener),
  };
  (globalThis as { Zotero?: unknown }).Zotero = {
    Prefs: {
      get: (key: string) => prefs.get(key),
      set: (key: string, value: unknown) => prefs.set(key, value),
    },
  };
  try {
    const window = {
      document: {
        getElementById: (id: string) =>
          id === "arxiv2zh-auto-unlock" ? checkbox : null,
      },
    };
    await registerPrefsScripts(window);
    assert.equal(checkbox.checked, false);
    checkbox.checked = true;
    listeners.get("change")!();
    assert.equal(prefs.get("extensions.zotero.arxiv2zh.autoUnlock"), true);
    await registerPrefsScripts(window);
    assert.equal(checkbox.checked, true);
    checkbox.checked = false;
    listeners.get("change")!();
    assert.equal(prefs.get("extensions.zotero.arxiv2zh.autoUnlock"), false);
  } finally {
    (globalThis as { Zotero?: unknown }).Zotero = previous;
  }
});
