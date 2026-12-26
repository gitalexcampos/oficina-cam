# Experimental WebGL toolpaths (O1)

The application still draws toolpaths with Canvas 2D by default. For one
session, open [the development server](http://127.0.0.1:4173/?webglPaths=1)
after `npm start`, or append `?webglPaths=1` to the portable HTML file URL.
Remove the query and reload to disable the experiment, including after any
visible discrepancy. No project field or saved preference controls this flag.

Calculate one XYZ operation and enable its paths. In an opted-in session
`document.querySelector('#view').dataset.pathRenderer` reports `webgl` or
`canvas2d` after drawing paths. With no path pass it is absent. Simulation,
rotary and cylindrical views, assemblies and multiple visible results retain
Canvas. The model renderer, selection, stock, fixtures, legends, operation
overlays, simulation motion and NC generation retain their existing roles.

The WebGL2 layer composites exactly where the normal path pass runs. The
existing per-result `toolpathDisplay` sample stays on the main thread. Its
count and simplification flag still drive the original legend. Each fragment
has independent XYZ endpoints. Travel, cut and entry use the same colors,
opacity and CSS widths as Canvas. Screen-space quads avoid platform line
width restrictions. A stencil mask limits same-kind overdraw. Edge coverage
can differ between MSAA and Canvas antialiasing.

The cache holds one immutable display sample and model identity per renderer
and context. The fixed style uses uniforms, including the viewport scale.
Camera changes reuse the upload. The vertex buffer holds at most 960,032
bytes for 40,000 segments and four quad corners. This excludes driver,
program and framebuffer memory. A separate transparent layer is capped at
6 million device pixels. Hiding paths, leaving the eligible view or replacing
the sample drops its buffer. Closing the page also disposes the program and
listeners. Context loss triggers Canvas redraw and restoration rebuilds lazily.
Unsupported transforms, missing WebGL2, inadequate MSAA or stencil, failed
allocation and invalid uploads also use Canvas.

## Reproduction

Run from the repository root with Node 24 and the optional browser setup in
[CONTRIBUTING.md](../CONTRIBUTING.md). Set `CAM_BROWSER` to the Chromium
executable. The benchmark uses a loopback source server and requires no
generated site. Only the two test pages receive an in-memory driver appended
to the application module. No benchmark API ships in the application.

```sh
node --test tests/auto/ui/path-renderer.test.mjs tests/auto/ui/path-display.test.mjs tests/auto/core/operation-visibility.test.mjs
node benchmarks/path-renderer.mjs 1 4
node benchmarks/path-renderer.mjs 30 120
```

The short command checks startup only. The full run checks the four [B0
hashes](cam-reference.md#frozen-3d-scene-for-viewport-comparisons), loads
the complete 3D job into each page, then freezes the sample at B0 float32
precision. It uses the production `draw()` with a 1280 × 720 backing canvas,
DPR 1, stock box, origin, grid, legend, mesh and 40,000 segments. It aligns
the camera before each timed call. Browser startup, job generation and this
alignment are excluded. Inspect renderer, sample count and MSAA before
comparing environments.

JSON lines report the first frame, sample preparation, initial packing and
upload, then 30 pairs of 120 frames after 10 warmups per arm per pair.
The order alternates AB then BA. Frame times in ms cover submission through
the application's drawing calls, then synchronization with WebGL finish and
a one-pixel Canvas read. The latter includes queued work and readback. It
does not measure GPU execution alone or presentation to a physical display.
Summary statistics use nearest-rank median and P95. The 95% percentile
interval resamples paired differences of run medians (WebGL minus Canvas,
5,000 deterministic bootstrap replicates). These are warm frames in two
reused pages. First frames are single observations, and cold launches,
returning to a workbench and other GPUs require separate measurements.

For visual review, compare the same saved camera with paths on and off at
DPR 1 and 2. Inspect travel, cuts, helix entries, omitted intervals, stock
edges, selections and legends. Use `WEBGL_lose_context` on the transparent
stencil layer in a browser test and verify fallback and recovery. Keep the
experiment disabled by default pending visual and full motion checks,
including simulation and NC equivalence. A faster frame alone is insufficient.

## Local qualification result

On Windows, headless Edge 159.0.4402.78, ANGLE D3D11 on Intel UHD
0xA7A8, 4× MSAA, the frozen scene passed all four B0 hash checks.
The integrated run used 30 alternating pairs of 120 cameras each.

| Warm, synchronized frame | Median ms | P95 ms |
| --- | ---: | ---: |
| Canvas 2D paths | 39.3 | 56.3 |
| Experimental WebGL paths | 16.9 | 21.3 |

WebGL was faster in all 30 pairs. The median paired change was −23.3 ms
with a 95% bootstrap interval of −24.3 to −20.9 ms. The median submission
alone was 2.9 ms. It excludes synchronization and the read of a pixel.
The first observed packing and upload took 18.0 and 2.6 ms for 960,032
buffer bytes. The sample itself still took 372–412 ms to prepare in the
two pages outside the timed frames. This remains a separate optimization.

The machine was also running regression checks. This result describes
that session and cannot establish a portable performance guarantee.
In a separate integrated facing check at DPR 1, 1.5 and 2, the original
paths and local NC matched. Edge coverage differed slightly. Forced
context loss or a missing WebGL2 layer restored the original Canvas image
exactly, and restoring the context allowed another GPU draw.

Keep the switch **off by default**. The complete frame missed the 3 ms
target. Repeat under controlled idle conditions on each supported GPU
and verify the other visual cases before considering default activation.
