export declare const APP_ID = "jrb";
/** 图库包这台设备的记事本（gallery 0.8.7 起库名归宿主：`configureGalleryRegistry`；家族命名 `<app>-<guid>.<用途>`，GUID 和 device-kv 前缀同一个）。JRB 单库，几乎空；还原出厂一起删。 */
export declare const GALLERY_REGISTRY_DB = "justreadbooks-2f8a41c7b9d3e650.gallery-registry";
export declare const CLIENT_ID = "691bf41b-349a-46e1-8296-f0a644005421";
export declare const AUTHORITY = "https://login.microsoftonline.com/consumers";
export declare const SCOPES: string[];
export declare const MSAL_URL = "./vendor/msal/msal-browser.min.js";
/** 书架里不当书、也不当杂物显示的名字：v1 遗留的两个 json（只读遗留，不迁不删）与写入方的半成品（handoff §4.7 约定）。 */
export declare const HIDDEN_NAME_RE: RegExp;
/** 非 trivial 滚动重置的防抖。 */
export declare const POSITION_DEBOUNCE_MS = 10000;
/** 首次变脏起最多等这么久必推（一直滚也封顶）。 */
export declare const POSITION_HEARTBEAT_MS = 30000;
/** 同章内比例微动 ≤ 此值 = trivial（只更新内存，不调度推云）。 */
export declare const TRIVIAL_FRAC_DELTA = 0.05;
/** reading-line 在 viewport 内的固定锚位置 [0,1]：位置 = 这条线穿过的内容（25% 落在眼睛上，顶部已读过）。 */
export declare const READING_LINE_ANCHOR = 0.25;
/** 冷首帧后，前台轮询云端新鲜度的周期（reconcilePolicy:"app-driven"）；只复查当前书 + 当前夹。 */
export declare const FOREGROUND_POLL_MS = 60000;
/** 闸门问云端的硬超时（家族设计稿 cloud-gate §4）。 */
export declare const CLOUD_CHECK_TIMEOUT_MS = 8000;
/** 藏到后台多久以内回来不算「醒来」要重核（读书没有闲置锁屏，照小黑屋的 2 分钟）。 */
export declare const WAKE_RECHECK_AFTER_MS: number;
/** 大件诚实提示阈值（计划 §4.5：先 20 MB，SE2 实测后改，并回写 handoff §4.6 给写入方当分卷上限）。 */
export declare const BIG_BOOK_BYTES: number;
/** 状态头（活书文件第一行）最多取这么多字符显示。 */
export declare const STATUS_HEADER_MAX_CHARS = 120;
/** collection 名（云端 `.jrb/<name>.json`；库自动追加 .json）。 */
export declare const COLLECTIONS: {
    readonly readingPos: "reading-position";
    readonly bookPrefs: "book-prefs";
};
/** 阅读偏好默认值（device-kv；设备属性不跟云）。行宽两档 = 轻小说式窄行（CLAUDE.md：16–22 字/行的节奏）与 paperback 宽行。 */
export declare const READER_DEFAULTS: {
    fontSize: number;
    lineHeight: number;
    fontFamily: "sans" | "serif" | "pixel";
    widthTier: "novel" | "classic";
    pixelScale: number;
    pixelGap: number;
    pixelWidth: 3 | 5;
    pager: number;
};
/** BP 机模式能选几行（0.2.43；0 = 关）。 */
export declare const PAGER_ROWS: readonly [2, 3, 4];
export declare const READER_WIDTH_PX: {
    readonly novel: 440;
    readonly classic: 660;
};
export declare const FONT_SIZE_RANGE: {
    readonly min: 14;
    readonly max: 28;
};
/** 像素档（0.2.31）：字号 = 一个字像素占几个物理像素（整数倍才清楚）；pixelScale 0 = 没设过，按设备像素密度取最接近 19 号字的倍数。
 *  行距 = 两行之间空几行字像素（字体本身 8 像素一行、没有行距）。 */
export declare const PIXEL_SCALE_RANGE: {
    readonly min: 2;
    readonly max: 12;
};
export declare const PIXEL_GAPS: readonly [0, 1, 2, 3, 4, 6];
/** 液晶点阵的缝占一个点距的几成（真 1602：点约 0.55 mm、缝约 0.05 mm ≈ 9%）。缝比 1 个物理像素细时，画 1 物理像素、按比例减淡浓度（看上去等于更细的线，位置照样对齐）。 */
export declare const PIXEL_SEAM_RATIO = 0.1;
export declare function defaultPixelScale(dpr: number): number;
/** 语音包来源（家族模型仓；黄线区登记在 CLAUDE.md）。设置里可改成任何镜像——app 钉的是清单哈希不是网址。 */
export declare const READ_ALOUD_MODEL_SOURCE = "https://fangzhangmnm.github.io/pwa-models";
/** 语速档（1 = 音色自己的正常速度）。 */
export declare const READ_ALOUD_SPEEDS: number[];
/** Quest 浏览器（手柄 D-pad 4 行量化滚动是这个场景）。 */
export declare const IS_QUEST_BROWSER: boolean;
