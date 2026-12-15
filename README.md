# Snapdeck

Snapdeck is a browser-based photo editor and lightweight design workspace. Import local images, edit them in layers, save projects on this device, and export finished artwork.

[Watch the Snapdeck walkthrough](docs/snapdeck-demo.mp4)

## Run locally

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

Open the local address Vite prints. To check or preview a production build:

```sh
npm run lint
npm run build
npm run preview
```

## Edit and export

1. Import or drop a PNG, JPEG, or WebP onto the canvas.
2. Use **Adjust** for brightness, contrast, saturation, blur, and presets. **Before / After** compares the current artwork with the captured first-import baseline.
3. Use **Transform** to rotate or flip a layer, crop an image in source coordinates, crop the canvas, or resize the canvas with an aspect-ratio preset.
4. Use **Layers** to add text and shapes, change scale and styling, reorder layers, or change opacity and blend mode. Hidden layers stay in the project. Locked layers remain visible and resist edits.
5. Use **History** to jump to a previous edit or use Undo and Redo in the header.
6. Open **Projects**, enter a name, and select **Save locally**. Reopen the project from the same browser profile and origin. Saves include original image files, editable layers, and the comparison baseline. Undo history starts fresh after reopening.
7. Select **Export** to download PNG, JPEG, or WebP at your chosen dimensions. PNG preserves transparency. JPEG fills transparent areas with the selected background color. Quality applies to JPEG and WebP.

| Shortcut | Action |
| --- | --- |
| Ctrl or Cmd + O | Import an image |
| Ctrl or Cmd + S | Open Projects to save |
| Ctrl or Cmd + Z | Undo |
| Ctrl or Cmd + Shift + Z, or Ctrl or Cmd + Y | Redo |
| Delete | Remove the selected unlocked layer |
| + / − | Zoom |
| 0 | Fit canvas |

## Storage and architecture

Projects live in IndexedDB on the current browser and origin. Clearing site data can remove saved projects. A different browser, hostname, or port has separate storage.

React and Zustand manage the editor. The preview and export share a Canvas 2D renderer, and native IndexedDB stores project metadata and original images. The architecture document describes the original design and acceptance criteria. [Architecture](architecture.md)

## Browser tests

```sh
npx playwright install chromium
npm run test:e2e
```

Playwright launches Vite on a test port. Set `SNAPDECK_CHROME` to the executable path to use an installed Chrome, or `SNAPDECK_TEST_URL` to test an existing local server.
