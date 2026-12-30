# Exchanging projects with KomaYomi

[简体中文](reader.zh-CN.md) · [日本語](reader.ja.md) · [Slide format](format.md)

Keep the original reader project and a **`.kys` copy** for editing the presentation. A packaged **`.mnproj`** lets KomaYomi readers show the original artwork, panel sequence and translation notes.

## Choose the right path

| What you have | Where to begin |
| --- | --- |
| A complete Slide presentation | Open the `.kys` in the [web player](watch.md). |
| A reader file with Japanese and translated images | Open the `.mnproj` and keep **Linked editions**. |
| Japanese pages with typed translation notes in the reader | Choose Japanese under **Image language** and enable **Include translation notes as text layers**. |
| Separate folders of Japanese and translated images | [Pair translated pages](guide.md#match-translated-pages) from the editor’s project menu. |

## From the reader into Slide

For a package with two or more supported image languages, **Linked editions** is selected by default. Slide creates one reading for each available language in Japanese, Chinese, English order. Each uses the supplied images without adding notes. The editor and player match panels by volume, chapter, page and reading order.

1. In KomaYomi, export a **packaged** `.mnproj` including images. For a reference project, relink the missing files in the reader first. Slide cannot read paths on another device.
2. In the editor, open the menu beside the project title, choose **Open project** and select one package. To compare editions, keep **Linked editions**. Hidden chapters and excluded pages are skipped. For a missing image, Slide reuses an available version of the same page, preferring Japanese, then Chinese and English. Later pages stay aligned.
3. To import editable translation notes, select a single image language and enable notes instead. This imports only the pages available in that edition. Check note placement and save a `.kys` copy to keep your timeline.

Slide recognizes manifests v0–2, page documents v0–4 and library settings v0–1. It reads nested volume names and both bare settings and settings wrapped in `data`. Volumes and chapters use natural order. Explicit chapter page order comes first, followed by remaining page indices. The inventory already contains aligned page indices.

Each visible page contributes one shot per panel, or one full-page shot when no usable panels exist. Explicit panel numbers take precedence over the reading direction. Group members stay together. Whole-page and per-panel offsets for the selected language are combined. The initial 16:9 frame contains the complete panel, which can include neighboring artwork or blank margins. Adjust the frame or project ratio as needed.

## Which notes become captions?

- The option includes language categories such as `lang:zh`, plus category names, IDs or tags such as `translation`, `翻译`, `翻訳`, `译文` and `字幕`. To mark a custom note, add the tag `translation` in the reader.
- The language selection controls artwork. Translations from other languages can appear too. Page notes remain on the page. Panel notes are tied to the corresponding shot. Existing pins determine the initial text center. Japanese and Chinese text starts vertically.
- Unmarked commentary, screenshots, vector annotations, templates and history are omitted. Keep the source reader project for those items.

### Turn a reader note into a click-to-reveal translation

1. After a single-language import, select the target shot. In **Text layers**, choose the imported note and check its wording. For a page note, set **Show on** to the current shot.
2. Turn on **Mask original text**. Position the box over the original lettering and drag its corners to fit. Choose a solid **Fill** for a plain balloon.
3. Enable **Reveal on click** after setting the scope. Changing **Show on** resets the reveal setting. Increase **Hold** to allow time to read the translation during Auto playback.
4. Choose **Present**. Verify that the Japanese page is visible until your first click. Press **R** to compare, then save a `.kys` copy.

## From Slide into the reader

Choose **Export → KomaYomi Reader**. Select **Image language**, then **Export .mnproj**. Open that file in the reader and check the panel order and note anchors. Slide writes one volume and chapter containing numbered copies of the selected edition’s pages and any pages without an edition. Each camera frame becomes a numbered panel clipped to its page. A frame entirely outside the page is omitted and its text becomes a page note. Other captions become anchored page or panel notes.

When several readings share one physical page, all shots and notes attached to that image can appear together in the reader. For separate image editions, choose the image language for each export. Give the downloads distinct names such as `chapter-01-ja.mnproj` and `chapter-01-zh.mnproj`.

The reader groups shots by page. Camera movement, pauses, timing, easing, text effects and font styling stay in the `.kys` file. Converting the reader file back creates a fresh timeline. Never use the reader export as the only backup of an animation.

Before sharing, review every exported page and its notes. The package includes the entire page image, even outside the camera frames. See the [file size limits](format.md#limits-and-recovery).
