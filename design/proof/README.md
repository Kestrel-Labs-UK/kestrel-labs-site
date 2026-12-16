# Stage 3b rough version of Home

The proof that the chosen direction works: the "before" to finished scroll transformation using the real stage 2 captures, and the 3D piece. It is a rough version, not the site; stage 4a rebuilds Home in Astro from `../DESIGN.md` and `../tokens.css`.

Run from `design/`:

```
npm install
npm run proof:dev        # http://127.0.0.1:5181/ (add ?main-thread to test the no-worker fallback)
npm run proof:build      # bundled, minified, into proof/dist/
npm run lighthouse       # check 3 on the build, 3 cold runs; reports to footage/stage-3b/lighthouse/
```

| File | Job |
|---|---|
| `index.html`, `style.css` | The page. Every colour and font from `../tokens.css`. |
| `main.js` | Smooth scrolling, the one load sequence, scene text. Loads the 3D when idle. |
| `kestrel.js` | The page's side of the 3D: scroll, pointer, size, the callout labels. Starts the worker. |
| `kestrel-worker.js` | Runs the 3D in a web worker on an OffscreenCanvas. |
| `kestrel-core.js` | The 3D scene itself, with no page access, so it runs in the worker or, as a fallback, on the main thread. |
| `shards.js` | Cuts the mark and the before panel into matching triangles. |
| `shaders.js` | Vertex shader (moves each shard between its shapes) and fragment shader (lighting, sky reflection, the capture). |
| `assets/captures/` | The stage 2 full-page captures, compressed to WebP. |
