import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

/** The colour tokens of one block, for example `:root {` or `:root[data-theme="dark"] {`. */
function tokens(selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf("}", start));
  const found = new Map<string, string>();
  for (const match of block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)) {
    found.set(match[1], match[2]);
  }
  return found;
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Text colour on background colour: every pair the screens use for words. */
const PAIRS: [string, string][] = [
  ["ink", "bg"],
  ["ink", "surface"],
  ["ink-2", "surface"],
  ["ink-3", "surface"],
  ["ink-3", "bg"],
  ["ink", "surface-2"],
  ["ink-2", "surface-2"],
  ["ink-3", "surface-2"],
  ["ink", "elev"],
  ["danger", "sheet"],
  ["ink", "sheet"],
  ["ink-2", "sheet"],
  ["ink-3", "sheet"],
  ["danger", "surface"],
  ["on-accent", "accent"],
  ["note-ink", "note-bg"],
  ["p1-on", "p1"],
  ["p2-on", "p2"],
  ["both-on", "both"],
  ["p1-ink", "p1-soft"],
  ["p2-ink", "p2-soft"],
  ["both-ink", "both-soft"],
];

const light = tokens(":root");
const dark = new Map([...light, ...tokens(':root[data-theme="dark"]')]);

describe.each([
  ["light", light],
  ["dark", dark],
])("palette %s", (_name, palette) => {
  it.each(PAIRS)("%s on %s reads at 4.5:1 or more", (text, background) => {
    const fg = palette.get(text);
    const bg = palette.get(background);
    expect(fg && bg, `${text} and ${background} must be set`).toBeTruthy();
    expect(contrast(fg ?? "", bg ?? "")).toBeGreaterThanOrEqual(4.5);
  });
});
