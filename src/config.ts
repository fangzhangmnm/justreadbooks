// 常量 SSoT（凡是「人类拍过板的数字」都在这里，别散在各处）。created 2026-09-19 by Claude Fable 5.1
//
// OneDrive：scope 永久 AppFolder（家规硬规则 #6）；authority /consumers = personal-account-only（硬规则 #7）。
// clientId 沿用 v1 注册（Entra 已翻 Personal only；/dev/ redirect 已加，user 2026-09-19）。
export const APP_ID = "jrb";
/** 图库包这台设备的记事本（gallery 0.8.7 起库名归宿主：`configureGalleryRegistry`；家族命名 `<app>-<guid>.<用途>`，GUID 和 device-kv 前缀同一个）。JRB 单库，几乎空；还原出厂一起删。 */
export const GALLERY_REGISTRY_DB = "justreadbooks-2f8a41c7b9d3e650.gallery-registry";   // 本 origin 内唯一命名空间：IDB `jrb.defaultStore` + localStorage 前缀；与 WXHW/JRP/BR 等兄弟隔离。v1 的 `justreadbooks-cache` 库留孤儿不读不删（user 2026-09-19）。
export const CLIENT_ID = "691bf41b-349a-46e1-8296-f0a644005421";
export const AUTHORITY = "https://login.microsoftonline.com/consumers";
export const SCOPES = ["Files.ReadWrite.AppFolder", "offline_access"];
export const MSAL_URL = "./vendor/msal/msal-browser.min.js";

// 书的后缀 / 种类表住 src/identifiers.ts（store 0.16 docKinds；身份 = `[夹/]书名.txt`，路径即身份，MASTER §A）。
/** 书架里不当书、也不当杂物显示的名字：v1 遗留的两个 json（只读遗留，不迁不删）与写入方的半成品（handoff §4.7 约定）。 */
export const HIDDEN_NAME_RE = /(^|\/)(session\.json|library\.json|[^/]*\.part|~[^/]*|[^/]*\.tmp)$/i;

// ── 位置写盘节律（v1 config 同值，从 JustReadPapers 抄的三层 throttle）──
/** 非 trivial 滚动重置的防抖。 */
export const POSITION_DEBOUNCE_MS = 10_000;
/** 首次变脏起最多等这么久必推（一直滚也封顶）。 */
export const POSITION_HEARTBEAT_MS = 30_000;
/** 同章内比例微动 ≤ 此值 = trivial（只更新内存，不调度推云）。 */
export const TRIVIAL_FRAC_DELTA = 0.05;
/** reading-line 在 viewport 内的固定锚位置 [0,1]：位置 = 这条线穿过的内容（25% 落在眼睛上，顶部已读过）。 */
export const READING_LINE_ANCHOR = 0.25;
/** 冷首帧后，前台轮询云端新鲜度的周期（reconcilePolicy:"app-driven"）；只复查当前书 + 当前夹。 */
export const FOREGROUND_POLL_MS = 60_000;
/** 闸门问云端的硬超时（家族设计稿 cloud-gate §4）。 */
export const CLOUD_CHECK_TIMEOUT_MS = 8000;
/** 藏到后台多久以内回来不算「醒来」要重核（读书没有闲置锁屏，照小黑屋的 2 分钟）。 */
export const WAKE_RECHECK_AFTER_MS = 2 * 60 * 1000;
/** 大件诚实提示阈值（计划 §4.5：先 20 MB，SE2 实测后改，并回写 handoff §4.6 给写入方当分卷上限）。 */
export const BIG_BOOK_BYTES = 20 * 1024 * 1024;
/** 状态头（活书文件第一行）最多取这么多字符显示。 */
export const STATUS_HEADER_MAX_CHARS = 120;

/** collection 名（云端 `.jrb/<name>.json`；库自动追加 .json）。 */
export const COLLECTIONS = {
  readingPos: "reading-position",   // 每本书阅读位置（key = 路径；value = Anchor + readAt）——乙：synced，无全局 lastActive funnel
  bookPrefs: "book-prefs",          // 每本书切章规则 / 编码（key = 路径）——替代 v1 library.json
} as const;

/** 阅读偏好默认值（device-kv；设备属性不跟云）。行宽两档 = 轻小说式窄行（CLAUDE.md：16–22 字/行的节奏）与 paperback 宽行。 */
export const READER_DEFAULTS = { fontSize: 19, lineHeight: 1.9, fontFamily: "sans" as "sans" | "serif" | "pixel", widthTier: "novel" as "novel" | "classic", pixelScale: 0, pixelGap: 3, pixelWidth: 3 as 3 | 5, pager: 0 };
/** BP 机模式能选几行（0.2.43；0 = 关）。 */
export const PAGER_ROWS = [2, 3, 4] as const;
export const READER_WIDTH_PX = { novel: 440, classic: 660 } as const;
export const FONT_SIZE_RANGE = { min: 14, max: 28 } as const;
/** 像素档（0.2.31）：字号 = 一个字像素占几个物理像素（整数倍才清楚）；pixelScale 0 = 没设过，按设备像素密度取最接近 19 号字的倍数。
 *  行距 = 两行之间空几行字像素（字体本身 8 像素一行、没有行距）。 */
export const PIXEL_SCALE_RANGE = { min: 2, max: 12 } as const;
export const PIXEL_GAPS = [0, 1, 2, 3, 4, 6] as const;
/** 液晶点阵的缝占一个点距的几成（真 1602：点约 0.55 mm、缝约 0.05 mm ≈ 9%）。缝比 1 个物理像素细时，画 1 物理像素、按比例减淡浓度（看上去等于更细的线，位置照样对齐）。 */
export const PIXEL_SEAM_RATIO = 0.1;
export function defaultPixelScale(dpr: number): number { return Math.min(PIXEL_SCALE_RANGE.max, Math.max(PIXEL_SCALE_RANGE.min, Math.round((READER_DEFAULTS.fontSize * dpr) / 8))); }

// ── 朗读（0.2.1；接缝 = src/read-aloud-host.ts）──
/** 语音包来源（家族模型仓；黄线区登记在 CLAUDE.md）。设置里可改成任何镜像——app 钉的是清单哈希不是网址。 */
export const READ_ALOUD_MODEL_SOURCE = "https://fangzhangmnm.github.io/pwa-models";
/** 语速档（1 = 音色自己的正常速度）。 */
export const READ_ALOUD_SPEEDS = [0.5, 0.8, 1, 1.25, 1.5, 2, 3];   // 0.8 = 学语言用（user 2026-10-01「夸奖一下0.8档，学语言特别有用」）；1.5 = user 同日要加的；去掉 0.9 / 1.1、加 2 / 3 / 0.5 = user 10-01「去掉0.9 1.1 然后能不能加2和3的档」「那么再加0.5，然后做成下拉行吗」

/** Quest 浏览器（手柄 D-pad 4 行量化滚动是这个场景）。 */
export const IS_QUEST_BROWSER = /OculusBrowser|Quest|Wolvic/i.test(globalThis.navigator?.userAgent ?? "");
