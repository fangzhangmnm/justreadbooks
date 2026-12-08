/** CSS 里用的 family 名（styles.css `--font-reading-sans` 的第一位）。带 app 前缀 = 不和系统里装的同名字体撞。 */
export declare const SANS_FAMILY = "JRB Sans";
/** 取字体并解析成 FontFace（还没进文档）。成功只做一次；拿不到（文件不在 / 离线且没缓存 / 浏览器不支持）→ null，界面照旧用系统字体，下次调用再试。 */
export declare function loadSansFace(): Promise<FontFace | null>;
/** 像素档 CSS family（styles.css `--font-reading-pixel`）。5 宽 / 3 宽各一份字体（0.2.42），缺字方框共用。 */
export declare const PIXEL_FAMILY: {
    readonly 5: "JRB Pixel";
    readonly 3: "JRB Pixel 3w";
};
export declare const PIXEL_TOFU_FAMILY = "JRB Pixel Tofu";
/** 取像素字体（3 宽或 5 宽那一份）和缺字方框，解析成两个 FontFace（还没进文档）。拿不到 → null，下次调用再试。 */
export declare function loadPixelFaces(width: 3 | 5): Promise<FontFace[] | null>;
