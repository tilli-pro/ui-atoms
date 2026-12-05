/**
 * Runs the probe bundle in jsdom: reads every component module's exports and recorded
 * `cva()` configs, and renders every story to HTML (the static recipes). Popups are opened
 * through their trigger and captured from the portal they render into.
 */
import { JSDOM, VirtualConsole } from "jsdom";

/** A fixed clock, so stories that read today's date render the same markup every run. */
export const FIXED_NOW = Date.UTC(2026, 0, 15, 12, 0, 0);

export interface CvaConfig {
  base: string;
  variants: Record<string, Record<string, string>>;
  defaultVariants: Record<string, string>;
  compoundVariants: number;
}

export interface ExportRecord {
  name: string;
  kind: "component" | "variants" | "context" | "hook" | "function" | "value";
  cva?: CvaConfig;
}

export interface StoryRender {
  /** story export name */
  name: string;
  /** the canvas markup after mount */
  html: string;
  /** the popup markup, when the story's trigger opened one */
  popup?: string;
  /** a render error, if the story threw */
  error?: string;
}

export interface ProbeResult {
  exports: Record<string, ExportRecord[]>;
  stories: Record<string, StoryRender[]>;
  /** data-slot values seen in rendered markup, per component */
  slotsSeen: Record<string, string[]>;
}

const classes = (value: unknown): string => {
  if (value == null || value === false) return "";
  if (Array.isArray(value)) return value.map(classes).filter(Boolean).join(" ");
  return String(value);
};

function normaliseCva(config: any): CvaConfig {
  const variants: Record<string, Record<string, string>> = {};
  for (const [key, options] of Object.entries(config?.variants ?? {})) {
    variants[key] = {};
    for (const [option, value] of Object.entries(options as object))
      (variants[key] as Record<string, string>)[option] = classes(value);
  }
  const defaultVariants: Record<string, string> = {};
  for (const [key, value] of Object.entries(config?.defaultVariants ?? {}))
    defaultVariants[key] = String(value);
  return {
    base: classes(config?.base),
    variants,
    defaultVariants,
    compoundVariants: Array.isArray(config?.compoundVariants)
      ? config.compoundVariants.length
      : 0,
  };
}

function kindOf(name: string, value: unknown): ExportRecord["kind"] {
  if (typeof value === "function" && (value as any).__dsConfig)
    return "variants";
  if (/^use[A-Z]/.test(name)) return "hook";
  if (value && typeof value === "object" && "$$typeof" in (value as object)) {
    const t = String((value as any).$$typeof);
    if (t.includes("context") || t.includes("provider")) return "context";
    return "component";
  }
  if (typeof value === "function")
    return /^[A-Z]/.test(name) ? "component" : "function";
  return "value";
}

/** Popup components: their stories are also rendered open, through the trigger. */
export const POPUP_COMPONENTS = new Set([
  "alert-dialog",
  "autocomplete",
  "combobox",
  "context-menu",
  "dialog",
  "drawer",
  "menu",
  "popover",
  "preview-card",
  "select",
  "sheet",
  "tooltip",
]);

/** Renumbers React/Base UI generated ids so a recipe does not depend on render order. */
export function renumberIds(html: string): string {
  const map = new Map<string, string>();
  return html.replace(
    /(base-ui-)?(?:_r_[0-9a-z]+_|«r[0-9a-z]+»|:r[0-9a-z]+:)/g,
    (m) => {
      let next = map.get(m);
      if (!next) {
        next = `ds-id-${map.size + 1}`;
        map.set(m, next);
      }
      return next;
    },
  );
}

/**
 * The rendered markup as it stands before a browser measures anything: indicators that
 * were never measured (every `--active-*` size 0px) are left out, so the parts paint their
 * own pre-measurement state (SegmentedControl's items do), and settled transitions carry
 * neither transition attribute.
 */
function staticMarkup(host: Element): string {
  const copy = host.cloneNode(true) as Element;
  for (const el of copy.querySelectorAll('[data-slot$="-indicator"][style]')) {
    const style = el.getAttribute("style") ?? "";
    const sizes = [...style.matchAll(/--active-[a-z-]+:\s*([^;]+)/g)].map((m) =>
      (m[1] ?? "").trim(),
    );
    if (sizes.length > 0 && sizes.every((v) => v === "0px")) el.remove();
  }
  return copy.innerHTML.replace(/ data-(starting|ending)-style=""/g, "");
}

/** Strips what only makes sense live: focus guards, inline positioning, inertness. */
function cleanPopup(root: Element): string {
  for (const guard of root.querySelectorAll("[data-base-ui-focus-guard]"))
    guard.remove();
  for (const el of [root, ...root.querySelectorAll("*")]) {
    el.removeAttribute("inert");
    // Enter transitions never finish without layout; the settled state has neither attribute.
    el.removeAttribute("data-starting-style");
    el.removeAttribute("data-ending-style");
    if (el.hasAttribute("style")) {
      const kept = (el.getAttribute("style") ?? "")
        .split(";")
        .map((d) => d.trim())
        .filter(
          (d) =>
            d &&
            !/^(position|top|left|right|bottom|transform|translate|will-change|--transform-origin|pointer-events|transition|animation)\s*:/.test(
              d,
            ),
        );
      if (kept.length) el.setAttribute("style", kept.join("; "));
      else el.removeAttribute("style");
    }
  }
  return root.outerHTML;
}

export async function runProbe(
  code: string,
  plan: Record<string, { id: string; exportNames: string[] }[]>,
): Promise<ProbeResult> {
  const virtualConsole = new VirtualConsole();
  const dom = new JSDOM(
    "<!doctype html><html><head></head><body></body></html>",
    {
      pretendToBeVisual: true,
      runScripts: "outside-only",
      url: "https://example.test/",
      virtualConsole,
    },
  );
  const { window } = dom;
  // React's scheduler posts tasks through MessageChannel, which jsdom does not provide.
  (window as any).MessageChannel = MessageChannel;
  // jsdom lacks these; components only need them to exist.
  window.eval(`
    (function () {
      var RealDate = Date;
      function FixedDate() {
        if (!(this instanceof FixedDate)) return new RealDate(${FIXED_NOW}).toString();
        var args = Array.prototype.slice.call(arguments);
        return args.length ? new (Function.prototype.bind.apply(RealDate, [null].concat(args)))() : new RealDate(${FIXED_NOW});
      }
      FixedDate.prototype = RealDate.prototype;
      FixedDate.now = function () { return ${FIXED_NOW}; };
      FixedDate.UTC = RealDate.UTC; FixedDate.parse = RealDate.parse;
      window.Date = FixedDate;
      // Time-driven animations (SpinningText) read the clock per frame: hold it still.
      window.performance.now = function () { return 0; };
      var seed = 1;
      Math.random = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      if (!window.ResizeObserver) window.ResizeObserver = function () { return { observe: function () {}, unobserve: function () {}, disconnect: function () {} }; };
      if (!window.IntersectionObserver) window.IntersectionObserver = function () { return { observe: function () {}, unobserve: function () {}, disconnect: function () {}, takeRecords: function () { return []; } }; };
      if (!window.matchMedia) window.matchMedia = function (q) { return { matches: false, media: q, onchange: null, addListener: function () {}, removeListener: function () {}, addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () { return false; } }; };
      if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = function () {};
      if (!Element.prototype.getAnimations) Element.prototype.getAnimations = function () { return []; };
      if (!window.PointerEvent) window.PointerEvent = window.MouseEvent;
      if (!document.fonts) document.fonts = { addEventListener: function () {}, removeEventListener: function () {}, ready: Promise.resolve(), status: "loaded" };
      if (!document.elementFromPoint) document.elementFromPoint = function () { return null; };
      window.IS_REACT_ACT_ENVIRONMENT = true;
    })();
  `);
  window.eval(code);
  const probe = (window as any).__probe;
  const { React, ReactDOMClient } = probe;

  const exports: Record<string, ExportRecord[]> = {};
  for (const [name, mod] of Object.entries(
    probe.modules as Record<string, any>,
  )) {
    exports[name] = Object.keys(mod)
      .sort()
      .map((key) => {
        const value = mod[key];
        const kind = kindOf(key, value);
        const record: ExportRecord = { name: key, kind };
        if (kind === "variants") record.cva = normaliseCva(value.__dsConfig);
        return record;
      });
  }

  const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
  const act = async (fn: () => unknown) => {
    await React.act(async () => {
      await fn();
    });
  };

  const stories: Record<string, StoryRender[]> = {};
  const slotsSeen: Record<string, string[]> = {};
  for (const [component, files] of Object.entries(plan)) {
    const out: StoryRender[] = [];
    const slots = new Set<string>();
    for (const file of files) {
      const mod = probe.stories[file.id];
      const meta = mod.default ?? {};
      for (const exportName of file.exportNames) {
        const story = mod[exportName];
        const render = story.render ?? meta.render;
        const args = { ...(meta.args ?? {}), ...(story.args ?? {}) };
        const context = {
          args,
          parameters: {
            ...(meta.parameters ?? {}),
            ...(story.parameters ?? {}),
          },
          globals: {},
          id: exportName,
          name: exportName,
        };
        const base = () =>
          render
            ? render(args, context)
            : React.createElement(meta.component, args);
        const decorators = [
          ...(story.decorators ?? []),
          ...(meta.decorators ?? []),
        ];
        const Decorated = decorators.reduce(
          (Inner: any, decorator: any) => () =>
            decorator(() => React.createElement(Inner), context),
          () => base(),
        );
        const host = window.document.createElement("div");
        host.id = "storybook-root";
        window.document.body.append(host);
        const root = ReactDOMClient.createRoot(host);
        const record: StoryRender = { name: exportName, html: "" };
        if (process.env.DS_DEBUG)
          console.error("render", component, exportName);
        try {
          await act(() => root.render(React.createElement(Decorated)));
          await act(() => wait(20));
          record.html = renumberIds(staticMarkup(host));
          if (POPUP_COMPONENTS.has(component)) {
            const trigger = host.querySelector<HTMLElement>(
              '[data-slot$="-trigger"], [data-slot="button"]',
            );
            if (trigger) {
              await act(async () => {
                const init = {
                  bubbles: true,
                  cancelable: true,
                  button: 0,
                  pointerType: "mouse",
                } as any;
                trigger.dispatchEvent(
                  new window.PointerEvent("pointerover", init),
                );
                trigger.dispatchEvent(new window.MouseEvent("mouseover", init));
                trigger.dispatchEvent(
                  new window.PointerEvent("pointerenter", init),
                );
                trigger.dispatchEvent(
                  new window.PointerEvent("pointermove", init),
                );
                trigger.dispatchEvent(new window.MouseEvent("mousemove", init));
                trigger.dispatchEvent(
                  new window.MouseEvent("mouseenter", init),
                );
                if (component === "tooltip" || component === "preview-card")
                  return;
                trigger.dispatchEvent(
                  new window.PointerEvent("pointerdown", init),
                );
                trigger.dispatchEvent(new window.MouseEvent("mousedown", init));
                trigger.dispatchEvent(
                  new window.PointerEvent("pointerup", init),
                );
                trigger.dispatchEvent(new window.MouseEvent("mouseup", init));
                trigger.dispatchEvent(new window.MouseEvent("click", init));
                if (component === "context-menu")
                  trigger.dispatchEvent(
                    new window.MouseEvent("contextmenu", init),
                  );
              });
              await act(() =>
                wait(
                  component === "tooltip" || component === "preview-card"
                    ? 900
                    : 60,
                ),
              );
              const popup = window.document.querySelector(
                '[data-slot$="-popup"], [data-slot$="-content"][data-open], [role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]',
              );
              if (popup) {
                let top: Element = popup;
                while (
                  top.parentElement &&
                  top.parentElement !== window.document.body
                )
                  top = top.parentElement;
                if (top !== host) record.popup = renumberIds(cleanPopup(popup));
              }
            }
          }
        } catch (error) {
          record.error = String((error as Error)?.message ?? error).split(
            "\n",
          )[0];
        }
        for (const el of window.document.querySelectorAll("[data-slot]"))
          slots.add(el.getAttribute("data-slot") ?? "");
        await act(() => root.unmount());
        // Popups and toasts portal into <body>; clear everything between stories.
        window.document.body.innerHTML = "";
        out.push(record);
      }
    }
    stories[component] = out;
    slotsSeen[component] = [...slots].filter(Boolean).sort();
  }
  window.close();
  return { exports, stories, slotsSeen };
}
