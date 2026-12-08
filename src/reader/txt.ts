// TXT 阅读器 —— 一章一屏（v1 viewer-txt.js 重写为 TS，语义不变；imperative island，不进任何 reactive 图）。created 2026-09-19 by Claude Fable 5.1
//   · 每次只渲染当前一章（DOM 不爆）；顶/底各一排「上一章 / 下一章」+ 进度 `i / n`
//   · 位置 = Anchor {chapter, title, frac}（frac = 章内滚动比例）；scroll 500ms 防抖后报位置；翻章立即报
//   · **adopt(newText)**（活书，计划 §4.6）：换底稿但**不重画当前章**——只更新章数/进度；翻章或 applyPending() 才用新字节
//   · 偏好（字号/行高/字体/行宽档）经 CSS 变量作用在容器上；由 app 从 device-kv 读了传进来
import type { Chapter, Anchor, LiveUpdate } from "../chapters/index.ts";
import { resolveAnchor, clampFrac, diff as chapterDiff } from "../chapters/index.ts";
import { READER_WIDTH_PX, READING_LINE_ANCHOR } from "../config.ts";
import { pixelMetrics, dotTiles, dprFraction, CELL_COLS, type PixelMetrics } from "./pixel-grid.ts";

/** pixelScale / pixelGap / pixelWidth 只在像素档起作用：一个字像素 = pixelScale 个物理像素；两行之间空 pixelGap 行字像素；
 *  pixelWidth = 西文字几列宽（0.2.42）：5 = 和汉字一样占 6 列的格子（等宽）；3 = 占 4 列（3 列字 + 1 列空）。
 *  pager = BP 机模式几行（0.2.43）：0 = 关；2 / 3 / 4 = 屏只有这么几行高、一次翻一整屏。 */
export interface ReaderPrefs { fontSize: number; lineHeight: number; fontFamily: "sans" | "serif" | "pixel"; widthTier: "novel" | "classic"; pixelScale: number; pixelGap: number; pixelWidth: 3 | 5; pager: number }
export interface TxtReaderDeps {
  container: HTMLElement;
  onPosition: (a: Anchor) => void;
  onChapter: (index: number, title: string) => void;
  /** 合成章/无标题时的显示名 + 按钮文案（i18n 由 app 给）。 */
  text: { prev: string; next: string; head: string; whole: string; chapterN: (n: number) => string; progress: (i: number, n: number) => string };
}
export interface TxtReader {
  load(text: string, chapters: readonly Chapter[], anchor: Anchor | null): void;
  /** 换底稿不重画（返回 diff 给 chip）。 */
  adopt(text: string, chapters: readonly Chapter[]): LiveUpdate;
  /** 把 adopt 进来的新字节真正用上：按当前锚在新章节表里找回同一章并重画。 */
  applyPending(): boolean;
  hasPending(): boolean;
  current(): Anchor | null;
  restore(anchor: Anchor): boolean;
  goTo(index: number): void;
  next(): void;
  prev(): void;
  currentIndex(): number;
  chapters(): readonly Chapter[];
  titleOf(i: number): string;
  /** 翻屏（Space / PageDown）：到底则下一章。 */
  pageStep(dir: 1 | -1): void;
  /** 手柄 D-pad：N 行量化滚动、对齐行格（Quest）。 */
  lineStep(dir: 1 | -1, lines: number): void;
  /** BP 机模式几行（0 = 没开；只有像素档才开得了）。 */
  pagerRows(): number;
  /** 这一点在不在 BP 机的屏里（点屏 = 翻下一屏，点屏外 = 叫菜单）。 */
  pagerHit(clientX: number, clientY: number): boolean;
  applyPrefs(p: ReaderPrefs): void;
  /** load 之后用户动过没有（滚 / 翻章）——活书采纳「未动静默换底、已动出 chip」的判据。 */
  touched(): boolean;
  isLoaded(): boolean;
  teardown(): void;
  // ── 朗读要的四件事（0.2.1）：都按「当前章正文里的字符偏移」说话；正文是一整个文本节点，不为朗读改 DOM ──
  /** 当前章的正文。 */
  bodyText(): string;
  /** 屏幕坐标落在正文的第几个字符上；没点在字上（空白处、行尾、段间）= null。 */
  offsetAt(clientX: number, clientY: number): number | null;
  /** 屏幕上第一行可见正文的字符偏移（「从这里开始读」）。 */
  firstVisibleOffset(): number;
  /** 把正文里的一段标成「正在读」（CSS Custom Highlight，画在文本节点上）；null = 清掉。浏览器不支持就不标。 */
  markReading(span: { start: number; end: number } | null): void;
  /** 让这一段落在阅读线附近；已经在舒服的范围里就不动。 */
  revealSpan(span: { start: number; end: number }): void;
}
/** 「正在读」高亮在 CSS 里的名字（styles.css `::highlight(jrb-reading)`）。 */
const READING_HIGHLIGHT = "jrb-reading";

export function createTxtReader(d: TxtReaderDeps): TxtReader {
  const c = d.container;
  let text = "", chapters: readonly Chapter[] = [], cur = 0;
  let pending: { text: string; chapters: readonly Chapter[] } | null = null;
  let pendingFrac: number | null = null, restoring = false, saveTimer: ReturnType<typeof setTimeout> | null = null, touchedFlag = false, loaded = false;

  const titleOf = (i: number): string => { const ch = chapters[i]; if (!ch) return ""; if (ch.synthetic === "head") return d.text.head; if (ch.synthetic === "whole") return d.text.whole; return ch.title || d.text.chapterN(i + 1); };
  const maxScroll = () => Math.max(0, c.scrollHeight - c.clientHeight);

  // ── 像素档：格子和液晶点阵的算法在 pixel-grid.ts，这里只把结果交给 CSS ──
  //   容器尺寸、像素比、主题一变就重算。
  let prefs: ReaderPrefs | null = null;
  function layoutPixel(): void {
    if (!prefs || prefs.fontFamily !== "pixel") { c.dataset.dots = ""; c.dataset.shell = ""; c.style.removeProperty("--px-over"); c.style.removeProperty("--px-under"); setPager(null); return; }
    const dpr = window.devicePixelRatio || 1;
    const m = pixelMetrics({ scale: prefs.pixelScale, gap: prefs.pixelGap, dpr, containerLeft: c.getBoundingClientRect().left + c.clientLeft, containerWidth: c.clientWidth, maxWidth: READER_WIDTH_PX[prefs.widthTier] });
    c.style.setProperty("--txt-font-size", `${m.fontSize}px`);
    c.style.setProperty("--txt-line-height", String(m.lineHeight));
    c.style.setProperty("--px-inner-width", `${m.width}px`);
    c.style.setProperty("--px-inner-ml", `${m.marginLeft}px`);
    // 点阵只有液晶主题画（styles.css）；图块里的缝是底色，所以换主题也要重画
    const lcd = document.documentElement.dataset.theme === "lcd";
    const tiles = lcd ? dotTiles({ scale: prefs.pixelScale, gap: prefs.pixelGap, dpr, style: prefs.pixelWidth === 5 ? "cells" : "full", bg: getComputedStyle(c).getPropertyValue("--bg-0").trim() || "#000" }) : null;
    c.dataset.dots = tiles ? "1" : "";
    c.dataset.shell = lcd ? "1" : "";   // 液晶 + 像素 = 屏装在浅色塑料外框里（styles.css）
    c.style.setProperty("--px-over", tiles ? tiles.over.url : "none");
    c.style.setProperty("--px-over-size", tiles ? `${tiles.over.w}px ${tiles.over.h}px` : "auto");
    c.style.setProperty("--px-under", tiles?.under ? tiles.under.url : "none");
    c.style.setProperty("--px-under-size", tiles?.under ? `${tiles.under.w}px ${tiles.under.h}px` : "auto");
    // BP 机模式：屏只有 rows 行高，停在阅读区中间；屏的上沿落在「既是整 CSS 像素、又是整物理像素」的位置
    if (prefs.pager > 0) {
      const lh = m.fontSize * m.lineHeight, H = prefs.pager * lh, q = dprFraction(dpr)?.q ?? 1;
      setPager({ rows: prefs.pager, lh, H, top: Math.max(q, Math.round((c.clientHeight - H) / 2 / q) * q) });
    } else setPager(null);
    alignPixelChapter(m);
    if (pager) snapPage();
  }
  // ── BP 机模式（0.2.43）：屏 = rows 行高的一个窗；正文照旧是一整章，只是每次滚整屏，窗外由 CSS 盖上外框 ──
  //   页 = 从这一章的上沿（章标题那一行）起每 rows 行一页；滚动位置永远停在某一页上。
  let pager: { rows: number; lh: number; H: number; top: number } | null = null;
  function setPager(p: typeof pager): void {
    pager = p;
    if (!p) { delete c.dataset.pager; c.style.removeProperty("--pager-top"); c.style.removeProperty("--pager-h"); return; }
    c.dataset.pager = String(p.rows);
    c.style.setProperty("--pager-top", `${p.top}px`);
    c.style.setProperty("--pager-h", `${p.H}px`);
  }
  /** 这一章的页几何：第 0 页时的 scrollTop、一页多高、最后一页是第几页。 */
  function pages(): { base: number; step: number; last: number } | null {
    const sec = c.querySelector<HTMLElement>(".txt-chapter"); if (!pager || !sec) return null;
    const step = pager.H, base = sec.offsetTop - pager.top;
    return { base, step, last: Math.max(0, Math.ceil(sec.offsetHeight / step - 1e-6) - 1) };
  }
  function pageNow(g: { base: number; step: number; last: number }): number { return Math.max(0, Math.min(g.last, Math.floor((c.scrollTop - g.base) / g.step + 1e-3))); }
  function showPage(i: number): void { const g = pages(); if (!g) return; c.scrollTop = g.base + Math.max(0, Math.min(g.last, i)) * g.step; }
  function snapPage(): void { const g = pages(); if (g) showPage(pageNow(g)); }
  // 屏里不能自由滚（overflow: hidden）：滚轮、上下划都换成翻一屏
  let wheelAcc = 0, wheelAt = 0, swipe: { y: number } | null = null;
  c.addEventListener("wheel", (e) => {
    if (!pager) return;
    e.preventDefault();
    const now = performance.now(); if (now - wheelAt > 300) wheelAcc = 0;
    wheelAcc += e.deltaY;
    if (Math.abs(wheelAcc) >= 40 && now - wheelAt > 200) { wheelAt = now; const dir = wheelAcc > 0 ? 1 : -1; wheelAcc = 0; stepPage(dir); }
  }, { passive: false });
  c.addEventListener("touchstart", (e) => { swipe = pager && e.touches.length === 1 ? { y: e.touches[0]!.clientY } : null; }, { passive: true });
  c.addEventListener("touchend", (e) => {
    const s = swipe; swipe = null; if (!s || !pager) return;
    const dy = (e.changedTouches[0]?.clientY ?? s.y) - s.y;
    if (Math.abs(dy) >= 40) stepPage(dy < 0 ? 1 : -1);
  }, { passive: true });
  function stepPage(dir: 1 | -1): void {
    const g = pages(); if (!g) return;
    touchedFlag = true;
    const i = pageNow(g);
    if (dir > 0) { if (i >= g.last) next(); else showPage(i + 1); }
    else if (i <= 0) { if (cur > 0) goTo(cur - 1, 1); }   // 回到上一章的最后一屏
    else showPage(i - 1);
  }
  /** 每次换章 / 重排之后，把这一章对到格子上（两件事）：
   *  ① 章的上沿落在整数个物理像素上。它上面的翻章栏高度随界面字体走，像素比不是整数时上沿常停在半个物理像素上：字被浏览器
   *    逐行挪到整像素，点阵图块却照原位置画 → 缝糊掉、和字错开。补一点上边距，补到「既是整 CSS 像素、又是整物理像素」的位置。
   *  ② 章标题居中：让浏览器居中会停在半个字像素上。改成左对齐 + 左边空出一段：量标题实际多宽，空白对半分、往下取整到
   *    一格（5 宽：每个字正好落在点阵的字格里）或一个字像素（3 宽：西文 4 列、汉字 6 列，没有统一的格）。标题比一行长就从头排。 */
  let lastMetrics: PixelMetrics | null = null;
  function alignPixelChapter(m: PixelMetrics | null = lastMetrics): void {
    lastMetrics = m;
    const sec = c.querySelector<HTMLElement>(".txt-chapter"); if (!sec) return;
    const h = sec.querySelector<HTMLElement>(".txt-chapter-title");
    const pixel = !!prefs && prefs.fontFamily === "pixel" && !!m;
    sec.style.removeProperty("--px-top-pad");
    if (!pixel) { h?.style.removeProperty("--px-title-pad"); return; }
    const q = dprFraction(window.devicePixelRatio || 1)?.q ?? 1;
    const top = sec.getBoundingClientRect().top - c.getBoundingClientRect().top - c.clientTop + c.scrollTop;   // 不补时上沿在哪
    sec.style.setProperty("--px-top-pad", `${Math.ceil(top / q - 1e-3) * q - top}px`);
    if (!h) return;
    h.style.removeProperty("--px-title-pad");
    const r = document.createRange(); r.selectNodeContents(h);
    const box = r.getBoundingClientRect(), snap = prefs!.pixelWidth === 5 ? CELL_COLS * m!.unit : m!.unit;
    if (box.height > m!.fontSize * m!.lineHeight * 1.5 || box.width >= m!.width) return;   // 折成两行了
    h.style.setProperty("--px-title-pad", `${Math.floor((m!.width - box.width) / 2 / snap + 1e-6) * snap}px`);
  }
  // 翻章栏的高度变了（界面字体晚到、窗口变窄折行）= 章的上沿挪了：盯着正文栏的尺寸
  const innerWatch = typeof ResizeObserver === "function" ? new ResizeObserver(() => alignPixelChapter()) : null;
  // 字体晚到（标题的宽度变了）、换主题（点阵的底色变了）都要重算
  if (typeof document !== "undefined") {
    document.fonts?.addEventListener?.("loadingdone", () => alignPixelChapter());
    if (typeof MutationObserver === "function") new MutationObserver(() => layoutPixel()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
  let dprQuery: MediaQueryList | null = null;
  function watchDpr(): void {   // 换显示器 / 缩放页面 = 像素比变了，容器尺寸不一定变
    dprQuery?.removeEventListener("change", onDpr);
    dprQuery = typeof matchMedia === "function" ? matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`) : null;
    dprQuery?.addEventListener("change", onDpr);
  }
  function onDpr(): void { layoutPixel(); watchDpr(); }
  if (typeof ResizeObserver === "function") new ResizeObserver(() => layoutPixel()).observe(c);
  // 只有 Chromium 内核会给像素字涂次像素彩边，也只有它需要靠合成层换灰度抗锯齿（styles.css data-gray-aa）；userAgentData 只有 Chromium 有。
  // iPhone / iPad 上的浏览器（都是 WebKit，认 -webkit-touch-callout）一律不加：就算哪个壳补了 userAgentData，大合成层在 WebKit 上会撕裂
  const ios = typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("-webkit-touch-callout", "none");
  c.dataset.grayAa = typeof navigator !== "undefined" && "userAgentData" in navigator && !ios ? "1" : "";
  watchDpr();

  // ── 朗读：正文文本节点上的偏移 ⇄ 屏幕 ──
  const bodyNode = (): Text | null => { const n = c.querySelector<HTMLElement>(".txt-body")?.firstChild; return n && n.nodeType === 3 ? (n as Text) : null; };
  const highlights = (): { set(k: string, v: unknown): void; delete(k: string): void } | null => (globalThis as unknown as { CSS?: { highlights?: { set(k: string, v: unknown): void; delete(k: string): void } } }).CSS?.highlights ?? null;
  function rangeOf(span: { start: number; end: number }): Range | null {
    const node = bodyNode(); if (!node) return null;
    const n = node.length, a = Math.max(0, Math.min(n, span.start)), b = Math.max(a, Math.min(n, span.end));
    const r = document.createRange(); r.setStart(node, a); r.setEnd(node, b); return r;
  }
  function offsetAt(x: number, y: number): number | null {
    const node = bodyNode(); if (!node) return null;
    const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
    let hit: Node | null = null, off = 0;
    if (doc.caretPositionFromPoint) { const p = doc.caretPositionFromPoint(x, y); if (p) { hit = p.offsetNode; off = p.offset; } }
    else if (doc.caretRangeFromPoint) { const r = doc.caretRangeFromPoint(x, y); if (r) { hit = r.startContainer; off = r.startOffset; } }
    if (hit !== node) return null;
    // 浏览器给的是「离这一点最近的字缝」——点在短行右边、段与段之间、正文下面的空白也会落到某个缝上。只认真的点在字上的：
    // 缝前、缝后那个字的框（上下各放宽框高的三成，点在两行之间的缝里也算）包住这一点；都不包 = 没点在字上（朗读态下 = 叫菜单，
    // user 2026-10-02「语音的时候点没有文字的地方能不能触发菜单而不是触发语音？」）
    const on = (i: number): boolean => {
      if (i < 0 || i >= node.length || /\s/.test(node.data[i]!)) return false;
      const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + 1);
      for (const q of Array.from(r.getClientRects())) { const dy = q.height * 0.3; if (x >= q.left - 1 && x <= q.right + 1 && y >= q.top - dy && y <= q.bottom + dy) return true; }
      return false;
    };
    if (on(off - 1)) return off - 1;
    return on(off) ? off : null;
  }
  function markReading(span: { start: number; end: number } | null): void {
    const reg = highlights(); const H = (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
    if (!reg || !H) return;
    const r = span ? rangeOf(span) : null;
    if (r) reg.set(READING_HIGHLIGHT, new H(r)); else reg.delete(READING_HIGHLIGHT);
  }

  function render(): void {
    markReading(null);
    c.innerHTML = "";
    const inner = document.createElement("div"); inner.className = "txt-inner";
    inner.appendChild(nav("top"));
    const sec = document.createElement("section"); sec.className = "txt-chapter";
    const ch = chapters[cur];
    if (ch) {
      if (!ch.synthetic) { const h = document.createElement("h2"); h.className = "txt-chapter-title"; h.textContent = titleOf(cur); sec.appendChild(h); }
      const body = document.createElement("div"); body.className = "txt-body"; body.textContent = text.slice(ch.bodyStart, ch.end); sec.appendChild(body);
    }
    inner.appendChild(sec);
    inner.appendChild(nav("bottom"));
    c.appendChild(inner);
    alignPixelChapter();
    innerWatch?.disconnect(); innerWatch?.observe(inner);
    // restore frac：一帧后再校准一次（字体晚加载高度会变）
    restoring = true;
    const yf = pendingFrac ?? 0; pendingFrac = null;
    requestAnimationFrame(() => {
      c.scrollTop = maxScroll() * yf;
      requestAnimationFrame(() => { c.scrollTop = maxScroll() * yf; snapPage(); restoring = false; });
    });
    d.onChapter(cur, titleOf(cur));
  }
  function nav(pos: "top" | "bottom"): HTMLElement {
    const wrap = document.createElement("div"); wrap.className = `chapter-nav chapter-nav-${pos}`;
    const prevB = document.createElement("button"); prevB.type = "button"; prevB.className = "chapter-nav-button"; prevB.textContent = d.text.prev; prevB.disabled = cur <= 0; prevB.addEventListener("click", prev);
    const mid = document.createElement("div"); mid.className = "chapter-nav-mid";
    const title = document.createElement("div"); title.className = "chapter-nav-title"; title.textContent = titleOf(cur);
    const prog = document.createElement("div"); prog.className = "chapter-nav-progress"; prog.textContent = d.text.progress(cur + 1, chapters.length);
    mid.append(title, prog);
    const nextB = document.createElement("button"); nextB.type = "button"; nextB.className = "chapter-nav-button"; nextB.textContent = d.text.next; nextB.disabled = cur >= chapters.length - 1; nextB.addEventListener("click", next);
    wrap.append(prevB, mid, nextB);
    return wrap;
  }
  function refreshProgressOnly(): void {
    const n = (pending?.chapters ?? chapters).length;
    c.querySelectorAll<HTMLElement>(".chapter-nav-progress").forEach((el) => { el.textContent = d.text.progress(cur + 1, n); });
    c.querySelectorAll<HTMLButtonElement>(".chapter-nav-bottom .chapter-nav-button:last-child, .chapter-nav-top .chapter-nav-button:last-child").forEach((b) => { b.disabled = cur >= n - 1; });
  }
  function current(): Anchor | null {
    if (!loaded || chapters.length === 0) return null;
    return { chapter: cur, title: chapters[cur]?.title ?? "", frac: clampFrac(c.scrollTop / Math.max(1, maxScroll())) };
  }
  const onScroll = () => {
    if (restoring) return;
    touchedFlag = true;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveTimer = null; const p = current(); if (p) d.onPosition(p); }, 500);
  };
  c.addEventListener("scroll", onScroll, { passive: true });

  /** 有 pending 就先切底稿：当前章按标题在新表里找回。 */
  function swapPending(): void {
    if (!pending) return;
    const anchor: Anchor = { chapter: cur, title: chapters[cur]?.title ?? "", frac: 0 };
    text = pending.text; chapters = pending.chapters; pending = null;
    cur = resolveAnchor(anchor, chapters);
  }
  function goTo(i: number, frac = 0): void {
    if (chapters.length === 0 && !pending) return;
    swapPending();
    const idx = Math.max(0, Math.min(chapters.length - 1, i));
    if (idx === cur && c.scrollTop < 4) return;
    cur = idx; pendingFrac = frac; touchedFlag = true;
    render();
    const p = current(); if (p) d.onPosition(p);
  }
  function next(): void { const n = (pending?.chapters ?? chapters).length; if (cur < n - 1) goTo(cur + 1); }
  function prev(): void { if (cur > 0) goTo(cur - 1); }

  return {
    load(t, chs, anchor) {
      text = t; chapters = chs.length ? chs : [{ title: "", start: 0, bodyStart: 0, end: t.length, synthetic: "whole" }]; pending = null; loaded = true; touchedFlag = false;
      cur = anchor ? resolveAnchor(anchor, chapters) : 0;
      pendingFrac = anchor ? clampFrac(anchor.frac) : 0;
      render();
    },
    adopt(t, chs) {
      const upd = chapterDiff(text, chapters, t, chs, cur);
      pending = { text: t, chapters: chs };
      refreshProgressOnly();
      return upd;
    },
    applyPending() {
      if (!pending) return false;
      const frac = clampFrac(c.scrollTop / Math.max(1, maxScroll()));
      swapPending(); pendingFrac = frac; render();
      const p = current(); if (p) d.onPosition(p);
      return true;
    },
    hasPending: () => pending != null,
    current,
    restore(anchor) {
      if (!loaded) return false;
      swapPending();
      const i = resolveAnchor(anchor, chapters);
      if (i !== cur) { cur = i; pendingFrac = clampFrac(anchor.frac); render(); }
      else { restoring = true; c.scrollTop = maxScroll() * clampFrac(anchor.frac); snapPage(); requestAnimationFrame(() => { c.scrollTop = maxScroll() * clampFrac(anchor.frac); snapPage(); restoring = false; }); }
      return true;
    },
    goTo: (i) => goTo(i), next, prev,
    currentIndex: () => cur,
    chapters: () => chapters,
    titleOf,
    pageStep(dir) {
      if (pager) { stepPage(dir); return; }
      touchedFlag = true;
      if (dir > 0) { if (c.scrollTop >= maxScroll() - 4) next(); else c.scrollBy({ top: c.clientHeight * 0.9, behavior: "smooth" }); }
      else { if (c.scrollTop <= 4) prev(); else c.scrollBy({ top: -c.clientHeight * 0.9, behavior: "smooth" }); }
    },
    lineStep(dir, lines) {
      if (pager) { stepPage(dir); return; }
      touchedFlag = true;
      const cs = getComputedStyle(c);
      const fs = parseFloat(cs.getPropertyValue("--txt-font-size")), lh = parseFloat(cs.getPropertyValue("--txt-line-height"));
      const lineHeight = Number.isFinite(fs) && Number.isFinite(lh) && fs > 0 ? fs * lh : null;
      if (!lineHeight) { c.scrollBy({ top: (dir * c.clientHeight) / 3 }); return; }
      const body = c.querySelector<HTMLElement>(".txt-body");
      const anchor = body ? body.offsetTop : 0;
      const targetRaw = c.scrollTop + dir * lineHeight * lines;
      const N = Math.round((targetRaw - anchor) / lineHeight);
      c.scrollTop = Math.max(0, anchor + N * lineHeight);
    },
    applyPrefs(p) {
      prefs = p;
      c.style.setProperty("--txt-font-size", `${p.fontSize}px`);
      c.style.setProperty("--txt-line-height", String(p.lineHeight));
      c.style.setProperty("--txt-max-width", `${READER_WIDTH_PX[p.widthTier]}px`);
      c.dataset.fontFamily = p.fontFamily;
      c.dataset.pixelWidth = String(p.pixelWidth);
      layoutPixel();
    },
    pagerRows: () => pager?.rows ?? 0,
    pagerHit(x, y) {
      if (!pager) return false;
      const box = c.getBoundingClientRect(), ml = parseFloat(c.style.getPropertyValue("--px-inner-ml")) || 0, w = parseFloat(c.style.getPropertyValue("--px-inner-width")) || box.width;
      const top = box.top + pager.top;
      return y >= top && y <= top + pager.H && x >= box.left + ml && x <= box.left + ml + w;
    },
    touched: () => touchedFlag,
    isLoaded: () => loaded,
    bodyText: () => bodyNode()?.data ?? "",
    offsetAt,
    firstVisibleOffset() {
      const body = c.querySelector<HTMLElement>(".txt-body"); if (!body) return 0;
      const box = c.getBoundingClientRect(), b = body.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(body).lineHeight) || 30;
      return offsetAt(b.left + 4, Math.max(box.top + (pager?.top ?? 0), b.top) + lh * 0.5) ?? 0;
    },
    markReading,
    revealSpan(span) {
      const r = rangeOf(span); if (!r) return;
      const q = r.getBoundingClientRect(), box = c.getBoundingClientRect();
      const g = pages();
      if (g && pager) {   // BP 机：翻到这一句开头所在的那一屏（一句跨屏时，读到下一屏的字再翻）
        const y = q.top - box.top + c.scrollTop - pager.top;   // 这一句在「第 0 页时屏的上沿」以下多少
        const i = Math.max(0, Math.min(g.last, Math.floor((y - g.base) / g.step + 1e-3)));
        if (i !== pageNow(g)) { touchedFlag = true; showPage(i); }
        return;
      }
      const top = q.top - box.top, bottom = q.bottom - box.top;
      if (top >= box.height * 0.12 && bottom <= box.height * 0.72) return;   // 已经在舒服的范围里
      touchedFlag = true;
      c.scrollBy({ top: top - box.height * READING_LINE_ANCHOR, behavior: "smooth" });
    },
    teardown() { markReading(null); if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; } c.innerHTML = ""; text = ""; chapters = []; pending = null; cur = 0; loaded = false; touchedFlag = false; },
  };
}
