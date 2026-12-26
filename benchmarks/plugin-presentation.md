# Idle plugin UI measurements

These Windows observations cover presentation and pending edits on one i7-13620H with Chromium 159 at 1440 × 880. Tauri used a debug executable with its own data directory, the production asset bundle and an isolated WebView2 profile. The web build ran over loopback HTTPS in Edge. The tests did not use a provider account, machine or customer file.

## Manual editing with 20 installed packages

Install 20 separately named signed packages with two local message actions each, under Open and Save. Use the [P4 example](../docs/development/plugin-ui.md) as a template. Restart the page, wait for the menu arrow and check the plugin execution worker count. Load the 80,000-triangle relief with 19 pending operations as in the [operation benchmark](operation-responsiveness.md). Repeat the add, edit, move and remove sequence 30 times. The values are P95 in milliseconds for the larger of the two frame intervals after each action.

| Host | Confirm add | Open editor | Confirm edit | Move | Remove |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop | 38.7 | 36.1 | 40.2 | 17.0 | 18.5 |
| Web | 32.5 | 38.5 | 39.1 | 17.3 | 17.5 |

Both retained 18 existing rows at insertion. No CAM or plugin execution worker started during editing. This case does not predict the cost of an active extension or a calculated assembly.

## Restoring menus

Alternate the order of empty and populated catalogs in disposable profiles. Discard the warm-up pair. Sample the first animation frame with the ribbon present and the boot overlay gone, the first frame with the Open arrow and the largest subsequent frame interval through 350 ms after the controls appear. Check that the expected controls appear and no plugin worker starts. Sample renderer heap after garbage collection separately. Compare median ready time by resampling whole pairs 5,000 times. These are warm page reloads, not cold executable starts.

The small catalog was about 52 KB. For a separate stress case, add 215,000 characters of signed, inert comment text to each of the 40 JS files before packaging. The resulting catalog has about 11.5 million characters. Compare the same packages across transport versions.

With small packages, each host ran 30 alternating pairs. Values in each pair of columns show the empty profile first, then 20 installed packages. Heap covers the JavaScript renderer only.

| Host | Median ready (ms) | P95 ready (ms) | Median change, 95% interval | P95 maximum gap (ms) | Median heap change |
| --- | --- | --- | --- | --- | --- |
| Desktop | 687.8 / 688.3 | 743.7 / 756.7 | +0.07% [−1.14%, +1.51%] | 26.7 / 25.6 | +1.83% |
| Web | 582.8 / 588.8 | 685.2 / 694.0 | +1.03% [−1.01%, +3.38%] | 23.7 / 22.9 | +2.03% |

On desktop, the median of maximum gaps with the large catalog dropped from 126.0 ms on the JSON bridge (four pairs) to 40.9 ms with binary reads (five pairs). The worst observed interval fell from 131.0 to 46.4 ms. Median time to the extra menu arrow fell from 2,126 to 1,134 ms. On the web, yielding between checks gave a median gap of 32.5 ms, P95 of 48.9 ms and maximum of 56.9 ms in 30 pairs. The median ready time change was +2.56% with a 95% interval from +0.78% to +6.59%.

Large packages retain backing storage proportional to their bytes. Renderer heap is only part of resident memory. The large-catalog opening interval crosses the 5% target. These measurements do not qualify end-to-end startup, memory, simulation, export or other operating systems. Repeat the complete reference comparison before general release.

## Event handling follow-up (O6)

Starting from P4, open a signed workbench and suspend a confirmation. Dispatch freeze, then resume, persisted pageshow, visibilitychange and focus together. Count catalog reads and rendered panels. Six cycles per environment produced nine reads before and three after in WebView2, Edge and Firefox. Each cycle restored one panel. In a separate HTTPS check a second tab updated the package during a pending confirmation, then disabled it during input. Neither superseded action completed.

To isolate presentation overhead, deliver 180 distinct progress messages in one turn after a real worker starts on the 19-row relief. Immediately cancel, send late progress and verify all rows remain pending. Five bursts per host gave 180 label mutations before and one after. Median time spent dispatching that artificial burst fell from 282.6 to 6.1 ms on desktop and 298.5 to 5.2 ms on the web. The production worker already throttles progress. These times do not describe normal CAM throughput.

In a separate interactive smoke run with the heavy nine-row project and one added facing operation, P95 frame intervals during recalculation were 43.4 ms desktop and 43.2 ms web. During replay they were 20.9 and 19.2 ms. Peak replay intervals reached 139.8 and 105.0 ms respectively at startup. Orbit, wheel, menu, cancellation, subsequent calculation and pause worked. These within-run percentiles do not establish a universal 50 ms bound.

## Native vector editor comparison (P6)

The [PCB fixture and reproduction steps](../docs/development/plugin-vectors.md) use synthetic input only. Windows, clean profiles, 0.99.0 based on d0b041f plus P6, default example tools, metric units and Mach3 in English. The control used the previous build with independent DXF input and native screen picks. The browser regression additionally runs both workflows on the same build. Neither exercise writes to a controller.

| Case | Simulation segments | NC bytes | NC SHA-256 prefix | Final stock SHA-256 prefix |
| --- | ---: | ---: | --- | --- |
| Board, four operations | 94 | 6,534 | 1f6a2f8b658e92 | 95b9f00291a3c2 |
| Separate pocket | 448 | 12,050 | 1c4011b806900a | 521b3b9a9ce546 |

Edge 159 and Firefox 162 on isolated HTTPS matched their respective native editor controls on saved parameters, tools, paths, simulated stock and NC. The maximum cross-browser path difference was 5.69 × 10⁻¹⁴ mm on the outside profile. It also occurred in the controls. The pocket coordinates, NC bytes and final stock matched across browsers. Reopening after removal preserved the results.

An instrumented Tauri debug copy with WebView2 159 exposed read-only observations of the module state for the comparison before the separate scoped helper test was added. It matched Edge exactly on both jobs. Package SHA-256 was `23079c4322ffc2dbe5756a47018faab5a0d4e90e0541a800533e236a3599c08e`. The final pass used uninstrumented application assets, isolated desktop storage and the same fresh package across all three hosts, SHA-256 `a5ebb48f255209f8db3b4948ab4b82e250a4071ab7246c66cb78dc16318d4228`. Desktop recalculated both fixtures locally and reopened and recalculated the Edge board and Firefox pocket after removing the package. Application assets were unchanged. No other operating systems or real boards were assessed.

### P7 · Crosshatch with a protected island

Reproduce with the [reference package and browser regression](../docs/development/plugin-cuts.md). A Windows debug build with isolated storage, Edge 159 and Firefox 162.0.2 over local HTTPS loaded the same three successive signed versions after the host builds were frozen. The 1,440 × 880 Chromium runs used WebView2 159 and headless Edge. The application assets stayed unchanged.

| Variant | Signed package SHA-256 |
| --- | --- |
| JS | `81ffc8908e885b32b4215965a237a0d29d68766cae8d2e453c59412e8b8e9476` |
| Rust/Wasm | `3b4c702cbeb2bc61f15dea08198b4b64c537a1a8238c54411606d7e9d58045d5` |
| Hybrid | `601249dd5a50599957bc925e075c3e9aef4cf60e8c4fad1fb52d927a051f90c3` |

All nine reviews produced 25 strokes, 157.59 s, 673.69 mm³ and identical 2,499-byte English metric NC previews. The Edge download was intercepted in memory, compared byte for byte and required new consent afterwards. No machine transfer or desktop file picker was exercised. A separate analytic rectangle check across 21 fresh workers per variant found 295 mm of cuts and 0.1 mm minimum edge and island clearance. All workers exited. The host matched preview and staged bytes for 36 G54 point and axis combinations in each output unit. It rejected 24 program mutations and ten changes of context, including a changed holder or setup.

During one playback per variant, 214–219 animation frames per run, the largest within-run P95 frame interval was 16.9 ms on desktop, 17 ms on Edge and 18 ms on Firefox. Earlier Firefox testing included an isolated 198 ms gap. Record animation frame timestamps from the simulation click through the removed-volume report. These smoke observations include startup and concurrent tests. They cannot establish an interaction latency guarantee. In the initial regression, camera changes closed the review. The final build kept the simulation active through drag, wheel and menu use on desktop and Edge, while the ordinary document revision still advanced for autosave.
