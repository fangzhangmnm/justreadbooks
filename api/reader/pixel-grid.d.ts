/** 字体的格子（TinyChinese）：一行 8 个字像素高；汉字占 6 列（5 列字 + 1 列空）。 */
export declare const GLYPH_ROWS = 8, CELL_COLS = 6, GLYPH_COLS = 5;
/** 点阵的样子：cells = 1602 式，没亮的点只在每个字的 5×8 里（5 宽：每个字正好一格）；
 *  full = 整面每个字像素一个点（3 宽：西文占 4 列、不落在 6 列的格子上，user 12-08「casio 那种自由液晶屏」）。 */
export type DotStyle = "cells" | "full";
/** 像素比写成分数 p/q（q 尽量小）；写不成（q > 64）= null。 */
export declare function dprFraction(dpr: number): {
    p: number;
    q: number;
} | null;
export interface PixelMetrics {
    /** 一个字像素（CSS px）。 */ unit: number;
    fontSize: number;
    /** 行高，字号的倍数。 */ lineHeight: number;
    /** 正文栏宽（CSS px）= 整数个 6 列的格子。 */ width: number;
    /** 一行几格。 */ cols: number;
    /** 正文栏左边离容器内沿多远（CSS px），落在整数个物理像素上。 */ marginLeft: number;
}
export declare function pixelMetrics(o: {
    scale: number;
    gap: number;
    dpr: number;
    containerLeft: number;
    containerWidth: number;
    maxWidth: number;
}): PixelMetrics;
/** 字在行里往下错几个物理像素（行距上下平分；奇数时浏览器取整，这里跟它一样）。 */
export declare const halfLeading: (scale: number, gap: number) => number;
export interface DotTiles {
    /** 盖在字上面：格缝（底色），把墨切成一个个点。 */ over: {
        url: string;
        w: number;
        h: number;
    };
    /** 垫在字下面（只有 cells）：把字格以外的地方涂回底色。 */ under: {
        url: string;
        w: number;
        h: number;
    } | null;
}
/** 画点阵的图块；画不了（倍数太小、像素比写不成分数、图块太大）= null。CSS 尺寸单位是 px。 */
export declare function dotTiles(o: {
    scale: number;
    gap: number;
    dpr: number;
    style: DotStyle;
    bg: string;
}): DotTiles | null;
