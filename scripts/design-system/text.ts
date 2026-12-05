/** Small text helpers shared by the writers. */

import { PUBLIC_BASE, REPO_URL } from "./paths.js";
import type { Component, Model } from "./model.js";

export const STORYBOOK_URL = "https://tilli-pro.github.io/ui-atoms/storybook/";

/** Storybook's story id: `Components/SegmentedControl` + `AllVariants` → `components-segmentedcontrol--all-variants`. */
export function storyId(title: string, exportName: string): string {
  const sanitize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/gi, "-")
      .replace(/-+/g, "-")
      .replace(/^-+/, "")
      .replace(/-+$/, "");
  const name = exportName
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
  return `${sanitize(title)}--${sanitize(name)}`;
}

export const storyUrl = (title: string, exportName: string) =>
  `${STORYBOOK_URL}?path=/story/${storyId(title, exportName)}`;

export const sourceUrl = (path: string) => `${REPO_URL}/blob/main/${path}`;
export const publicUrl = (path: string) => `${PUBLIC_BASE}${path}`;

export function mdEscape(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

/** A fenced block whose fence is longer than any backtick run inside it. */
export function fence(lang: string, body: string): string {
  const longest = Math.max(
    2,
    ...[...body.matchAll(/`+/g)].map((m) => m[0].length),
  );
  const ticks = "`".repeat(longest + 1);
  return `${ticks}${lang}\n${body.replace(/\s+$/, "")}\n${ticks}`;
}

export const code = (s: string) => {
  const longest = Math.max(
    0,
    ...[...s.matchAll(/`+/g)].map((m) => m[0].length),
  );
  const ticks = "`".repeat(longest + 1);
  return longest ? `${ticks} ${s} ${ticks}` : `\`${s}\``;
};

/** Pretty-prints markup: one element per line where it is safe (block-level breaks only). */
export function prettyHtml(html: string): string {
  return html
    .replace(/></g, ">\n<")
    .split("\n")
    .reduce<{ out: string[]; depth: number }>(
      (acc, line) => {
        const closing = /^<\//.test(line);
        const selfClosing =
          /^<(input|img|br|hr|meta|link|source|col|area|wbr)\b/i.test(line) ||
          /\/>$/.test(line);
        const opensAndCloses = /^<([a-z0-9-]+)\b[^>]*>.*<\/\1>$/i.test(line);
        if (closing) acc.depth = Math.max(0, acc.depth - 1);
        acc.out.push(`${"  ".repeat(acc.depth)}${line}`);
        if (
          !(closing || selfClosing || opensAndCloses) &&
          /^<[a-z]/i.test(line)
        )
          acc.depth++;
        return acc;
      },
      { out: [], depth: 0 },
    )
    .out.join("\n");
}

/** The first sentence of a text, for summaries. */
export function firstSentence(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const m = /^(.+?[.!?])(\s|$)/.exec(flat);
  return (m?.[1] ?? flat).trim();
}

/** What the source says about when and how to use a component, in order. */
export function usageNotes(c: Component): string[] {
  const notes: string[] = [];
  for (const file of c.storyFiles) {
    if (file.description) notes.push(file.description);
    notes.push(...file.notes);
  }
  return [...new Set(notes.map((n) => n.trim()).filter(Boolean))];
}

/** A generated one-line summary that states only facts the source gives. */
export function summary(c: Component): string {
  const parts = c.parts.length;
  const base = c.source.baseUi.length
    ? ` built on Base UI's ${c.source.baseUi.map((m) => code(m)).join(", ")}`
    : c.source.peers.length
      ? ` built on ${c.source.peers.map((m) => code(m)).join(", ")}`
      : "";
  return `${code(c.name)} is the ${code(c.subpath)} entry: ${parts} styled part${parts === 1 ? "" : "s"}${base}.`;
}

export function themeCount(model: Model) {
  return model.components.length;
}
