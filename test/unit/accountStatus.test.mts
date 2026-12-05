import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
const built = await build({
  stdin: {
    contents:
      'export {HjfyClient,HjfyError} from "./src/modules/hjfyClient"; export {registerAccountStatus} from "./src/modules/accountStatusPreferences";',
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const { HjfyClient, HjfyError, registerAccountStatus } = await import(
  `data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString("base64")}`
);
function clientFor(value: unknown) {
  return new HjfyClient("https://hjfy.top", {
    getText: async () => "",
    getBytes: async () => new Uint8Array(),
    getJSON: async () => value,
  });
}

test("reads the account's available translation credits without confusing resources", async () => {
  for (const available of [477, "477", 0])
    assert.equal(
      await clientFor({
        balances: [
          { resource: "characters", available: 9000 },
          { resource: "translation_pages", available },
        ],
      }).getCreditBalance(),
      Number(available),
    );
  for (const available of [null, undefined, "", true, "NaN", Infinity])
    await assert.rejects(
      clientFor({
        balances: [{ resource: "translation_pages", available }],
      }).getCreditBalance(),
    );
  await assert.rejects(clientFor({ balances: [] }).getCreditBalance());
});
test("distinguishes active, expired, inactive and unavailable membership", async () => {
  for (const active of [true, false])
    assert.deepEqual(
      await clientFor({
        active,
        expiresAt: "2026-12-31T00:00:00Z",
      }).getArxivPass(),
      { active, expiresAt: "2026-12-31T00:00:00Z" },
    );
  assert.deepEqual(
    await clientFor({ active: false, expiresAt: null }).getArxivPass(),
    { active: false, expiresAt: undefined },
  );
  for (const value of [
    {},
    { active: "false" },
    { active: true, expiresAt: "bad-date" },
  ])
    await assert.rejects(clientFor(value).getArxivPass());
});
test("account endpoints use the configured host and recognize authentication failures", async () => {
  const urls: string[] = [];
  const client = new HjfyClient("https://example.test", {
    getText: async () => "",
    getBytes: async () => new Uint8Array(),
    getJSON: async (url: string) => {
      urls.push(url);
      return { status: 101 };
    },
  });
  await assert.rejects(
    client.getCreditBalance(),
    (error: unknown) =>
      error instanceof HjfyError && error.code === "login-required",
  );
  await assert.rejects(
    client.getArxivPass(),
    (error: unknown) =>
      error instanceof HjfyError && error.code === "login-required",
  );
  assert.deepEqual(urls, [
    "https://example.test/api/billing/balance",
    "https://example.test/api/billing/arxiv-pass",
  ]);
  await assert.rejects(
    clientFor({ error: "LOGIN_REQUIRED" }).getArxivPass(),
    /请先登录/,
  );
});

class FakeElement {
  textContent = "";
  disabled = false;
  attributes = new Map<string, string>();
  listeners = new Map<string, Set<() => void>>();
  setAttribute(key: string, value: string) {
    this.attributes.set(key, value);
  }
  removeAttribute(key: string) {
    this.attributes.delete(key);
  }
  addEventListener(event: string, listener: () => void) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(listener);
  }
  removeEventListener(event: string, listener: () => void) {
    this.listeners.get(event)?.delete(listener);
  }
  fire(event: string) {
    for (const listener of this.listeners.get(event) || []) listener();
  }
  get id() {
    return this.attributes.get("data-l10n-id");
  }
  get args() {
    return JSON.parse(this.attributes.get("data-l10n-args") || "{}");
  }
}
function surface() {
  const balance = new FakeElement(),
    pass = new FakeElement(),
    button = new FakeElement(),
    events = new FakeElement();
  const elements = new Map([
    ["arxiv2zh-credit-balance", balance],
    ["arxiv2zh-arxiv-pass", pass],
    ["arxiv2zh-refresh-account", button],
  ]);
  const window = {
    document: { getElementById: (id: string) => elements.get(id) || null },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  };
  return { balance, pass, button, events, window };
}
async function until(predicate: () => boolean) {
  for (let i = 0; i < 150; i++) {
    if (predicate()) return;
    await new Promise((r) => setTimeout(r, 2));
  }
  throw new Error("account UI did not settle");
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

test("account fields load separately and refresh without rendering errors as zero", async () => {
  const ui = surface();
  let balance = 477,
    fail = true;
  const client = {
    getCreditBalance: async () => {
      if (fail) throw new Error("HTTP 503");
      return balance;
    },
    getArxivPass: async () => ({
      active: true,
      expiresAt: "2099-12-31T00:00:00Z",
    }),
  };
  const controller = registerAccountStatus(ui.window, () => client);
  assert.equal(ui.button.disabled, true);
  await until(() => !ui.button.disabled);
  assert.equal(ui.balance.id, "arxiv2zh-account-unavailable");
  assert.equal(ui.pass.id, "arxiv2zh-account-pass-active-until");
  assert.match(ui.pass.args.date, /2099/);
  fail = false;
  ui.button.fire("click");
  await until(() => !ui.button.disabled);
  assert.equal(ui.balance.args.available, 477);
  balance = 0;
  ui.events.fire("focus");
  await until(() => !ui.button.disabled);
  assert.equal(ui.balance.id, "arxiv2zh-account-credits");
  assert.equal(ui.balance.args.available, 0);
  controller.dispose();
});
test("account membership UI handles expired and inactive results", async () => {
  const ui = surface();
  let expiresAt: string | undefined = "2020-01-01T00:00:00Z";
  const controller = registerAccountStatus(ui.window, () => ({
    getCreditBalance: async () => 8,
    getArxivPass: async () => ({ active: false, expiresAt }),
  }));
  await until(() => !ui.button.disabled);
  assert.equal(ui.pass.id, "arxiv2zh-account-pass-expired");
  expiresAt = undefined;
  await controller.refresh();
  assert.equal(ui.pass.id, "arxiv2zh-account-pass-inactive");
  controller.dispose();
});
test("late account responses cannot overwrite logout or a newer service response", async () => {
  const ui = surface();
  const pending = deferred<number>();
  let current = pending.promise;
  const controller = registerAccountStatus(ui.window, () => ({
    getCreditBalance: () => current,
    getArxivPass: async () => ({ active: false }),
  }));
  current = Promise.resolve(20);
  await controller.refresh();
  assert.equal(ui.balance.args.available, 20);
  pending.resolve(999);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(ui.balance.args.available, 20);
  const logout = deferred<number>();
  current = logout.promise;
  void controller.refresh();
  controller.clear();
  logout.resolve(333);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(ui.balance.id, "arxiv2zh-account-login-required");
  assert.equal(ui.pass.id, "arxiv2zh-account-login-required");
  assert.equal(ui.button.disabled, false);
  controller.dispose();
});
test("reopening the preferences removes old focus listeners and unload prevents updates", async () => {
  const ui = surface();
  let requests = 0;
  const pending = deferred<number>();
  let value: Promise<number> = Promise.resolve(1);
  const factory = () => ({
    getCreditBalance: () => {
      requests++;
      return value;
    },
    getArxivPass: async () => ({ active: false }),
  });
  registerAccountStatus(ui.window, factory);
  await until(() => !ui.button.disabled);
  registerAccountStatus(ui.window, factory);
  await until(() => !ui.button.disabled);
  const before = requests;
  ui.events.fire("focus");
  await until(() => !ui.button.disabled);
  assert.equal(requests, before + 1);
  value = pending.promise;
  ui.button.fire("click");
  ui.events.fire("unload");
  pending.resolve(999);
  await new Promise((r) => setTimeout(r, 5));
  assert.notEqual(ui.balance.args.available, 999);
});
