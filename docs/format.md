# KomaYomi Slide project format, version 1

[简体中文](format.zh-CN.md) · [日本語](format.ja.md)

Use a **`.kys` file** for sharing a presentation or resuming editing on another device. The file contains every original page, shot and text layer. Recipients can extract the originals, including parts of a page outside the camera frames. Check the material before sharing.

For the separate KomaYomi reader format, see [English](reader.md) · [简体中文](reader.zh-CN.md) · [日本語](reader.ja.md).

## Inside the file

The container is a standard unencrypted ZIP32 archive. The writer stores image bytes unchanged. The importer also accepts DEFLATE compression and checks entry sizes and ZIP CRCs. Use UTF-8 for filenames and JSON.

```text
project.json
images/0001.webp
images/0002.jpg
…
```

The manifest is the project object described by [types.ts](../src/core/types.ts). Each page has one unique relative path under `images/` in its `src` field. The path resolves within the archive. No requests to remote image URLs are made. The original display name lives in `name`. Runtime object URLs are generated afresh on every import.

### Minimal example

For this example, include a 1600 × 900 PNG at `images/0001.png`. A full-page view leads into a close-up. The Japanese text begins appearing during that move.

```json
{
  "version": 1,
  "name": "夏の風",
  "ratio": "16:9",
  "pages": [
    { "id": "p1", "name": "第1話.png", "src": "images/0001.png", "width": 1600, "height": 900 }
  ],
  "shots": [
    { "id": "a", "pageId": "p1", "name": "Wide", "x": 0, "y": 0, "width": 1600, "move": 0, "hold": 2, "transition": "cut", "easing": "linear" },
    { "id": "b", "pageId": "p1", "name": "Close-up", "x": 800, "y": 150, "width": 640, "move": 1, "hold": 2.5, "transition": "move", "easing": "smooth" }
  ],
  "captions": [
    { "id": "t1", "pageId": "p1", "shotId": "b", "fixed": true, "text": "夏の風。", "x": 1300, "y": 330, "vertical": true, "size": 40, "font": "serif", "bold": false, "color": "#171717", "background": "#ffffff", "effect": "type", "delay": 0.2, "duration": 0.7 }
  ]
}
```

### Coordinates and timing

| Field | Meaning |
| --- | --- |
| `ratio` | Global frame aspect ratio. Values are `16:9`, `9:16`, `4:3`, `3:4`, `1:1`. |
| `shots[]` | Array order defines playback order, independent of page order. IDs are unique within each collection. |
| Shot `x`, `y`, `width` | Top-left corner and width in original image pixels. Height equals width divided by the aspect ratio. Frames may extend beyond the page. |
| `move`, `hold` | Seconds to enter the shot and remain there. The first shot and cuts have zero travel time. |
| `curve` | Optional number from −100 to 100. For a move on one page, this offsets the quadratic control point from the midpoint perpendicular to the direction of travel, in percent of travel distance. Zero gives a straight line. |
| `transition`, `easing` | Choose `move`, `fade` or `cut` and `smooth`, `linear`, `in` or `out`. |
| Caption `x`, `y`, `size` | Center and font size in original image pixels. A line break starts a new column for vertical text. |
| Page `group`, `edition` | Optional. Use a shared `group` string for images of the same logical page. Each image has its own page ID. The edition is `ja`, `zh` or `en`. |
| Shot `reading`, `panelId` | Optional. The reading is `ja`, `zh` or `en`. Give corresponding shots the same `panelId` across languages. Both `group` and `panelId` are nonblank strings of up to 128 characters. Older projects match shots by ordinal within the same page and reading. |
| Caption `reveal` | Optional boolean, default `false`. Only shot layers can use `true`. Manual playback waits for a click to show the translation and its background. Auto and video count the delay after the move. |
| Caption `box` | Optional rectangle such as `{"width":120,"height":240}` centered at `x`, `y`. Both dimensions are in source pixels from 0.01 to 65536. Text scales down to fit. |
| `fixed` | Optional boolean. By default, text follows the artwork. For a shot layer, `true` uses the final frame to project the text throughout the move, keeping its screen position and size stable. Ignored when `shotId` is `null`. |
| `shotId` | A shot on the same page, or `null` for a layer covering the page's consecutive shots. |
| `effect`, `delay`, `duration` | Choose `none`, `fade`, `rise` or `type`. Times are in seconds. Ordinary shot layers start their clock at transition start. Page layers start on page entry. |
| `font`, `color`, `background` | Use `serif` or `sans` and six-digit hexadecimal colors. Background also accepts `transparent`. Fonts come from the viewing device. |

A boxed, unpinned shot caption with `reveal` off and a `reading` tag uses a persistent mask. Within that page and reading, its background appears before the assigned shot, its animation runs during that shot and the finished text stays visible afterward. A page layer with `shotId: null` appears on all readings that use that exact `pageId`. A shared `group` alone does not copy the layer to another image.

## Limits and recovery

- Up to 500 pages, 5000 shots, 10000 captions, 8 MiB of JSON and 500 MiB of original images. Each image is limited to 50 MiB, 32768 pixels on either side and 64 million pixels. Available device memory can impose a lower practical limit.
- Use JPEG, PNG, WebP, GIF, BMP or AVIF where supported by the browser. Individual images and ZIP or CBZ chapters import in natural filename order. Hidden entries and macOS metadata inside comic archives are skipped.
- ZIP input is limited to 512 MiB on disk and after extraction, with at most 4096 entries. Encrypted, multipart and ZIP64 archives are unsupported. An unrecognized or future project version fails before replacing the current project.
- One browser draft is stored in IndexedDB under `komayomi-slide`. Changes to shots and captions reuse stored image bytes. Browsers that reject Blob records can store the bytes as ArrayBuffers instead. A single transaction checks the draft revision, updates the manifest and adds or removes images.
- Tabs on the same origin share the draft. If another tab has saved changes since you opened the project, automatic saving stops in the older tab. Export that tab’s work as `.kys`, then refresh it to load the latest draft. Choosing **Edit** in the web player asks for confirmation before replacing the editor draft.
- Browser storage can be cleared or unavailable. Export a `.kys` backup before clearing site data, switching devices or starting a different project. Downloaded files are independent of browser drafts.
