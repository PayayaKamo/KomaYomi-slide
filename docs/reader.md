# Exchanging projects with KomaYomi

[简体中文](reader.zh-CN.md) · [日本語](reader.ja.md) · [Slide format](format.md)

Keep the original reader project and a **`.kys` copy** for editing the presentation. A packaged **`.mnproj`** lets KomaYomi readers show the original artwork, panel sequence and translation notes.

## From the reader into Slide

The sample chapters reuse each Japanese image across several readings. A normal reader import creates a single camera sequence for the selected image language. To keep language switching, bubble masks and timed reveals, save the Slide version as `.kys`. Exporting to the reader can produce several panels for the same area if the camera visits it several times.

1. In KomaYomi, export a **packaged** `.mnproj` including images. For a reference project, relink the missing files in the reader first. Slide cannot read paths on another device.
2. Open the file in Slide. Select one artwork language. Only pages available in that edition are imported. Hidden chapters and excluded pages are skipped.
3. Enable translation notes if you want editable text overlays. Review their placement before sharing. Save a `.kys` copy after adjusting the timeline.

Slide recognizes manifests v0–2, page documents v0–4 and library settings v0–1. It reads nested volume names and both bare settings and settings wrapped in `data`. Volumes and chapters use natural order. Explicit chapter page order comes first, followed by remaining page indices. The inventory already contains aligned page indices.

Each visible page contributes one shot per panel, or one full-page shot when no usable panels exist. Explicit panel numbers take precedence over the reading direction. Group members stay together. Whole-page and per-panel offsets for the selected language are combined. The initial 16:9 frame contains the complete panel, which can include neighboring artwork or blank margins. Adjust the frame or project ratio as needed.

## Which notes become captions?

- The option includes language categories such as `lang:zh`, plus category names, IDs or tags such as `translation`, `翻译`, `翻訳`, `译文` and `字幕`. To mark a custom note, add the tag `translation` in the reader.
- The language selection controls artwork. Translations from other languages can appear too. Page notes remain on the page. Panel notes are tied to the corresponding shot. Existing pins determine the initial text center. Japanese and Chinese text starts vertically.
- Unmarked commentary, screenshots, vector annotations, templates and history are omitted. Keep the source reader project for those items.

## From Slide into the reader

Choose an artwork language when exporting `.mnproj`. Slide writes one volume, one chapter and a numbered copy of every original page. A camera frame becomes a numbered panel clipped to that image. A frame completely outside the page is omitted. Its text becomes a page note. Other captions become anchored page or panel notes.

The reader groups shots by page. Camera movement, pauses, timing, easing, text effects and font styling stay in the `.kys` file. Converting the reader file back creates a fresh timeline. Never use the reader export as the only backup of an animation.

Before sharing, check that the package may include full original pages, areas outside the shots and all captions. See the [file size limits](format.md#limits-and-recovery).
