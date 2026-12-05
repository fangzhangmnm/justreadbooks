// 像素档冒烟（0.2.31）：几种设备像素比下开一本书，截正文，查「字像素正好落在整数个物理像素上」= 正文区只有底色和字色两种颜色；
// 缺的字是方框（缺字方框字体接上了）；倍数 / 行距换了格子跟着换。created 2026-12-05 by Claude Opus 5.5
// 用法：npm run smoke:pixel（需先 build）。playwright 借 WeebPaint devDep（同 boot-smoke）。
import { createRequire } from "node:module";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";

const wpRequire = createRequire(new URL("../../20260524 WeebPaint/package.json", import.meta.url));
const { chromium } = wpRequire("playwright");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  try { const b = await readFile(join(ROOT, p)); res.writeHead(200, { "Content-Type": MIME[extname(p)] ?? "application/octet-stream" }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const port = srv.address().port;

const KV = "justreadbooks-2f8a41c7b9d3e650:";
const BOOK = "第一章 开始\n" + "从前，有一个蘑菇爸爸。蘑菇爸爸太胖了，像个鸵鸟蛋一样。ABC xyz 0123!?\n".repeat(6) + "暂语负\n" + "他刚刚生下了一个儿子。\n".repeat(30);
const results = [];
const check = (name, ok, detail = "") => { results.push(ok); console.log(`${ok ? "✓" : "✗"} ${name}${ok ? "" : "  " + detail}`); };
const browser = await chromium.launch();

/** 截正文区（物理像素）。 */
async function bodyShot(page) {
  const box = await page.evaluate(() => { const r = document.querySelector("#reader .txt-body").getBoundingClientRect(); const v = document.getElementById("reader").getBoundingClientRect(); return { x: r.left, y: Math.max(r.top, v.top), width: r.width, height: Math.min(r.bottom, v.bottom) - Math.max(r.top, v.top) }; });
  return page.screenshot({ clip: box });
}

try {
  for (const dpr of [2, 1.25, 1]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 700 }, deviceScaleFactor: dpr });
    await ctx.addInitScript(([kv]) => { localStorage.setItem(kv + "reader-prefs", JSON.stringify({ fontFamily: "pixel", pixelGap: 3 })); localStorage.setItem(kv + "theme", "lcd"); }, [KV]);
    const page = await ctx.newPage();
    const errs = []; page.on("pageerror", (e) => errs.push(String(e)));
    await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: "load" });
    await page.waitForFunction(() => !!window.__jrb, null, { timeout: 15000 });
    await page.setInputFiles("#uploadInput", { name: "像素.txt", mimeType: "text/plain", buffer: Buffer.from(BOOK, "utf8") });
    await page.waitForTimeout(600);
    await page.evaluate(() => window.__jrb.openBook("像素.txt", { quiet: true }));
    await page.waitForTimeout(400);
    const ok = await page.evaluate(async () => { const r = await window.__jrb.fontReady(); await new Promise((x) => requestAnimationFrame(() => requestAnimationFrame(x))); return r; });
    check(`[dpr ${dpr}] 像素字体装上`, ok === true);
    const g = await page.evaluate(() => {
      const body = document.querySelector("#reader .txt-body"), cs = getComputedStyle(body), r = body.getBoundingClientRect();
      const p = window.__jrb.prefs();
      return { scale: p.pixelScale, fs: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight), left: r.left, width: r.width, fam: cs.fontFamily, ls: cs.letterSpacing };
    });
    const unit = g.scale / dpr;
    check(`[dpr ${dpr}] 字号 = 8 × 倍数 / 像素比`, Math.abs(g.fs - 8 * unit) < 1e-3, JSON.stringify(g));
    check(`[dpr ${dpr}] 行高 = (8 + 3) 个字像素`, Math.abs(g.lh - 11 * unit) < 1e-3, JSON.stringify(g));
    check(`[dpr ${dpr}] 栏宽 = 整数个格子`, Math.abs(g.width / (6 * unit) - Math.round(g.width / (6 * unit))) < 1e-3, JSON.stringify(g));
    check(`[dpr ${dpr}] 栏左边落在整数个物理像素上`, Math.abs(g.left * dpr - Math.round(g.left * dpr)) < 1e-3, JSON.stringify(g));
    const png = await bodyShot(page);
    const stats = await page.evaluate(async (b64) => {
      const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
      const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g2 = cv.getContext("2d"); g2.drawImage(img, 0, 0);
      const d = g2.getImageData(0, 0, cv.width, cv.height).data, set = new Map();
      for (let i = 0; i < d.length; i += 4) { const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; set.set(k, (set.get(k) || 0) + 1); }
      return { n: set.size, top: [...set.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => "#" + k.toString(16).padStart(6, "0") + ":" + v) };
    }, png.toString("base64"));
    check(`[dpr ${dpr}] 正文只有底色和字色两种颜色（没有灰边）`, stats.n === 2, JSON.stringify(stats));
    // 缺字：「暂」不在 TinyChinese 里 → 落在缺字方框字体上（看它用的是哪个字体：测宽度 = 一格；系统字体通常不是 6 个字像素宽）
    const tofu = await page.evaluate(() => { const cv = document.createElement("canvas").getContext("2d"); const body = document.querySelector("#reader .txt-body"); cv.font = getComputedStyle(body).font; return { w: cv.measureText("暂").width, cell: cv.measureText("一").width, viaTofu: document.fonts.check(`8px "JRB Pixel Tofu"`, "暂"), inMain: document.fonts.check(`8px "JRB Pixel"`, "暂") }; });
    check(`[dpr ${dpr}] 缺的字（暂）走缺字方框，宽一格`, tofu.viaTofu && tofu.w === tofu.cell, JSON.stringify(tofu));
    check(`[dpr ${dpr}] 零页面错误`, errs.length === 0, errs.join(" | "));
    if (dpr === 2) {
      await page.screenshot({ path: join(ROOT, "tmp", "pixel-smoke-dpr2.png") });
      // 倍数 +1、行距换 0：格子跟着换
      await page.evaluate(() => { document.getElementById("settingsView").hidden = false; });
      await page.selectOption("#pixelGapSelect", "0"); await page.click("#pixelScaleUp"); await page.waitForTimeout(150);
      const g2 = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector("#reader .txt-body")); return { scale: window.__jrb.prefs().pixelScale, fs: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight), rowsHidden: document.getElementById("fontSizeRow").hidden && !document.getElementById("pixelScaleRow").hidden }; });
      check("[dpr 2] 倍数 +1、行距 0 → 字号行高跟着变；设置里换成倍数 / 行距两行", g2.scale === g.scale + 1 && Math.abs(g2.fs - 8 * g2.scale / 2) < 1e-3 && Math.abs(g2.lh - g2.fs) < 1e-3 && g2.rowsHidden, JSON.stringify(g2));
    }
    await ctx.close();
  }
} finally {
  await browser.close(); srv.close();
}
const failed = results.filter((x) => !x).length;
console.log(`\n  pixel-font smoke: ${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
