# KomaYomi Slide

[打开编辑器](https://payayakamo.github.io/KomaYomi-slide/?lang=zh) · [网页播放器](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=zh) · [使用指南](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=zh) · [English](README.md) · [日本語](README.ja.md)

把漫画编排成可以逐镜讲解的演示，或导出成阅读视频。你可以在原图上框出人物、对白和细节，安排镜头移动的顺序，让竖排译文在移动途中逐字出现。

[打开收到的工程](docs/watch.zh-CN.md) · [实作四个镜头](docs/guide.zh-CN.md#实作一段四镜头的小场景) · [配对译版图片](docs/guide.zh-CN.md#配对译版图片) · [浏览器与设备兼容性](docs/platforms.zh-CN.md)

![KomaYomi Slide 编辑器中的漫画原页、镜头框和分镜序列](docs/images/editor.webp)

## 选一话开始播放

先跟随镜头逐格阅读日文版。随时切换到已有的中文或英文版，对照同一格。按顺序读完一轮后，下一种语言会从第一格开始。

| 示例 | 话数 | 页数 | 三语连播 | 日中对照 | 日英对照 |
| --- | --- | --- | --- | --- | --- |
| `gochiusa-14` | 172 | 8 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&lang=zh) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&lang=zh&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&lang=zh&read=en) |
| `oomuroke-08` | 106 | 8 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&lang=zh) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&lang=zh&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&lang=zh&read=en) |
| `yuruyuri-24` | 199 | 14 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&lang=zh) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&lang=zh&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&lang=zh&read=en) |

要下载演示工程，请打开[网页播放器](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=zh)，先选好**阅读顺序**，再点击对应章节旁的 **.kys** 下载图标。保存的工程只包含选定的轮次。

1. 首次进入编辑器时会打开 `gochiusa-14`。已有草稿时，请先保存为 `.kys`，再从工程名旁的菜单选择**打开示例**，切换章节。
2. 选中一格，用 **JA**、**ZH**、**EN** 对照各版本。印刷对白属于图片的一部分，另加的文字图层可编辑。
3. 按 **P** 从当前镜头预览。在移动途中按 **K** 暂停，再切换语言，镜头会停在对应的运镜位置。
4. 点**演示**（**Shift+P**）从选中的镜头开始。旁边的箭头可选择当前镜头、本页开头或工程开头，分别支持手动、自动。播放中按 **G** 可按镜头名、序号或页面查找。全屏时按 **Tab** 或轻点上、下边缘唤出控制栏。

[示例来源与局限](docs/artwork.zh-CN.md)介绍了漫画署名、译文和示例工程的制作方法。

## 制作与分享

- 导入多张图片、ZIP 或 CBZ，也能粘贴图片。每页会自动生成全页镜头。框选细节后，拖动分镜缩略图调整顺序。
- 设置画面比例、位置、曲线、缓动、移动和停留时间。同页可平移和缩放，跨页可以淡化或直接切换。
- 先排好日文镜头，再用**导入译版图片**按文件名和页码配对中英文图片。对照缩略图，手动分配没能自动配对的图片，缺页时可沿用日文原图。
- 用**框选翻译**（**B**）框住对白，输入译文。手动演示时，单击显示译文，再点一次进入下一镜。也可以用**添加语言轮次**重复播放日文镜头，配上自己的译文。
- 译文由作者输入或从阅读笔记导入。支持横排、从右向左分列的竖排、底色、透明描边、淡入、上浮和逐字显示。
- 在播放器拖动进度条、调整速度或切换手动和自动模式。预览与导出共用渲染器。
- 用**导出 → 导出范围**预览当前镜头、当前页、某一语言的整轮或指定镜头片段，另存为 `.kys` 或视频，保留完整草稿。

| 导出选项 | 适用场景 |
| --- | --- |
| 演示工程 `.kys` | 保留完整原图、可编辑译文、镜头和动画。把文件和[播放器链接](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=zh)一起发给对方，对方打开网页选择文件即可观看。 |
| 阅读器工程 `.mnproj` | 供 [KomaYomi Online](https://payayakamo.github.io/KomaYomi-online/) 等阅读器使用。镜头转为分格，文字转为翻译笔记。动画请另存 `.kys`。 |
| 视频 | 浏览器按编码能力生成无声 MP4 或 WebM，长边可选 1280 或 1920 像素。 |

Slide 根据文件内容识别格式。打开含多种受支持语言图片的 `.mnproj` 时，默认选择**多语原图联动**。要导入翻译笔记，请选单一图片语言。仅引用路径的工程需先在阅读器补齐图片并打包。详见[阅读器互通](docs/reader.zh-CN.md)。

## 设备与数据

界面默认英语，可切换简体中文和日语。Windows、macOS、Linux、Android、iOS、HarmonyOS NEXT 通过现代浏览器访问。当前提供响应式网页和 PWA，安装、全屏、字体及视频导出取决于浏览器。测试覆盖多个桌面浏览器引擎及模拟触控布局，移动端仍建议先用目标设备试播。

文件在浏览器本地处理。正式站点首次加载后会缓存应用、文档和示例，可在同一浏览器离线打开。每个浏览器配置在本站只保留一份本地草稿，清理站点数据可能使其消失。**请定期下载 .kys 备份。** 播放器打开文件时不会替换草稿，确认进入编辑后才会替换。

分享个人工程时，请把 `.kys` 和播放器链接一起发送。工程文件包含取景框外的原图，需要限制观看范围时请分享视频。

## 文档与开发

[快速上手和快捷键](docs/guide.zh-CN.md) · [演示与视频](docs/playback.zh-CN.md) · [阅读器互通](docs/reader.zh-CN.md) · [工程格式及限制](docs/format.zh-CN.md)

使用 Node.js 24 或更新版本。在项目根目录运行 `npm ci`、`npm run dev`。执行 `npm test` 和 `npm run e2e` 运行单元测试及浏览器测试。执行 `npm run build`、`npm run preview` 检查正式构建。运行 `npm run sample` 会更新 `docs/images/editor.webp`，并在 `examples/` 为每话生成一个 `.kys` 工程。目录与部署方式见[英文开发说明](README.md#develop-locally)。
