# Your first manga presentation

[简体中文](guide.zh-CN.md) · [日本語](guide.ja.md)

KomaYomi Slide turns a page of manga into a sequence of camera shots. Start with a wide view, move in on a face and let a vertical translation appear as the camera travels.

## Try the sample

> Choose **Save .kys** before switching samples if you have a draft open. The editor keeps one local draft per browser profile on this site.

On first use the editor opens **gochiusa-14**, chapter 172. Use **Load sample** in the menu beside the project name to choose another chapter. To just watch, open [gochiusa-14](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14), [oomuroke-08](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08) or [yuruyuri-24](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24) in the player.

Choose **Reading order** before selecting the chapter. Use all three languages for this exercise.

1. In **gochiusa-14**, select the second shot of page 1. Follow the pointing hand and the lit buildings. The lettering in **JA** is part of the Japanese page.
2. Choose **ZH**, then **EN** in the editor. Each opens the matching panel on the supplied page for that edition. Printed dialogue is part of the image.
3. Press **P** to preview. Pause with **K** halfway through a move. Switch to **JA** in the player to compare the same moment. Press **Esc** to return to the editor.
4. Select the first Japanese shot and press **Play** below the canvas. Each completed reading leads to the first panel of the next language. See [reading together](playback.md#read-a-chapter-together) to share a shorter bilingual version.

## Import your pages

1. Open the menu beside the project name and choose **New project**. Use **Rename** to give the project a name.
2. Choose **Import pages**. Select images or a ZIP or CBZ chapter. You can also drop files onto the editor or paste an image from the clipboard. The importer sorts names in natural order, so `2.jpg` comes before `10.jpg`.
3. Choose a ratio beside the storyboard. Try **16:9** for a landscape video or **9:16** for a phone. The ratio applies to every shot. Review the framing again if you change it later.

Each page starts with one full-page shot. Importing directly into the untouched sample starts your own project. Later imports append pages. To reuse panels from a reader project, see [KomaYomi exchange](reader.md).

## Frame the camera

Select a page, then choose **Frame** and drag around a panel. The new shot goes directly after the selected one. Use **Select** to move the frame or drag a white corner to resize it. A smaller frame gives a closer view.

- **Fit entire page** keeps every edge visible. A different page shape can leave white space. **Fill frame** crops the edges to fill the screen.
- **X** and **Y** locate the upper-left corner in original image pixels. **W** and **H** change together to preserve the project ratio.
- Drag thumbnails to reorder shots, or use **Earlier** and **Later** in the properties panel. Playback follows the storyboard. The arrows trace the camera’s path. On a same-page move, adjust **Path curve** to bend the route. Click the percentage to reset it to a straight line. Check the edges in preview. A large curve can take the frame outside the page.
- For a slow push in, duplicate a shot, shrink the copy and set **Move** to 2 seconds. Set **Hold** to give the audience time to read. A duplicate includes the original shot’s text layers.

Zooming the editor changes your workspace view only. Use the wheel or pinch, then drag empty space to pan. To move across a frame without editing it, use **Pan**, hold **Space** while dragging or drag with the middle mouse button. Press **0** to fit the page again.

On a narrow screen, use **Show pages** to pick a page and **Properties** to adjust the selected frame or text.

## Add a vertical translation

Select the shot, choose **Translate** (**B**) and drag a box around the printed dialogue. Release and type your translation. In **Vertical** mode, press Enter to start a new column to the left. Try `あの夏、` on the first line and `海へ。` on the second.

**Reveal on click** is on for a new translation box. Choose **Present** to show the original page. Click once to reveal all such translations for the current shot and again to advance. Press **R** to hide or show them without advancing.

Drag the layer to position it. Double-click or double-tap it to edit. Set a solid **Fill** to cover lettering inside a plain bubble, or use **Transparent background** to keep the artwork visible. The original image stays intact.

To animate text during a move, use **Text** (**T**) and tap the page. Set **Show on** to one shot or **Entire page**. Choose **Typewriter** and a short **Delay** so the words start appearing before the camera stops. See [timing a translation](playback.md#time-a-translation).

## Add a reading pass

If your [reader project](reader.md) includes several image editions, import them together. If you have only Japanese pages, finish the camera sequence first, then follow these steps to present your translation from the beginning.

1. Open the project menu beside the title. Choose **Add reading pass** and select Chinese or English. The current shots become the Japanese pass. The editor appends a copy of the camera sequence without copying shot captions. Both passes use the same images.
2. Select a shot in the new pass. Press **T** and click inside a speech bubble. Enter the translation yourself. Keep **Show on** set to that shot. **Entire page** would make the text visible in the Japanese pass too.
3. Leave **Mask original text** on and choose a solid **Fill** matching the bubble. Adjust **W** and **H** in source pixels to hide the lettering without covering the outline. Use **X** and **Y** to move the center. A transparent background leaves the original visible.
4. Choose **Typewriter** and set a short **Delay**. Preview from the previous shot with **P**. The bubble should be empty before its turn, fill during the move and remain readable afterward.

The command appears when there is a Japanese or untagged sequence and a translation language is still available. Each language can be added once. New Chinese captions start vertically and English captions horizontally.

The new camera frames can be edited independently. If you change their order, check the panel match using the language buttons. Save the result as `.kys`.

## Preview and share

Use **Present** for a reading at your own pace. Tap the picture to advance. For video timing, use the storyboard’s **Play** button at 1× and check that every line finishes. [Playback and video export](playback.md) covers timing, controls and offline playback.

To share an editable presentation, choose **Export → Slide project**. Then choose **Export → Share player link**. Send both the downloaded `.kys` file and the link. The viewer opens the link, selects **Open project** and chooses the file on their device.

The link opens the player only. Files are processed in the browser. A project contains the original pages, even outside the camera frames. To share only the finished sequence, use **Export → Video**.

## Protect your draft

Wait for **Saved locally** before leaving the editor. A local draft stays in that browser and can disappear if you clear site data. Avoid editing in two tabs at once. Save a `.kys` copy before switching devices or replacing a draft. If **Save failed** appears, download a backup while the project is still open.

For file limits and recovery details, see [Project files](format.md#limits-and-recovery).

## Editor shortcuts

On macOS, use **Command** in place of **Ctrl**. Finish editing a field before using canvas shortcuts.

| Key | Action |
| --- | --- |
| `V` / `H` | Select / pan |
| `F` / `T` / `B` | Draw a camera frame / place text / draw a translation box |
| `0` | Fit the page in the editor |
| `←` / `→` | Select the previous / next shot |
| `P` | Preview from the selected shot |
| `Ctrl D` | Duplicate the selected shot or text |
| `Delete` / `Backspace` | Remove the selection |
| `Ctrl Z` / `Ctrl Shift Z` | Undo / redo |
| `Ctrl S` / `Ctrl O` | Download a project / open a project |
| `Esc` | Cancel a drag or return to Select |
