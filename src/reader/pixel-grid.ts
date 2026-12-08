// 像素档的格子和液晶点阵（0.2.42 重写；原来散在 txt.ts layoutPixel() 和 styles.css 的十几个 --px-* 变量里）。
// created 2026-12-08 by Claude Fable 5.2。user 12-08：像素档分 3 宽 / 5 宽；「jrb windows看不见网格。一起修」。
//
// 一切按物理像素算：一个字像素 = scale 个物理像素（整数），CSS 长度 = 物理像素 ÷ 像素比。
//   · pixelMetrics()：字号 / 行高 / 栏宽 / 栏左边（纯算术，node 可测）。
//   · dotTiles()：液晶点阵的两张小图块，按物理像素在 canvas 上画好，CSS 只管平铺。
//     原来是 CSS 渐变画的，像素比不是整数（Windows 125% / 150%）时浏览器画渐变不对齐物理像素、缝会糊，所以那时干脆不画。
//     图块是位图，放大倍数正好 1:1，任何像素比都对得上。
//   · 图块 = 若干个周期，凑成整数个 CSS 像素：单个周期常是无限小数（像素比 3、倍数 7 → 7/3 像素），浏览器写不准、越铺越偏。
import { PIXEL_SEAM_RATIO } from "../config.ts";

/** 字体的格子（TinyChinese）：一行 8 个字像素高；汉字占 6 列（5 列字 + 1 列空）。 */
export const GLYPH_ROWS = 8, CELL_COLS = 6, GLYPH_COLS = 5;
/** 图块边长上限（物理像素）：像素比是很怪的分数时一块要装很多个周期，超了就不画点阵。 */
const TILE_MAX = 2048;

/** 点阵的样子：cells = 1602 式，没亮的点只在每个字的 5×8 里（5 宽：每个字正好一格）；
 *  full = 整面每个字像素一个点（3 宽：西文占 4 列、不落在 6 列的格子上，user 12-08「casio 那种自由液晶屏」）。 */
export type DotStyle = "cells" | "full";

/** 像素比写成分数 p/q（q 尽量小）；写不成（q > 64）= null。 */
export function dprFraction(dpr: number): { p: number; q: number } | null {
  for (let q = 1; q <= 64; q++) { const p = dpr * q; if (Math.abs(p - Math.round(p)) < 1e-6) return { p: Math.round(p), q }; }
  return null;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

export interface PixelMetrics {
  /** 一个字像素（CSS px）。 */ unit: number;
  fontSize: number;
  /** 行高，字号的倍数。 */ lineHeight: number;
  /** 正文栏宽（CSS px）= 整数个 6 列的格子。 */ width: number;
  /** 一行几格。 */ cols: number;
  /** 正文栏左边离容器内沿多远（CSS px），落在整数个物理像素上。 */ marginLeft: number;
}
export function pixelMetrics(o: { scale: number; gap: number; dpr: number; containerLeft: number; containerWidth: number; maxWidth: number }): PixelMetrics {
  const unit = o.scale / o.dpr, cell = CELL_COLS * unit;
  const cols = Math.max(4, Math.floor(Math.min(o.containerWidth - 28, o.maxWidth) / cell)), width = cols * cell;
  // 栏左边对齐到物理像素：浏览器排版的位置只取 1/64 CSS px 的整数倍，像素比 1.25 时大多数物理像素位置写不出来 →
  // 只对齐到「既是整物理像素、又是整 CSS 像素」的位置（像素比 p/q：每 p 个物理像素一个）
  const step = dprFraction(o.dpr)?.p ?? 1;
  const ml = (Math.round(((o.containerLeft + (o.containerWidth - width) / 2) * o.dpr) / step) * step) / o.dpr - o.containerLeft;
  return { unit, fontSize: GLYPH_ROWS * unit, lineHeight: (GLYPH_ROWS + o.gap) / GLYPH_ROWS, width, cols, marginLeft: Math.max(0, ml) };
}

/** 字在行里往下错几个物理像素（行距上下平分；奇数时浏览器取整，这里跟它一样）。 */
export const halfLeading = (scale: number, gap: number): number => Math.round((gap * scale) / 2);

export interface DotTiles {
  /** 盖在字上面：格缝（底色），把墨切成一个个点。 */ over: { url: string; w: number; h: number };
  /** 垫在字下面（只有 cells）：把字格以外的地方涂回底色。 */ under: { url: string; w: number; h: number } | null;
}
/** 画点阵的图块；画不了（倍数太小、像素比写不成分数、图块太大）= null。CSS 尺寸单位是 px。 */
export function dotTiles(o: { scale: number; gap: number; dpr: number; style: DotStyle; bg: string }): DotTiles | null {
  const f = dprFraction(o.dpr);
  if (!f || o.scale < 3) return null;   // ×2 时一条缝就占半个点
  const s = o.scale, hl = halfLeading(s, o.gap), line = (GLYPH_ROWS + o.gap) * s;
  /** 一块装几个周期，才正好是整数个 CSS 像素。 */
  const reps = (period: number): number => f.p / gcd(f.p, period * f.q);
  const tile = (pw: number, ph: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): { url: string; w: number; h: number } | null => {
    const w = pw * reps(pw), h = ph * reps(ph);
    if (w > TILE_MAX || h > TILE_MAX) return null;
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d"); if (!g) return null;
    g.fillStyle = o.bg; draw(g, w, h);
    return { url: `url(${cv.toDataURL("image/png")})`, w: w / o.dpr, h: h / o.dpr };
  };
  // 缝：比例 × 倍数 = 几个物理像素；不到 1 个 → 画 1 个、浓度按比例减（看上去是更细的线，位置照样对齐）
  const seam = PIXEL_SEAM_RATIO * s, sw = Math.max(1, Math.round(seam));
  const over = tile(s, s, (g, w, h) => {
    g.globalAlpha = Math.min(1, seam);
    for (let x = s - sw; x < w; x += s) g.fillRect(x, 0, sw, h);                       // 每个字像素的右边
    for (let y = (((hl - sw) % s) + s) % s; y < h; y += s) {                           // 每个字像素的下边（跟着字在行里错的那一点走）
      for (let x = 0; x < w; x += s) g.fillRect(x, y, s - sw, Math.min(sw, h - y));    // 和竖缝交叉的地方不重复涂（半透明会叠深）
      if (y + sw > h) for (let x = 0; x < w; x += s) g.fillRect(x, 0, s - sw, y + sw - h);
    }
  });
  if (!over) return null;
  if (o.style === "full") return { over, under: null };
  const under = tile(CELL_COLS * s, line, (g, w, h) => {
    for (let x = GLYPH_COLS * s; x < w; x += CELL_COLS * s) g.fillRect(x, 0, (CELL_COLS - GLYPH_COLS) * s, h);   // 每格第 6 列
    for (let y = 0; y < h; y += line) { g.fillRect(0, y, w, hl); g.fillRect(0, y + hl + GLYPH_ROWS * s, w, line - hl - GLYPH_ROWS * s); }   // 行距
  });
  return under ? { over, under } : null;
}
