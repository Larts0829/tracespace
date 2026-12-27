# TraceSpace

An AR-assisted tracing tool. Upload a reference image, open the camera, and the
image is overlaid on the live feed so you can trace it onto physical paper with
a pencil or pen. The phone is the projector; the drawing happens on the paper.

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
npm run dev:https    # HTTPS with a self-signed cert, for testing on a phone
npm run build        # type-check and production build
npm run preview      # serve the production build
```

## Deploy to GitHub Pages

Before the first deployment, open the repository's **Settings → Pages** and
select **GitHub Actions** as the build and deployment source. Then rerun the
failed **Deploy to GitHub Pages** workflow in the Actions tab. Later pushes to
`main` build and deploy automatically. After deployment, open
`https://larts0829.github.io/tracespace/`. Camera access works over this HTTPS
URL.

Camera access requires HTTPS or `localhost`. For a phone on your Wi-Fi, use
`npm run dev:https`, open the printed network URL, and accept the self-signed
certificate warning.

## Features

- **Home**: continue the last picture, choose, photograph, drop or paste a new
  one, three practice drawings, rename, and delete with undo.
- **Prepare**: crop, quarter turns, mirror, flip, a drawing grid, and four
  styles: original, gray, lines (outline extraction with detail, thickness and
  colour) and tones (2 to 7 flat levels). Edits never touch the original file.
  The result can be saved as a PNG.
- **Trace on camera**: an opacity slider, with size, angle, lens
  switching and torch (where supported) under Adjust.
- **Trace on the lightbox**: a white screen with no camera. Lay thin paper on
  the display and trace what shows through.
- **Lock**: freezes placement and needs a deliberate hold to release.
- **Peek and blink**: hide the picture for a moment, or on a one-second rhythm,
  to check your own lines.
- **Undo and redo** for all adjustments, and the screen stays awake while tracing.
- **Gestures**: drag, pinch and twist around your fingers, wheel zoom at the cursor.
- **Projects** are stored in IndexedDB on the device, autosaved, and have their
  own URL, so reload and the back gesture work. No account or backend.

## Keyboard shortcuts (tracing workspace)

| Key | Action |
| --- | --- |
| Arrow keys | Nudge 2 px (hold Shift for 12 px) |
| `+` / `-` | Resize |
| `[` / `]` | Turn 5° |
| `Space` | Hold to peek |
| `L` | Lock / unlock |
| `M` / `V` | Mirror / flip |
| `G` | Gray on or off |
| `C` | Camera or lightbox |
| `H` | Hide controls |
| `F` | Full screen |
| `R` | Reset placement |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / redo |
| `Esc` | Close panel, show controls, or leave |

## Limitations

- **iOS Safari** does not allow the Fullscreen API on arbitrary elements. The
  fullscreen button is hidden where the browser reports it unavailable. Focus
  mode still gives an immersive view.
- **HEIC** photos from iPhones are not decodable in most desktop browsers.
  Convert them to JPG first, or export from Photos as JPEG.
- **Line extraction** works from contrast. Busy or blurry photos give messy
  lines; crop to the subject and lower the detail.
- **Camera zoom and exposure** are controlled by the OS camera driver, which
  the browser does not expose consistently. The app's zoom scales the overlay
  only.
- **Projects** live in the browser's storage for this origin. The app asks the
  browser to keep them, but clearing site data deletes them.

## Project structure

```
src/
  App.tsx                 routes, importing, library state, messages
  types.ts                placement, look and project types
  lib/
    db.ts                 IndexedDB wrapper, upgrades older projects
    look.worker.ts        gray, line and tone processing
    drawings.ts           built-in line drawings
    image.ts, math.ts     upload validation, gesture geometry
  hooks/
    useArtwork.ts         original file to prepared canvas
    useProject.ts         placement and look, undo, autosave, thumbnails
    useCamera.ts          camera lifecycle, lens switching, torch
    useRoute.ts, useWakeLock.ts
  components/
    HomeScreen, EditScreen, TraceScreen
    Overlay.tsx           drag, pinch, twist and wheel placement
    Picture, CropBox, LookControls, Slider, ProjectItem, HelpDialog
    HeroArt, SetupArt, Logo, IconButton
  styles/index.css
```

## Testing checklist

Run through this on a phone over HTTPS:

1. Add a photo → it opens on the prepare screen. Try Lines and crop it.
2. Start tracing → the rear camera starts with the picture on top.
3. Drag with one finger, pinch and twist with two.
4. Lock → touches do nothing, a tap on the unlock button does nothing, a hold unlocks.
5. Hold Peek → the picture hides and comes back.
6. Leave with the back gesture → the camera light goes off.
7. Reopen it from Home → placement and style are restored.
8. Deny camera permission → the lightbox is offered and works.
