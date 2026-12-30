# Playback and video export

[简体中文](playback.zh-CN.md) · [日本語](playback.ja.md) · [Project files](format.md)

Choose **Auto** to check the timing of a video. Choose **Manual** to read aloud, explain a translation or let an audience study a panel. Press **M** to switch during playback.

## Choose where to start

Select a thumbnail in the storyboard. **Present** (**Shift+P**) opens that exact frame in Manual. The **Preview from current shot** button below the canvas (**P**) starts an automatic preview from the selection. For more options, open the arrow beside **Present** and choose **Manual** or **Auto** on the desired row in **Presentation options**.

| Starting point | When to use it |
| --- | --- |
| Current shot | Explain this panel immediately or check its animation. |
| Start of page | Repeat the page from its first shot in the current language. |
| Start of project | Rehearse the whole presentation, beginning with shot 1. |

The menu shows the destination number and any shot name. Starting in Manual skips the incoming move. Auto previews the incoming move when both shots belong to the same page and reading. To check a page turn, preview from the last shot of the previous page. Export defaults to the entire timeline. You can also export a shorter selection.

## Set the pace

Each shot starts with its incoming **Transition**. Once the camera reaches the frame, **Hold** sets how long it stays there. The first shot and a **Cut** appear immediately. **Move** pans and zooms on one page. Between pages, it uses a crossfade.

**Auto** follows the saved times. **Manual** stops on each shot’s final frame and waits for you. It gives ordinary text animations time to finish. A `.kys` opened in the web player starts in Manual if it contains any **Reveal on click** layers. Other projects start in Auto.

In Manual, tap the center of the picture, press **Space** or choose the next shot. If the shot has hidden translations, the first action reveals them together. Repeat to advance. Use **Show translation** and **Show original** at the top, or press **R**, to compare without advancing. Tap the top or bottom edge if the controls are hidden. Press **K** to pause during a move.

## Read a chapter together

Open chapter 172 [with Chinese](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&read=zh) or [with English](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14&read=en). Both start in Japanese. Select **JA**, **ZH** or **EN** in the player to compare the same panel. Switching preserves your progress through the move or hold and keeps playback paused if you paused it. When you play through a complete reading, the next language begins at the first panel.

The sample links use `demo=gochiusa-14`, `demo=oomuroke-08` or `demo=yuruyuri-24`. Omit `read` for Japanese → Chinese → English. Append `&read=zh` or `&read=en` for one translation after Japanese. The separate `lang` parameter controls the interface. These links play the bundled chapter. To share your own changes, send the saved `.kys` file.

For a single language, use `&read=ja-only`, `&read=zh-only` or `&read=en-only`. You can also choose **Reading order** above the sample cards.

To take a sample offline, open the [web player](https://payayakamo.github.io/KomaYomi-slide/?view=player). Set **Reading order**, then click the **.kys** download icon beside the chapter. The file includes the page images, editable shots and any separate text layers for that sequence.

The samples use the supplied artwork for each edition. Of 30 pages, 28 have all three editions. Pages 13 and 14 of `yuruyuri-24` use the Japanese page in every reading. Page 13 includes one [translation note](artwork.md) per translated reading. Slide does not generate translations.

## Find a shot during a presentation

1. Tap the shot counter in the upper left or press **G** to open **Go to shot**. Playback pauses while you search.
2. Filter by page, then type a word from the shot name or an exact storyboard number such as `#63`. Numbers count across the entire project, and the list shows only the current reading. If the shot belongs to another language, switch to it first.
3. Select a row, or use **↑**, **↓** and **Enter**. You arrive at the selected frame in the same mode. If you were paused, the image stays paused. Press **Esc** to cancel and return to the previous position.

In Manual, **M** on a held frame starts Auto from that shot’s hold. Closing a preview in the editor selects the last shot viewed. In the standalone web player, use **Resume** to return while this page remains open.

## Control the player

Full screen opens with the controls hidden. Move the pointer to the top or bottom edge to show them. Outside full screen, move the pointer over the picture. You can also tap either edge or press **Tab**. Controls have their own space so they leave the entire frame visible.

Swipe left to advance or right to go back. Drag the progress bar to seek. Releasing it restores the previous playing or paused state.

| Key | Action |
| --- | --- |
| Space or Enter | Pause or resume in Auto. In Manual, reveal hidden translations or advance. Replay at the end. |
| G | Open the shot list and search by name, number or page. |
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

For **Reveal on click** layers, Auto and video export count **Delay** from the end of the camera move. Drawing a box with **B** gives the shot at least 3.5 seconds of hold time. Allow enough hold time for the delay and animation. In Manual a click shows the full translation immediately.

For ordinary text, the delay starts with the incoming transition. For **Entire page**, it starts when the page appears, continues across consecutive shots and resets when you return from another page.

For subtitles, select one shot, turn off **Mask original text**, enable **Pin to screen** and place the text inside its destination frame. The caption keeps its position and size during pans and zooms. Dragging or resizing the frame in the editor also moves the pinned text with it. Switching aspect ratios preserves its relative center in the new frame. Entrance effects still play. Leave speech bubble translations unpinned so they follow the artwork.

For example, set a 1-second move and a 2-second hold. A **Typewriter** entrance with a 0.2-second delay and a 1.3-second duration starts during the move. The full line remains visible for the last 1.5 seconds. If the shot ends too soon, choose **Extend shot to fit text** or increase Hold. Check the result in Auto at 1×.

### Three effects to try

| Result | Settings | What to check |
| --- | --- | --- |
| Translate after a pause | Draw a translation box with **B**. Keep **Reveal on click** enabled. Hold for 3.5 s, delay 1.4 s, fade in for 0.35 s. | In Auto the original remains for 1.4 s after arrival, then the translation fades in and stays fully visible for 1.75 s. In Manual wait for the audience, then click. |
| Stagger two balloons | Use **T** for two shot layers with **Reveal on click** off. Choose **Typewriter**, duration 0.8 s each. Delay the first 0.2 s and the second 1.4 s. | The second line finishes 2.2 s after the transition starts. Give the shot at least 3.7 s in total for 1.5 s of reading. |
| Float in a subtitle | Place a horizontal shot layer near the lower edge inside the destination frame. Pin it, choose **Float up**, delay 0.3 s, duration 0.5 s. | The line rises once and stays in place while the picture moves. Keep clear of faces and lettering. |

An empty balloon before a line appears can be intentional. In a language pass, a masked shot layer with **Reveal on click** off covers the original on earlier shots on that same page and keeps the translation visible on later ones. Enable **Reveal on click** for both the translation and its mask to wait together. If text appears in the Japanese reading too, check **Show on** and move a shared page layer to its intended shot.

## Export a selection

1. Select a shot on the storyboard. Choose **Export → Export range**. **Current shot** is useful for testing a translation. **Current page** includes shots on that page in the active language. In a multilingual project, **Full reading · ZH** exports just the Chinese sequence.
2. To share part of a scene, select **Shot numbers** and enter the first and last numbers shown on the storyboard. Both ends are included. For example, 68 through 69 exports two shots, even if you are viewing a different language.
3. Check the shot count, image count and running time. Click **Preview** to watch the selection in Auto. Close the player to return to the same settings. If a text timing warning appears, check the indicated shot’s delay and hold.
4. Choose **Slide project** to download an editable copy, or **Video** for a rendered clip. Your original draft stays unchanged. **Save .kys** in the project menu always saves the full project.

The first shot appears directly, without the move from the previous shot. If this first shot has no hold time, the copy uses its incoming move duration, or one second if both are zero. A partial `.kys` includes the **complete images** used in the selected shots and their page-wide text. To show only what is inside the camera frame, send a video. Select **Entire project** to access the reader export.

## Export a video

1. Save an editable `.kys` copy. Open **Export > Video**.
2. Choose a long edge of **1280** or **1920** pixels. At 1920, a 16:9 project produces 1920 × 1080 and a 9:16 project produces 1080 × 1920.
3. Keep the tab visible until the download finishes. The browser selects MP4 or WebM. The video is silent.

Watch the downloaded file in a separate video player. Check the opening frame, page turns, translated text and final hold. Compare the total duration with your preview at 1×. To make changes, reopen the `.kys`, adjust the timing and export again.

The exporter aims for 30 frames per second. Where frame-by-frame encoding is unavailable, the browser may record in real time. Switching tabs can interrupt recording. If export fails, try 1280 or open the project in a desktop browser that supports encoding.

## Present offline

Visit the published site online first. Let it finish loading, then test reopening it offline on the same device and browser. Keep your `.kys` file on the device. The offline cache holds the app and sample pages. Clearing site data can also remove local drafts. To pick up an update, close all tabs for the app and reopen it online.

Full screen, installation and video export depend on the browser. For a live presentation, check the fonts and framing on the device you’ll use. See [browser and device compatibility](platforms.md).
