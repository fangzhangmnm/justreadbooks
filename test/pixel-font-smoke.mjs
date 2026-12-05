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
  for (const dpr of [2, 3, 1.25, 1.5, 1]) {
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
    // 边缘压暗（液晶主题、阅读中）在；比颜色前先把它藏起来，不然四周的暗角会算成「糊」
    const vignette = await page.evaluate(() => { const st = getComputedStyle(document.body, "::after"); return st.content !== "none" && st.backgroundImage.includes("radial-gradient") && st.position === "fixed"; });
    check(`[dpr ${dpr}] 液晶主题阅读时有边缘压暗`, vignette);
    await page.addStyleTag({ content: "body::after { display: none !important; }" });
    // 先关掉点阵截一张（只许底色和字色两种），再开点阵截一张（只许底色 / 没亮的点 / 字色三种；被缝去掉的墨点全在格子边上）
    const dots = await page.evaluate(() => document.getElementById("reader").dataset.dots === "1");
    check(`[dpr ${dpr}] 点阵：倍数 ≥ 3、像素比是整数才画`, dots === (g.scale >= 3 && Number.isInteger(dpr)), `scale=${g.scale} dots=${dots}`);
    await page.evaluate(() => { document.getElementById("reader").dataset.dots = ""; });
    const plain = await bodyShot(page);
    await page.evaluate((on) => { document.getElementById("reader").dataset.dots = on ? "1" : ""; }, dots);
    const dotted = await bodyShot(page);
    // 每个像素按「离底色 / 没亮的点 / 字色差多少」归类：就近归到最像的那一色、最近的也差 10/255 以内才算（像素比 3、1.5 时字号是无限小数，
    // 边上一圈覆盖率 99.9%，差 1% 左右，肉眼看不出）；差得更多 = 糊了（other）。
    const stats = await page.evaluate(async ([a64, b64, k, dpr]) => {
      async function pix(b) { const img = new Image(); img.src = "data:image/png;base64," + b; await img.decode(); const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g2 = cv.getContext("2d"); g2.drawImage(img, 0, 0); return { w: cv.width, h: cv.height, d: g2.getImageData(0, 0, cv.width, cv.height).data }; }
      const A = await pix(a64), B = await pix(b64);
      const rs = getComputedStyle(document.documentElement), rgb = (v) => { const m = v.trim().match(/^#([0-9a-f]{6})$/i); const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
      const PAL = { bg: rgb(rs.getPropertyValue("--bg")), ghost: rgb(rs.getPropertyValue("--lcd-ghost")), ink: rgb(rs.getPropertyValue("--ink")) };
      const cls = (P, i) => { let best = "other", bd = 11; for (const [name, c] of Object.entries(PAL)) { const dd = Math.max(Math.abs(P.d[i] - c[0]), Math.abs(P.d[i + 1] - c[1]), Math.abs(P.d[i + 2] - c[2])); if (dd < bd) { bd = dd; best = name; } } return best; };   // 就近归类（暗点和底色本身只差 9/255）
      const rd = document.getElementById("reader"), gy = Math.round(parseFloat(getComputedStyle(rd).getPropertyValue("--px-grid-y")) * dpr);
      const na = {}, nb = {}; let removed = 0, offGrid = 0, added = 0, ghostInGap = 0, otherOffGrid = 0;
      const lhDev = Math.round(parseFloat(getComputedStyle(rd).getPropertyValue("--px-lh")) * dpr), hlDev = Math.round(parseFloat(getComputedStyle(rd).getPropertyValue("--px-hl")) * dpr);
      for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) {
        const i = (y * A.w + x) * 4, a = cls(A, i), b = cls(B, i);
        na[a] = (na[a] || 0) + 1; nb[b] = (nb[b] || 0) + 1;
        if (b === "ink" && a !== "ink") added++;
        const onGrid = x % k === k - 1 || ((y - gy) % k + k) % k === k - 1;
        if (b === "other" && !onGrid) otherOffGrid++;   // 缝是子像素细线（1 物理像素 × 浓度），压在字上会出中间色——只许出在格缝上
        // 1602 式：字和字之间那一列（每格第 6 列）、行距那几行（每行 5×8 之外）不许有没亮的点（格缝上的像素是半透明缝混出来的色，不算）
        if (b === "ghost" && !onGrid && (x % (6 * k) >= 5 * k || (y % lhDev) < hlDev || (y % lhDev) >= hlDev + 8 * k)) ghostInGap++;
        if (a === "ink" && b !== "ink") { removed++; if (!onGrid) offGrid++; }
      }
      return { plain: na, dotted: nb, removed, offGrid, added, ghostInGap, otherOffGrid };
    }, [plain.toString("base64"), dotted.toString("base64"), g.scale, dpr]);
    check(`[dpr ${dpr}] 不带点阵：正文只有底色和字色（没有灰边）`, !stats.plain.other && !stats.plain.ghost && stats.plain.ink > 0, JSON.stringify(stats));
    if (dots) {
      check(`[dpr ${dpr}] 点阵：底色 / 没亮的点 / 字色三种颜色，中间色只在格缝上`, stats.otherOffGrid === 0 && stats.dotted.ghost > 0 && stats.dotted.ink > 0, JSON.stringify(stats));
      check(`[dpr ${dpr}] 点阵（1602 式）：字和字之间、行距里没有没亮的点`, stats.ghostInGap === 0, JSON.stringify(stats));
      check(`[dpr ${dpr}] 点阵：缝只去掉格子边上的墨点、不添墨`, stats.removed > 0 && stats.offGrid === 0 && stats.added === 0, JSON.stringify(stats));
      if (dpr === 2) await page.screenshot({ path: join(ROOT, "tmp", "pixel-smoke-dots-dpr2.png"), clip: { x: 0, y: 180, width: 390, height: 160 } });
    }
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
      // 章标题按整格居中：标题字数和一行格数奇偶不同时，浏览器居中会错开半个字；改成左边空整数格
      await page.evaluate(() => { document.getElementById("settingsView").hidden = true; });
      await page.setInputFiles("#uploadInput", { name: "标题.txt", mimeType: "text/plain", buffer: Buffer.from("序\n第一章 开始\n嗯。\n第二章 气球飞走了\n嗯。\n第三章 完\n嗯。\n", "utf8") });
      await page.waitForTimeout(600);
      await page.evaluate(() => window.__jrb.openBook("标题.txt", { quiet: true }));
      await page.waitForFunction(() => window.__jrb.book()?.name === "标题.txt" && window.__jrb.reader.chapters().length >= 3, null, { timeout: 10000 });
      const offs = [];
      for (const i of [0, 1]) {
        await page.evaluate((i) => window.__jrb.reader.goTo(i), i); await page.waitForTimeout(150);
        offs.push(await page.evaluate(() => { const h = document.querySelector("#reader .txt-chapter-title"), sec = document.querySelector("#reader .txt-chapter").getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(h); const cell = parseFloat(getComputedStyle(document.getElementById("reader")).getPropertyValue("--px-cell")); return { n: [...h.textContent].length, cols: Math.round(sec.width / cell), off: (r.getBoundingClientRect().left - sec.left) / cell }; }));
      }
      check("[dpr 2] 章标题落在整格上、大致居中", offs.length === 2 && new Set(offs.map((o) => o.n % 2)).size === 2 && offs.every((o) => Math.abs(o.off - Math.floor((o.cols - o.n) / 2)) < 1e-3), JSON.stringify(offs));
      // 长章节（几万像素高）：滚到深处，看得见的正文照样只有底色 / 字色；Chromium 才加合成层（iPad 上 WebKit 加了会撕裂，user 12-05 截图）
      check("[dpr 2] 格子两层是小图块平铺（不是铺满整章的渐变：长章节在 iPad WebKit 上会走样）", await page.evaluate(() => { const sec = document.querySelector("#reader .txt-chapter"); return ["::before", "::after"].every((p) => { const st = getComputedStyle(sec, p); return st.backgroundSize !== "auto" && !st.backgroundSize.includes("%") && st.backgroundRepeat.includes("repeat"); }); }));
      check("[dpr 2] Chromium 标了 data-gray-aa（只有它加合成层）", await page.evaluate(() => document.getElementById("reader").dataset.grayAa === "1"));
      await page.setInputFiles("#uploadInput", { name: "长章.txt", mimeType: "text/plain", buffer: Buffer.from("长的一章\n" + "以利亚坐在溪边，乌鸦早晚给他叼来饼和肉，他喝溪里的水。ABC 123\n".repeat(3000), "utf8") });
      await page.waitForTimeout(800);
      await page.evaluate(() => window.__jrb.openBook("长章.txt", { quiet: true }));
      await page.waitForFunction(() => window.__jrb.book()?.name === "长章.txt", null, { timeout: 10000 });
      const tall = await page.evaluate(async () => { const rd = document.getElementById("reader"); rd.scrollTop = rd.scrollHeight * 0.7; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return rd.scrollHeight; });
      await page.waitForTimeout(300);
      const deep = {};
      for (const on of [false, true]) {
        await page.evaluate((on) => { document.getElementById("reader").dataset.dots = on ? "1" : ""; }, on); await page.waitForTimeout(150);
        const shot = await page.screenshot({ clip: await page.evaluate(() => { const r = document.querySelector("#reader .txt-body").getBoundingClientRect(), v = document.getElementById("reader").getBoundingClientRect(); return { x: r.left, y: v.top + 40, width: r.width, height: v.height - 80 }; }) });
        deep[on ? "dots" : "plain"] = await page.evaluate(async ([b64, k]) => {
          const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode(); const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d"); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height).data;
          const rs = getComputedStyle(document.documentElement), rgb = (v) => { const n = parseInt(v.trim().slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
          const PAL = { bg: rgb(rs.getPropertyValue("--bg")), ghost: rgb(rs.getPropertyValue("--lcd-ghost")), ink: rgb(rs.getPropertyValue("--ink")) }, n = {};
          for (let i = 0; i < d.length; i += 4) { let best = "other", bd = 11; for (const [nm, c] of Object.entries(PAL)) { const dd = Math.max(Math.abs(d[i] - c[0]), Math.abs(d[i + 1] - c[1]), Math.abs(d[i + 2] - c[2])); if (dd < bd) { bd = dd; best = nm; } } n[best] = (n[best] || 0) + 1; }
          return n;
        }, [shot.toString("base64"), g.scale + 1]);
      }
      check("[dpr 2] 长章节滚到深处：不带点阵只有底色和字色；带点阵有没亮的点", tall > 30000 && !deep.plain.other && !deep.plain.ghost && deep.plain.ink > 0 && deep.dots.ghost > 0 && deep.dots.ink > 0, JSON.stringify({ tall, deep }));
    }
    await ctx.close();
  }
} finally {
  await browser.close(); srv.close();
}
const failed = results.filter((x) => !x).length;
console.log(`\n  pixel-font smoke: ${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
