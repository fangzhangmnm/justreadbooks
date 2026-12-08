// 组合根：把 store 接缝 / 书架屏 / 阅读器 / 设置 / PWA 壳接成一个 app。created 2026-09-19 by Claude Fable 5.1
// 这里只有接线与事件编排，没有业务规则（规则住各模块头注释）。计划 = ai-docs/20260919-modernization-plan.md。
import { APP_VERSION } from "./version.ts";
import { FOREGROUND_POLL_MS, READER_DEFAULTS, FONT_SIZE_RANGE, PIXEL_SCALE_RANGE, PIXEL_GAPS, PAGER_ROWS, defaultPixelScale, COLLECTIONS, WAKE_RECHECK_AFTER_MS } from "./config.ts";
import { cloudOnline, createCloudWatch, isCloudOff, onCloudOffChange, rawOnline } from "./cloud-watch.ts";
import { createOfflineBar } from "./offline-bar.ts";
import { BOOK_SUFFIX } from "./identifiers.ts";
import { initI18n, t, lang, setLang, LANGS, LANG_NAME, type Lang } from "./i18n/index.ts";
import { initErrorBadge, reportError, errorLog } from "./error-badge.ts";
import { initDiagLog, note as diagNote, entries as diagEntries } from "./diag-log.ts";
import { initSheets, openConfirmSheet, openChoiceSheet, openInputSheet, withBusy } from "./sheets.ts";
import { configureFloors, togglePopupMenu, currentPopupMenu, showNotice, closeNotice } from "@internal/workbench-elements";
import { humanSize, type GalleryView } from "@internal/gallery";
import { auth, initCollections, reconcileCollections, flushCollections, requireStore, requestStoragePersistence, setActiveBookName, readingPos } from "./app-store.ts";
import { openBook, refreshBookInBackground, keepBookOffline, offloadBook, uploadBook, renameBook, stemOf, splitPath, isBookName } from "./books.ts";
import { getPosition, notePosition, markOpened, flushPosition, keepalivePosition, recentBooks } from "./reading-position.ts";
import { getBookPref, setBookPref, moveBookPref } from "./book-prefs.ts";
import { split, listBuiltin, statusHeader, type Chapter, type Anchor, type ChapterPref } from "./chapters/index.ts";
import { decodeBytes } from "./encoding.ts";
import { createTxtReader, type ReaderPrefs } from "./reader/txt.ts";
import { initKeys } from "./reader/keys.ts";
import { initChaptersView } from "./chapters-view.ts";
import { initGalleryHost, shelfLayout } from "./gallery-host.ts";
import { initPwaShell } from "./pwa-shell.ts";
import { runFactoryReset } from "./factory-reset.ts";
import { holdUntilSettled } from "./settle-hold.ts";
import { setStoreQuietStatus } from "./store-ui.ts";
import { deviceKvGet, deviceKvSet, deviceKvGetJson, deviceKvSetJson } from "./device-kv.ts";
import { loadSansFace, loadPixelFaces } from "./fonts.ts";
import { initReadAloudHost, type ReadAloudHost } from "./read-aloud-host.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// ── 早期初始化（DOM 已就绪：module 默认 deferred）──
initI18n();
const toastEl = $("toast");
let toastTimer: ReturnType<typeof setTimeout> | null = null;
/** 瞬时状态：底部 toast，3s 淡出（错误 8s），空串立即收。 */
function setStatus(text: string, opts: { error?: boolean } = {}): void {
  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  toastEl.textContent = text;
  toastEl.classList.toggle("error", !!opts.error);
  toastEl.classList.toggle("show", !!text);
  if (text) toastTimer = setTimeout(() => { toastEl.classList.remove("show"); toastTimer = null; }, opts.error ? 8000 : 3000);
}
initErrorBadge({ status: (text) => setStatus(text), dismissHint: () => t("err.dismissHint") });
initDiagLog();
initSheets({ ok: t("common.ok"), cancel: t("common.cancel") });
setStoreQuietStatus((text) => setStatus(text));
const topBar = $("topBar");
configureFloors({ toolbarBottom: () => Math.max(0, topBar.getBoundingClientRect().bottom) });   // 阅读时顶栏藏起（负坐标）→ 地板退到 0
console.log("[jrb] build:", APP_VERSION);
$("settingsBuild").textContent = APP_VERSION;

// ── 主题 / 阅读偏好（device-kv，设备属性不跟云）──
type Theme = "auto" | "day" | "night" | "lcd";
const KV_THEME = "theme", KV_PREFS = "reader-prefs", KV_LAST_OPEN = "last-open";
function theme(): Theme { const v = deviceKvGet(KV_THEME); return v === "day" || v === "night" || v === "lcd" ? v : "auto"; }
function applyTheme(v: Theme): void { deviceKvSet(KV_THEME, v === "auto" ? null : v); document.documentElement.dataset.theme = v; }
function readerPrefs(): ReaderPrefs {
  const p = deviceKvGetJson<Partial<ReaderPrefs>>(KV_PREFS, {});
  return {
    fontSize: Math.min(FONT_SIZE_RANGE.max, Math.max(FONT_SIZE_RANGE.min, Number(p.fontSize) || READER_DEFAULTS.fontSize)),
    lineHeight: Number(p.lineHeight) || READER_DEFAULTS.lineHeight,
    fontFamily: p.fontFamily === "serif" || p.fontFamily === "pixel" ? p.fontFamily : "sans",
    widthTier: p.widthTier === "classic" ? "classic" : "novel",
    pixelScale: Math.min(PIXEL_SCALE_RANGE.max, Math.max(PIXEL_SCALE_RANGE.min, Math.round(Number(p.pixelScale)) || defaultPixelScale(window.devicePixelRatio || 1))),
    pixelGap: (PIXEL_GAPS as readonly number[]).includes(Number(p.pixelGap)) ? Number(p.pixelGap) : READER_DEFAULTS.pixelGap,
    pixelWidth: Number(p.pixelWidth) === 5 ? 5 : Number(p.pixelWidth) === 3 ? 3 : READER_DEFAULTS.pixelWidth,
    pager: (PAGER_ROWS as readonly number[]).includes(Number(p.pager)) ? Number(p.pager) : READER_DEFAULTS.pager,
  };
}
function setReaderPrefs(patch: Partial<ReaderPrefs>): void { const next = { ...readerPrefs(), ...patch }; deviceKvSetJson(KV_PREFS, next); reader.applyPrefs(next); renderSettings(); if (patch.fontFamily || patch.pixelWidth) void ensureReadingFont(); }
// ── 内置字体（0.2.0）：黑体档 = 家族公共字体（思源黑体全量）；像素档（0.2.31）= TinyChinese 暂行版 + 缺字方框。首帧之后才取；宋体档不取。──
const fontInstall: { [k: string]: Promise<boolean> | undefined } = {};
/** 装当前档的内置字体。装进文档那一下正文会重排（行高、折行都可能变）→ 先记下章内比例，装完按同一比例对回去，读到哪还在哪。 */
function ensureReadingFont(): Promise<boolean> {
  const p = readerPrefs();
  if (p.fontFamily === "serif") return Promise.resolve(false);
  const fam = p.fontFamily === "pixel" ? `pixel${p.pixelWidth}` : "sans";   // 像素档 3 宽 / 5 宽各是一份字体
  return (fontInstall[fam] ??= (p.fontFamily === "sans" ? loadSansFace().then((f) => (f ? [f] : null)) : loadPixelFaces(p.pixelWidth)).then((faces) => {
    if (!faces) { delete fontInstall[fam]; return false; }
    const at = book ? reader.current() : null;
    for (const f of faces) document.fonts.add(f);
    if (at) reader.restore(at);
    diagNote("font", `built-in ${fam} installed`);
    return true;
  }));
}
applyTheme(theme());

// ── 阅读器 ──
const readerEl = $("reader"), landingEl = $("landing"), titleEl = $("bookTitle"), chapterEl = $("chapterLine");
let readAloud: ReadAloudHost | null = null;   // 朗读接缝（0.2.1）：阅读器建好之后才接
const reader = createTxtReader({
  container: readerEl,
  onPosition: (a) => { if (book) notePosition(book.name, a); },
  onChapter: (_i, title) => { chapterEl.textContent = title; readAloud?.contentChanged(); },   // 正文换了：朗读停下（朗读自己翻的章除外，接缝里有数）
  text: { prev: t("rd.prev"), next: t("rd.next"), head: t("rd.head"), whole: t("rd.whole"), chapterN: (n) => t("rd.chapterN", { n }), progress: (i, n) => t("rd.progress", { i, n }) },
});
reader.applyPrefs(readerPrefs());

interface OpenBookState { name: string; text: string; chapters: readonly Chapter[]; chosen: string | null; encoding: string; header: string | null }
let book: OpenBookState | null = null;
const activeName = () => book?.name ?? null;

// ── 沉浸阅读（user 2026-09-19「同意，我也不喜欢左右翻章」）：阅读时顶栏默认藏；阅读区中间 1/3 轻点 = 开关；一滚动就收；左右 1/3 不接任何动作；
//   回到阅读（关书架 / 关设置）默认藏。主流滚动式阅读器（Apple Books 滚动 / 微信读书滚动）同款；不做定时自动收。
function chromeShown(): boolean { return document.body.dataset.chrome === "shown"; }
let chromeShownAtScroll = 0;
function setChrome(shown: boolean): void { document.body.dataset.chrome = shown ? "shown" : "hidden"; if (shown) chromeShownAtScroll = readerEl.scrollTop; }
function setReadingMode(on: boolean): void { if (on) document.body.dataset.reading = "1"; else delete document.body.dataset.reading; setChrome(false); }
{
  let tap: { x: number; y: number; t: number; scroll: number } | null = null;
  readerEl.addEventListener("pointerdown", (e) => { if (e.button !== 0) { tap = null; return; } tap = { x: e.clientX, y: e.clientY, t: performance.now(), scroll: readerEl.scrollTop }; });
  readerEl.addEventListener("pointercancel", () => { tap = null; });
  readerEl.addEventListener("pointerup", (e) => {
    const d = tap; tap = null;
    if (!d || !book || e.button !== 0) return;
    if ((e.target as HTMLElement | null)?.closest("button, a, input, select, textarea")) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 || performance.now() - d.t > 350 || Math.abs(readerEl.scrollTop - d.scroll) > 2) return;   // 拖 / 长按 / 滚动都不算轻点
    if (readAloud?.active()) { if (!readAloud.tapAt(e.clientX, e.clientY)) setChrome(!chromeShown()); return; }   // 朗读态：点在字上 = 读这一句；点在没有字的地方 = 叫 / 收菜单（不分左右；user 2026-10-02）
    if (reader.pagerRows()) { if (reader.pagerHit(e.clientX, e.clientY)) reader.pageStep(1); else setChrome(!chromeShown()); return; }   // BP 机：点屏 = 下一屏，点外框 = 叫 / 收菜单
    const r = readerEl.getBoundingClientRect();
    const fx = (e.clientX - r.left) / Math.max(1, r.width);
    if (fx < 1 / 3 || fx > 2 / 3) return;   // 左右 1/3：什么都不做（不翻章，章尾章首有按钮）
    setChrome(!chromeShown());
  });
  readerEl.addEventListener("scroll", () => { if (chromeShown() && Math.abs(readerEl.scrollTop - chromeShownAtScroll) > 12) setChrome(false); }, { passive: true });
  // 到顶再下拉 = 出顶栏（user 2026-09-20「到顶的时候再下拉应该出顶栏。主视图也相应能下拉一点而不是被覆盖」；顶栏改推正文见 CSS）。
  //   触屏走 touchmove（滚动一开始 pointer 就被 cancel，touch 不会）；鼠标 / 触控板走 wheel（到顶再往上滚一格）。
  const PULL_PX = 40;
  let pull: { y: number } | null = null;
  readerEl.addEventListener("touchstart", (e) => { pull = readerEl.scrollTop <= 0 && e.touches.length === 1 ? { y: e.touches[0]!.clientY } : null; }, { passive: true });
  readerEl.addEventListener("touchmove", (e) => {
    if (!pull || !book || chromeShown() || reader.pagerRows()) return;
    if (readerEl.scrollTop > 0) { pull = null; return; }
    if ((e.touches[0]?.clientY ?? pull.y) - pull.y > PULL_PX) { pull = null; setChrome(true); }
  }, { passive: true });
  readerEl.addEventListener("touchend", () => { pull = null; }, { passive: true });
  readerEl.addEventListener("wheel", (e) => { if (book && !chromeShown() && !reader.pagerRows() && readerEl.scrollTop <= 0 && e.deltaY < 0) setChrome(true); }, { passive: true });
}
function renderTopbar(): void {
  setReadingMode(!!book);
  titleEl.textContent = book ? stemOf(book.name) : t("ui.appTitle");
  $("chaptersButton").hidden = !book;
  $("readAloudButton").hidden = !book || !readAloud?.available();
  landingEl.classList.toggle("hidden", !!book);
  readerEl.classList.toggle("hidden", !book);
  if (!book) chapterEl.textContent = "";
}
function splitFor(name: string, text: string): { chapters: readonly Chapter[]; chosen: string | null } {
  const pref = getBookPref(name);
  return split(text, pref, (e) => { reportError(e, "warning"); setStatus(t("settings.chapterBad", { e: String((e as Error).message ?? e) }), { error: true }); });
}
/** 字节 → 状态（解码 + 切章 + 状态头）。 */
function decodeBook(name: string, blob: Blob): Promise<OpenBookState> {
  return blob.arrayBuffer().then((buf) => {
    const { text, encoding } = decodeBytes(buf);
    const { chapters, chosen } = splitFor(name, text);
    return { name, text, chapters, chosen, encoding, header: statusHeader(text) };
  });
}

// 首开下载进度（不是模态：可回书架，下载继续、变本机副本）
const progressEl = $("openProgress"), progressText = $("openProgressText"), progressFill = $("openProgressFill");
function showProgress(done: number, total: number): void {
  progressEl.classList.remove("hidden");
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : null;
  progressText.textContent = pct == null ? t("rd.downloadingUnknown") : t("rd.downloading", { pct });
  progressFill.style.width = `${pct ?? 0}%`;
}
function hideProgress(): void { progressEl.classList.add("hidden"); }
$("openProgressCancel").addEventListener("click", () => { hideProgress(); void galleryHost.open(); });

/** 开不了的书：本机「上次那本」指针清掉（不然每次启动白试一次），本 session 从「继续读」条摘掉（位置条目不删——可能只是离线暂时够不着）。 */
const recentHidden = new Set<string>();
function forgetFailedOpen(name: string): void { if (deviceKvGet(KV_LAST_OPEN) === name) deviceKvSet(KV_LAST_OPEN, null); recentHidden.add(name); }
let openSeq = 0;
/** 打开一本书（计划 §2 前提 0：本地优先秒开，后台追新）。返回 true = 已切过去。 */
async function openBookByName(name: string, opts: { size?: number; allowBig?: boolean; quiet?: boolean } = {}): Promise<boolean> {
  if (!isBookName(name)) { setStatus(t("rd.badTxt"), { error: true }); return false; }
  if (book?.name === name) return true;
  const seq = ++openSeq;
  closeNotice("book-updated");
  if (!opts.quiet) setStatus(t("rd.statusOpening", { name: stemOf(name) }));
  let r;
  try { r = await openBook(name, { ...(opts.size != null ? { size: opts.size } : {}), ...(opts.allowBig ? { allowBig: true } : {}), onProgress: showProgress }); }
  catch (e) { hideProgress(); reportError(e, "error"); return false; }
  finally { if (seq === openSeq) hideProgress(); }
  if (seq !== openSeq) return false;   // 期间又开了别本
  if (r.kind === "too-big") {
    const ok = await openConfirmSheet(t("rd.bigTitle"), t("rd.bigMsg", { name: stemOf(name), size: humanSize(r.size) }), { okLabel: t("rd.bigOpen") });
    return ok ? openBookByName(name, { ...opts, allowBig: true }) : false;
  }
  if (r.kind === "unavailable") { setStatus(t("rd.unavailable"), { error: true }); forgetFailedOpen(name); return false; }
  let st: OpenBookState;
  try { st = await decodeBook(name, r.blob); } catch (e) { reportError(e, "error"); setStatus(t("rd.badTxt"), { error: true }); forgetFailedOpen(name); return false; }
  if (seq !== openSeq) return false;
  void flushPosition();   // 上一本的位置推云走后台；绝不在切书路径上等网络（user 2026-09-19「点了 gallery 之后有卡顿」= 这里和 galleryHost.open 曾 await 云端往返）
  book = st; setActiveBookName(name); deviceKvSet(KV_LAST_OPEN, name);
  reader.load(st.text, st.chapters, getPosition(name)?.anchor ?? null);
  markOpened(name);
  rememberHeader(st);
  renderTopbar(); renderSettings();
  if (!opts.quiet) setStatus("");
  diagNote("book", `open "${name}" fromLocal=${r.fromLocal} chapters=${st.chapters.length} enc=${st.encoding}`);
  void refreshCurrentBook();   // 后台追新（不阻塞首帧）
  return true;
}
/** 状态头进 book-prefs（synced）：书架副标题不用读字节、别的设备也看得到；没变不写（防无谓推云）。 */
function rememberHeader(st: OpenBookState): void {
  const cur = getBookPref(st.name)?.header;
  if ((st.header ?? undefined) !== cur) setBookPref(st.name, { header: st.header ?? undefined });
}
function closeBook(): void { if (!book) return; readAloud?.exit(); keepalivePosition(); book = null; setActiveBookName(null); reader.teardown(); closeNotice("book-updated"); renderTopbar(); renderSettings(); }

/** 后台追新（前提 0 ①③）：库快进了字节 → 用户没动就静默换底、动过就出 chip。 */
let refreshing: Promise<void> | null = null;
/** askCloud（store 0.18.1 `trustHints:false`）：回前台 / 回线 / 登录后 / 手动「刷新云端」= 怀疑自己过期的时刻，这次一定问云端、不采信 30 s 内刚列过的清单
 *  （别的设备可能就在这 30 s 里推过；库 0.18.1 发版说明写明的消费方义务）；开书后那次和 60 s 轮询不传，照旧信清单（启动速度优先）。 */
function refreshCurrentBook(opts: { askCloud?: boolean } = {}): Promise<void> {
  if (!book || !auth.isSignedIn() || !cloudOnline()) return Promise.resolve();
  if (refreshing) return opts.askCloud ? refreshing.then(() => refreshCurrentBook(opts)) : refreshing;   // 正在跑的那次可能信了清单：要问云端的排在它后面再跑一次
  const name = book.name;
  refreshing = (async () => {
    try {
      const r = await refreshBookInBackground(name, opts.askCloud ? { askCloud: true } : undefined);
      if (r.status !== "fast-forwarded" || !book || book.name !== name) return;
      const again = await openBook(name);
      if (again.kind !== "ok" || !book || book.name !== name) return;
      const st = await decodeBook(name, again.blob);
      if (!book || book.name !== name) return;
      adoptFreshBytes(st);
    } catch (e) { reportError(e, "log"); }
  })().finally(() => { refreshing = null; });
  return refreshing;
}

/** 新字节到手（后台追新快进后）：用户没动 → 静默换底；动过 → 换底稿不重画 + chip「已更新」，点「刷新」才用新章节表。 */
function adoptFreshBytes(st: OpenBookState): void {
  book = st; rememberHeader(st);
  if (!reader.touched()) { reader.load(st.text, st.chapters, reader.current()); setStatus(t("st.refreshed")); diagNote("book", `silent swap "${st.name}" chapters=${st.chapters.length}`); renderSettings(); return; }
  const upd = reader.adopt(st.text, st.chapters);
  diagNote("book", `adopt pending "${st.name}" +${upd.addedChapters} currentChanged=${upd.currentChanged}`);
  showNotice({
    id: "book-updated", level: "info", dismissible: true, dismissLabel: t("common.later"),
    text: upd.addedChapters > 0 ? t("rd.updated", { n: upd.addedChapters }) : upd.currentChanged ? t("rd.updatedCurrent") : t("rd.updatedPlain"),
    actions: [{ label: t("rd.reload"), primary: true, onClick: () => { reader.applyPending(); closeNotice("book-updated"); } }],
  });
  renderSettings();
}

// ── 书架屏 ──
const galleryHost = initGalleryHost({
  mountEl: $("galleryMount"), fullEl: $("galleryFull"),
  activeName,
  openBook: (name, size) => openBookByName(name, size != null ? { size } : {}),
  renameActive: renameActiveBook,
  setActiveName: (name) => { if (book && book.name !== name) { book = { ...book, name }; setActiveBookName(name); deviceKvSet(KV_LAST_OPEN, name); renderTopbar(); } },   // 通常 store 的 onRenamed 已先处理；这里只兜底
  offloadBook: async (name) => { try { await offloadBook(name); setStatus(t("st.offloaded", { name: stemOf(name) })); if (book?.name === name) closeBook(); } catch (e) { reportError(e, "warning"); } },
  flushLocal: async () => { await flushCollections(); void flushPosition(); },   // 只等 IDB（毫秒级）；云端推送丢后台
  setStatus,
  currentDir: () => (book ? splitPath(book.name).dir : galleryHost?.currentFolder() ?? ""),
  onOpened: () => { readAloud?.exit(); showLibraryView("files"); renderRecent(); },
  onClosed: () => { setChrome(false); },
});
function moveReadingPosition(from: string, to: string): void { const v = readingPos.getItem(from); if (v != null) { readingPos.setItem(to, v); readingPos.deleteItem(from); } }
// 身份变更事件源 = store（0.14.0，user 2026-09-19「改名事件源该在 store」）：无论谁发起的改名 / 移动（书架 ⋯、顶栏改名、别的代码），
//   按路径键的伴生数据跟着搬：阅读位置、切章规则、本机「上次那本」指针、正在读的那本的身份。
requireStore().files.onRenamed((from, to) => {
  moveReadingPosition(from, to); moveBookPref(from, to);
  if (deviceKvGet(KV_LAST_OPEN) === from) deviceKvSet(KV_LAST_OPEN, to);
  if (book?.name === from) { book = { ...book, name: to }; setActiveBookName(to); renderTopbar(); }
});
async function renameActiveBook(): Promise<string | null> {
  if (!book) return null;
  const input = await openInputSheet(t("gal.title"), { defaultValue: stemOf(book.name) });
  if (input == null) return book.name;
  const r = await renameBook(book.name, input);
  if ("cancelled" in r) { setStatus(t("st.renameCancelled")); return book.name; }   // 「旧的怎么办」面里选了取消：这次没动，不算失败
  if (r.ok) { if (r.name !== book.name) { book = { ...book, name: r.name }; setActiveBookName(r.name); deviceKvSet(KV_LAST_OPEN, r.name); renderTopbar(); setStatus(t("st.renamed", { name: stemOf(r.name) })); } if (r.oldKeptByUser) setStatus(t("st.renameOldKeptByUser")); else if (r.oldKept) setStatus(t("st.renameOldKept"), { error: true }); return r.name; }   // 位置 / 规则由 store 的 onRenamed 搬
  setStatus("where" in r ? t("st.renameTaken", { loc: r.where === "local" ? t("st.locLocal") : t("st.locCloud") }) : t("st.renameFail", { e: r.error }), { error: true });
  return book.name;
}
$("libraryButton").addEventListener("click", () => { readAloud?.exit(); void galleryHost.open(); });
$("landingOpenShelf").addEventListener("click", () => { void galleryHost.open(); });
$("galleryBack").addEventListener("click", () => galleryHost.close());
$("gallerySettingsBtn").addEventListener("click", () => openSettings());
// 书架的回收站 / 备份箱（gallery 0.5.0 搁置区）：同一条栏上两个页签 + 清空。列表、恢复、彻底删、清空全是图库包的；这里只有外壳（照 WXHW v2.1.23）。
//   备份箱 = 冲突面里选输的那一版（store 留的底）；读者 app 几乎不产生，但产生了得有地方看、有地方清（2026-10-21 随 gallery 0.8.5 上；要不要露 = 迁库 doc §5-2 等 user）。
function showLibraryView(v: GalleryView): void {
  const bar = $("galleryAsideBar");
  bar.classList.toggle("hidden", v === "files");
  for (const tab of bar.querySelectorAll<HTMLElement>(".gallery-aside-tab")) { const on = tab.dataset.aside === v; tab.classList.toggle("is-on", on); tab.setAttribute("aria-selected", on ? "true" : "false"); }
}
function openLibraryView(v: GalleryView): void { galleryHost.setView(v); showLibraryView(v); }
$("galleryTrashBtn").addEventListener("click", () => openLibraryView("trash"));
$("galleryTabTrash").addEventListener("click", () => openLibraryView("trash"));
$("galleryTabBackup").addEventListener("click", () => openLibraryView("backup"));
$("galleryAsideBack").addEventListener("click", () => openLibraryView("files"));
// 「清空回收站… / 清空备份箱…」钮 gallery 0.8.6 起在包里（搁置区视图不空时顶上一粒，scope = both）；宿主那粒 0.2.24 撤掉，不放两个。
// 「继续读」条：跨夹最近 N 本（reading-position 的 readAt），宿主 chrome（包只订阅当前夹）
const recentEl = $("galleryRecent");
function renderRecent(): void {
  const rows = recentBooks(8).filter((r) => r.name !== book?.name && !recentHidden.has(r.name)).slice(0, 6);
  recentEl.innerHTML = "";
  recentEl.hidden = rows.length === 0;
  if (!rows.length) return;
  const label = document.createElement("span"); label.className = "recent-label"; label.textContent = t("galx.recent"); recentEl.appendChild(label);
  for (const r of rows) {
    const b = document.createElement("button"); b.type = "button"; b.className = "recent-chip"; b.textContent = stemOf(r.name); b.title = r.name;
    b.addEventListener("click", () => { void openBookByName(r.name).then((ok) => { if (ok) galleryHost.close(); }); });
    recentEl.appendChild(b);
  }
}

// ── 云端（chip 在书架顶栏；菜单 = 连接 / 断开 / 刷新）──
const galleryCloudBtn = $<HTMLButtonElement>("galleryCloudBtn"), galleryRefreshBtn = $<HTMLButtonElement>("galleryRefreshBtn");
const cloudWho = (): string => { const s = auth.getAuthState(); const a = s.account as { username?: string; name?: string } | null; return s.signedIn ? (a?.username || a?.name || t("auth.signedIn")) : ""; };
function renderCloudButton(): void {
  const s = auth.getAuthState();
  const offline = !cloudOnline();
  const state = s.signedIn ? (offline ? "offline" : "signedin") : "out";
  const who = cloudWho();
  const title = state === "signedin" ? t("cloud.titleIn", { who }) : state === "offline" ? t("cloud.titleOffline", { who }) : t("cloud.titleOut");
  galleryCloudBtn.dataset.cloudState = state;
  galleryCloudBtn.innerHTML = `<svg class="ico" aria-hidden="true"><use href="#${state === "signedin" ? "cloud-synced" : state === "offline" ? "cloud-unavailable" : "cloud"}"/></svg>`;
  galleryCloudBtn.title = title; galleryCloudBtn.setAttribute("aria-label", title);
  galleryRefreshBtn.hidden = state !== "signedin";
}
async function refreshCloudNow(): Promise<void> {
  if (!auth.isSignedIn() && cloudOnline()) { await auth.retrySilentSignIn().catch((e) => reportError(e, "log")); renderCloudButton(); }
  galleryHost.refresh(); void reconcileCollections().then(renderRecent); void refreshCurrentBook({ askCloud: true });
}
function openCloudMenu(anchor: HTMLElement): void {
  const s = auth.getAuthState(); const who = cloudWho();
  togglePopupMenu({
    anchor, align: "right",
    items: () => s.signedIn
      ? [{ id: "who", label: !cloudOnline() ? t("cloud.accountOffline", { who }) : t("cloud.account", { who }), icon: "cloud-synced", disabled: true },
         { id: "refresh", label: t("cloud.refresh"), icon: "refresh", hidden: !cloudOnline() },
         { id: "reconnect", label: t("offline.reconnect"), icon: "refresh", hidden: !(isCloudOff() && rawOnline()) },   // 判成连不上、浏览器说有网：手动再核一次
         { id: "signout", label: t("cloud.disconnect"), icon: "cloud-unavailable", danger: true, separatorBefore: true }]
      : [{ id: "who", label: t("cloud.notConnected"), icon: "cloud", disabled: true }, { id: "signin", label: t("cloud.connect"), icon: "cloud-upload" }],
    onPick: (id) => { if (id === "refresh") void refreshCloudNow(); else if (id === "reconnect") void watch.check("menu"); else if (id === "signout") void onSignOut(); else if (id === "signin") void onSignIn(); },
  });
}
galleryCloudBtn.addEventListener("click", (e) => { e.stopPropagation(); openCloudMenu(galleryCloudBtn); });
galleryRefreshBtn.addEventListener("click", () => { void refreshCloudNow(); });
/** 登录（两步手势，对账 WeebPaint/WXHW）：先落盘，再弹「去登录」，onPick 在 click 同步栈里起跳 redirect。 */
async function onSignIn(): Promise<boolean | null> {
  try { await flushCollections(); }   // 落本地就够（redirect 回来 afterSignIn 会对齐 + 推）；等云端会让「去登录」卡住
  catch (e) { reportError(new Error("[sign-in] flush before redirect failed — not navigating: " + String(e)), "error"); setStatus(t("auth.flushFailed"), { error: true }); return null; }
  const v = await openChoiceSheet<"go">(t("auth.readyTitle"), t("auth.readyMsg"), [{
    label: t("auth.go"), value: "go", primary: true,
    onPick: () => {
      setStatus(t("auth.redirecting"));
      void requestStoragePersistence();
      auth.signIn({ prompt: "select_account" }).catch((e) => { reportError(e); setStatus(t("auth.signInFailed", { e: e instanceof Error ? e.message : String(e) }), { error: true }); });
    },
  }]);
  return v === "go" ? true : null;
}
async function onSignOut(): Promise<void> {
  if (!(await openConfirmSheet(t("auth.signOutTitle"), t("auth.signOutMsg")))) return;
  await flushPosition(); await flushCollections();
  try { await auth.signOut(); setStatus(t("auth.signedOut")); } catch (e) { reportError(e); }
  renderCloudButton(); galleryHost.refresh();
}

// ── 上传（读者唯一的写路径：拖放 / 选文件 → books.uploadBook mode:"new"）──
const uploadInput = $<HTMLInputElement>("uploadInput"), dropOverlay = $("dropOverlay");
$("galleryUploadBtn").addEventListener("click", () => uploadInput.click());
uploadInput.addEventListener("change", () => { const fs = Array.from(uploadInput.files ?? []); uploadInput.value = ""; void uploadFiles(fs); });
let dragDepth = 0;
document.addEventListener("dragenter", (e) => { if (e.dataTransfer?.types.includes("Files")) { dragDepth++; dropOverlay.classList.remove("hidden"); } });
document.addEventListener("dragleave", () => { if (--dragDepth <= 0) { dragDepth = 0; dropOverlay.classList.add("hidden"); } });
document.addEventListener("dragover", (e) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault(); });
document.addEventListener("drop", (e) => {
  dragDepth = 0; dropOverlay.classList.add("hidden"); if (!e.dataTransfer?.files.length) return; e.preventDefault();
  // 朗读的本地模型（.onnx + 它的 .json）不是书：交给朗读，只在这次打开有效；别的照旧上传（user 2026-10-02「改权重可以拖到网页上测试」）
  const all = Array.from(e.dataTransfer.files), model = readAloud?.modelFiles(all) ?? [];
  if (model.length) readAloud!.useLocalModel(model);
  const rest = all.filter((f) => !model.includes(f));
  if (rest.length) void uploadFiles(rest);
});
async function uploadFiles(files: File[]): Promise<void> {
  const dir = galleryHost.isOpen() ? galleryHost.currentFolder() : (book ? splitPath(book.name).dir : "");
  let last: string | null = null;
  for (const f of files) {
    if (!f.name.toLowerCase().endsWith(BOOK_SUFFIX) && !f.type.startsWith("text/")) { setStatus(t("st.notTxt", { name: f.name }), { error: true }); continue; }
    try {
      void requestStoragePersistence();
      const r = await withBusy(t("st.uploading"), () => uploadBook(f, dir));
      setStatus(r.pushed ? t("st.uploaded", { name: stemOf(r.name) }) : t("st.uploadedLocal", { name: stemOf(r.name) }));
      last = r.name;
    } catch (e) { reportError(e, "warning"); setStatus(t("st.uploadFail", { e: String((e as Error).message ?? e) }), { error: true }); }
  }
  galleryHost.refresh();
  if (last && files.length === 1) { const ok = await openBookByName(last); if (ok) galleryHost.close(); }
}

// ── 目录（第三个整屏 view；src/chapters-view.ts）──
const chaptersView = initChaptersView({
  el: $("chaptersView"),
  chapters: () => reader.chapters(), titleOf: (i) => reader.titleOf(i), currentIndex: () => reader.currentIndex(), goTo: (i) => reader.goTo(i),
  title: (n) => t("rd.chaptersTitle", { n }),
  levelLabel: (n) => (n === "all" ? t("rd.chaptersLevelAll") : t("rd.chaptersLevelN", { n })),
  toggleLabel: (open) => t(open ? "rd.chaptersCollapse" : "rd.chaptersExpand"),
  onClosed: () => { if (book && !galleryHost.isOpen()) setChrome(false); },
});
function openChapters(): void { if (!book) return; chaptersView.open(); }
$("chaptersButton").addEventListener("click", openChapters);

// ── 设置面板 ──
const settingsView = $("settingsView");
function openSettings(): void { renderSettings(); settingsView.hidden = false; }
// ── 朗读（0.2.1）──
readAloud = initReadAloudHost({
  reader,
  status: (text, opts) => setStatus(text, opts),
  hasBook: () => !!book,
  nextChapter: () => { const before = reader.currentIndex(); reader.next(); return reader.currentIndex() !== before; },
  openSettings: () => { openSettings(); const sec = $<HTMLDetailsElement>("secReadAloud"); sec.open = true; sec.scrollIntoView({ block: "start" }); },
  confirm: (title, message) => openConfirmSheet(title, message),
  availabilityChanged: () => renderTopbar(),
  logError: (e) => reportError(e, "log"),
});
$("readAloudButton").addEventListener("click", () => readAloud?.toggle());
function closeSettings(): void { settingsView.hidden = true; if (book && !galleryHost.isOpen()) setChrome(false); }
$("settingsButton").addEventListener("click", () => { if (settingsView.hidden) openSettings(); else closeSettings(); });
$("settingsClose").addEventListener("click", closeSettings);
const chapterRuleSelect = $<HTMLSelectElement>("chapterRuleSelect");
function renderSettings(): void {
  const p = readerPrefs();
  $("fontSizeValue").textContent = String(p.fontSize);
  $<HTMLSelectElement>("lineHeightSelect").value = String(p.lineHeight);
  $<HTMLSelectElement>("fontSelect").value = p.fontFamily;
  // 像素档：字号换成倍数、行高换成行距（字像素行数）；别的档藏起这两行
  const pixel = p.fontFamily === "pixel";
  $("fontSizeRow").hidden = pixel; $("lineHeightRow").hidden = pixel;
  $("pixelScaleRow").hidden = !pixel; $("pixelGapRow").hidden = !pixel; $("pixelWidthRow").hidden = !pixel; $("pagerRow").hidden = !pixel; $("pixelFontNote").hidden = !pixel;
  $<HTMLSelectElement>("pagerSelect").value = String(p.pager);
  $<HTMLSelectElement>("pixelWidthSelect").value = String(p.pixelWidth);
  $("pixelScaleValue").textContent = t("settings.pixelScaleValue", { n: p.pixelScale });
  const gs = $<HTMLSelectElement>("pixelGapSelect");
  if (!gs.options.length) for (const g of PIXEL_GAPS) { const o = document.createElement("option"); o.value = String(g); o.textContent = String(g); gs.appendChild(o); }
  gs.value = String(p.pixelGap);
  $<HTMLSelectElement>("widthSelect").value = p.widthTier;
  $<HTMLSelectElement>("themeSelect").value = theme();
  $<HTMLSelectElement>("shelfLayoutSelect").value = shelfLayout();
  const ls = $<HTMLSelectElement>("langSelect");
  if (!ls.options.length) for (const l of LANGS) { const o = document.createElement("option"); o.value = l; o.textContent = LANG_NAME[l]; ls.appendChild(o); }
  ls.value = lang();
  // 这本书
  $("chapterRuleBook").textContent = book ? stemOf(book.name) : t("settings.noBook");
  $("encodingInfo").textContent = book ? t("settings.encoding", { enc: book.encoding }) : "";
  $("bookHeader").textContent = book?.header ?? "";
  chapterRuleSelect.disabled = !book;
  if (!chapterRuleSelect.options.length) {
    const add = (v: string, label: string) => { const o = document.createElement("option"); o.value = v; o.textContent = label; chapterRuleSelect.appendChild(o); };
    add("auto", t("settings.chapterAuto"));
    for (const b of listBuiltin()) add(b.id, t(`chapters.builtin.${b.id}` as Parameters<typeof t>[0]));
    add("custom", t("settings.chapterCustom"));
  }
  const pref = book ? getBookPref(book.name) : null;
  chapterRuleSelect.value = pref?.regexCustom ? "custom" : pref?.regexId ?? "auto";
  void requireStore().files.usage().then((u) => { $("storageInfo").textContent = t("settings.storage", { n: u.count, size: humanSize(u.bytes) }); }).catch(() => {});
  readAloud?.renderSettings();
}
$("fontSizeDown").addEventListener("click", () => setReaderPrefs({ fontSize: Math.max(FONT_SIZE_RANGE.min, readerPrefs().fontSize - 1) }));
$("fontSizeUp").addEventListener("click", () => setReaderPrefs({ fontSize: Math.min(FONT_SIZE_RANGE.max, readerPrefs().fontSize + 1) }));
$<HTMLSelectElement>("lineHeightSelect").addEventListener("change", (e) => setReaderPrefs({ lineHeight: Number((e.target as HTMLSelectElement).value) }));
$<HTMLSelectElement>("fontSelect").addEventListener("change", (e) => { const v = (e.target as HTMLSelectElement).value; setReaderPrefs({ fontFamily: v === "serif" || v === "pixel" ? v : "sans" }); });
$("pixelScaleDown").addEventListener("click", () => setReaderPrefs({ pixelScale: Math.max(PIXEL_SCALE_RANGE.min, readerPrefs().pixelScale - 1) }));
$("pixelScaleUp").addEventListener("click", () => setReaderPrefs({ pixelScale: Math.min(PIXEL_SCALE_RANGE.max, readerPrefs().pixelScale + 1) }));
$<HTMLSelectElement>("pixelGapSelect").addEventListener("change", (e) => setReaderPrefs({ pixelGap: Number((e.target as HTMLSelectElement).value) }));
$<HTMLSelectElement>("pagerSelect").addEventListener("change", (e) => setReaderPrefs({ pager: Number((e.target as HTMLSelectElement).value) || 0 }));
$<HTMLSelectElement>("pixelWidthSelect").addEventListener("change", (e) => setReaderPrefs({ pixelWidth: (e.target as HTMLSelectElement).value === "5" ? 5 : 3 }));
$<HTMLSelectElement>("widthSelect").addEventListener("change", (e) => setReaderPrefs({ widthTier: (e.target as HTMLSelectElement).value === "classic" ? "classic" : "novel" }));
$<HTMLSelectElement>("themeSelect").addEventListener("change", (e) => applyTheme((e.target as HTMLSelectElement).value as Theme));
$<HTMLSelectElement>("shelfLayoutSelect").addEventListener("change", (e) => galleryHost.setLayout((e.target as HTMLSelectElement).value === "cards" ? "cards" : "list"));
$<HTMLSelectElement>("langSelect").addEventListener("change", (e) => setLang((e.target as HTMLSelectElement).value as Lang));
chapterRuleSelect.addEventListener("change", () => { void applyChapterRule(chapterRuleSelect.value); });
/** 换切章规则：同一文本重切，按当前**字符偏移**找回同一段（章节标题全变了，锚的标题命中不适用）。 */
async function applyChapterRule(v: string): Promise<void> {
  if (!book) return;
  let pref: ChapterPref;
  if (v === "auto") pref = {};
  else if (v === "custom") {
    const cur = getBookPref(book.name)?.regexCustom ?? "";
    const src = await openInputSheet(t("settings.chapterCustomTitle"), { message: t("settings.chapterCustomMsg"), defaultValue: cur, placeholder: t("settings.chapterCustomPh"), validate: (s) => { try { new RegExp(s, "gm"); return null; } catch (e) { return t("settings.chapterBad", { e: String((e as Error).message) }); } } });
    if (src == null) { renderSettings(); return; }
    pref = { regexCustom: src };
  } else pref = { regexId: v };
  setBookPref(book.name, { regexId: pref.regexId, regexCustom: pref.regexCustom });
  const a = reader.current();
  const chs = reader.chapters();
  const ch = a ? chs[a.chapter] : undefined;
  const offset = ch ? Math.floor(ch.bodyStart + (ch.end - ch.bodyStart) * a!.frac) : 0;
  const { chapters, chosen } = splitFor(book.name, book.text);
  book = { ...book, chapters, chosen };
  let idx = chapters.findIndex((c) => c.start <= offset && offset < c.end); if (idx < 0) idx = 0;
  const nc = chapters[idx]!;
  const frac = nc.end > nc.bodyStart ? Math.min(1, Math.max(0, (offset - nc.bodyStart) / (nc.end - nc.bodyStart))) : 0;
  reader.load(book.text, chapters, { chapter: idx, title: nc.title, frac });
  renderSettings();
}
$("forceUpdateButton").addEventListener("click", () => { void shell.forceReset(); });
$("checkUpdateButton").addEventListener("click", () => {
  setStatus(t("st.updateChecking"));
  void shell.checkForUpdate().then((r) => {
    diagNote("sw", `manual check → ${r}`);
    if (r === "found") { updateToast.classList.remove("hidden"); setStatus(t("st.updateFound")); }
    else setStatus(t(r === "latest" ? "st.updateLatest" : "st.updateUnavailable", { v: APP_VERSION }));
  });
});
$("diagButton").addEventListener("click", () => { const pre = $("diagLog"); pre.hidden = !pre.hidden; if (!pre.hidden) pre.textContent = [...diagEntries().map((e) => `${new Date(e.t).toISOString().slice(11, 19)} ${e.l} ${e.m}`), ...errorLog()].join("\n") || t("settings.diagEmpty"); });
$("diagCopy").addEventListener("click", () => { void navigator.clipboard?.writeText($("diagLog").textContent ?? "").then(() => setStatus(t("settings.diagCopied"))).catch((e) => reportError(e, "warning")); });

// ── 键盘 / 手柄 ──
function modalOpen(): boolean { return !!document.querySelector('[role="dialog"]:not(.hidden):not([hidden]):not(#galleryFull)') || !!currentPopupMenu(); }   // :not([hidden])：设置 / 目录 view 用 hidden 属性（0.1.7 修：之前设置永远算开着，快捷键全哑）
initKeys({
  reader: () => (book ? reader : null),
  readerVisible: () => !!book && !galleryHost.isOpen(),
  modalOpen,
  toggleShelf: () => { if (galleryHost.isOpen()) galleryHost.close(); else { readAloud?.exit(); void galleryHost.open(); } },
  toggleChapters: () => { if (chaptersView.isOpen()) chaptersView.close(); else openChapters(); },
  chaptersOpen: () => chaptersView.isOpen(),
  toggleSettings: () => { if (settingsView.hidden) openSettings(); else closeSettings(); },
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.defaultPrevented) return;
  if (chaptersView.isOpen()) { chaptersView.close(); return; }
  if (!settingsView.hidden) { closeSettings(); return; }
  if (galleryHost.isOpen() && book) galleryHost.close();
});

// ── 生命周期：切后台落盘；回前台 / 联网 / 前台轮询 → 追新当前书 + 对齐 collections ──
// ── 网盘连没连上（家族设计稿 ai-docs/20261103-cloud-gate-design.md；Fable 11-03 裁定「读书不闸，只挂常驻条」；状态机 src/cloud-watch.ts，条 src/offline-bar.ts）──
//   开机 / 醒来悄悄续签 + 问一次云端（库的探针 collectionPeek），核不上就只挂条，回线自动收。从来不挡人（user 2026-09-19「我不想开书时转很久」）。
let homeKnown = false;   // 这台设备的 MSAL 里有账号 = 有家。从 initAuth / onAuthChanged 来，不新增存储
let hiddenAt = 0;        // 这次藏到后台的时刻（0 = 没藏）
const watch = createCloudWatch({
  hasHome: () => homeKnown,
  signedIn: () => auth.isSignedIn(),
  renew: async () => {
    if (document.readyState !== "complete") await new Promise((r) => window.addEventListener("load", r, { once: true }));   // 库自己的探测也等 load：load 之前开续签的隐藏 iframe 会吊住 load（库 auth.js 注释）
    return auth.retrySilentSignIn();
  },
  check: async () => ((await requireStore().collectionPeek(COLLECTIONS.readingPos)) === "unknown" ? "cloud-error" : "asked"),   // 「不知道」绝不当没有
  catchUp: resumeSync,
  show: createOfflineBar({
    dirtyCount: () => requireStore().files.dirty.count(),
    signIn: () => { void onSignIn(); },
    openList: () => { readAloud?.exit(); void galleryHost.openAttention(); },
    retry: () => { void watch.check("bar"); },
  }),
  note: (line) => diagNote("cloud", line),
});
onCloudOffChange(() => { renderCloudButton(); });
window.addEventListener("pageshow", (e: PageTransitionEvent) => { if (e.persisted) { hiddenAt = 0; void watch.check("wake"); } });   // 从往返缓存恢复 = 醒来（设计稿 §2）
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") hiddenAt ||= Date.now(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { keepalivePosition(); void flushPosition(); void flushCollections(); } });
window.addEventListener("pagehide", (e: PageTransitionEvent) => { if (!e.persisted) { keepalivePosition(); void flushCollections(); } });
window.addEventListener("online", () => {
  renderCloudButton();
  if (isCloudOff()) { void watch.check("online"); return; }   // 条挂着：核一次（续签 → 补 → 条收掉）
  if (auth.isSignedIn()) { setStatus(t("st.online")); void resumeSync(); }
  else void auth.retrySilentSignIn().then((ok) => diagNote("auth", `retrySilentSignIn on online → ${String(ok)}`)).catch((e) => reportError(e, "log"));
});
window.addEventListener("offline", () => { renderCloudButton(); watch.netLost(); });
setInterval(() => {
  if (document.visibilityState !== "visible") return;
  if (isCloudOff() && watch.reason() === "noResponse") void watch.check("poll");   // 网盘没回应：隔一分钟再问一次，好了条自己收（登录过期等人点；没网等 online 事件）
  void refreshCurrentBook(); if (galleryHost.isOpen()) galleryHost.refresh();
}, FOREGROUND_POLL_MS);
async function resumeSync(): Promise<void> {
  await flushPosition();
  await requireStore().files.drainOfflineQueue().catch((e) => reportError(e, "log"));
  void offerPushLocalOnly();   // 离线时拖进来的书（已登录但没网 → tryPush:false）回线同样问一次
  await reconcileCollections();
  await refreshCurrentBook({ askCloud: true });
  if (galleryHost.isOpen()) { galleryHost.refresh(); renderRecent(); }
}
{
  const mq = matchMedia("(display-mode: standalone), (display-mode: fullscreen)");
  const apply = () => document.documentElement.toggleAttribute("data-standalone", mq.matches || (navigator as unknown as { standalone?: boolean }).standalone === true);
  apply(); mq.addEventListener?.("change", apply);
}
// ── PWA 壳 ──
const updateToast = $("updateToast");
let _authBootResolve: () => void = () => {};
const authBootP = new Promise<void>((r) => { _authBootResolve = r; });
const authBootSettled = () => holdUntilSettled(authBootP, 8000);
const shell = initPwaShell({
  onUpdateAvailable: () => { void authBootSettled().then((how) => { diagNote("sw", `update available → toast (auth boot ${how})`); updateToast.classList.remove("hidden"); }); },
  onForeground: () => {
    const away = hiddenAt ? Date.now() - hiddenAt : -1;
    hiddenAt = 0;
    if (homeKnown && (away >= WAKE_RECHECK_AFTER_MS || (away >= 0 && isCloudOff()))) void watch.check("wake");   // 醒来（§2）：离开久了，或者条挂着
    else if (!auth.isSignedIn() && cloudOnline()) void auth.retrySilentSignIn().catch((e) => reportError(e, "log"));
    void refreshCurrentBook({ askCloud: true }); void reconcileCollections().then(() => { if (galleryHost.isOpen()) { galleryHost.refresh(); renderRecent(); } });
  },
  onBeforeReload: async () => { const how = await authBootSettled(); diagNote("sw", `reload requested (auth boot ${how})`); await flushCollections(); void flushPosition(); },
});
$("updateReloadButton").addEventListener("click", () => { void shell.reload(); });
$("updateDismissButton").addEventListener("click", () => updateToast.classList.add("hidden"));
if (shell.isDevRoute) $("settingsBuild").textContent += " · dev";
// 还原出厂设置（设置 →「开发者」；家族 CLAUDE.md 2½：全家一个语义、两步护栏、不硬拦）：关书 → dispose → 库命名空间 wipe → 自家足迹 → 只注销自己 SW / 只删 jrb- 缓存 → reload。
$("factoryResetButton").addEventListener("click", () => { void runFactoryReset({ setStatus, beforeWipe: async () => { closeBook(); }, clearOwnShell: () => shell.clearOwnShell() }); });

// ── auth ──
let afterSignInInFlight: Promise<void> | null = null;
function afterSignIn(): Promise<void> {
  if (afterSignInInFlight) return afterSignInInFlight;
  afterSignInInFlight = (async () => {
    try {
      diagNote("auth", "afterSignIn: reconcile collections + drain offline queue + refresh current book");
      await reconcileCollections();
      void requireStore().files.drainOfflineQueue().catch((e) => reportError(e, "log")).then(() => offerPushLocalOnly());   // 队列回放之后再问「只在本机的书」
      await refreshCurrentBook({ askCloud: true });
      if (galleryHost.isOpen()) { galleryHost.refresh(); renderRecent(); }
    } catch (e) { reportError(e, "warning"); }
  })().finally(() => { afterSignInInFlight = null; });
  return afterSignInInFlight;
}
// ── 只在本机的书：登录后 / 回线问一次再补推（0.2.20，user 2026-10-21「同意」；迁库 doc §5-1）──
//   为什么要它：未登录 / 离线时拖进来的书 tryPush:false → 库 save() 直接返回、不进离线补推队列（那队列只收「推过但没落地」的），所以这些书永远只在本机，
//   以前靠卡片「推送到云端」，那个按钮 gallery 0.8.1 起没了。这里 = ADR-0018 的 consent 语义接到这批书上：问一次、人点了才 files.dirty.pushAll()。
//   每次打开 app 最多问一次（「先不传」= 这次不再问，下次打开再问）；pushAll 不带基准、撞名不覆盖（库 If-Match / conflictBehavior:fail 守着），撞上的留在书架上「处理…」。
//   不上遮罩：库推送的 busy 键 sync.pushing 走安静状态行（store-ui QUIET_KEYS），读者照读。
// 2026-10-26 改（家族周账 F-98 / F-88；user 10-26「列表面」「收，救火」；CatsUp 同形）：「问一次 → pushAll」是 / 否框撤了——批量传完失败只剩一条状态行、没有动作。
//   现在：有没同步好的 → 问一句「去处理吗」→ 开书架进「要处理的」视图（gallery 0.8.8：顶部横幅 + 每本一粒可见的「处理…」，点了当场弹库的三选一面：
//   从没传过的 = 本地覆盖云端即第一次上传）。不再自己批量推：每一本都由人在面里选。store 2.2.1 起谱系丢了的脏书推前会先问云端，没人动就直接推成。
let askedPushLocalOnly = false;
async function offerPushLocalOnly(): Promise<void> {
  if (askedPushLocalOnly || !auth.isSignedIn() || !cloudOnline()) return;
  const files = requireStore().files;
  const n = await files.dirty.count().catch((e) => { reportError(e, "log"); return 0; });
  if (n <= 0) return;
  askedPushLocalOnly = true;
  diagNote("sync", `unsynced books after sign-in: ${n} → offer shelf attention view`);
  if (!(await openConfirmSheet(t("pushAll.askTitle"), t("pushAll.askMsg", { n }), { okLabel: t("pushAll.ok"), cancelLabel: t("pushAll.later") }))) { diagNote("sync", "unsynced books: user said not now"); return; }
  readAloud?.exit();
  await galleryHost.openAttention();
}
auth.onAuthChanged((st) => {
  renderCloudButton(); diagNote("auth", `changed signedIn=${st.signedIn} reason=${st.reason ?? "?"}`);
  if (st.signedIn) homeKnown = true; else if (st.reason === "signOut") homeKnown = false;
  watch.authChanged(st.signedIn, st.reason as string | undefined);
  if (st.signedIn) void afterSignIn();
});

// ── boot（计划 §4.9：首帧 = 本机；没有阻塞蒙层）──
async function boot(): Promise<void> {
  renderTopbar(); renderCloudButton();
  await initCollections();
  const last = deviceKvGet(KV_LAST_OPEN);
  let opened = false;
  if (last && !galleryHost.wasInGallery()) opened = await openBookByName(last, { quiet: true });
  if (!opened) { if (last && !galleryHost.wasInGallery()) forgetFailedOpen(last); await galleryHost.open(); }
  // auth 在首帧之后（不阻塞）：silent probe → onAuthChanged 里 afterSignIn
  auth.initAuth().then((st) => {
    renderCloudButton();
    homeKnown = st.signedIn || !!(st as { probing?: boolean }).probing;
    diagNote("auth", `init: signedIn=${String(st.signedIn)} probing=${String(!!(st as { probing?: boolean }).probing)} home=${String(homeKnown)}`);
    void watch.check("boot");   // 没有家 = 什么都不发生（设计稿 §2）；首帧早就是本机那本了
    if (st.signedIn) void afterSignIn();
  }).catch((e) => reportError(e, "log")).finally(() => _authBootResolve());
  if (new URLSearchParams(location.search).has("reset")) { setStatus(t("st.forceUpdated", { v: APP_VERSION })); try { history.replaceState(null, "", location.pathname + location.hash); } catch { /* ignore */ } }
  // 内置字体排在首帧之后的空闲片里（启动速度优先：书 / 书架先出来，字体晚到自己换上）
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
  if (idle) idle(() => { void ensureReadingFont(); }, { timeout: 3000 }); else setTimeout(() => { void ensureReadingFont(); }, 600);
}
window.addEventListener("error", (event) => { reportError(new Error(`[window] ${(event.message || "").slice(0, 160)}`)); });
window.addEventListener("unhandledrejection", (event) => {
  const err = event.reason instanceof Error ? event.reason : new Error(String(event.reason));
  reportError(err, err.message === "Not signed in" ? "log" : "error");
});
void boot();

// 供 boot smoke / 调试台探针（非 API）
(window as unknown as { __jrb?: unknown }).__jrb = {
  watch, cloudOnline, isCloudOff, renameBook,
  chaptersView,
  version: APP_VERSION, openBook: openBookByName, closeBook, reader, gallery: galleryHost, store: requireStore, book: () => book, prefs: readerPrefs, confirm: openConfirmSheet, choice: openChoiceSheet,
  readAloud,
  /** smoke 探针：当前档的内置字体装没装上（黑体 / 像素；宋体档 / 取不到 = false）。 */
  fontReady: () => ensureReadingFont(),
  /** smoke 探针：模拟「远端覆盖后新字节到手」——走与 refreshCurrentBook 完全相同的采纳路径（静默换底 / chip）。 */
  simulateFreshText: (text: string) => { if (!book) return false; const { chapters, chosen } = splitFor(book.name, text); adoptFreshBytes({ ...book, text, chapters, chosen, header: statusHeader(text) }); return true; },
};
