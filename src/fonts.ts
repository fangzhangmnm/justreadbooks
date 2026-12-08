// 内置字体（兜底）：思源黑体 / Noto Sans SC Regular，全量、gzip 压着放在 vendor/fonts/sans.ttf.gz（家族公共字体；出处、制作命令、覆盖、许可证见该目录 README）。
// created 2026-10-01 by Claude Fable 5.1（抄 WXHW src/fonts.ts）。user 2026-09-30「以后家族项目也慢慢都迁移过去」、2026-10-01「我们的公共字体也查收一下」。
//   不挡启动：字体没到之前 CSS 自然落到后面的系统字体；调用方在首帧之后的空闲片里才取。
//   不留字节：交给 FontFace 之后就放手（解压后 10 MB）。只有黑体档才取，宋体档一个字节都不下。
//   这里只「取 + 解 + 解析」，不往文档里装——装的那一下会重排正文，调用方要先记下阅读位置、装完再对回去（app.ts）。

/** CSS 里用的 family 名（styles.css `--font-reading-sans` 的第一位）。带 app 前缀 = 不和系统里装的同名字体撞。 */
export const SANS_FAMILY = "JRB Sans";

async function gunzip(b: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === "undefined") return null;   // 很老的浏览器：不装，照旧用系统字体（JRB 没 vendor 解压库，不为这一处多带一个）
  try { return new Uint8Array(await new Response(new Blob([b as unknown as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); }
  catch { return null; }
}
let loading: Promise<FontFace | null> | null = null;
/** 取字体并解析成 FontFace（还没进文档）。成功只做一次；拿不到（文件不在 / 离线且没缓存 / 浏览器不支持）→ null，界面照旧用系统字体，下次调用再试。 */
export function loadSansFace(): Promise<FontFace | null> {
  return (loading ??= (async () => {
    if (typeof FontFace === "undefined" || typeof document === "undefined") return null;
    try {
      const r = await fetch("./vendor/fonts/sans.ttf.gz");   // 路径直接写字面量：黄线区守卫只认 fetch("./…")
      if (!r.ok) return null;
      const raw = new Uint8Array(await r.arrayBuffer());
      const bytes = raw[0] === 0x1f && raw[1] === 0x8b ? await gunzip(raw) : raw;   // 有的主机会替 .gz 加 Content-Encoding 先解掉：看魔数，别解两次
      if (!bytes) return null;
      const face = new FontFace(SANS_FAMILY, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
      await face.load();
      return face;
    } catch (e) { console.warn("[fonts] built-in font failed to load", e); return null; }
  })().then((face) => { if (!face) loading = null; return face; }));
}

// ── 像素档（0.2.31，2026-12-05 by Claude Opus 5.5；user 12-05「给justreadbooks加入这个字体」，公开内测、以后可更新或拿掉）──
//   TinyChinese 暂行版（5×7 汉字、6×8 格子，WOFF2 约 56 KB）+ 缺字方框字体（0.6 KB：汉字区每个码位都是同一个方框，
//   排在后面 → 没画的字显示方框、不被浏览器换成系统字体；user 12-05「显示方框」）。出处、哈希见 vendor/fonts/README.md。
//   和黑体档一样：只有像素档才取，首帧之后才取，装进文档由 app.ts 记位置、装完对回去。
/** 像素档 CSS family（styles.css `--font-reading-pixel`）。5 宽 / 3 宽各一份字体（0.2.42），缺字方框共用。 */
export const PIXEL_FAMILY = { 5: "JRB Pixel", 3: "JRB Pixel 3w" } as const;
export const PIXEL_TOFU_FAMILY = "JRB Pixel Tofu";

const pixelLoading: { [k: string]: Promise<FontFace | null> | undefined } = {};
function pixelFace(family: string, url: Promise<Response>): Promise<FontFace | null> {
  return (pixelLoading[family] ??= (async () => {
    try { const r = await url; if (!r.ok) return null; const f = new FontFace(family, await r.arrayBuffer()); await f.load(); return f; }
    catch (e) { console.warn("[fonts] pixel font failed to load", e); return null; }
  })().then((f) => { if (!f) delete pixelLoading[family]; return f; }));
}
/** 取像素字体（3 宽或 5 宽那一份）和缺字方框，解析成两个 FontFace（还没进文档）。拿不到 → null，下次调用再试。 */
export async function loadPixelFaces(width: 3 | 5): Promise<FontFace[] | null> {
  if (typeof FontFace === "undefined" || typeof document === "undefined") return null;
  // 路径直接写字面量：黄线区守卫只认 fetch("./…")
  const main = width === 3 ? pixelFace(PIXEL_FAMILY[3], fetch("./vendor/fonts/tinychinese-3w.woff2")) : pixelFace(PIXEL_FAMILY[5], fetch("./vendor/fonts/tinychinese.woff2"));
  const faces = await Promise.all([main, pixelFace(PIXEL_TOFU_FAMILY, fetch("./vendor/fonts/tinychinese-tofu.woff2"))]);
  return faces.every((f) => f) ? (faces as FontFace[]) : null;
}
