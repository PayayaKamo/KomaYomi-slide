# 示例来源与局限

[English](artwork.md) · [日本語](artwork.ja.md) · [选一话开始播放](../README.zh-CN.md#选一话开始播放)

三个示例使用 KomaYomi 阅读器工程 `demo-project.mnproj` 中的 86 张图片，包括日文版 30 张、中文版 28 张和英文版 28 张。三语齐全的 28 页直接使用各版自带的对白，没有额外文字图层。

| 示例 | 原作 | 作者 | 话数 | 页数 | 每种语言的镜头数 |
| --- | --- | --- | --- | --- | --- |
| `gochiusa-14` | ご注文はうさぎですか？ | Koi | 172 | 8 | 61 |
| `oomuroke-08` | 大室家 | なもり（Namori） | 106 | 8 | 37 |
| `yuruyuri-24` | ゆるゆり | なもり（Namori） | 199 | 14 | 56 |

漫画及译文的权利归各自的创作者及权利人所有。本仓库不授予重复使用或再分发这些内容的许可。发布工程、视频或仓库分支时，请使用有权分享的素材。

## 观看时可以留意什么

- **日文原版**保留原图中的文字，镜头按阅读顺序移动。`yuruyuri-24` 第 2 页分三排逐排展示，第 6 页的底排放在同一个镜头里。
- **中文和英文**的分格顺序与日文一致。运镜时可随时切换语言，对照各版的文字和排版。`oomuroke-08` 为繁体中文，另外两部的中文版为简体中文。
- **缺少译版原图**的只有 `yuruyuri-24` 第 13、14 页，两页各轮次均沿用日文版。第 13 页在中文和英文轮次各保留一条原工程的翻译笔记。第 14 页保留原标志。

一起读漫画时，可以先在**阅读顺序**中选好语言，再打开对应章节。操作见[一起读一话](playback.zh-CN.md#一起读一话)。

## 重新生成示例

常规构建使用 [public/demo](../public/demo) 中的 WebP 图片和 [src/samples](../src/samples) 中的数据。要重新生成三种语言的图片和镜头位置，请将对应的阅读器工程放在同级的 `KomaYomi` 目录下，在 Slide 仓库根目录执行以下命令。

```sh
npm ci
node scripts/prepare-samples.mjs ../KomaYomi/resources/demo-project.mnproj
npm run sample
```

准备脚本会重写 86 张 WebP 图片和 `src/samples/panels.json`。每格的停留时间单独保存在 `src/samples/holds.json`。

- 每页记录日文原图和按阅读顺序排列的 `frames`。每格格式为 `[x, y, width, height]`，以左上角为原点，参考宽度为 720。每个数值乘以图片宽度再除以 720 即为原图像素值。
- `editions.zh` 和 `editions.en` 保存已有的中英文版图片路径、尺寸及各自的取景坐标。不同版本的页边距和比例可以不同，分格顺序保持一致。
- [示例生成器](../src/samples/index.ts) 将取景框扩展到工程画面比例，额外放宽 4%。调整后请检查边缘的气泡，并在运镜途中切换语言核对位置。

`npm run sample` 会构建站点、截取 `docs/images/editor.webp`，并在 `examples/` 下保存三个可编辑的 `.kys` 工程。该命令使用已安装的 Chrome 浏览器，环境要求见[开发说明](../README.md#develop-locally)。
