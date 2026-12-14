# Snapdeck

Snapdeck is a browser-based photo and design editor. Its current milestone includes a responsive canvas workspace, local image import, non-destructive edits, undo and redo, before-and-after comparison, and PNG export.

## Local development

```sh
npm ci
npm run dev
```

Open the address printed by Vite. Import a PNG, JPEG, or WebP using **Browse files** or drop it onto the canvas. Use **Adjust** for image filters and **Transform** for crop, rotation, flips, and canvas dimensions. Use **Compare** to inspect the first import alongside the current artwork.

Edits and imported images are kept in memory for the current session. Use **Export PNG** to download the artwork before refreshing the page.

Run `npm run lint` to check the source and `npm run build` to type-check and build the app. See [architecture.md](architecture.md) for the full implementation plan.
