// TXT 阅读器 —— 一章一屏（v1 viewer-txt.js 重写为 TS，语义不变；imperative island，不进任何 reactive 图）。created 2026-09-19 by Claude Fable 5.1
//   · 每次只渲染当前一章（DOM 不爆）；顶/底各一排「上一章 / 下一章」+ 进度 `i / n`
//   · 位置 = Anchor {chapter, title, frac}（frac = 章内滚动比例）；scroll 500ms 防抖后报位置；翻章立即报
//   · **adopt(newText)**（活书，计划 §4.6）：换底稿但**不重画当前章**——只更新章数/进度；翻章或 applyPending() 才用新字节
//   · 偏好（字号/行高/字体/行宽档）经 CSS 变量作用在容器上；由 app 从 device-kv 读了传进来
import type { Chapter, Anchor, LiveUpdate } from "../chapters/index.ts";
import { resolveAnchor, clampFrac, diff as chapterDiff } from "../chapters/index.ts";
import { READER_WIDTH_PX, READING_LINE_ANCHOR, PIXEL_SEAM_RATIO } from "../config.ts";

/** pixelScale / pixelGap 只在像素档起作用（0.2.31）：一个字像素 = pixelScale 个物理像素；两行之间空 pixelGap 行字像素。 */
export interface ReaderPrefs { fontSize: number; lineHeight: number; fontFamily: "sans" | "serif" | "pixel"; widthTier: "novel" | "classic"; pixelScale: number; pixelGap: number }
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

  // ── 像素档的格子（0.2.31）：字像素要正好落在整数个物理像素上才清楚 ──
  //   字号 = 8 × 倍数 / 设备像素比（CSS px）；行高 = (8 + 行距) 个字像素；正文栏宽 = 整数个 6 像素宽的格子；
  //   正文栏左边按物理像素取整（居中算出来常是半个像素）。容器尺寸、像素比一变就重算。
  let prefs: ReaderPrefs | null = null;
  function layoutPixel(): void {
    if (!prefs || prefs.fontFamily !== "pixel") return;
    const dpr = window.devicePixelRatio || 1;
    const px = prefs.pixelScale / dpr, cell = 6 * px;
    const avail = Math.min(c.clientWidth - 28, READER_WIDTH_PX[prefs.widthTier]);
    const width = Math.max(4, Math.floor(avail / cell)) * cell;
    // 栏左边对齐到物理像素：Chrome 排版的位置只取 1/64 CSS px 的整数倍，像素比 1.25 时大多数物理像素位置写不出来 →
    // 只对齐到「既是整物理像素、又是 1/64 的整数倍」的位置（1.25 = 每 5 个物理像素一个，2 = 每个都行）
    let step = 1; while (step < 64 && Math.abs((step / dpr) * 64 - Math.round((step / dpr) * 64)) > 1e-6) step++;
    const left = c.getBoundingClientRect().left + c.clientLeft;
    const ml = (Math.round(((left + (c.clientWidth - width) / 2) * dpr) / step) * step) / dpr - left;
    c.style.setProperty("--txt-font-size", `${8 * px}px`);
    c.style.setProperty("--txt-line-height", String((8 + prefs.pixelGap) / 8));
    c.style.setProperty("--px-inner-width", `${width}px`);
    c.style.setProperty("--px-inner-ml", `${Math.max(0, ml)}px`);
    // 点阵（液晶主题下才画，styles.css）：格子边上一条 1 物理像素的缝。行距是奇数行时，字在行里往下错半个字像素（行高平分上下）→ 网格跟着错。
    c.style.setProperty("--px-unit", `${px}px`);
    // 缝：比例 × 倍数 = 几个物理像素；不到 1 个 → 画 1 个、浓度按比例减（子像素细线）；够 1 个以上 → 取整、实色
    const seam = PIXEL_SEAM_RATIO * prefs.pixelScale;
    c.style.setProperty("--px-line", `${Math.max(1, Math.round(seam)) / dpr}px`);
    c.style.setProperty("--px-seam-alpha", `${Math.round(Math.min(1, seam) * 100)}%`);
    const hl = Math.round((prefs.pixelGap * prefs.pixelScale) / 2) / dpr;   // 半个行距 = 字在行里往下错多少
    c.style.setProperty("--px-grid-y", `${(Math.round((prefs.pixelGap * prefs.pixelScale) / 2) % prefs.pixelScale) / dpr}px`);
    // 1602 式：没亮的点只在每个字的 5×8 里，字和字之间那一列、行距那几行不画点
    c.style.setProperty("--px-cell", `${cell}px`);
    c.style.setProperty("--px-glyph-w", `${5 * px}px`);
    c.style.setProperty("--px-lh", `${(8 + prefs.pixelGap) * px}px`);
    c.style.setProperty("--px-hl", `${hl}px`);
    c.style.setProperty("--px-hl-end", `${hl + 8 * px}px`);
    // 格子图块的尺寸：一块装「像素比」个周期 → 正好是整数个 CSS 像素（Chrome 排版只取 1/64 像素，像素比 3 时一个点 7/3 像素写不准、越铺越偏）
    const tiles = Math.max(1, Math.round(dpr));
    c.style.setProperty("--px-tile-u", `${px * tiles}px`);
    c.style.setProperty("--px-tile-cw", `${cell * tiles}px`);
    c.style.setProperty("--px-tile-lh", `${(8 + prefs.pixelGap) * px * tiles}px`);
    // ×2 时一条缝就占半个点，不画；像素比不是整数（Windows 125% / 150%）时浏览器画渐变不对齐物理像素、缝会糊，也不画（冒烟 1.25 实测）
    c.dataset.dots = prefs.pixelScale >= 3 && Number.isInteger(dpr) ? "1" : "";
    alignPixelTitle(width / cell);
  }
  /** 像素档的章标题：整行居中时左右剩奇数格，标题会错开半个字、落在两个字格中间（点阵的缝从字中间穿过）。
   *  改成左对齐 + 左边空 ⌊(一行几格 − 标题几个字) / 2⌋ 格；标题比一行长就从头排。每个字都是一格宽（等宽字体）。 */
  function alignPixelTitle(cols?: number): void {
    const h = c.querySelector<HTMLElement>(".txt-chapter-title"); if (!h) return;
    if (!prefs || prefs.fontFamily !== "pixel") { h.style.removeProperty("--px-title-pad"); return; }
    const n = [...(h.textContent ?? "")].length;
    cols ??= Math.round(parseFloat(c.style.getPropertyValue("--px-inner-width")) / parseFloat(c.style.getPropertyValue("--px-cell")));
    h.style.setProperty("--px-title-pad", String(n < cols ? Math.floor((cols - n) / 2) : 0));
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
    alignPixelTitle();
    // restore frac：一帧后再校准一次（字体晚加载高度会变）
    restoring = true;
    const yf = pendingFrac ?? 0; pendingFrac = null;
    requestAnimationFrame(() => {
      c.scrollTop = maxScroll() * yf;
      requestAnimationFrame(() => { c.scrollTop = maxScroll() * yf; restoring = false; });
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
  function goTo(i: number): void {
    if (chapters.length === 0 && !pending) return;
    swapPending();
    const idx = Math.max(0, Math.min(chapters.length - 1, i));
    if (idx === cur && c.scrollTop < 4) return;
    cur = idx; pendingFrac = 0; touchedFlag = true;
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
      else { restoring = true; c.scrollTop = maxScroll() * clampFrac(anchor.frac); requestAnimationFrame(() => { c.scrollTop = maxScroll() * clampFrac(anchor.frac); restoring = false; }); }
      return true;
    },
    goTo, next, prev,
    currentIndex: () => cur,
    chapters: () => chapters,
    titleOf,
    pageStep(dir) {
      touchedFlag = true;
      if (dir > 0) { if (c.scrollTop >= maxScroll() - 4) next(); else c.scrollBy({ top: c.clientHeight * 0.9, behavior: "smooth" }); }
      else { if (c.scrollTop <= 4) prev(); else c.scrollBy({ top: -c.clientHeight * 0.9, behavior: "smooth" }); }
    },
    lineStep(dir, lines) {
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
      layoutPixel();
    },
    touched: () => touchedFlag,
    isLoaded: () => loaded,
    bodyText: () => bodyNode()?.data ?? "",
    offsetAt,
    firstVisibleOffset() {
      const body = c.querySelector<HTMLElement>(".txt-body"); if (!body) return 0;
      const box = c.getBoundingClientRect(), b = body.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(body).lineHeight) || 30;
      return offsetAt(b.left + 4, Math.max(box.top, b.top) + lh * 0.5) ?? 0;
    },
    markReading,
    revealSpan(span) {
      const r = rangeOf(span); if (!r) return;
      const q = r.getBoundingClientRect(), box = c.getBoundingClientRect();
      const top = q.top - box.top, bottom = q.bottom - box.top;
      if (top >= box.height * 0.12 && bottom <= box.height * 0.72) return;   // 已经在舒服的范围里
      touchedFlag = true;
      c.scrollBy({ top: top - box.height * READING_LINE_ANCHOR, behavior: "smooth" });
    },
    teardown() { markReading(null); if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; } c.innerHTML = ""; text = ""; chapters = []; pending = null; cur = 0; loaded = false; touchedFlag = false; },
  };
}
