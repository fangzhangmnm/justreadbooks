// BP 机模式冒烟（0.2.43）：几种真实像素比下开一本三章的书，查屏几行高、上沿和每一屏落在整物理像素上、↓ / 点屏 / 滚轮翻一整屏、
// 章末翻进下一章第一屏、章首往回翻到上一章最后一屏、点屏外叫菜单。截图写进 OUT（看一眼用，不比对）。created 2026-12-08 by Claude Opus 5.5
// 用法：npm run smoke:pager（需先 build）。
import { createRequire } from "node:module";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
const wpRequire = createRequire(new URL("../../20260524 WeebPaint/package.json", import.meta.url));
const { chromium } = wpRequire("playwright");
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = process.env.JRB_SHOT_DIR ? process.env.JRB_SHOT_DIR + "/" : null;
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const srv = http.createServer(async (req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; try { const b = await readFile(join(ROOT, p)); res.writeHead(200, { "Content-Type": MIME[extname(p)] ?? "application/octet-stream" }); res.end(b); } catch { res.writeHead(404); res.end(); } });
await new Promise((r) => srv.listen(0, "127.0.0.1", r)); const port = srv.address().port;
const KV = "justreadbooks-2f8a41c7b9d3e650:";
const ch = (n, k) => `第${n}章 标题${n}\n` + `从前有一个蘑菇爸爸，这是第${n}章。ABC xyz 0123!?\n`.repeat(k);
const BOOK = ch(1, 12) + ch(2, 20) + ch(3, 5);
let fails = 0; const check = (n, ok, d = "") => { if (!ok) fails++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : "  " + d}`); };
for (const [dpr, pw, pager] of [[2, 5, 0], [2, 3, 4], [1.25, 5, 4], [1.75, 3, 3], [1, 5, 2]]) {
  const T = `[dpr ${dpr} · ${pw} 宽 · BP ${pager}]`;
  const b = await chromium.launch({ args: [`--force-device-scale-factor=${dpr}`, `--window-size=420,760`] });
  const ctx = await b.newContext({ viewport: null });
  await ctx.addInitScript(([kv, pw, pager]) => { localStorage.setItem(kv + "reader-prefs", JSON.stringify({ fontFamily: "pixel", pixelGap: 3, pixelWidth: pw, pager })); localStorage.setItem(kv + "theme", "lcd"); }, [KV, pw, pager]);
  const page = await ctx.newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: "load" });
  await page.waitForFunction(() => !!window.__jrb, null, { timeout: 15000 });
  await page.setInputFiles("#uploadInput", { name: "bp.txt", mimeType: "text/plain", buffer: Buffer.from(BOOK, "utf8") });
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__jrb.openBook("bp.txt", { quiet: true }));
  await page.waitForTimeout(400);
  await page.evaluate(async () => { await window.__jrb.fontReady(); await new Promise((x) => requestAnimationFrame(() => requestAnimationFrame(x))); });
  await page.waitForTimeout(200);
  if (OUT) await page.screenshot({ path: `${OUT}bp-${dpr}-${pw}w-${pager}.png` });
  const geo = () => page.evaluate(() => { const c = document.getElementById("reader"), s = c.querySelector(".txt-chapter"); const cs = getComputedStyle(c); return { pager: c.dataset.pager, shell: c.dataset.shell, top: parseFloat(cs.getPropertyValue("--pager-top")), H: parseFloat(cs.getPropertyValue("--pager-h")), st: c.scrollTop, secTop: s.getBoundingClientRect().top, title: c.querySelector(".txt-chapter-title")?.textContent, lh: parseFloat(getComputedStyle(c.querySelector(".txt-body")).lineHeight) }; });
  let g = await geo();
  check(`${T} 外框标记`, g.shell === "1");
  if (!pager) { check(`${T} 没开 BP 机`, g.pager === undefined); await b.close(); continue; }
  check(`${T} BP 机 ${pager} 行`, g.pager === String(pager) && Math.abs(g.H - pager * g.lh) < 1e-3, JSON.stringify(g));
  check(`${T} 屏上沿在整物理像素`, Math.abs(g.top * dpr - Math.round(g.top * dpr)) < 1e-3, JSON.stringify(g));
  const onGrid = (g) => { const y = (g.secTop - g.top) / g.H; return Math.abs(y - Math.round(y)) < 1e-3 && Math.abs(g.secTop * dpr - Math.round(g.secTop * dpr)) < 1e-2; };
  check(`${T} 第一屏从章标题起`, Math.abs(g.secTop - g.top) < 1e-2, JSON.stringify(g));
  await page.keyboard.press("ArrowDown"); g = await geo();
  check(`${T} ↓ 翻一整屏、仍对齐`, Math.abs(g.top - g.secTop - g.H) < 1e-2 && onGrid(g), JSON.stringify(g));
  // 点屏里 = 下一屏
  const box = await page.evaluate(() => { const c = document.getElementById("reader"), cs = getComputedStyle(c); return { x: parseFloat(cs.getPropertyValue("--px-inner-ml")) + 20, y: parseFloat(cs.getPropertyValue("--pager-top")) + 10 }; });
  const before = g.st; await page.mouse.click(box.x, box.y); g = await geo();
  check(`${T} 点屏 = 下一屏`, Math.abs(g.st - before - g.H) < 1e-2, JSON.stringify({ before, g }));
  await page.mouse.click(box.x, 720); await page.waitForTimeout(250);
  check(`${T} 点外框 = 叫菜单`, await page.evaluate(() => document.body.dataset.chrome === "shown"));
  await page.mouse.click(box.x, 720); await page.waitForTimeout(250);
  // 一直翻到下一章
  for (let i = 0; i < 40 && (await geo()).title === "第1章 标题1"; i++) await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(200); g = await geo();
  check(`${T} 章末再翻 = 下一章第一屏`, g.title === "第2章 标题2" && Math.abs(g.secTop - g.top) < 1e-2, JSON.stringify(g));
  await page.keyboard.press("ArrowUp"); await page.waitForTimeout(200); g = await geo();
  check(`${T} 章首往回 = 上一章最后一屏`, g.title === "第1章 标题1" && g.secTop < g.top && onGrid(g), JSON.stringify(g));
  const lastShowsEnd = await page.evaluate(() => { const c = document.getElementById("reader"), s = c.querySelector(".txt-chapter"), cs = getComputedStyle(c); const top = parseFloat(cs.getPropertyValue("--pager-top")), H = parseFloat(cs.getPropertyValue("--pager-h")); const r = s.getBoundingClientRect(); return r.bottom > top && r.bottom <= top + H + 0.5; });
  check(`${T} 最后一屏露着章末`, lastShowsEnd);
  await page.mouse.wheel(0, 120); await page.waitForTimeout(250); g = await geo();
  check(`${T} 滚轮 = 翻屏（这里到章末 → 下一章）`, g.title === "第2章 标题2", JSON.stringify(g));
  if (OUT) await page.screenshot({ path: `${OUT}bp-${dpr}-${pw}w-${pager}-b.png` });
  check(`${T} 没有报错`, errs.length === 0, errs.join("; "));
  await b.close();
}
srv.close(); console.log(fails ? `${fails} failed` : "all passed"); process.exit(fails ? 1 : 0);
