// Makes src-tauri/icons from scripts/icon.svg. Needs Playwright installed globally.
//   NODE_PATH=$(npm root -g) node scripts/icon.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = new URL('./', import.meta.url), out = new URL('../src-tauri/icons/', here);
const browser = await chromium.launch(), page = await browser.newPage();
const svg = readFileSync(new URL('icon.svg', here), 'utf8');
async function png(size) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  return page.screenshot({ omitBackground: true });
}
const sizes = [16, 24, 32, 48, 64, 256], images = [];
for (const s of sizes) images.push(await png(s));
writeFileSync(new URL('icon.png', out), await png(512));
await browser.close();

// .ico: a header, one 16-byte entry per image, and the PNG files
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let at = head.length;
images.forEach((b, i) => {
  const e = 6 + 16 * i;
  head[e] = head[e + 1] = sizes[i] % 256;
  head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(b.length, e + 8); head.writeUInt32LE(at, e + 12);
  at += b.length;
});
writeFileSync(new URL('icon.ico', out), Buffer.concat([head, ...images]));
