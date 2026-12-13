# vendor/fonts —— 内置字体（兜底）

> created 20261001 · by Claude Fable 5.1 (claude-fable-5-1)

阅读正文的黑体档用这一份。**家族公共字体**：和 WebXiaoHeiWu `vendor/fonts/` 里的是同一个文件（user 2026-09-30「以后家族项目也慢慢都迁移过去」、2026-10-01「我们的公共字体也查收一下」）。

| 文件 | 是什么 |
|---|---|
| `sans.ttf.gz` | **思源黑体 / Noto Sans SC Regular**（静态 TrueType，31,036 字形，全量不取子集）的 gzip，6.3 MB。sha256 `e29b80bf17ad17bbd07b59642a817b04075b5a9001c53f4783e42c82188d575a` |
| `OFL.txt` | 许可证全文（SIL Open Font License 1.1；版权行在文件头） |

## 出处

逐字节拷自 `../20260516 WebXiaoHeiWu/vendor/fonts/`（WXHW commit `7627efb`，v2.3.15）。上游、定字重命令、覆盖范围、「没走的路」都写在那边的 `README.md`，这里不重复（两份说明会走样）。**换字体 = 先换 WXHW 那份，再拷过来对 sha256。** 唯一出处以后要不要单独开一个共享文件夹（学图标库 / 色彩库），等 user 定。

## JRB 怎么用

- 唯一入口 `src/fonts.ts`：`loadSansFace()` 取 → 看魔数解 gzip（浏览器自带 `DecompressionStream`）→ 解析成 `FontFace`，family = `JRB Sans`。
- `styles.css --font-reading-sans` 第一位是 `"JRB Sans"`；没到之前落到后面的系统字体。
- **不挡启动**：首帧之后的空闲片里才取；只有黑体档取，宋体档不下。装进文档时正文会重排，`app.ts ensureReadingFont()` 先记章内比例、装完对回去。
- service worker 不预缓存它（运行时缓存：用过一次即离线可用；换版本后壳缓存换名 → 下次开机重取。和 WXHW 同一个家族级毛病，要治得动 service-worker，没动）。
- 宋体档没有对应的公共字体，照旧用系统宋体。韩文谚文这份字体里没有，落系统字体。

## 许可证

SIL OFL 1.1：可随软件再分发；不得单独售卖字体文件；随附版权行与许可证全文（`OFL.txt`）。设置 →「应用」栏有署名行。

## 像素档：TinyChinese 内测版（0.2.31 起）

> added 2026-12-05 by Claude Opus 5.5。user 12-05：「现在给justreadbooks加入这个字体」；公开范围「公开内测，就是以后允许更新或者拿掉」。

| 文件 | 是什么 |
|---|---|
| `tinychinese.woff2` | TinyChinese 0.1.8 暂行版，**5 宽**：6×8 格子、汉字 5×7，西文等宽 5 像素宽，每个字占 6 列。4184 字形（作者自己画的 3678 + k6x8 506），3500 字表缺 188。sha256 `8122417245c28da3dbf75e220f2d028a81179817db4f60f92b545dac0934bdd2` |
| `tinychinese-3w.woff2` | 同一版的 **3 宽**（字体名 `TinyChinese 3w`；0.2.42 起）：有 3 宽字形的 130 个字（ASCII 字母数字标点和几个共用符号）占 4 列，别的字和 5 宽那份一样占 6 列。sha256 `8725bd9c5bdad749ecc10f5f041c1a65e78ab6b1e52e7df6d6d6fbfecaac14cc` |
| `tinychinese-tofu.woff2` | 缺字方框：汉字、中文符号、全角区的每个码位都指向同一个 5×7 方框。排在后面，没画的字显示方框、不被浏览器换成系统字体（user 12-05「显示方框」）。两份字体共用。sha256 `8658f416a0db8041326544a346eec8e1c86a159c4800157f62526a11bd8ce513` |

- **出处**：私有仓 `~/jupyter/20261204 Fonts and Glyphs/20261204 TinyChinese/`（commit `7a79da4`，v0.2.46 起，0.1.8；v0.2.42–0.2.45 是 0.1.7 / `110432b`；v0.2.41 是 0.1.6 / `d59c279`；v0.2.40 是 0.1.4 / `3ea5165`，v0.2.39 是 0.1.3 / `ce1b9cb`，v0.2.31–0.2.38 是 0.1.2 / `c90bf2a`），`scripts/build_font.py` 从字模台导出生成的 `dist/TinyChinese.woff2`、`dist/TinyChinese-3w.woff2`、`dist/TinyChinese-Tofu.woff2`，逐字节拷过来。**换字体 = 那边重跑流程，再拷过来、改这里的哈希。**
- **许可**：汉字字形是作者自己画的；其余字形取自 k6x8（© 門真なむ，littlelimit.net，原文「Unlimited permission is granted to use, copy, and distribute them, with or without modification, either commercially or noncommercially」）。设置 →「应用」栏有署名行。
- **JRB 怎么用**：`src/fonts.ts loadPixelFaces(width)` 取当前字宽那一份和缺字方框，family = `JRB Pixel`（5 宽）/ `JRB Pixel 3w`（3 宽）/ `JRB Pixel Tofu`；只有像素档才取，首帧之后才取。格子和点阵由 `src/reader/pixel-grid.ts` 算。edited by Claude Fable 5.2 2026-12-08
