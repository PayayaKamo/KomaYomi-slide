# Your first manga presentation

[简体中文](guide.zh-CN.md) · [日本語](guide.ja.md)

KomaYomi Slide turns a page of manga into a sequence of camera shots. Start with a wide view, move in on a face and let a vertical translation appear as the camera travels.

## Pick a workflow

| Starting point | What to do |
| --- | --- |
| Someone sent me a `.kys` or `.mnproj` | [Watch or edit a shared project](watch.md). |
| I have manga pages | [Import the artwork](guide.md#import-your-pages) and plan the camera. |
| I want to discuss a Japanese line, then show my own translation | [Draw a translation box](guide.md#add-a-vertical-translation) and reveal it in place. |
| I have separate translated page images | [Pair the editions](guide.md#match-translated-pages). Each version keeps its printed lettering. |
| I only have Japanese artwork and want a full second reading | [Add a reading pass](guide.md#add-a-reading-pass) and type your translations. |
| My KomaYomi package has panels or translation notes | [Import a reader package](reader.md). |

## Try the sample

> Choose **Save .kys** before switching samples if you have a draft open. The editor keeps one local draft per browser profile on this site.

On first use the editor opens **gochiusa-14**, chapter 172. Use **Load sample** in the menu beside the project name to choose another chapter. To just watch, open [gochiusa-14](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=gochiusa-14), [oomuroke-08](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=oomuroke-08) or [yuruyuri-24](https://payayakamo.github.io/KomaYomi-slide/?view=player&demo=yuruyuri-24) in the player.

Choose **Reading order** before selecting the chapter. Use all three languages for this exercise.

1. In **gochiusa-14**, select the second shot of page 1. Follow the pointing hand and the lit buildings. The lettering in **JA** is part of the Japanese page.
2. Choose **ZH**, then **EN** in the editor. Each opens the matching panel on the supplied page for that edition. Printed dialogue is part of the image.
3. Press **P** to preview. Pause with **K** halfway through a move. Switch to **JA** in the player to compare the same moment. Press **Esc** to return to the editor.
4. Select the first Japanese shot and press **Preview from current shot** below the canvas. Each completed reading leads to the first panel of the next language. See [reading together](playback.md#read-a-chapter-together) to share a shorter bilingual version.

## Import your pages

1. Open the menu beside the project name and choose **New project**. Use **Rename** to give the project a name.
2. Choose **Import pages**. Select images or a ZIP or CBZ chapter. You can also drop files onto the editor or paste an image from the clipboard. The importer sorts names in natural order, so `2.jpg` comes before `10.jpg`.
3. Choose a ratio beside the storyboard. Try **16:9** for a landscape video or **9:16** for a phone. The ratio applies to every shot. Review the framing again if you change it later.

Each page starts with one full-page shot. Importing directly into the untouched sample starts your own project. Later imports append pages. To reuse panels from a reader project, see [KomaYomi exchange](reader.md).

For a first project, put two Japanese pages named `01.jpg` and `02.jpg` in the same folder. Select just those files and check the first two thumbnails. Keep any translated scans in separate folders. Importing the scans as ordinary pages would add them to the end of the story.

## Frame the camera

Select a page, then choose **Frame** and drag around a panel. The new shot goes directly after the selected one. Use **Select** to move the frame or drag a white corner to resize it. A smaller frame gives a closer view.

- **Fit entire page** keeps every edge visible. A different page shape can leave white space. **Fill frame** crops the edges to fill the screen.
- **X** and **Y** locate the upper-left corner in original image pixels. **W** and **H** change together to preserve the project ratio.
- Drag thumbnails to reorder shots, or use **Earlier** and **Later** in the properties panel. Playback follows the storyboard. The arrows trace the camera’s path. On a same-page move, adjust **Path curve** to bend the route. Click the percentage to reset it to a straight line. Check the edges in preview. A large curve can take the frame outside the page.
- For a slow push in, duplicate a shot, shrink the copy, choose **Move** and set **Transition** to 2 seconds. Set **Hold** to give the audience time to read. A duplicate includes the original shot’s text layers.

Zooming the editor changes your workspace view only. Use the wheel or pinch, then drag empty space to pan. To move across a frame without editing it, use **Pan**, hold **Space** while dragging or drag with the middle mouse button. Press **0** to fit the page again.

On a narrow screen, use **Show pages** to pick a page and **Properties** to adjust the selected frame or text. If a page has no shots, draw a frame or choose **Add shot** in its properties. A shot is required for **Present** and **Translate**.

### Build a four-shot scene

Start with the two full-page shots. Keep the first for orientation. Draw a frame around the upper-right panel, then draw another around the next speaker. The original second page moves down to fourth place. Select each thumbnail and set **Shot name** and **Motion** in the properties panel.

| Shot name | Frame | Transition | Hold |
| --- | --- | --- | --- |
| 01 Overview | Whole first page | Immediate | 1.5 s |
| 02 Question | First speaker and balloon | Move, 1.2 s, Ease in-out | 3 s |
| 03 Reply | Second speaker | Move, 0.8 s, Ease out | 3.5 s |
| 04 Page turn | Whole second page | Fade, 0.5 s | 2 s |

Select the first shot and press **P**. This example lasts 12.5 seconds. If the move reveals a punchline too early, adjust **Path curve** or use **Cut** to jump instantly. Name shots after the scene so you can find them with **G** in the player.

## Add a vertical translation

Try [Japanese → Chinese](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=en&demo=reveal-zh) or [Japanese → English](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=en&demo=reveal-en). Tap the center to reveal the translation, use **R** to compare, then tap again to advance. Both exercises use an existing translation note from chapter 199.

Select the shot, choose **Translate** (**B**) and drag a box around the printed dialogue. Release and type your translation. For example, cover `また明日` with `明天见！`. In **Vertical** mode, Enter starts a new column to the left. The **EN** reading defaults to **Horizontal** for lines like `See you tomorrow!`. Other readings start vertically. You can switch direction in the properties panel.

Choose **Done** or press **Ctrl+Enter** (**Command+Enter** on macOS) to return to the canvas. Press **B** again to draw the next box.

**Reveal on click** is on for a new translation box. Choose **Present** to show the original page. Click once to reveal all such translations for the current shot and again to advance. To compare without advancing, press **R** or use **Show translation** and **Show original** at the top of the player. On a phone, tap the top edge to bring the controls back.

### Fit text to a speech balloon

1. Zoom in. Draw just inside the balloon outline. A tap creates a starter box if there is little room to drag.
2. Drag the center to move it and a corner to resize it. **X** and **Y** locate the center. **W** and **H** set the box in original image pixels. Text shrinks to fit, so enlarge the box, break the line or shorten the wording if the result looks cramped.
3. Match **Fill** to a plain background and leave **Mask original text** on. A rectangular fill can hide artwork on a textured background. To keep that detail, put a separate subtitle below the drawing and use **Transparent background**.
4. Use the eye icon to compare the lettering in the editor. Double-click or double-tap to revise. Hiding translations here does not change playback.
5. Add another box for each balloon in this shot. For separate reveals, duplicate the shot before adding the text, then give each copy its own layers. Add any text you want to keep visible to both copies.

### Animate text during a move

To animate text during a move, use **Text** (**T**) and tap the page. Set **Show on** to one shot or **Entire page**. Choose **Typewriter** and a short **Delay** so the words start appearing before the camera stops. See [timing a translation](playback.md#time-a-translation).

## Match translated pages

Use this for separate Japanese, Chinese and English images, including a ZIP or CBZ for each edition. A language can be added once. If you have translated artwork, import it before creating a text-only pass for that language. With a multilingual `.mnproj`, use [Linked editions](reader.md#from-the-reader-into-slide) instead.

1. Import Japanese pages and finish their camera sequence. Save a `.kys` backup. In the project menu, choose **Import translated pages** and select Chinese or English.
2. Click **Choose images** and select one edition. **Filename & page number** first checks for unique matching names, ignoring extensions, case, leading zeros and common language tags. It then checks for unambiguous page numbers. An original without a match keeps **Use original**.
3. Check faces and panel borders in the thumbnails, especially around covers and inserts. For more than 12 pages, use the arrows or **Page range** to change groups. Open the list beside an original to assign a file marked **★**. Choosing a file already in use swaps the two rows. Every selected file needs a place. If there are more translated images than originals, remove the extras and select again.
4. If the names are unrelated but both editions follow the same order, choose **Natural order**. Check for gaps. Changing the matching rule or clicking **Reset** rebuilds the pairs and clears manual changes. Changing **Image language** keeps the pairs.
5. Choose **Add edition**. The new reading uses the same shot order and timing, with frames scaled to the new image dimensions. It does not copy text layers. You land on the matching shot in that edition.
6. Compare the first, middle and last panels using **JA** and **ZH** or **EN**. Different crops can shift the lettering. Adjust the affected frames in the new reading. Repeat for the remaining language, then save the multilingual `.kys`.

**Example with a missing page.** Load `01.jpg`, `02.jpg` and `03.jpg` as Japanese originals. Import `1-zh.webp` and `page003.png` as Chinese. The default rule pairs pages 1 and 3, leaving page 2 on the Japanese image. After adding the edition, use **Translate** on page 2 in **ZH**. Switch languages on page 3 to verify alignment. Deleting a linked page removes all editions of that page and their shots.

## Add a reading pass

If your [reader project](reader.md) includes several image editions, import them together. If you have only Japanese pages, finish the camera sequence first, then follow these steps to present your translation from the beginning.

1. Open the project menu beside the title. Choose **Add reading pass** and select Chinese or English. The current shots become the Japanese pass. The editor appends a copy of the camera sequence without copying shot captions. Both passes use the same images.
2. Select a shot in the new pass. Press **T** and click inside a speech bubble. Enter the translation yourself. Keep **Show on** set to that shot. **Entire page** would make the text visible in the Japanese pass too.
3. Leave **Mask original text** on and choose a solid **Fill** matching the bubble. Adjust **W** and **H** in source pixels to hide the lettering without covering the outline. Use **X** and **Y** to move the center. A transparent background leaves the original visible.
4. Choose **Typewriter** and set a short **Delay**. Preview from the previous shot with **P**. The bubble should be empty before its turn, fill during the move and remain readable afterward.

The command appears when there is a Japanese or untagged sequence and a translation language is still available. Each language can be added once. The copy takes a snapshot of your Japanese camera settings. Later changes to the Japanese shots do not update the other passes. Both **Text** (**T**) and **Translate** (**B**) start horizontally in the English reading and vertically in the Chinese reading.

After changing the order, use the language buttons to check the panel matches. Save the result as `.kys`.

## Preview and share

Select a shot and choose **Present** or **Shift+P** to show it immediately in Manual. The arrow beside **Present** opens **Presentation options**. Choose **Manual** or **Auto** on the **Current shot**, **Start of page** or **Start of project** row. Page starts stay in the current reading. For a complete timing check, use **Start of project → Auto** at 1×. [Playback and video export](playback.md) covers timing, controls and offline playback.

To share an editable presentation, choose **Export → Slide project**. Then choose **Export → Share player link**. Send both the downloaded `.kys` file and the link. The viewer opens the link, selects **Open project** and chooses the file on their device.

To send an excerpt, choose **Export → Export range**. Select a shot, page, full reading or range of shot numbers. Use **Preview** to check the selection before saving a separate `.kys` or video. Your draft stays intact.

Before sending, open the download in the web player. Check the first shot, a language switch, a click-to-reveal layer if present and the ending. Include the [recipient’s guide](watch.md) for first-time viewers.

The link opens the player only. Files are processed in the browser. A project contains the original pages, even outside the camera frames. To share only the finished sequence, use **Export → Video**.

## Protect your draft

Wait for **Saved locally** before leaving the editor. When you return to that local draft, the editor remembers your selected shot. A local draft stays in that browser and can disappear if you clear site data. Avoid editing in two tabs at once. Save a `.kys` copy before switching devices or replacing a draft. If **Save failed** appears, download a backup while the project is still open.

For file limits and recovery details, see [Project files](format.md#limits-and-recovery).

## Editor shortcuts

On macOS, use **Command** in place of **Ctrl**. **Ctrl+S** and **Ctrl+O** work even inside editor fields. Finish typing before using canvas shortcuts.

| Key | Action |
| --- | --- |
| `V` / `H` | Select / pan |
| `F` / `T` / `B` | Draw a camera frame / place text / draw a translation box |
| `0` | Fit the page in the editor |
| `←` / `→` | Select the previous / next shot |
| `P` / `Shift+P` | Automatic preview / manual presentation from the selected shot |
| `Ctrl D` | Duplicate the selected shot or text |
| `Delete` / `Backspace` | Remove the selection |
| `Ctrl Z` / `Ctrl Shift Z` | Undo / redo |
| `Ctrl+S` / `Ctrl+O` | Download the complete project / open a project |
| `Ctrl+Enter` | Finish editing text and return to the canvas |
| `Esc` | Cancel a drag or return to Select |
