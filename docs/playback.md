# Playback and video export

[简体中文](playback.zh-CN.md) · [日本語](playback.ja.md) · [Project files](format.md)

Choose **Auto** to check the timing of a video. Choose **Manual** to read aloud, explain a translation or let an audience study a panel. Press **M** to switch during playback.

## Set the pace

Each shot starts with its incoming **Transition**. Once the camera reaches the frame, **Hold** sets how long it stays there. The first shot and a **Cut** appear immediately. **Move** pans and zooms on one page. Between pages, it uses a crossfade.

**Auto** follows the saved times. **Manual** stops on each shot’s final frame and waits for you. It gives ordinary text animations time to finish. A `.kys` opened in the web player starts in Manual if it contains any **Reveal on click** layers. Other projects start in Auto.

In Manual, tap the center of the picture, press **Space** or choose the next shot. If the shot has hidden translations, the first action reveals them together. Repeat to advance. Use **R** to compare with the original as often as you like. Press **K** to pause during a move.

## Read a chapter together

Open chapter 172 [with Chinese](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&read=zh) or [with English](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&read=en). Both start in Japanese. Select **JA**, **ZH** or **EN** in the player to compare the same panel. Switching preserves your progress through the move or hold and keeps playback paused if you paused it. When you play through a complete reading, the next language begins at the first panel.

The sample links use `demo=gochiusa-14`, `demo=oomuroke-08` or `demo=yuruyuri-24`. Omit `read` for Japanese → Chinese → English. Append `&read=zh` or `&read=en` for one translation after Japanese. The separate `lang` parameter controls the interface. These links play the bundled chapter. To share your own changes, send the saved `.kys` file.

For a single language, use `&read=ja-only`, `&read=zh-only` or `&read=en-only`. You can also choose **Reading order** above the sample cards.

To take a sample offline, open the [web player](https://payayakamo.github.io/KomaYomi-slide/?view=player). Set **Reading order**, then click the **.kys** download icon beside the chapter. The file includes the page images, editable shots and any separate text layers for that sequence.

The samples use the supplied artwork for each edition. Of 30 pages, 28 have all three editions. Pages 13 and 14 of `yuruyuri-24` use the Japanese page in every reading. Page 13 includes one [translation note](artwork.md) per translated reading. Slide does not generate translations.

## Control the player

Full screen opens with the controls hidden. Move the pointer to the top or bottom edge to show them. Outside full screen, move the pointer over the picture. You can also tap either edge or press **Tab**. Controls have their own space so they leave the entire frame visible.

Swipe left to advance or right to go back. Drag the progress bar to seek. Releasing it restores the previous playing or paused state.

| Key | Action |
| --- | --- |
| Space or Enter | Pause or resume in Auto. In Manual, reveal hidden translations or advance. Replay at the end. |
| R | Show or hide the current shot’s click-to-reveal layers in Manual. |
| K | Pause or resume. From a held frame, reveal pending translations or advance. Replay at the end. |
| ← or Page Up | Start the previous shot. |
| → or Page Down | Reveal pending translations in Manual, otherwise start the next shot. |
| Home / End | Play from the start / pause on the final frame. |
| M | Switch Auto and Manual. |
| F | Toggle full screen where supported. |
| Esc | Leave full screen first, then close the player. |
| Tab / Shift + Tab | Move forward or backward through the controls. |

Focused buttons, the progress bar and the speed menu use their usual keyboard controls. Playback speed ranges from 0.5× to 2× and affects preview only.

## Time a translation

For **Reveal on click** layers, Auto and video export count **Delay** from the end of the camera move. Allow enough hold time for the delay and animation. In Manual a click shows the full translation immediately.

For ordinary text, the delay starts with the incoming transition. For **Entire page**, it starts when the page appears, continues across consecutive shots and resets when you return from another page.

For subtitles, select one shot, enable **Pin to screen** and place the text inside its destination frame. The caption keeps its position and size during pans and zooms. Dragging or resizing the frame in the editor also moves the pinned text with it. Switching aspect ratios preserves its relative center in the new frame. Entrance effects still play. Leave speech bubble translations unpinned so they follow the artwork.

For example, set a 1-second move and a 2-second hold. A **Typewriter** entrance with a 0.2-second delay and a 1.3-second duration starts during the move. The full line remains visible for the last 1.5 seconds. If the shot ends too soon, choose **Extend shot to fit text** or increase Hold. Check the result in Auto at 1×.

## Export a video

1. Save an editable `.kys` copy. Open **Export > Video**.
2. Choose a long edge of **1280** or **1920** pixels. At 1920, a 16:9 project produces 1920 × 1080 and a 9:16 project produces 1080 × 1920.
3. Keep the tab visible until the download finishes. The browser selects MP4 or WebM. The video is silent.

The exporter aims for 30 frames per second. Where frame-by-frame encoding is unavailable, the browser may record in real time. Switching tabs can interrupt recording. If export fails, try 1280 or open the project in a desktop browser that supports encoding.

## Present offline

Visit the published site online first. Let it finish loading, then test reopening it offline on the same device and browser. Keep your `.kys` file on the device. The offline cache holds the app and sample pages. Clearing site data can also remove local drafts. To pick up an update, close all tabs for the app and reopen it online.

Full screen, installation and video export depend on the browser. For a live presentation, check the fonts and framing on the device you’ll use.
