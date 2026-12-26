# Integrated measurements for issue 25

The application is from `6913109`. X2 changes only tests and documentation. Follow the [qualification and rollback checklist](../docs/development/integration-checklist.md) for the build order, release restrictions and remaining platform work. Measurements here are Windows x64 observations on one i7-13620H. No machine, customer project or provider account participated.

## Application and isolation

- The complete X1 Node run passed 1,389 tests. The additional X2 isolation test passed separately and in a focused 17-test run. Rust CAM passed 42 tests and the desktop host passed 45. Portable checks passed on both the candidate and the reconstructed reference. The extended browser test covered first load, retry, offline operation and desktop module loading under CSP. Changing the stock dependency after staging blocked the precomputed handoff and the old output path. Web and portable produced identical bytes for the independent operation.
- On both the reference (`65a3a3f` plus measurement fixtures) and the candidate, run [the B0 probe](cam-reference.md) with identical inputs. Cold and warm runs of facing, P01, 2D, 3D and heavy parallel retained the frozen fingerprints for the paths, links, simulation motion, NC and display data.
- The two isolated adapters passed the same 12 signed files against four frozen inventories. Windows debug WebView2 159, Edge 159 and Firefox 162.0.2 each reached catalog generation 30, recalculated all nine manual operations and kept the same application resource digest. Offline Edge retained all four locked recipes, including indexed A, cylindrical B and a 50-operation project. The default MCP policy exposed no XYZ extension even after manual review. See the checklist for both rollback drills.

## Cost of an idle catalog

Follow [the small-package test](plugin-presentation.md) on the packaged HTTPS site and the isolated Tauri debug executable. Each pair alternates an empty catalog with 20 enabled packages (51,569 serialized characters). Use two blocks of 30 pairs per host, reverse the order every pair and discard a warm-up pair per block. The general regression suite was active during this comparison. The first block alone was inconclusive. No plugin execution worker started.

| Host | Ribbon median, ms | Ribbon P95, ms | Median change and paired 95% interval | Renderer JS heap after GC, median change | P95 of longest gap after ready, ms |
| --- | --- | --- | --- | --- | --- |
| WebView2 | 801.1 → 814.9 | 985.6 → 1,018.7 | +1.72% [−0.95, +4.67] | +2.14% | 26.8 → 26.5 |
| Edge | 693.0 → 708.6 | 1,135.2 → 992.9 | +2.25% [−0.39, +3.87] | +2.52% | 23.3 → 31.1 |

Nearest-rank percentiles. Resample whole pairs 5,000 times with seed 25, then take the 2.5th and 97.5th percentiles of the ratio of medians minus one. Both intervals for the ready median are inside the 5% allowance for this **reload** comparison. Every populated reload still registered a long task somewhere in the loading window. The final gap column starts only after the ribbon is visible. Cold executable startup, total resident memory and comparison of these metrics against the original build remain open.

## Pending operations before any toolpath calculation

Use the [editor fixtures and sampling function](operation-responsiveness.md) and the 20 installed menu packages above. The candidate ran separately from the regression suite at 1440 × 880. Use 30 cycles for each of 10 fixtures per host. One cycle opens the facing editor, confirms the addition, reopens and renames the operation, commits, moves it up when possible and removes it. Check the initial order after every cycle. **Total** counts operations in the project after addition. The 30 and 50 cases keep 10 in the active setup and use other setups of 20 each. The heavy relief has 80,000 triangles.

Times are P95 in milliseconds of the larger of dispatch to first animation frame and first to second frame. Confirm add lists the pre-optimization run (`0f691da`), the UI25 test run and the integrated candidate with 20 plugins. The first two runs used the original [UI25 procedure](operation-responsiveness.md) without plugins. The other action columns show the candidate only. These are separate sessions, useful for identifying pauses. They cannot isolate the cost of plugins or establish paired speedups.

### Windows desktop

| Model | Total | Confirm add, three builds | New | Edit | Confirm edit | Move | Remove |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Demo | 1 | 50.9 → 35.6 → 30.7 | 40 | 29.1 | 32.9 | — | 17.8 |
| 80k | 1 | 43.2 → 35.8 → 28.9 | 37.6 | 31.2 | 35.1 | — | 17.9 |
| Demo | 10 | 71 → 38.2 → 37.5 | 43.7 | 33.7 | 39.3 | 16.9 | 17.6 |
| 80k | 10 | 55.4 → 34.7 → 38.6 | 44.1 | 38.9 | 48.1 | 17 | 18.3 |
| Demo | 20 | 56.1 → 41.6 → 47.8 | 45.6 | 34.1 | 42.1 | 17 | 22.4 |
| 80k | 20 | 104.3 → 32.6 → 35 | 34.4 | 33.5 | 44.4 | 17 | 18.9 |
| Demo | 30 | 57.2 → 36.6 → 40.6 | 47.9 | 38.5 | 45.1 | 17.5 | 21.3 |
| 80k | 30 | 50.6 → 40.1 → 39.4 | 43.7 | 36.6 | 42.3 | 17.8 | 20.1 |
| Demo | 50 | 51.2 → 37.2 → 38.8 | 41.3 | 30.4 | 38.9 | 16.9 | 20.8 |
| 80k | 50 | 56.4 → 36.3 → 40.2 | 44.7 | 36.7 | 35.2 | 17.8 | 18.5 |

### Packaged web in Edge

| Model | Total | Confirm add, three builds | New | Edit | Confirm edit | Move | Remove |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Demo | 1 | 39.5 → 23 → 26.5 | 30.9 | 27.8 | 24.5 | — | 17.6 |
| 80k | 1 | 39 → 34.7 → 26.4 | 29.8 | 35.4 | 30.2 | — | 18.2 |
| Demo | 10 | 52.1 → 30.1 → 27.3 | 28.8 | 29.9 | 32.8 | 18 | 18.6 |
| 80k | 10 | 39.9 → 40.9 → 30.2 | 39.1 | 33 | 33.7 | 17.1 | 17 |
| Demo | 20 | 70.1 → 38 → 30.7 | 34.2 | 31.2 | 39.3 | 17 | 17.4 |
| 80k | 20 | 75.6 → 34.9 → 23.1 | 32.7 | 34.5 | 35.3 | 17.1 | 17.9 |
| Demo | 30 | 38.6 → 31.9 → 33.8 | 30.9 | 31.6 | 32.8 | 17.6 | 18 |
| 80k | 30 | 44.2 → 32.8 → 35.8 | 30.9 | 35.7 | 31.6 | 16.9 | 17.1 |
| Demo | 50 | 52.8 → 33.6 → 31.7 | 33.8 | 33.6 | 35.6 | 17 | 17 |
| 80k | 50 | 49.3 → 34.1 → 31.6 | 35.2 | 29.5 | 33.2 | 17.1 | 17 |

All six actions remained below 50 ms at the measured P95. Individual outliers remained, including 58.7 ms confirming an addition on desktop and 152 ms opening a new operation on the web. Both hosts retained 18 of 19 previous rows when filling the active setup. No CAM calculation or guest execution worker started and the catalogs stayed unchanged throughout the 600 candidate cycles. This does not cover every state of an already calculated program or measure GPU presentation.

## Calculation, simulation and output

The table gives warm measurements in milliseconds, before and after, with a paired 95% interval for the relative change in the median. Each comparison was extended after its first inconclusive sample. Positive changes mean more elapsed time. The lower and upper limits use the same paired bootstrap as above.

| P01 exercise | Pairs | Median | P95 | Change in median and 95% interval |
| --- | ---: | ---: | ---: | --- |
| CAM calculation | 360 | 111.607 → 112.480 | 127.301 → 127.215 | +0.78% [−0.74, +2.20] |
| Simulation construction | 360 | 1.656 → 1.616 | 2.072 → 2.006 | −2.41% [−4.75, −1.39] |
| CPU stock replay | 360 | 1.866 → 1.837 | 2.605 → 2.388 | −1.58% [−2.99, −0.20] |
| Combined output | 300 | 1.590 → 1.650 | 3.570 → 3.590 | +3.77% [+1.88, +5.06] |
| Two tool files | 300 | 2.900 → 2.983 | 6.350 → 4.600 | +2.87% [+1.12, +5.20] |

- Load the [reference helper](../tests/helpers/cam-reference.mjs) in both trees in Node 24.21.0. Import P01 once per tree. Alternate the order of builds in each pair. Exclude 10 warm-up pairs from each block of 120 and 240. Clone inputs before timing, time `calculateReference`, construct `Simulation`, then call `advance` at 60 equally spaced absolute targets to the end with a 100,000-segment and 10,000 ms budget per call. After timing, compare the end time, removed volume, full stock height array and Mach3 program across every run. All matched. The height digest began `35ace0bb292bfc95` and NC began `4631cf9410f92eef`. This measures CPU replay only. It excludes the visible renderer, input parsing and worker transfers.
- Use offline Edge, two pages with P01 recalculated, Portuguese UI, defaults for Mach3, no manual pause or tool controller. Compare the portable build immediately before B7 (`f139325`) with the candidate. Capture the final Blob in memory instead of writing to disk. Alternate page order within a pair and reverse page creation order for the other half. Use two blocks of 30 then two of 120 pairs, with five warm-up pairs per block and mode. Time the complete export action in batches of ten combined or six split exports and divide by batch size. Compare the last NC payload of every batch, including both files inside the archive. All matched. The reference isolates changes since I2 and the portable build has no installed plugins.

The 2% limit for calculation and export **remains inconclusive**. In particular both output medians exceed the target and both intervals cross it. The paired intervals for changes in P95 are [−2.54%, +4.62%] for calculation, [−37.32%, +9.41%] for combined export and [−38.85%, −1.88%] for split export. Retain all validation and final handoff checks. A full release comparison still needs the original, empty and populated builds on the target hosts.

## Navigation and playback

Load the heavy relief with 19 pending operations, add one, then wait 6.55 seconds for recovery. In the first exercise, request all 20 without cancelling. Wait for all ready rows and another 300 ms. Start playback, drag the viewport, zoom, open and close a ribbon menu and pause. Use the [navigation checks](../tests/browser/recalculation-navigation.cjs) for interaction assertions. The table compares `0f691da` and the integrated candidate without plugins. The samples are frames within a single session per build and host.

| Host | Peak gap in edit and recovery, ms | P95 during full recalculation, ms | Playback P95, ms | Largest playback gap, ms |
| --- | --- | --- | --- | --- |
| WebView2 | 195.4 → 61.8 | 64.5 → 53.7 | 22.6 → 22.1 | 270.8 → 210.9 |
| Edge | 213.6 → 62.6 | 50.1 → 43.3 | 18.3 → 18.0 | 76.6 → 97.8 |

Repeat with navigation and cancellation before completing the remaining operations. In the isolated candidate exercise the calculation P95 was 37.6 ms on Windows desktop and 30.4 ms on Edge. Cancellation to next frame took 33.3 and 23.7 ms. The interrupted jobs left unfinished rows stale. Recalculation then finished, with frame P95 of 51.9 and 41.7 ms. Playback P95 was 21.3 and 18.1 ms, with first peaks of **485.5 and 83.3 ms**. A separate exercise with the background suite running gave first peaks of 245.2 and 86.7 ms. Both supported orbit, zoom, menus and pause.

Pending-operation editing met the local P95 goal in this matrix. Desktop batch completion still exceeds 50 ms at P95 and the start of playback can block both hosts. The web peak increased in the single uninterrupted comparison. Repeat these measurements before drawing conclusions about tails. Keep the existing rendering and calculation defaults. Future work should isolate stock initialization, the initial draw, publication of finished rows and overlap with recovery. Preserve the exact stock grid, all motion and safety checks.
