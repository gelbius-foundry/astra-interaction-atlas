# Astra — Interaction Atlas

[**Play the gallery**](https://gelbius-foundry.github.io/astra-interaction-atlas/) · Five browser instruments created with GPT-6.3 Astra for Gelbius Foundry.

[![The atlas showing Phase Loom and the five interactive studies](assets/atlas.jpg)](https://gelbius-foundry.github.io/astra-interaction-atlas/)

What can a gesture leave behind? In this response to [MiaAI Lab’s Fable 5.1 collection](https://github.com/MiaAI-Lab/Fable-5.1-100-HTML-Files), each piece remembers a different part of your input: a path, an exposure, a tide, a displacement, or a rhythm. Try the artwork on the gallery page, then **Enter study** to keep working with it. Save a still as a PNG. Switching to a different piece resets the current instrument.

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
