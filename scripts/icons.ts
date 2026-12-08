// Makes the PNG icons from public/icon.svg with the Playwright browser.
// Run only when the icon changes: pnpm icons
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const svg = readFileSync(join(PUBLIC, "icon.svg"), "utf8");
const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

const ICONS = [
  { file: "icon-180.png", size: 180, padding: 0, background: "#2C6A63" },
  { file: "icon-192.png", size: 192, padding: 0, background: "transparent" },
  { file: "icon-512.png", size: 512, padding: 0, background: "transparent" },
  { file: "icon-maskable-512.png", size: 512, padding: 0.12, background: "#2C6A63" },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const icon of ICONS) {
  const inner = Math.round(icon.size * (1 - icon.padding * 2));
  await page.setViewportSize({ width: icon.size, height: icon.size });
  await page.setContent(
    `<body style="margin:0;display:grid;place-items:center;width:${icon.size}px;height:${icon.size}px;background:${icon.background}">` +
      `<img src="${dataUri}" width="${inner}" height="${inner}"></body>`,
  );
  await page.screenshot({ path: join(PUBLIC, icon.file), omitBackground: true });
  console.log(`${icon.file} ${icon.size}px`);
}
await browser.close();
