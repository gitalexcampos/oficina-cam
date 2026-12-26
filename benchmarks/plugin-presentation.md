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

### P8 · Single-axis rotary reviews

Follow the [rotary fixture procedure](../docs/development/plugin-rotary.md) in a disposable project. The Windows Tauri debug host with isolated storage, Edge 159 and Firefox 162.0.2 served the same frozen application logic. The web editions ran on local HTTPS. We signed the following application-independent releases after the build.

| Package | SHA-256 |
| --- | --- |
| indexed-js | `3492f3235904c6fdeccfe19915d6173255bcccfd011c29fa85336bc13a7f532b` |
| indexed-wasm | `1589ce068aa99896c6a30955bdd2690ad6817b381470de61f4c2254ed4150f59` |
| indexed-hybrid | `363257ac06aeab8de524d7c96c16504e1909c5eca5dd4041b2c885779d46facb` |
| cylinder-js | `a205da1af38dcece67bfe8ed0ecb63ab9bc8612f65b21c21ac770350d4e4e358` |
| cylinder-wasm | `016a2deac933614d35205c44bdbd12c73f51e8de6c9f6edfb665b56fd9636976` |
| cylinder-hybrid | `029b0926ab910d63e60273a0926ec2132c8717f0af3ef30e21b75f201acd216e` |

We matched all 11 English Mach3 previews byte for byte across three hosts. Six A/X previews used the example mount and its export block. Two used a synthetic 38 mm jaw setting on B/Y, two used a reversed B/Y rotation addressed explicitly as A and one used a full turn on A/X. A positive limit of 59° blocked both families. The test intercepted Edge downloads in memory and observed one-use review. No code went to equipment.

The six axial grooves took 158.36 simulated seconds and removed 775.65 mm³. The quarter turn reported 23.91 seconds and 331.94 mm³. The four G93 cutting blocks totalled 9.780545 seconds. An independent modal reader checked angular order, lifts, axial coordinates, radial depth, spindle state, inverse time and axis feed bounds. At the API boundary, 50 case combinations covered both signs, all quarter counts, implicit and explicit addresses. The checks rejected 1,310 invalid, stale or unconfirmed requests plus 96 limit, setup and collision cases including shank contact with a jaw and holder contact with the chuck. The cylinder test also rejected the 500,001st motion, a retract. The native chooser opened one host editor at a time for indexed facing, roughing, finishing, relief and tracing.

For the latency check, run each host alone and alternate which signed JS command goes first on each of 30 pairs. Reopen each panel, start a requestAnimationFrame loop before Calculate, stop when the button is enabled and keep the longest inter-frame gap per calculation. Include the first load and replay each first result. On desktop and Edge also rotate, zoom and open a menu during playback. Calculation time includes input and result polling. The following P95 values are across 30 per-run maxima, in milliseconds.

| Host | Indexed P95 | Indexed peak | Cylinder P95 | Cylinder peak |
| --- | ---: | ---: | ---: | ---: |
| Windows WebView2 159 | 25.7 | 30.6 | 19.8 | 19.9 |
| Edge 159 | 22.5 | 25 | 19.9 | 20.2 |
| Firefox 162.0.2 | 23 | 25 | 18 | 20 |

Under concurrent test load a desktop first calculation had a 1,467.7 ms frame gap and one playback had a 366.7 ms gap. A separate XYZ smoke run timed out waiting for the menu during desktop preparation. Repeating after preparation passed, including the three prior signed XYZ versions on each host. These observations do not establish the cause of the stalls or a bound on other computers. The signed examples support constrained geometry. Real mounting, setup and machine limits need separate validation.

### P9 · Save and reopen without a package

Use the same signed JS releases as P7 and P8 in fresh profiles. Keep the review, save, exchange the file, try the locked operation and add, edit and recalculate an independent native facing setup. Save again and return to the first host with the original package reinstalled. Recalculate explicitly. Both directions retained the recipe, order, IDs and exact preview bytes for XYZ and a reversed B cylinder between Windows WebView2 159 and Edge 159, and indexed grooves between WebView2 and Firefox 162.0.2. The harness captured project download bytes with the system save picker unavailable and exercised recovery storage separately. It did not send a program to a controller.

Try the signed hybrid update in Edge and Firefox. Cancel after preview, compare the saved identity, then reopen and explicitly keep the change. Only the latter carried the new helper identity. Duplicating a locked setup and editing one copy after reinstall retained independent recovery records on Windows. On eight saved files and legacy reference projects, 68 round trips passed and 464 malformed-input checks failed closed across lazy and eager load. The prior reader rejected version 48. Offline portable Edge reopened and resaved four projects without execution, including the heavy file.

For latency, append a fresh XYZ review to three heavy setups with 9, 20 and 20 native operations and 80,000 triangles each. Open the resulting 2,519,777-byte file, install the JS package, then alternate depth between 1.5 and 1.25 mm for 30 reviews per host. Sample requestAnimationFrame from before **Keep in project** through two frames after panel closure. Check setup order after each change. Median, P95 and peak of the longest interval per edit were 17.9, 20.7 and 21.4 ms in Windows debug WebView2 and 17.1, 19.2 and 19.4 ms in headless Edge. Neither run reported a long task during those intervals. These timings exclude the prior calculation, eventual disk flush and system file dialogs.
