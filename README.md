# Astra — Interaction Atlas

[**Play the gallery**](https://gelbius-foundry.github.io/astra-interaction-atlas/) · Eight browser instruments created with GPT-6.3 Astra for Gelbius Foundry.

[![The atlas showing Phase Loom and all eight interactive studies](assets/atlas.jpg)](https://gelbius-foundry.github.io/astra-interaction-atlas/)

What can a gesture leave behind? In this response to [MiaAI Lab’s Fable 5.1 collection](https://github.com/MiaAI-Lab/Fable-5.1-100-HTML-Files), the first five pieces remember a path, an exposure, a tide, a displacement or a rhythm. The next three ask what happens when the gesture changes how you navigate, how far you travel, or who shares the controls. Try the artwork in the gallery, then **Enter study** to keep working with it or save a PNG.

## New studies

### 06 · [Elsewhere](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/elsewhere) — [source](studies/elsewhere.js)

[![Two portals in a landscape of mountains and a ringed planet](assets/elsewhere.jpg)](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/elsewhere)

Tap the sun or moon, spread two fingers, or drag upward to travel through a portal. Pull back before letting go to peek without committing. Pinch inward or drag down to reverse the journey. With the canvas focused, use the wheel, or select with **← / →**, enter with **Space**, and return with **↓**.

Each choice in the full study becomes a browser history entry. Copy the address to share the last 64 choices, including loops. [Try a shortcut to the citadel](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/elsewhere/0mm), then step back twice.

### 07 · [Fold City](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/fold-city) — [source](studies/fold-city.js)

[![A seven-stop rail line across a paper city map](assets/fold-city.jpg)](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/fold-city)

Drag from Union to Hill, tap the two stations, or select them below the map. A real-time crease projects the city onto two paper panels. The train skips three four-minute segments in exchange for one minute crossing the fold. **Unfold** to try a different route. With the artwork focused, **← / →** change the second stop, **Space** folds, and **↓** unfolds.

### 08 · [Koi Duet](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/koi-duet) — [source](studies/koi-duet.js)

[![Amber and Jade koi circling a shared pond](assets/koi-duet.jpg)](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/koi-duet)

Draw with one finger for mirrored paths, or two for independent ones. On a desktop, choose **Pair window** and put the windows side by side. One steers Amber, the other Jade. Drag in both, then choose **Play duet**: each fish follows its own path but reaches the end on the same beat.

Pairing uses `BroadcastChannel` in the same browser on the same device. It requires a secure context (HTTPS or localhost) and permission to open a window. No strokes go to a server. **Clear trails** clears both views, and **Unpair** returns them to solo control. Paused windows do not auto-play a remote duet.

## Original studies

### 01 · [Phase Loom](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/phase-loom) — [source](studies/phase-loom.js)

Draw a slow figure eight. Horizontal position tunes a chord; vertical position opens a filter. Loop the gesture, then change the voice. The WebGL displacement and Web Audio oscillators read the same timestamped path. A 2D fallback moves the light sculpture on devices without WebGL.

### 02 · [Afterimage](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/afterimage) — [source](studies/afterimage.js)

Scrub through Muybridge’s gallop. Drag up to expose more of the preceding frames. Release to hold a print, switch ink, or press Play to set the film moving again.

### 03 · [Tidal Memory](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/tidal-memory) — [source](studies/tidal-memory.js)

Sign the water, move the sun by dragging the sky sideways, then leave a second mark. Scrub between tides to dissolve one drawing into the next. Recall cycles through the water levels where you drew.

### 04 · [Glyph Press](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/glyph-press) — [source](studies/glyph-press.js)

Drag ink like rubber, then change the word. The same pulls apply to the new letterforms. A backward pixel map combines the last eight displacement fields without cutting holes in the print.

### 05 · [Night Bloom](https://gelbius-foundry.github.io/astra-interaction-atlas/#study/night-bloom) — [source](studies/night-bloom.js)

Start fresh and tap a rhythm, alternating short and long pauses. Each interval sets a petal’s length and rotation around the golden angle. Change species to reinterpret the same beats.

## Running and publishing

No build, server-side code, analytics, or third-party runtime requests. Serve the directory over HTTP for ES modules:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [localhost:8080](http://127.0.0.1:8080/). On GitHub Pages, use **Deploy from a branch** and **/(root)** on the branch containing `index.html`. All asset paths are relative.

In the gallery, use **← / →** to browse or **Enter** to open the selected piece. In a study, focus the artwork and use the arrows to draw or **Space** to play. **Escape** returns to the gallery. Reduced-motion mode starts paused; sound always requires a gesture.

With the server running, use Node 22+ to regenerate the gallery previews and test desktop and mobile controls:

```sh
npm ci
npx playwright install chromium
npm run thumbs
npm test
```

Set `ATLAS_URL` to the deployed site (including its trailing slash) to run the same checks there.

## Materials

- The procedural light plate and the processed motion strip are checked in. To regenerate them, install NumPy, SciPy and Pillow, then run `python3 tools/plates.py` from the project root. Only the motion strip needs network access.
- Afterimage uses [Eadweard Muybridge’s public-domain racehorse sequence](https://commons.wikimedia.org/wiki/File:Muybridge_race_horse_animated.gif), converted into an alpha mask and recolored in the browser.
- Manrope, IBM Plex Mono and Anton are locally hosted Latin subsets from Fontsource. Their SIL Open Font License files are in [`assets/`](assets/).
