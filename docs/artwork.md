# Sample chapters and artwork

[简体中文](artwork.zh-CN.md) · [日本語](artwork.ja.md) · [Play a chapter](../README.md#play-a-chapter)

The three samples use Japanese pages and panel data from the KomaYomi reader archive `demo-project.mnproj`. The source editions share one set of camera positions with the Chinese and English readings. Each translated line is a separate editable caption.

| Sample | Work | Creator | Chapter | Pages | Shots per reading |
| --- | --- | --- | --- | --- | --- |
| `gochiusa-14` | ご注文はうさぎですか？ | Koi | 172 | 8 | 61 |
| `oomuroke-08` | 大室家 | なもり (Namori) | 106 | 8 | 37 |
| `yuruyuri-24` | ゆるゆり | なもり (Namori) | 199 | 14 | 56 |

The manga belongs to its respective creators and rights holders. The translations are unofficial examples prepared for this demonstration. No permission to reuse or redistribute the artwork is granted here. Use material you have permission to share when publishing a project, a recording or a fork.

## What to check during playback

- **Japanese** shows the original lettering. The camera follows the chapter in reading order. In `yuruyuri-24`, page 2 follows the three rows separately and page 6 keeps the bottom row together.
- **Chinese and English** return to the first panel. The renderer covers marked lettering with solid rectangles. Text appears as each camera move begins, then stays on the page. Chinese dialogue usually runs vertically and English runs horizontally.
- **Solid backgrounds** work best in plain bubbles. They can hide a small part of a background or leave an edge of the old lettering visible. Some stylized effects, credits and logos remain in the artwork. Check small text on the target device. Shorten a line or adjust the mask if needed.

For group reading, choose the languages under **Reading order** before opening a chapter. See [playback controls](playback.md#read-a-chapter-together).

## Rebuild the samples

A normal build uses the existing WebP files in [public/demo](../public/demo) and prepared data in [src/samples](../src/samples). To regenerate the Japanese pages and camera positions, supply the matching reader archive locally. The following commands assume sibling `KomaYomi` and `KomaYomi-slide` directories. Run them from the Slide repository.

```sh
npm ci
node scripts/prepare-samples.mjs ../KomaYomi/resources/demo-project.mnproj
npm run sample
```

The preparation script rewrites 30 WebP files and `src/samples/panels.json`. Each volume’s separate JSON file holds one array per page and one entry per translation in reading order. Rebuilding the pages preserves these entries. Each entry has the form `[x, y, width, height, zh, en, paper?, ink?, margin?]`.

- Coordinates start at the upper-left corner on a grid 720 units wide. Multiply by the image width divided by 720 to get source pixels. The project stores the resulting rectangle **center** in the caption’s `x` and `y`.
- `paper` and `ink` accept hexadecimal colors. A margin note with `margin` set to `true` does not expand the camera frame.
- [The sample builder](../src/samples/index.ts) assigns entries to panels by overlap and distance. After changing the source or a panel boundary, verify the target shot and the text in both languages.

`npm run sample` builds the site, captures `docs/images/editor.webp` and saves three editable `.kys` projects under `examples/`. It uses the installed Chrome browser. See the [development instructions](../README.md#develop-locally) for prerequisites.
