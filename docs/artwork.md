# Sample chapters and artwork

[简体中文](artwork.zh-CN.md) · [日本語](artwork.ja.md) · [Play a chapter](../README.md#play-a-chapter)

The three samples use 86 page images from the KomaYomi reader archive `demo-project.mnproj`. It contains 30 Japanese, 28 Chinese and 28 English images. For the 28 pages available in all three languages, the dialogue is part of each edition’s artwork. These pages have no text overlays.

| Sample | Work | Creator | Chapter | Pages | Shots per reading |
| --- | --- | --- | --- | --- | --- |
| `gochiusa-14` | ご注文はうさぎですか？ | Koi | 172 | 8 | 61 |
| `oomuroke-08` | 大室家 | なもり (Namori) | 106 | 8 | 37 |
| `yuruyuri-24` | ゆるゆり | なもり (Namori) | 199 | 14 | 56 |

The manga and translations belong to their respective creators and rights holders. This repository grants no permission to reuse or redistribute them. Publish projects, recordings and forks only with material you have permission to share.

## What to check during playback

- **Japanese** shows the original lettering. The camera follows the chapter in reading order. In `yuruyuri-24`, page 2 follows the three rows separately and page 6 keeps the bottom row together.
- **Chinese and English** follow the same panels. Switch languages mid-shot to compare lettering and layout. `oomuroke-08` uses Traditional Chinese. The other two Chinese editions use Simplified Chinese.
- **Missing editions** affect pages 13 and 14 of `yuruyuri-24`. Both use the Japanese image in all three readings. Page 13 retains one Chinese and one English note from the source, each on its own reading. Page 14 shows the original logo.

For group reading, choose the languages under **Reading order** before opening a chapter. See [playback controls](playback.md#read-a-chapter-together).

## Rebuild the samples

Normal builds use the WebP files in [public/demo](../public/demo) and data in [src/samples](../src/samples). To regenerate all three editions and camera positions, place the matching reader archive in a sibling `KomaYomi` directory and run these commands from the Slide repository.

```sh
npm ci
node scripts/prepare-samples.mjs ../KomaYomi/resources/demo-project.mnproj
npm run sample
```

The preparation script rewrites 86 WebP files and `src/samples/panels.json`. The timing for each panel is stored separately in `src/samples/holds.json`.

- Each page records the Japanese image and an ordered list of `frames`. Each frame is `[x, y, width, height]` measured from the upper left on a grid 720 units wide. Multiply each value by the image width divided by 720 to obtain source pixels.
- `editions.zh` and `editions.en` contain the available translated images, their dimensions and their own frame coordinates. These accommodate changes in margins and scale while preserving the frame order.
- [The sample builder](../src/samples/index.ts) expands each frame to the project aspect ratio with 4% extra room. After changing a frame, check speech bubbles at the edges and switch editions during the move.

`npm run sample` builds the site, captures `docs/images/editor.webp` and saves three editable `.kys` projects under `examples/`. It uses the installed Chrome browser. See the [development instructions](../README.md#develop-locally) for prerequisites.
