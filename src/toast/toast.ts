import { el } from "../shared/dom";

export type ToastKind = "info" | "success" | "error";
export type ToastResult = "timeout" | "dismiss" | "action";

export interface ToastOptions {
  /** "error" is announced at once (assertive) and stays until dismissed. Default "info". */
  kind?: ToastKind;
  /**
   * Milliseconds on screen, or "persistent". Default: 6 seconds plus time to read long messages;
   * persistent for errors and for toasts with an action.
   */
  duration?: number | "persistent";
  /** A button in the toast, e.g. Undo. Pressing it closes the toast. */
  action?: { label: string; onAction: () => void };
}

export interface ToastSettings {
  /** Names the region that holds toasts. Default "Notifications". */
  label?: string;
  /** Toasts shown at once; the rest wait their turn. Default 3. */
  max?: number;
  /** Accessible name of each toast's close button. Default "Dismiss notification". */
  dismissLabel?: string;
  /** Where the region goes. Default document.body. */
  container?: HTMLElement;
}

/** Resolves with how the toast closed; `dismiss()` closes it early. */
export type ToastHandle = Promise<ToastResult> & { dismiss(): void };

const visuallyHidden =
  "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";

interface Entry {
  message: string;
  options: ToastOptions;
  node?: HTMLElement;
  close: (result: ToastResult) => void;
}

interface Region {
  root: HTMLElement;
  list: HTMLElement;
  polite: HTMLElement;
  assertive: HTMLElement;
  shown: Entry[];
  queue: Entry[];
  settings: Required<Omit<ToastSettings, "container">>;
  /** Where focus was before it moved into a toast, to go back to when that toast closes. */
  returnFocus?: HTMLElement;
}

let region: Region | undefined;

/**
 * Create the toast region now (it's created on the first toast otherwise). Screen readers only
 * announce changes to live regions that already exist, so calling this at startup makes the very
 * first toast reliable.
 */
export function setupToasts(settings: ToastSettings = {}): void {
  if (region?.root.isConnected) {
    Object.assign(region.settings, settings);
    return;
  }
  const polite = el("div", { className: "trope-toasts__announce" });
  polite.setAttribute("role", "status");
  const assertive = el("div", { className: "trope-toasts__announce" });
  assertive.setAttribute("role", "alert");
  polite.style.cssText = assertive.style.cssText = visuallyHidden;
  const list = el("ol", { className: "trope-toasts__list" });
  const root = el("section", { className: "trope-toasts" }, list, polite, assertive);
  const resolved = { label: "Notifications", max: 3, dismissLabel: "Dismiss notification", ...settings };
  root.setAttribute("aria-label", resolved.label);
  delete (resolved as ToastSettings).container;
  (settings.container ?? document.body).append(root);

  root.addEventListener("focusin", (event) => {
    const from = event.relatedTarget;
    if (from instanceof HTMLElement && !root.contains(from) && region) region.returnFocus = from;
  });
  region = { root, list, polite, assertive, shown: [], queue: [], settings: resolved };
}

/** Remove the region and every toast (each resolves "dismiss"). */
export function teardownToasts(): void {
  if (!region) return;
  for (const entry of [...region.shown, ...region.queue]) entry.close("dismiss");
  region.root.remove();
  region = undefined;
}

function announce(r: Region, entry: Entry) {
  const target = entry.options.kind === "error" ? r.assertive : r.polite;
  // Clear first, then set on the next frame, so repeating the same message is announced again.
  target.textContent = "";
  setTimeout(() => (target.textContent = entry.message), 50);
}

function readingTime(message: string): number {
  return 6000 + Math.max(0, message.split(/\s+/).length - 10) * 250;
}

function show(r: Region, entry: Entry) {
  const { options } = entry;
  const kind = options.kind ?? "info";
  const persistent =
    options.duration === "persistent" || (options.duration === undefined && (kind === "error" || !!options.action));
  const ms = typeof options.duration === "number" ? options.duration : readingTime(entry.message);

  const node = el("li", { className: "trope-toast" });
  node.dataset.kind = kind;
  node.append(el("p", { className: "trope-toast__message" }, entry.message));
  if (options.action) {
    const action = el("button", { type: "button", className: "trope-toast__action" }, options.action.label);
    action.addEventListener("click", () => {
      options.action!.onAction();
      entry.close("action");
    });
    node.append(action);
  }
  const dismiss = el("button", { type: "button", className: "trope-toast__dismiss" }, "×");
  dismiss.setAttribute("aria-label", r.settings.dismissLabel);
  dismiss.addEventListener("click", () => entry.close("dismiss"));
  node.append(dismiss);
  node.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      entry.close("dismiss");
    }
  });

  // The countdown pauses while the toast is hovered or focused, or the page is hidden.
  let remaining = ms;
  let started = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hovered = false;
  let focused = false;
  const run = () => {
    if (persistent || timer || hovered || focused || document.hidden) return;
    started = Date.now();
    timer = setTimeout(() => entry.close("timeout"), remaining);
  };
  const pause = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = undefined;
    remaining -= Date.now() - started;
  };
  node.addEventListener("pointerenter", () => ((hovered = true), pause()));
  node.addEventListener("pointerleave", () => ((hovered = false), run()));
  node.addEventListener("focusin", () => ((focused = true), pause()));
  node.addEventListener("focusout", (event) => {
    if (!node.contains(event.relatedTarget as Node)) ((focused = false), run());
  });
  const onVisibility = () => (document.hidden ? pause() : run());
  document.addEventListener("visibilitychange", onVisibility);

  const close = entry.close;
  entry.close = (result) => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisibility);
    close(result);
  };

  entry.node = node;
  r.list.append(node);
  r.shown.push(entry);
  announce(r, entry);
  run();
}

/**
 * Show a short message without taking focus. Info and success are announced politely when the
 * screen reader is free; errors at once. Returns a promise of how it closed, with `dismiss()`.
 */
export function toast(message: string, options: ToastOptions = {}): ToastHandle {
  setupToasts();
  const r = region!;
  let resolve!: (result: ToastResult) => void;
  const done = new Promise<ToastResult>((res) => (resolve = res));

  const entry: Entry = {
    message,
    options,
    close(result) {
      if (!region) return resolve(result);
      const wasShown = region.shown.includes(entry);
      region.queue = region.queue.filter((e) => e !== entry);
      region.shown = region.shown.filter((e) => e !== entry);
      if (wasShown && entry.node) {
        const hadFocus = entry.node.contains(document.activeElement);
        entry.node.remove();
        // Don't strand keyboard users on <body>: go back to where they were.
        if (hadFocus && region.returnFocus?.isConnected) region.returnFocus.focus();
      }
      resolve(result);
      while (region.shown.length < region.settings.max && region.queue.length) show(region, region.queue.shift()!);
    },
  };

  if (r.shown.length < r.settings.max) show(r, entry);
  else r.queue.push(entry);

  return Object.assign(done, { dismiss: () => entry.close("dismiss") });
}
