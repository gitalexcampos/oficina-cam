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

### P10 · Combined qualification

Freeze the P9 application at `acc12bb` first. On Windows 10.0.26200 x64 with Node 24.21.0 and Rust 1.94.0, run the six-family builder in `tests/qualification/plugins.mjs` with the two prepared asset roots and disposable desktop binary. Sign once per run under a single fresh test publisher. For the first run the SHA-256 prefixes of desktop assets, HTTPS assets and debug executable were `9d356f1c5acca8ee`, `94f9906479ef0692` and `38fbb838003d0f7e`. The key fingerprint began `5473f1bd8cdd6c56`. Preserve the full local inventories when reproducing. A new signing key changes the package hashes. A locked rebuild of the 288,323-byte CAM Core matched the embedded payload and both frontends. Its SHA-256 began `b62671724995d773`.

- **W1–W3** · Use fresh Windows WebView2 159, Edge 159 and Firefox 162.0.2 profiles. Install PCB, plain, blocks and all three JS operations together. For each operation change a signed label without re-signing, require denial, install 1.1.0, deny 1.0.0 by file, roll back through the UI, retain the version floor, reinstall 1.1.0 and update to hybrid 1.2.0. Reload and remove and reinstall each of the six. All reached generation 30 and recalculated nine native operations. Windows and Edge recorded 27 signature verifier launches each over that sequence, zero executing guests during discovery and no live plugin workers at the end. Firefox worker launch counts were unavailable. A separate profile on each rejected eleven invalid envelopes and persisted safe mode and revocation. Edge rejected a concurrent stale install and recovered after an aborted quota transaction.
- **W4** · Point only the test connectors at a disposable HTTPS service on loopback. Use an isolated desktop build with a temporary storage root, disabled updates, test-only DNS and a pinned test certificate. WebView2 and Edge restored the same 120,105-byte project after plain and block transfer. The framed object took 120,123 bytes on this input. In the controlled compressible adapter fixture, 140,000 bytes became 4,367. Test incorrect account, digest, broken body, malformed response, redirect, oversize, conflict, lost response and cancellation, plus CORS and cross-tab revocation on Edge. A lost reply produced two HTTP attempts on Edge and one on Windows with one durable object in each case. Revoking during PUT can leave a remote commit. Never assume cancellation undoes a remote write.
- **W5–W6** · Repeat the P6 paired import. In the same workbench, enter `3,4`, `probe` and `-5,12` in the inspection command. All three hosts returned 5 mm, rejected the private reader call and then returned 13 mm. Verify four native board operations, the independent pocket and reopening after removal. The Windows host recalculated the Edge board and Firefox pocket. Repeat the P7 and P8 comparison recipes. Three XYZ and eleven rotary previews on each host matched across all 28 desktop-to-browser byte comparisons. XYZ retained 25 strokes, 157.59 s and 673.69 mm³. W5 exchange of projects with *external* operations is recorded separately in P9.
- **W7** · Edge captured the locally approved program bytes with a one-shot download observer. Recheck stock invalidation and legacy outputs in the integrated suite. These sessions used a debug executable and local HTTPS. No signed installer, public deployment, real storage provider, hardware controller, macOS, Linux or Safari was qualified.

A second independently signed run exercised both frozen adapters with the shared desktop calculation fixture. Deliberately changing a separate inventoried test file failed verification. Restoring it allowed both adapters to pass. The adapter harness and the real host observations above cover different boundaries.

During independent reproduction, the Blocks Wasm module included the compiler's absolute source directory in a panic location. The SDK now passes a relative filename and remaps that directory. Build twice under different paths and keys. Compare the decoded files and manifests separately from the signatures. The corrected run, signing fingerprint prefix `61b4bb25136b3a7c`, matched all 12 payloads across both output roots with no home or checkout path. Only Blocks changed compared with the initial set. Repeat the six-family lifecycle and native nine-operation calculation on all three hosts, then repeat both connector journeys on Windows and Edge. All passed. The final adapter run also rejected a late stock dependency change before handoff and invalidated the earlier output.

### X1 · Private XYZ calculation through the desktop MCP server

Use a disposable Windows WebView2 159 debug build with a private storage directory, disabled updater and a temporary loopback port. Keep the stock policy empty in ordinary builds. For the test candidate only, pre-pin two reviewed hybrid versions of the P7 fixture using the policy in [the XYZ guide](../docs/development/plugin-cuts.md). Use the same JS entry, compile the second Rust helper with a different optimization setting, sign both with one test publisher and change the module version. The observed JS SHA-256 began `f1cbc34ec0e1d5` and the helper digests began `aaebc21696ffc6` and `dabe3eb81da83f`.

Launch in a new profile for each scenario. Authenticate two independent local HTTP sessions and keep the second read-only. Use the normal file and plugin selectors to import the 5 mm drawing and install the signed package. Inspect the local calculation and preview before allowing the candidate. Confirm that discovery, schema, proposal and private application execute no guest. Hold the final worker response in the disposable test harness, perform the interruption, then explicitly deliver the original response, including after termination. Do not alter the worker data.

- Update the installed helper while the first job is pending. Observe a stale job and an empty offer list. Approve the new identity locally, generate a new plan, calculate again and remove the plugin. The prior result becomes stale.
- Repeat with a cancellation during the job, withdrawal during the job and withdrawal after normal completion. Cancellation remained final. Withdrawing an approval invalidated the result.
- Across the four runs 124 invalid or unauthorized requests were denied. Every run retained 40 tools, unchanged visible project, zero surviving guest workers and unchanged host assets. The accepted guest batch matched the editor exactly and retries returned the same job ID. The local preview matched P7. No NC bytes were returned through MCP.
- The separate frozen-input test compares the complete host motion stream and checks dependent stock and independent native drilling. The native P01 flow also passed through the Rust transport and a separate Edge renderer with the default policy.

This verifies the candidate interface in software. It grants no machine approval and does not enable the external strategy in distributed builds.
