# KomaYomi Slide

[打开编辑器](https://payayakamo.github.io/KomaYomi-slide/?lang=zh) · [网页播放器](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=zh) · [使用指南](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=zh) · [English](README.md) · [日本語](README.ja.md)

把漫画编排成可以逐镜讲解的演示，或导出成阅读视频。你可以在原图上框出人物、对白和细节，安排镜头移动的顺序，让竖排译文在移动途中逐字出现。

![《The Summer Train》示例的镜头轨迹、日文竖排字幕、属性和六个分镜](docs/images/editor.webp)

## 先试一次

1. 首次打开会看到 18 秒的《The Summer Train》。点击画布下方的播放按钮。已有草稿时，先保存工程，再通过工程名旁的菜单打开示例。
2. 选中镜头 02，拖动画框的角点，更改取景范围。调整**路径弯曲**，按 **P** 从当前镜头预览。
3. 双击日文文字，按回车在左侧另起一列。勾选**固定在屏幕上**，镜头移动时字幕的位置和大小就能保持不变。
4. 选择**演示**。每镜的文字动画结束后画面会定格，点击、按键或滑动继续。

## 制作与分享

- 导入多张图片、ZIP 或 CBZ，也能粘贴图片。每页会自动生成全页镜头。框选细节后，拖动分镜缩略图调整顺序。
- 设置画面比例、位置、曲线、缓动、移动和停留时间。同页可平移和缩放，跨页可以淡化或直接切换。
- 译文由作者输入或从阅读笔记导入。支持横排、从右向左分列的竖排、底色、透明描边、淡入、上浮和逐字显示。
- 在播放器拖动进度条、调整速度或切换手动和自动模式。预览与导出共用渲染器。

| 导出选项 | 适用场景 |
| --- | --- |
| 演示工程 `.kys` | 保留完整原图、可编辑译文、镜头和动画。把文件和[播放器链接](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=zh)一起发给对方，对方打开网页选择文件即可观看。 |
| 阅读器工程 `.mnproj` | 供 [KomaYomi Online](https://payayakamo.github.io/KomaYomi-online/) 等阅读器使用。镜头转为分格，文字转为翻译笔记。动画请另存 `.kys`。 |
| 视频 | 浏览器按编码能力生成无声 MP4 或 WebM，长边可选 1280 或 1920 像素。 |

Slide 根据压缩包内容识别两种格式。导入含图 `.mnproj` 时可选择一个语言版本，也可带入翻译笔记。仅引用路径的工程需要先在原阅读器补齐图片并打包。

## 设备与数据

界面默认英语，可切换简体中文和日语。Windows、macOS、Linux、Android、iOS、HarmonyOS NEXT 通过现代浏览器访问。当前提供响应式网页和 PWA，安装、全屏、字体及视频导出取决于浏览器。测试覆盖多个桌面浏览器引擎及模拟触控布局，移动端仍建议先用目标设备试播。

文件在浏览器本地处理。正式站点首次加载后会缓存应用、文档和示例，可在同一浏览器离线打开。每个浏览器配置在本站只保留一份本地草稿，清理站点数据可能使其消失。**请定期下载 .kys 备份。** 播放器打开文件时不会替换草稿，确认进入编辑后才会替换。

分享链接只打开播放器。工程文件包含取景框外的原图，需要限制观看范围时请分享视频。

## 文档与开发

[快速上手和快捷键](docs/guide.zh-CN.md) · [演示与视频](docs/playback.zh-CN.md) · [阅读器互通](docs/reader.zh-CN.md) · [工程格式及限制](docs/format.zh-CN.md)

使用 Node.js 24 或更新版本。在项目根目录运行 `npm ci`、`npm run dev`。执行 `npm test` 和 `npm run e2e` 运行单元测试及浏览器测试。执行 `npm run build`、`npm run preview` 检查正式构建。运行 `npm run sample` 可在 `examples/` 生成三种示例文件。目录与部署方式见[英文开发说明](README.md#develop-locally)。
