# Operation editor responsiveness

The prior build is `0f691da`. The second measurement uses the editor changes in this commit.
This is a local investigation on one Windows i7-13620H computer. The desktop is a Tauri debug build with its own application data directory, updater disabled for the test, and a fresh WebView2 profile. The web build uses the packaged site in headless Edge. Both run Chromium 159, a visible document at 1440 × 880 and a nominal 60 Hz clock. Optional WebGL, preview, worker reuse and geometry cache switches stayed off.

## What caused the pause

An instrumented run on the 80,000-triangle relief with 19 pending rows traced six draws and three program renders when opening a new facing operation. Confirming it triggered another four draws and two program renders. The revised actions each triggered two draws and one program render. In the confirmation trace, tab refreshes dropped from six to three and configuration tree refreshes from eight to four. Dependency and stock invalidation remained synchronous. The two checks each took at most 0.1 ms in a sampled add. No calculation or input worker started in the timed editing runs. The recovery write was a separate event about four seconds later.

At the 20-operation limit the editor retained 18 of 19 existing DOM rows when adding a pending operation. The former last row needs a new move control. Calculated, rotary, assembly and other specialized rows are rebuilt to keep their state and warnings current. In a separate mixed-state test, nine completed results survived adding a pending tenth row and program output stayed disabled.

## How to repeat

Use Node 24 and the Playwright setup in CONTRIBUTING.md with a local `CAM_BROWSER`. To compare with the old tree, copy only the new test helpers and browser probes into a clean checkout of the baseline. Generate the same fixtures once for both builds.

```sh
node tests/helpers/operation-ui.mjs path/to/empty-directory
node tests/browser/operation-ui-benchmark.cjs 30 --idle
node tests/browser/recalculation-navigation.cjs
```

The first browser command instruments development modules, includes an untimed warm-up and reports nested synchronous timings, the first frame and optional recovery. The second checks real pointer and keyboard navigation, blocked mutations, cancellation, late completion, replay and a mixed-state add. The old modal intentionally fails the navigation check.

For the uninstrumented measurements below, build the site and desktop assets for each revision. Use an isolated local Playwright page or an isolated test WebView2 page with loopback-only automation. Never use a production profile. Dismiss startup, load one generated file through `#project-file`, wait for “Grid” and the expected pending count, then allow 480 ms to settle. Reload between fixtures. Use this same probe against either page.

```js
const probe = require('./tests/browser/operation-ui-sample.cjs');
const result = await page.evaluate(probe, {active: 9, n: 30});
const gaps = result.samples.map(s => s.add.gap).sort((a, b) => a - b);
console.log(gaps[Math.ceil(0.95 * gaps.length) - 1]);
```

File suffixes give the total **before** adding. The active count is 0, 9 or 19. For 30 and 50 total operations use 9 before adding, plus one or two inactive configurations of 20. This respects the supported program size. Each repetition opens, confirms, edits, renames, commits, moves up when possible and removes the same new operation. Each cycle checks identity, order and pending state.

## Interaction results

Milliseconds per action, baseline → revised. Each cell is the nearest-rank P95 of 30 cycles without discards. The gap is the larger of dispatch to the next animation frame and that frame to its successor. This captures deferred work but excludes the hardware input queue and final display presentation. The runs were sequential, with reversed fixture order on the revised build. They are descriptive measurements. Small differences around one frame can reflect scheduling jitter. The 50 ms target applies to each interaction, with no guarantee for every frame or machine.

### Windows desktop

| Model | Total | New form | Add | Edit form | Commit | Move | Delete |
|---|---:|---:|---:|---:|---:|---:|---:|
| Demo | 1 | 53.8 → 34.7 | 50.9 → 35.6 | 47.6 → 35.8 | 47.4 → 31.2 | — | 17.4 → 17.0 |
| 80k | 1 | 56.0 → 37.3 | 43.2 → 35.8 | 52.7 → 33.6 | 41.2 → 33.9 | — | 17.0 → 17.9 |
| Demo | 10 | 93.4 → 39.4 | 71.0 → 38.2 | 83.6 → 33.4 | 80.2 → 39.8 | 19.6 → 17.0 | 24.8 → 18.4 |
| 80k | 10 | 64.9 → 37.7 | 55.4 → 34.7 | 60.5 → 34.1 | 53.1 → 43.8 | 18.6 → 18.2 | 20.7 → 18.0 |
| Demo | 20 | 66.2 → 41.9 | 56.1 → 41.6 | 69.0 → 36.4 | 53.2 → 39.5 | 21.9 → 16.9 | 24.2 → 19.3 |
| 80k | 20 | 130.5 → 41.7 | 104.3 → 32.6 | 136.1 → 38.3 | 108.4 → 45.7 | 30.4 → 21.5 | 38.6 → 17.6 |
| Demo | 30 | 72.0 → 41.1 | 57.2 → 36.6 | 70.3 → 34.9 | 56.0 → 40.9 | 23.5 → 18.1 | 24.4 → 19.0 |
| 80k | 30 | 63.2 → 39.3 | 50.6 → 40.1 | 58.1 → 34.9 | 54.0 → 36.9 | 18.2 → 17.3 | 20.4 → 18.6 |
| Demo | 50 | 69.0 → 38.4 | 51.2 → 37.2 | 54.6 → 34.5 | 53.3 → 40.6 | 17.0 → 17.5 | 20.8 → 17.9 |
| 80k | 50 | 65.5 → 37.8 | 56.4 → 36.3 | 56.2 → 39.1 | 51.1 → 36.2 | 17.9 → 17.4 | 22.0 → 21.4 |

### Web

| Model | Total | New form | Add | Edit form | Commit | Move | Delete |
|---|---:|---:|---:|---:|---:|---:|---:|
| Demo | 1 | 48.8 → 23.0 | 39.5 → 23.0 | 48.8 → 26.6 | 40.8 → 27.3 | — | 17.7 → 17.8 |
| 80k | 1 | 46.0 → 35.6 | 39.0 → 34.7 | 50.7 → 33.1 | 40.2 → 35.6 | — | 16.9 → 17.0 |
| Demo | 10 | 65.7 → 29.6 | 52.1 → 30.1 | 65.2 → 28.8 | 71.5 → 31.1 | 24.4 → 17.6 | 21.7 → 17.0 |
| 80k | 10 | 55.0 → 42.5 | 39.9 → 40.9 | 54.0 → 39.4 | 48.5 → 42.9 | 17.0 → 16.9 | 19.3 → 17.1 |
| Demo | 20 | 90.8 → 40.8 | 70.1 → 38.0 | 90.0 → 41.7 | 63.5 → 48.2 | 25.9 → 17.9 | 27.5 → 17.2 |
| 80k | 20 | 97.0 → 36.0 | 75.6 → 34.9 | 100.2 → 35.9 | 84.8 → 43.9 | 28.3 → 17.0 | 28.5 → 17.7 |
| Demo | 30 | 52.9 → 35.0 | 38.6 → 31.9 | 54.1 → 35.9 | 42.9 → 36.2 | 16.9 → 17.0 | 21.0 → 17.9 |
| 80k | 30 | 54.8 → 35.9 | 44.2 → 32.8 | 53.0 → 31.4 | 50.6 → 35.5 | 17.0 → 18.2 | 23.1 → 17.8 |
| Demo | 50 | 68.0 → 35.1 | 52.8 → 33.6 | 56.6 → 31.1 | 43.2 → 32.4 | 18.2 → 19.6 | 19.4 → 18.3 |
| 80k | 50 | 65.0 → 38.6 | 49.3 → 34.1 | 52.4 → 33.5 | 47.7 → 34.9 | 16.9 → 17.1 | 21.7 → 17.0 |

## During computation and playback

An independent live check used the heavy fixture with nine facing operations plus one pending addition. It started a manual batch, dragged the camera, zoomed, opened and closed a ribbon menu, cancelled, recalculated all remaining operations, simulated, repeated the camera and menu actions and paused. Previously the progress dialog intercepted every sampled canvas point. During manual calculation only viewing and cancellation controls are allowed. Mutating actions stay locked. Controlled requests retain their modal behavior.

| Host | Frame P95 during interaction in batch | Cancel to next frame | Playback frame P95 | Peak including simulation start |
|---|---:|---:|---:|---:|
| Desktop | 38.6 ms | 35.3 ms | 17.7 ms | 136.0 ms |
| Web | 35.5 ms | 26.2 ms | 17.3 ms | 83.9 ms |

A matched nine-operation replay gave desktop playback P95 18.8 → 17.5 ms and web 17.5 → 17.3 ms. Their respective first peaks were 191.9 → 143.9 and 76.5 → 83.6 ms. The batch including completion measured 56.0 → 50.7 ms on desktop and 40.4 → 36.8 ms on web. No sustained simulation speedup can be inferred from these samples.

These are frame samples within one run per host. Cancellation is one observation. In another web run the uninterrupted completion phase reached 52.8 ms P95. Initial simulation preparation and large result publication can still exceed the target. The smaller simulation work budget changes when the cursor yields. Safety checks and segment traversal stay intact.

## Recovery

Use `heavy9.ofcam` with no handle links. Alternate a pending add with removal, waiting for a successful recovery each time. Observe the longest frame interval from 3.7 seconds after starting the action until 450 ms after success, with a 6.8 second timeout. Read back the isolated application recovery slot or the active IndexedDB record. Compare SHA-256 of the original mesh data, all nine saved IDs, names and tool numbers, and the presence of the new face operation on rounds 1, 3 and 5. All five writes per host passed both before and after.

| Host | Five peak pauses before (ms) | Five peak pauses after (ms) | Median peak (ms) | Median last pending status to success including debounce (ms) |
|---|---|---|---|---|
| Desktop | 182.0, 174.7, 170.0, 172.9, 229.1 | 25.7, 41.0, 27.2, 38.4, 25.7 | 174.7 → 27.2 | 4663 → 4615 |
| Web | 187.3, 177.8, 167.5, 197.2, 161.8 | 32.1, 25.7, 19.5, 32.6, 34.5 | 177.8 → 32.1 | 4191 → 4042 |

Five peak values are too few to establish a population P95. The snapshot encoder uses padded Base64 where available and an upper bound before allocating a UTF-8 copy for size checks. It still measures the exact size near the limit. On Windows, a single binary IPC message still produced 179–264 ms gaps in another run under load. The final desktop transport negotiates bounded 512 KiB requests for large, unlinked recovery records. Only the complete validated record reaches the atomic writer. The recovery index follows that write. Small, linked, legacy, unsupported and non-Windows records keep the prior transport. This does not optimize writing a linked project file.

The editing matrix was recorded before the final recovery transport and UTF-8 size checks. Those run on save, outside the timed gestures. The recovery and nine-operation control checks used the final transport. A separate integrated desktop navigation run peaked at 59 ms during the edit and save window. The mixed-state addition took 57.4 ms to the next frame in a concurrent suite run and 45.3 ms in an isolated run. Those isolated checks are insufficient for a mixed-state percentile.

## Scope and rollback

The tests cover synthetic pending programs and one mixed sequence. Long real toolpaths, other GPUs, linked files and platform-specific webviews require additional samples. Keep Linux, macOS and older runtime testing on the release checklist. Do not extrapolate to physical machine safety. The reference checks compare paths, motion, simulation and Mach3 output, including reopening the P01 project. Reverting this commit restores the prior UI. The project and recovery formats are unchanged.
