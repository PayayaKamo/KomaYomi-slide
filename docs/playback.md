# Playback and video export

[简体中文](playback.zh-CN.md) · [日本語](playback.ja.md) · [Project files](format.md)

Choose **Auto** to check the timing of a video. Choose **Manual** to read aloud, explain a translation or let an audience study a panel. Press **M** to switch during playback.

## Set the pace

Each shot starts with its incoming **Transition**. Once the camera reaches the frame, **Hold** sets how long it stays there. The first shot and a **Cut** appear immediately. **Move** pans and zooms on one page. Between pages, it uses a crossfade.

In **Auto**, the player continues through the shots using the saved times. In **Manual**, it lets the text animation finish, then freezes on the shot’s final frame until you advance. This can extend the time shown in the player. Your saved timing and exported video stay unchanged.

To advance early in Manual, tap the middle of the picture. To pause halfway through a move, use **K** or the pause button.

## Read a chapter together

Open [chapter 172 with Chinese](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&read=zh) or [with English](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&read=en). Both play the Japanese chapter first. Switch to **Manual** to discuss each panel. When the translation begins, pause on a bubble to compare phrasing. The language buttons in the **player** jump to the beginning of that language. In the **editor** they switch to the matching shot.

The sample links use `demo=gochiusa-14`, `demo=oomuroke-08` or `demo=yuruyuri-24`. Omit `read` for Japanese → Chinese → English. Append `&read=zh` or `&read=en` for one translation after Japanese. The separate `lang` parameter controls the interface. These links play the bundled chapter. To share your own changes, send the saved `.kys` file.

For a single language, use `&read=ja-only`, `&read=zh-only` or `&read=en-only`. You can also choose **Reading order** above the sample cards.

To take a sample offline, open the [web player](https://payayakamo.github.io/KomaYomi-slide/?view=player). Set **Reading order**, then click the **.kys** download icon beside the chapter. The file includes the images, shots and editable text for the chosen sequence.

In each translated reading, solid rectangles cover the marked Japanese lettering as soon as the page appears. Each translation starts with its assigned shot after any delay. Earlier lines stay visible as the camera moves on. The samples include prepared translations. Importing pages alone does not translate them. Some lettering drawn into the artwork remains in Japanese.

## Control the player

Swipe left across the picture for the next shot, or right for the previous one. When the controls disappear, move the pointer or tap near the top or bottom edge to bring them back. Drag the progress bar to seek. If the player was running, it resumes when you release the bar.

| Key | Action |
| --- | --- |
| Space or Enter | Same as tapping the picture. Pause or resume in Auto, advance in Manual. On the final shot, pause, resume or replay. |
| K | Pause or resume. Advance from a held frame, or replay at the end. |
| ← or Page Up | Start the previous shot. |
| → or Page Down | Start the next shot. |
| Home / End | Play from the start / pause on the final frame. |
| M | Switch Auto and Manual. |
| F | Toggle full screen where supported. |
| Esc | Leave full screen first, then close the player. |
| Tab / Shift + Tab | Move forward or backward through the controls. |

Focused buttons, the progress bar and the speed menu use their usual keyboard controls. Playback speed ranges from 0.5× to 2× and affects preview only.

## Time a translation

Select the text layer and set **Show on**. For a single shot, **Delay** starts when the transition begins. For **Entire page**, it starts on entry to that page, continues across consecutive shots and restarts when you return from a different page.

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
