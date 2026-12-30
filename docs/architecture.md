# Architecture and design decisions

KomaYomi Slide is a static React and TypeScript application. The editor, player and guide are served from one origin. Runtime project data stays in the browser. Deployment needs an HTTPS static host with support for relative paths.

## Camera and timeline

The editor takes two cues from presentation software. [Freeform scenes](https://support.apple.com/en-mide/guide/iphone/iphbe64aa259/ios) capture a view and let authors reorder it. [Focusky paths](https://focusky.com/help-document/desktop/edit-path) separate travel from time spent on a view. A shot in Slide records a page, a rectangular crop, its incoming transition and its hold. Reordering the shot moves its text with it.

[Sozi](https://sozi.baierouge.fr/pages/tutorial-first.html) frames regions in an SVG document. [impress.js](https://github.com/impress/impress.js) moves between HTML steps with CSS transforms. These are useful models for navigation. The core requirement here is sampling exactly the same manga crop and glyph positions at an arbitrary timestamp during playback, scrubbing and video encoding. The application therefore draws each frame directly with Canvas 2D.

- `src/core/types.ts` and `model.ts` define the project. Page pixels are the common coordinates for all editable elements. A project-wide aspect ratio determines the shot height.
- `src/components/Stage.tsx` converts pointer motion to source coordinates. A drag updates a temporary preview and commits once on release. The stage draws only visible text into its viewport canvas.
- `src/core/render.ts` calculates the active shot and its clock. A quadratic curve joins the camera centers. Zoom uses a geometric progression. Easing remaps the time parameter for both. A page change composites complete scenes, including captions.
- `src/core/captions.ts` measures complete lines before animating. Typewriter reveals do not move previous glyphs. Vertical writing includes rotated marks, small kana and compact two-digit cells. System fonts can differ across devices.
- `src/components/playback.ts` constructs a separate manual playback plan. It can extend the pause until a caption completes without changing the authored video. `Player.tsx` holds the exact final frame at a manual boundary.

## Multilingual readings

The [sample builder](../src/samples/index.ts) produces an ordinary version 1 project. Separate images of a page share a `group` and carry an `edition` tag. Each shot has a `reading` and a `panelId` shared by the matching shots across languages. `src/core/readings.ts` falls back to page and ordinal for older projects. Switching maps progress within the transition or hold to the corresponding phase of the destination shot and preserves the playback state. Sequential playback follows array order.

A boxed, unpinned caption can mask a bubble across a reading. The renderer uses the owning shot’s index to draw the background before that shot, animate during it and retain the text afterward. A shot layer with `reveal: true` uses a separate rule. In Manual, the playhead controls the visibility of the background and translation together. Auto and video use the shot clock minus the incoming transition duration. Page layers follow a single page ID. See [sample preparation](artwork.md#rebuild-the-samples) for source coordinates and credits.

## Video

The preferred encoder uses WebCodecs and the [Mediabunny canvas source](https://github.com/Vanilagy/mediabunny/blob/main/docs/guide/writing-media-files.md). The encoder chunk loads on demand. `src/core/encode.ts` submits the frames at explicit 30 fps timestamps. The real-time fallback in `video.ts` uses canvas capture and MediaRecorder. Both paths honor cancellation. Browser codec availability determines the container and whether recording is possible.

During export the browser holds the output in memory. For a large chapter, start with a shorter sequence and the 1280-pixel option. The archive limits are validation ceilings, not a guarantee of device capacity. The player loads the pages referenced by the storyboard and leaves decoded image eviction to the browser.

## Documents, storage and trust boundaries

- The [Slide archive](format.md) stores source bytes and declarative JSON. `archive.ts` checks entry names, sizes and checksums before use. `manifest.ts` reconstructs the typed data with validated identifiers, references, values and enumerations. Imported page sources must resolve to archive members.
- [Reader exchange](reader.md) maps normalized panel rectangles into image coordinates. Linked imports align editions by volume, chapter and page and reuse an available image for missing editions. A single-language import can include translation notes. Export writes one edition. Preserve the multi-edition reader source and the animated `.kys` separately.
- `workspace.ts` retains up to 60 undo steps and keeps image handles alive while a history entry or save refers to them. `draft.ts` checks the draft revision and writes changes atomically. A stale tab may download its changes.
- `scripts/offline.mjs` hashes the build and generates a service worker with a scoped asset list. The worker installs a complete cache before activation. It does not cache user documents. The guide compiles only bundled Markdown. Imported caption text is never interpreted as markup.

## Validation

Run `npm test`, `npm run build` and `npm run e2e`. The browser tests include touch editing and viewport rotation, Japanese text, a stale-tab write conflict, the two archive formats, a corrupt import, player controls, decoded video pixels, offline reopening and an update with another tab open. `npm run sample` exercises the production download UI for each of the three multilingual chapters.

Browser emulation is useful for layout and API differences. A release check on a target phone should also cover selecting a document from its file manager, saving a download, screen rotation, backgrounding during playback and the installed app’s offline launch.
