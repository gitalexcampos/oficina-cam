# WebGL toolpaths

WebGL2 is the default where multisampling and stencil are available. Append
`?webglPaths=0` to the application URL to compare with Canvas. This is a
session diagnostic. Loss of context, invalid projection and allocation failures
fall back to Canvas automatically. GPU storage for visible paths is bounded
to 32 MiB and released when hidden. Indexed and continuous rotary views use
their own camera, with front surface clipping on cylindrical paths.

Enable the paths of one or more operations. After drawing,
`document.querySelector('#view').dataset.pathRenderer` reports `webgl` or
`canvas2d` or `mixed` for both. With no path pass it is absent. Simulation,
assemblies and multiple visible results retain the same composition order.
The model renderer, selection, stock, fixtures, legends, operation
overlays, simulation motion and NC generation retain their existing roles.

The WebGL2 layer composites exactly where the normal path pass runs. The
existing per-result `toolpathDisplay` sample stays on the main thread. Its
count and simplification flag still drive the original legend. Each fragment
has independent XYZ endpoints. Travel, cut and entry use the same colors,
opacity and CSS widths as Canvas. Screen-space quads avoid platform line
width restrictions. A stencil mask limits same-kind overdraw. Edge coverage
can differ between MSAA and Canvas antialiasing.

The cache holds immutable samples keyed by visible result and model identity. The fixed style uses uniforms, including the viewport scale.
Camera changes reuse the upload. Each XYZ vertex buffer holds at most 960,032
bytes for 40,000 segments and four quad corners. This excludes driver,
program and framebuffer memory. A separate transparent layer holds at most
3840 × 2160 device pixels. A larger view draws a scaled layer instead of
falling back to Canvas. Hiding paths, leaving the eligible view or replacing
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
node tests/browser/path-renderer-scales.mjs
node benchmarks/viewport-scenarios.mjs 36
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
DPR 1, 1.5 and 2. Inspect travel, cuts, helix entries, omitted intervals, stock
edges, selections and legends. Use `WEBGL_lose_context` on the transparent
stencil layer in a browser test and verify fallback and recovery.
The scale test compares actual raster coverage in both directions including
front-facing rotary cuts and the angular horizon. The viewport driver prints
median, P95 and maximum in milliseconds for the small facing and dense
parallel jobs. Delivery is the interval from worker calculation completion
through the first synchronized draw. It includes transfer and simulation
initialization, excludes machining time, and has five measured samples.
The playback probe advances the simulation by a target of 40 ms per frame.

## Historical qualification before #73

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

The original switch was disabled for the above measurements. Re-test
on each adapter when updating the renderer. For the new default, use
the explicit Canvas URL to reproduce the reference side.

## #73 stage 1

Local Windows run (Edge 159, Intel UHD via D3D11, 1280 × 720, DPR 1).
Paired comparison with the same complete worker results. No other test suite
was running. Values are median / P95 in ms, including synchronized readback.
Use `node benchmarks/viewport-scenarios.mjs 32`. Playback starts during
material removal. The two jobs have 631 and 40,000 visible segments.

| Project and metric | Canvas | WebGL |
| --- | ---: | ---: |
| Facing, rotation | 21.6 / 24.7 | 17.1 / 22.3 |
| Facing, zoom | 21.2 / 24.7 | 16.3 / 21.8 |
| Facing, playback | 25.9 / 34.0 | 22.5 / 27.1 |
| Facing, delivery | 24.4 / 36.7 | 22.8 / 24.5 |
| Parallel, rotation | 36.6 / 47.9 | 16.3 / 18.7 |
| Parallel, zoom | 37.9 / 46.3 | 17.2 / 21.8 |
| Parallel, playback | 37.6 / 46.0 | 24.4 / 31.1 |
| Parallel, delivery | 262.2 / 683.0 | 232.6 / 574.5 |

Removed volume after the sampled frames was identical in each pair
(49.611111 and 30.605021 mm³ respectively, rounded here). The heavy job
still misses the initial median zoom and delivery targets. No change to
motion timing, material removal or export is part of this stage.

The separate DPR check passed 15 comparisons per browser on Edge 159
and Firefox 162, including rotary finishing, reversed rotation and the
front/back horizon. Both recovered from a deliberate WebGL context loss.
One edge pixel differed beyond the local color threshold in each browser.
The check compares foreground support within one device pixel in both
directions, not byte-identical antialiasing.

## 73.2 – stock playback worker

Same Windows host, Edge 159, 1,280 × 720 viewport and GPU paths on both
sides. Run `node benchmarks/viewport-scenarios.mjs 32` with CAM_BROWSER set.
Local control (`?stockWorker=0`) and default worker each start from the
same job. Wait for the same target before timing the next frame. Values
are median / P95 milliseconds with synchronized readback, **including** the
worker round trip. Delivery includes constructing the simulation here.

| Job / stock | Rotation | Zoom | Playback | Delivery |
|---|---:|---:|---:|---:|
| Face / local | 16.5 / 20.2 | 15.5 / 18.4 | 21.5 / 27.0 | 22.8 / 25.0 |
| Face / worker | 16.5 / 20.4 | 16.8 / 24.6 | 27.1 / 36.1 | 21.4 / 23.4 |
| 40k / local | 16.9 / 25.5 | 16.5 / 21.0 | 25.7 / 35.6 | 223.9 / 325.2 |
| 40k / worker | 17.4 / 20.8 | 19.3 / 23.2 | 27.6 / 34.0 | 299.8 / 341.0 |

Both matched exactly at the sampled ends (129.94 s / segment 82 /
49.611111 mm³ and 6.94 s / segment 1 / 30.605021 mm³, rounded).
The worker takes sweep and collision work off the UI thread. This sample
does **not** show a median playback speedup. The display waits for each
confirmed frame, including the first collision. No worker runs during
rotation, zoom or calculation delivery in this benchmark, so differences
there include run-to-run noise. The expensive delivery stage remains.
Indexed and cylindrical simulators and custom post profiles stay local.

## 73.3 – delivering a complete calculation and its view

Edge 159 on the same Windows host. `node benchmarks/viewport-scenarios.mjs 32`
runs the previous behavior (`?asyncPaths=0`) then the new default.
Each warm calculation also refreshes the operation tree. Five deliveries,
32 frames per camera or playback action. Milliseconds (median / P95).
The delivery clock starts when the planner returns, **before** preparing
the view and duration in the worker. Transfer includes queueing and
deserialization of the complete result. The longest gap per delivery is
measured from receipt through synchronous readback, including animation
frame callbacks while a deferred GPU upload is pending.

| Job / preview | Worker prep | Transfer | Longest gap | Total delivery |
|---|---:|---:|---:|---:|
| Face / local | 0 / 0 | 0.1 / 0.2 | 25.1 / 51.9 | 25.2 / 52.0 |
| Face / worker | 3.0 / 4.2 | 0.4 / 0.5 | 19.6 / 19.8 | 22.9 / 24.2 |
| 40k / local | 0 / 0 | 11.5 / 23.6 | 287.5 / 656.1 | 298.2 / 679.7 |
| 40k / worker | 200.9 / 250.7 | 18.4 / 30.2 | 119.4 / 139.1 | 352.9 / 415.9 |

| Job / preview | Rotation | Zoom | Playback | First stock frame (single cold sample) |
|---|---:|---:|---:|---:|
| Face / local | 16.0 / 24.4 | 16.5 / 22.4 | 23.4 / 31.0 | 158.0 |
| Face / worker | 15.2 / 18.4 | 16.9 / 20.4 | 23.6 / 33.8 | 138.5 |
| 40k / local | 19.8 / 23.3 | 17.9 / 22.7 | 26.2 / 31.2 | 262.7 |
| 40k / worker | 18.5 / 22.4 | 18.5 / 24.7 | 25.8 / 38.6 | 425.0 |

Identical sampled stock, index and clock as in 73.2. The overlay takes
another 23.6 ms to return after re-enabling paths in the heavy simulation.
The preview removes most main-thread work, but the GPU and frame scheduler
can still miss 100 ms. An earlier pair measured 279.1 vs 84.5 ms worst gap.
Neither a consistent sub-100 ms pause nor a lower total time is established.
Opening the stock panel still constructs a full timing table on the UI
thread. The result, operation order, safety checks and NC never rely on
preview fragments or the cached tree label.

## 73.4 – viewport layers

Edge 159, same scene sizes and measurement procedure as 73.3. Compare
`?viewportLayers=0` with the default. Camera events include the normal
camera revision update so autosave and cache invalidation are exercised.
The model and path renderer keep independent GPU resources. A still XYZ
path layer can be reused while the stock changes. Camera-only events reuse
the view inputs and unprojected region geometry. A new result, panel,
revision, stock focus or form input invalidates that shortcut.

| Job / reuse | Rotation | Zoom | Playback | Delivery | Longest gap |
|---|---:|---:|---:|---:|---:|
| Face / off | 17.9 / 20.3 | 18.8 / 21.7 | 24.6 / 32.0 | 25.9 / 29.3 | 21.6 / 24.2 |
| Face / on | 16.4 / 19.8 | 17.7 / 24.9 | 24.1 / 32.2 | 27.4 / 29.3 | 23.4 / 24.9 |
| 40k / off | 18.8 / 22.6 | 19.2 / 21.7 | 28.3 / 35.0 | 282.3 / 347.9 | 66.6 / 123.5 |
| 40k / on | 18.4 / 23.7 | 17.8 / 23.7 | 24.7 / 36.0 | 293.8 / 397.1 | 54.6 / 158.2 |

Median / P95 ms, 32 frames and five deliveries. Matched final material,
positions in the stream and clocks. The actual time spent in the first
draw call for 40k was 7.1 / 9.3 ms with reuse. Synchronized readbacks
still include GPU latency. Camera median misses 16.7 ms, so a temporary
moving-camera quality change warrants a separate measurement. Neither
better delivery tails nor a consistent 100 ms limit are demonstrated.

## 73.5 – moving-camera detail

On a dense, single XYZ preview, keep all fragments but render the WebGL
path layer at 75% of the pixel dimensions during camera input. Request
full detail after 64 ms without more input. The model, text, picks,
simulation and captures stay at their normal resolution. No downsampling
for a small result, multiple results, rotary frames or a Canvas fallback.

Edge 159, same 32-frame setup as 73.4. The prototype enabled arm is now
the default. Use `?motionDetail=0` for the control. Median / P95 ms.

| Job / motion detail | Rotation | Zoom | Playback | Delivery | Longest gap |
|---|---:|---:|---:|---:|---:|
| Face / full | 17.3 / 22.1 | 18.5 / 21.5 | 22.8 / 30.6 | 26.0 / 30.4 | 22.0 / 24.9 |
| Face / automatic | 16.8 / 21.5 | 16.6 / 22.5 | 22.3 / 33.2 | 25.0 / 28.4 | 20.6 / 23.6 |
| 40k / full | 16.9 / 22.4 | 17.3 / 22.9 | 22.2 / 28.4 | 275.1 / 285.7 | 75.2 / 76.6 |
| 40k / automatic | 15.5 / 18.1 | 15.9 / 22.8 | 21.5 / 25.1 | 292.2 / 373.6 | 104.2 / 147.3 |

Only the dense camera columns exercise temporary detail. The playback
end states match. The browser test also compares RGBA pixels before and
after movement at 100%, 150% and 200%. Camera targets were met here.
Result delivery can still exceed 100 ms on this host. Rendering time
and input latency depend on the GPU and driver, and are not CNC times.

A repeat run asserted the active resolution on every sampled frame.
Heavy rotation measured 16.5 / 19.5 ms and zoom 16.5 / 20.2 ms.
The largest observed delivery gap in the enabled arm was 167.1 ms.
