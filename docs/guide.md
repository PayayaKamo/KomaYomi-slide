# Your first manga presentation

[简体中文](guide.zh-CN.md) · [日本語](guide.ja.md)

KomaYomi Slide turns a page of manga into a sequence of camera shots. Start with a wide view, move in on a face and let a vertical translation appear as the camera travels.

## Try the sample

Open **The Summer Train** from the project menu with **Load sample**. The storyboard has six shots. Press **Play** below the canvas to watch the train, the passenger and the ticket in that order. Press **Esc** to return to the editor.

Select shot **02**. Its purple frame shows what the audience sees. Drag a corner inward to bring the passenger closer. Press **P** to preview from that shot, including the move into it.

> If you have your own draft open, choose **Save .kys** before loading the sample. The editor keeps one local draft per browser profile on this site.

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

Select the shot, choose **Text** and tap the speech bubble. Enter your translation. In **Vertical** mode, press Enter to start another column to the left. Try typing `あの夏、` on the first line and `海へ。` on the second.

Drag the layer to position it. Double-click or double-tap it to edit. Set a solid **Fill** to cover lettering inside a plain bubble, or use **Transparent background** to keep the artwork visible. The original image stays intact.

Set **Show on** to the current shot for a single line of dialogue. Choose **Entire page** for text that should stay on the artwork through several shots. Pick **Typewriter** and set a short **Delay** to start revealing words before the camera stops. See [timing a translation](playback.md#time-a-translation).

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
| `F` / `T` | Draw a camera frame / place text |
| `0` | Fit the page in the editor |
| `←` / `→` | Select the previous / next shot |
| `P` | Preview from the selected shot |
| `Ctrl D` | Duplicate the selected shot or text |
| `Delete` / `Backspace` | Remove the selection |
| `Ctrl Z` / `Ctrl Shift Z` | Undo / redo |
| `Ctrl S` / `Ctrl O` | Download a project / open a project |
| `Esc` | Cancel a drag or return to Select |
