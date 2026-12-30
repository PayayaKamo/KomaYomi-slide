# Browser and device compatibility

[简体中文](platforms.zh-CN.md) · [日本語](platforms.ja.md)

The editor, player and guide run in a browser. A .kys file carries your images, camera moves and captions between devices. Before a group session, rehearse with the same browser, screen orientation and file you will use on the day.

## What has been checked

| Environment | Coverage |
| --- | --- |
| Windows 10 | Automated tests in installed Chrome and Edge, plus Playwright builds of Firefox and WebKit. |
| Android 15 emulator | System WebView 124. Touch selection, presentation menu, starting on the second shot, switching to the same Chinese panel, full-screen controls, .kys read/write, local storage and a one-second WebM export. |
| Phone and tablet layouts | Simulated touch, narrow and wide screens, portrait and landscape, and high pixel density on desktop browser engines. |
| Linux | Chrome runs the browser suite in the Ubuntu deployment workflow. |
| macOS, iPhone and iPad | The desktop workflow runs Playwright WebKit on macOS. Native Safari and physical iOS devices still need separate checks. |
| HarmonyOS NEXT | Browser, file picker, downloads and video capture still need a device check. |

In a Windows test with the production build, Chrome, Edge and Playwright Firefox exported a 1280 px MP4. Playwright WebKit on Windows had no usable encoder. All four opened the sample offline. The Android emulator also handled text entry with its on-screen keyboard and a tap to reveal a translation.

An emulated viewport checks layout and gestures. It cannot confirm the system keyboard, font availability, available memory or file manager on a specific phone. The Android check used a virtual device. Physical Android phones also need a test.

Use **Run checks** on the [device compatibility page](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=en#platforms). The result applies to the current browser session. A short export can succeed even when a long chapter needs more memory. If offline cache is unverified, let the published site finish downloading, run the check again and try loading the player offline.

## A five-minute rehearsal

1. **Receive a file.** Save a small project locally. Open the [web player](https://payayakamo.github.io/KomaYomi-slide/?view=player) in a regular browser tab and select the file. Check the first and last shots. Follow [Open a shared project](watch.md) for the full sequence.
2. **Start partway through.** In the editor, select the second shot of a later page. Choose **Present**. Check the selected shot, then use the adjacent menu to try **Start of page** and **Start of project**. Test both Manual and Auto.
3. **Compare and reveal.** Pause a multilingual sample during a move and change languages. Check the panel and the pause. In a project with click-to-reveal captions, tap the middle once to show the translation and again to continue.
4. **Check the screen.** Rotate the phone. Enter full screen if offered. Tap the top or bottom edge to show the controls. Check the bottom of the artwork, the caption edges and vertical punctuation.
5. **Save and reopen.** In a test project, add a page and a translation. Save a new .kys, locate it in Downloads or Files and reopen it in the player. If you plan to show a movie, export a short clip and play the saved file on the destination device.

## When a feature is unavailable

- **File picker or download missing.** Open the site in a standalone browser. Save attachments to local storage before selecting them. Keep a second copy of the original project. A browser draft stays in that browser profile.
- **Full screen missing.** The player uses the browser's full-screen API when available. In a normal tab, let the controls hide and tap an edge to restore them. Browser and system bars can stay visible.
- **Text wraps differently.** System fonts vary. Leave space inside balloons, check Japanese and Chinese glyphs at the final size, or [export a video](playback.md) on the authoring device to preserve the rendered layout.
- **Video fails or export stops.** Available encoders determine MP4 or WebM output. Keep the tab visible and the device awake. Try a short sequence with a 1280-pixel long edge. If encoding is unavailable, transfer the .kys to a compatible desktop browser. The audience can also use the interactive player directly.
- **Offline playback fails.** Open the published HTTPS site online first. After loading, disconnect and reopen the player with the same browser profile. Private browsing, embedded views or cleared site data can prevent offline use. Bring the .kys separately.

## Repeating the browser tests

The [desktop workflow](https://github.com/PayayaKamo/KomaYomi-slide/actions/workflows/platforms.yml) checks WebKit on macOS, Edge on Windows and Firefox on Ubuntu. It runs for pushes to main and pull requests. Maintainers can also choose **Run workflow**. Check the run for the exact commit when investigating a regression.

From the repository root, run `npm ci`, then `node scripts/test-platforms.mjs`. The default run uses local Chrome and Edge plus Playwright Firefox and WebKit. Install the latter with `npx playwright install firefox webkit` if needed. To run selected browsers, use `node scripts/test-platforms.mjs chrome firefox`.

A passing test on an engine without a video encoder checks the rendered frame and the unavailable-encoder message. Record real exports separately. For a device report, include the OS, browser version, orientation, input method, project size, action and observed result.
