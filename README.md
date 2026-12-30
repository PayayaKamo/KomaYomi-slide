# KomaYomi Slide

[Open the editor](https://payayakamo.github.io/KomaYomi-slide/) · [Web player](https://payayakamo.github.io/KomaYomi-slide/?view=player) · [User guide](https://payayakamo.github.io/KomaYomi-slide/?view=guide) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

Turn manga pages into a guided reading or a video. Frame a panel, move the camera to the next detail, and bring in a vertical translation while the camera travels. Present at your own pace or play the entire sequence on a timeline.

![A manga page, camera frames and the storyboard in KomaYomi Slide](docs/images/editor.webp)

## Play a chapter

Watch the camera follow the Japanese pages first. It returns to the opening panel for each translation. As the camera moves, the covered speech bubbles fill with vertical Simplified Chinese or horizontal English. Choose a link to start playback.

| Sample | Chapter | Pages | Full reading | With Chinese | With English |
| --- | --- | --- | --- | --- | --- |
| `gochiusa-14` | 172 | 8 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&read=en) |
| `oomuroke-08` | 106 | 8 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08&read=en) |
| `yuruyuri-24` | 199 | 14 | [JA → ZH → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24) | [JA → ZH](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&read=zh) | [JA → EN](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24&read=en) |

On the [web player](https://payayakamo.github.io/KomaYomi-slide/?view=player), choose **Reading order** and click the **.kys** download icon beside a chapter to save that version as an editable project.

1. The editor opens `gochiusa-14` on first use. Save any draft as `.kys` before switching chapters through **Load sample** in the project menu.
2. Select a panel with dialogue. Use **JA**, **ZH** and **EN** in the editor to compare the same panel. Double-click a translated line to edit it. The Japanese lettering is part of the image.
3. Drag a corner of the camera frame and press **P** to preview the move. In the player, each language button jumps to the **start** of that reading.
4. Choose **Present** to pause after each shot for discussion. Click, press a key or swipe to continue.

See [sample sources and limitations](docs/artwork.md) for credits, artwork and translation details.

## Build a reading

- Drop in images, a ZIP or a CBZ chapter. Each page starts with a shot. Reuse panel order from a packaged KomaYomi project.
- Draw and reorder shots. Control size, position, path curvature, transition, easing and hold time. Use a move, crossfade or cut. Switch between landscape, portrait and square output.
- Choose **Add reading pass** to repeat the Japanese camera sequence in Chinese or English. **Mask original text** hides the printed lettering while the translation appears.
- Add editable text to a shot or page. Set vertical or horizontal writing, adjust the font and background, and time a fade, rise or character-by-character reveal. Translation text is entered by the author or imported from reader notes.
- Scrub, change playback speed, present full screen or export a silent video. The player and video exporter share the same renderer.

## Share the right file

| Output | What the recipient gets |
| --- | --- |
| **Slide project** · `.kys` | Original images, editable text, camera paths and timing. Send the file with the [web player link](https://payayakamo.github.io/KomaYomi-slide/?view=player). The link alone contains no project data. |
| **KomaYomi Reader** · `.mnproj` | An illustrated reading edition with panels and translation notes for [KomaYomi Online](https://payayakamo.github.io/KomaYomi-online/). Keep the `.kys` for animation. |
| **Video** · MP4 or WebM | A rendered silent sequence with a 1280 or 1920 pixel long edge. The browser selects the available encoder. |

The Slide editor and player inspect each archive’s contents. For a packaged `.mnproj`, choose one image language and optionally bring in translation notes. Relink and package reference-only files in the reader first. See [project exchange](docs/reader.md) for the exact conversion rules.

**Keep a downloaded backup.** The editor maintains one local draft per site and browser profile. Clearing site data can remove it. Opening a file in the web player leaves that draft alone until you confirm that you want to edit. Both project formats can expose the full original artwork, including material outside the camera. Use video when only the framed result should be visible.

## Devices and offline use

This is a browser application with an installable web manifest. English is the default, with Simplified Chinese and Japanese available in the language menu. The interface adapts to pointer and touch input on desktop and mobile browsers.

Use a current browser on Windows, macOS, Linux, Android, iOS or HarmonyOS NEXT. Installation, file handling, fonts, full screen and video export depend on the browser. Desktop engines and simulated touch layouts are tested. The project does not ship native apps or claim certification on every device. Check your actual presentation device in advance.

The production site caches the application, guide and sample pages for offline use after the first visit. The app reads and exports user files locally. It has no upload service, account system or analytics. See [limits and recovery](docs/format.md#limits-and-recovery) before opening a large chapter.

## Documentation

| Topic | English | 简体中文 | 日本語 |
| --- | --- | --- | --- |
| Editing and shortcuts | [Getting started](docs/guide.md) | [快速上手](docs/guide.zh-CN.md) | [はじめに](docs/guide.ja.md) |
| Presenting and rendering | [Playback and video](docs/playback.md) | [播放与视频](docs/playback.zh-CN.md) | [再生と動画](docs/playback.ja.md) |
| Reader compatibility | [Exchange](docs/reader.md) | [阅读器互通](docs/reader.zh-CN.md) | [リーダーとの連携](docs/reader.ja.md) |
| Archive and storage | [File format](docs/format.md) | [工程文件](docs/format.zh-CN.md) | [プロジェクト形式](docs/format.ja.md) |

## Develop locally

Use Node.js 24 or newer and npm. Run the following in the repository root.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Vitest suite. |
| `npm run e2e` | Run Playwright in installed Chrome with an isolated Vite server. |
| `npm run build` | Check TypeScript, bundle the site, include dependency notices and generate the offline cache revision. |
| `npm run preview` | Serve the production build locally. |
| `npm run sample` | Build the site, capture `docs/images/editor.webp` and save an editable `.kys` per chapter in `examples/` using Chrome. |

Set `PLAYWRIGHT_CHANNEL` to `msedge`, `chromium`, `firefox` or `webkit` for other browser runs. For bundled browsers, run `npx playwright install chromium firefox webkit` first.

### Repository map

```text
src/core/          Project model, layout, animation, renderer, video and archive I/O
src/components/    Editor, stage, properties, storyboard, player and searchable guide
src/samples/       Sample panel coordinates and bilingual speech bubble overlays
public/            App icons, web manifest and Japanese sample pages
docs/              Markdown sources, design decisions and screenshots
scripts/           Offline build, dependency notices, sample preparation and capture
tests/             Unit and archive tests
e2e/               Browser, touch, recovery, video and offline tests
.github/workflows/ Verification and GitHub Pages publishing
```

The [deployment workflow](.github/workflows/deploy.yml) verifies pushes to `main` and publishes `dist/` to GitHub Pages. For a fork, select **GitHub Actions** as the Pages source. Relative URLs also support hosting the complete build under another directory on HTTPS.

Read the [architecture notes](docs/architecture.md) and [sample build instructions](docs/artwork.md#rebuild-the-samples). Production builds include [third-party notices](https://payayakamo.github.io/KomaYomi-slide/third-party.txt).
