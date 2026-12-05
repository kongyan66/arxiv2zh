import type { HjfyClient } from "./hjfyClient";
import { HjfyError } from "./hjfyClient";

const registrations = new WeakMap<Window, () => void>();

/** Display only live account data; never cache it in plugin preferences. */
export function registerAccountStatus(
  window: Window,
  getClient: () => HjfyClient,
) {
  registrations.get(window)?.();
  const doc = window.document;
  const balance = doc.getElementById("arxiv2zh-credit-balance");
  const pass = doc.getElementById("arxiv2zh-arxiv-pass");
  const button = doc.getElementById(
    "arxiv2zh-refresh-account",
  ) as HTMLButtonElement | null;
  let generation = 0;
  let disposed = false;

  function show(
    element: Element | null,
    id: string,
    args?: Record<string, string | number>,
  ) {
    if (!element) return;
    element.textContent = "";
    element.setAttribute("data-l10n-id", id);
    if (args) element.setAttribute("data-l10n-args", JSON.stringify(args));
    else element.removeAttribute("data-l10n-args");
  }

  function showError(element: Element | null, error: unknown) {
    show(
      element,
      error instanceof HjfyError && error.code === "login-required"
        ? "arxiv2zh-account-login-required"
        : "arxiv2zh-account-unavailable",
    );
  }

  async function refresh(): Promise<void> {
    if ((!balance && !pass) || disposed) return;
    const request = ++generation;
    if (button) button.disabled = true;
    show(balance, "arxiv2zh-account-loading");
    show(pass, "arxiv2zh-account-loading");
    try {
      const client = getClient();
      const [credits, membership] = await Promise.allSettled([
        client.getCreditBalance(),
        client.getArxivPass(),
      ]);
      if (disposed || request !== generation) return;
      if (credits.status === "fulfilled") {
        show(balance, "arxiv2zh-account-credits", { available: credits.value });
      } else showError(balance, credits.reason);
      if (membership.status === "rejected") {
        showError(pass, membership.reason);
      } else {
        const { active, expiresAt } = membership.value;
        if (active) {
          show(
            pass,
            expiresAt
              ? "arxiv2zh-account-pass-active-until"
              : "arxiv2zh-account-pass-active",
            expiresAt
              ? { date: new Date(expiresAt).toLocaleString() }
              : undefined,
          );
        } else {
          show(
            pass,
            expiresAt
              ? "arxiv2zh-account-pass-expired"
              : "arxiv2zh-account-pass-inactive",
            expiresAt
              ? { date: new Date(expiresAt).toLocaleString() }
              : undefined,
          );
        }
      }
    } catch (error) {
      if (disposed || request !== generation) return;
      showError(balance, error);
      showError(pass, error);
    } finally {
      if (!disposed && request === generation && button)
        button.disabled = false;
    }
  }

  function clear(): void {
    ++generation;
    show(balance, "arxiv2zh-account-login-required");
    show(pass, "arxiv2zh-account-login-required");
    if (button) button.disabled = false;
  }
  const onFocus = () => {
    void refresh();
  };
  const onRefresh = () => {
    void refresh();
  };
  const dispose = () => {
    disposed = true;
    ++generation;
    window.removeEventListener?.("focus", onFocus);
    window.removeEventListener?.("unload", dispose);
    button?.removeEventListener("click", onRefresh);
  };
  if (balance || pass) {
    registrations.set(window, dispose);
    button?.addEventListener("click", onRefresh);
    window.addEventListener?.("focus", onFocus);
    window.addEventListener?.("unload", dispose, { once: true });
    void refresh();
  }
  return { refresh, clear, dispose };
}
