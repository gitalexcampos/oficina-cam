# Issue 25 audit results

Local review on 26 December 2026. Compare development commit `c362c77` with `9d1f8c3`, the last product and test commit of A0–A8.
The [frozen baseline](audit-25-baseline.md) defines the cases and the rollback rules. A9 adds documentation only.
The measurements concern Windows x64, Node 24.21.0, Edge 159, WebView2 and a separate debug application identity.
No equipment, production service, release or installed production profile was used.

## Disposition

The recovered data, NC, motion and worker checks below support a local integration rehearsal.
Qualification remains open for one intermittent geometry test, interactive latency, Linux and macOS.
Keep assisted output subject to local operator approval. Simulation confers no machine qualification.

| Step | Change and retained evidence |
| --- | --- |
| A0 | Freeze the corpus, Wasm hash, workload definitions, thresholds and rollback instructions. |
| A1 | Check 155 internal function exports, incompatible or trapping kernels, private-file exclusion, revocation, ownership, negative cases and unpublished output. The rebuilt Wasm matched the embedded bytes. All 11 targeted mutations were detected, up from seven. Some recovery failures are detected by an error on a later read. |
| A2 | Check the resulting recovery index before a write. Preserve explicit rescue, the legacy key and existing copies. Tests included isolated IndexedDB, a two-tab race and Tauri storage. No multipart crash-atomicity claim. |
| A3 | Confirm V2 error projection before and after negotiation, V1 behavior and lazy host activation. The combined check reported 46 passes. |
| A4 | Remove unused local bindings, a private helper and a dominated branch. Compare 5,120 dependency combinations. Preserve the public planar check. |
| A5 | Share DOM doubles, VM extraction and the independent flat cutter oracle. Faults in dispatch, unsafe rapids, UI defaults, invalidation, accessibility and navigation were still detected. The VM helpers still depend on declaration shapes. |
| A6 | Exercise the real staged preview and remove the obsolete private iterator. All 30 raw downloads across nine controllers and two synthetic project files matched. Late rejection beyond the 180,000-character preview and cancellation before iteration were retained. |
| A7 | Compare 5,184 remap and rotation cases, 16 valid SDK signatures and 97 equivalent rejections. Compare both old transforms with the extracted transform on 682 exhaustive and 56 additional masks. The independent grid test checks every cell in its own corpus. |
| A8 | Defer translation maps and share immutable worker bytes. Check separate Blob URLs, independent restart, cancellation, failure recovery and collision outcomes offline. Preserve manuals, object worker, standalone modules, permissions, licensing and CSP. |
| A9 | Reconcile prior passes, run the complementary cases, check browser journeys, saved projects and signed examples. Keep the failures and evidence limits below visible. |

These rows overlap. Do not sum their individual check counts.

## Validation ledger

- The original serial run was 1,407 cases across 485 files in 1,221.87 seconds. The final inventory has 1,423 cases across 487 files.
  The reconciled ledger credits 1,051 prior passes in 286 files plus 371 passes and one failure in the remaining 201 files.
  Of the latter files, nine also had earlier passes, including three with nine cases that had no identified direct input change.
  Each case counts once. A single clean full-suite pass is still unconfirmed.
- The complementary Node run took 299.25 seconds in the test runner, with coverage enabled. Its partial V8 report was
  53,036/67,053 lines, 22,956/27,020 branches and 4,791/5,928 functions. The earlier full run used a different denominator.
  A whole-suite time or coverage improvement cannot be inferred. No extra full run was made for these numbers.
- Reused the 42 CAM Core and 45 Tauri passes, including local MCP transport, authentication and cancellation.
  The two Rust trees and the included MCP tool catalog were unchanged. The candidate Windows debug host was rebuilt and exercised separately.
- Eight browser journeys completed, including seven manuals, keyboard navigation, startup recovery, the OpenCV worker,
  rotary limits and delayed loading. The standalone startup check and all nine portable verifiers passed.
  The six example families produced 12 test-signed packages. The disposable Node adapters exercised both editions and
  the inventory checks covered the desktop frontend, site, Windows test executable and portable HTML.
- The 91 synthetic old files represented 49 distinct contents and 16 format revisions. All preserved reopened state and stabilized on the second write.
  Ninety reproduced the original bytes immediately. The v0.85.0 example acquired only the existing Mach3 default and empty fixtures.
  Its stored format remained v2. These files did not contain computed toolpaths or NC.
- All five machining reference cases matched the frozen digests cold and warm with Wasm and forced JS.
  The comparisons include ordered paths, links, simulated motion, Mach3 bytes and display data.
  The initial warm 2D calculation signal of +11.1% did not repeat in 12 isolated pairs per mode.
  Median paired differences were +1.1% with the pocket kernel and −1.7% with the JS fallback.
  The default path bypassed the extracted transform. The adaptive 3D check returned the same path and NC hashes in both modes.

### Open tolerance test

`tests/auto/core/tolerance-operations.test.mjs` failed intermittently at the planar excess-stock comparison near line 150.
It passed standalone and also failed in instrumented runs of **both** the original and audited trees.
Capture the spec reporter alongside any custom reporter to retain the assertion and stack.
The checked sample counts and path digests were stable even when the measured fine gap equalled the coarse gap.
Disabling both Maglev and TurboFan produced a pass in one diagnostic run. This observation does not establish a cause.

For a separate check of this specific plane, use its equation `z = −8 + x/4` on the interior rounded motion samples.
Add the allowance and the cutter support, which is `r/4` for the flat tool and `r × (sqrt(17/16) − 1)` for the two spherical tips
using the tip radius. The contact point lies on the spherical part of this test's tapered cutter.
Maximum gaps in mm for fixed and adaptive paths respectively were 0.501500 and 0.004500 for flat,
0.470724 and 0.004724 for ball, and 0.426612 and 0.015430 for tapered ball.
The six path and NC hashes matched across revisions. This check supplements the original assertion.
Keep its 0.015 mm improvement threshold and the separate no-gouge guard unchanged. Resolve the intermittent measurement before an unconditional sign-off.

## Footprint

Counts use the Git blobs at the two revisions, before adding this report. Count physical lines, including a nonempty final line without LF.
The product source subset excludes vendored modules and embedded Wasm. Browser screenshots and test-only output directories are excluded from packages.

| Metric | Development | Audited |
| --- | ---: | ---: |
| Tracked files / text lines | 1,456 / 208,490 | 1,468 / 209,317 |
| Source files / lines across repository | 1,132 / 188,092 | 1,143 / 188,829 |
| Product source files / lines under src | 400 / 91,465 | 403 / 91,513 |
| Test source files / lines | 593 / 70,597 | 600 / 71,243 |
| Web files / bytes | 66 / 102,095,014 | 66 / 100,161,763 |
| Portable with manuals, files / bytes | 8 / 98,777,895 | 8 / 96,842,724 |
| Desktop frontend files / bytes | 426 / 98,478,612 | 429 / 98,480,538 |
| Windows debug executable, bytes | 76,569,600 | 76,569,600 |

Most added lines are tests. Consolidation reduced duplicated logic while total source size increased.
The portable HTML alone went from 33,572,643 to 31,637,472 bytes.
Holding translation code constant, the worker change saved 1,932,990 raw bytes per HTML.
Against A7, gzip level 9 sizes went from 11,545,135 to 10,917,035 bytes for portable and 3,552,519 to 2,924,408 for web.
The reconstructed calculation and fixture scripts matched their original bytes, 1,898,505 and 1,887,741 respectively.
The seven manuals account for 65,205,252 bytes per web or portable distribution.
Eleven repeated images serve the English and Turkish editions. The lazy object worker and the two separate QuickJS bundles
retain distinct deployment, trust and offline constraints. Do not infer that individual files can be deleted from text matches alone.

## Editor and startup

Use the [operation probe](operation-responsiveness.md) and the [baseline protocol](audit-25-baseline.md).
The main matrix covered 1, 10, 20, 30 and 50 operations after addition with light and 80,000-triangle models on both hosts.
There were three alternating pairs per setting and 30 cycles per page, including the first 1,500 cycles in the 3,600 total.
The 30 and 50 operation projects have ten active rows after addition. Each sample took the larger of two frame intervals.
These time intervals exclude GPU presentation. No new calculation workers were observed during pending edits.

| Median of ten scenario P95 values in ms | Add before | Add after | Confirm before | Confirm after |
| --- | ---: | ---: | ---: | ---: |
| Windows WebView2 | 62.95 | 62.20 | 63.85 | 63.10 |
| Web in Edge | 60.90 | 57.65 | 73.00 | 72.35 |

The 50 ms goal remains unmet. Before the audit, the main matrix already showed peaks of 173.8 ms on add and 199 ms on confirmation in Windows,
and 101.4 and 97.4 ms on the web. The audited peaks in the same matrix were 130.8 and 188.8 ms in Windows and 106.4 and 92.2 ms on the web.
Median post-collection JS heap across scenarios measured 37.05 to 32.61 MiB in Windows and 31.84 to 31.07 MiB on the web.
Heap readings do not measure total memory or establish a lasting saving.

A separate 540-cycle web follow-up checked three signals. Confirmation on the light 30-operation case reversed direction.
Opening on the light 50-operation case and starting an edit on the heavy 30-operation case exceeded the investigation threshold in five of six pairs each.
The follow-up included an original confirmation peak of 172.9 ms and an audited addition peak of 511.3 ms.
The two runs had large variability across unrelated actions and the cause remains unresolved.
Retain those observations as future UI work. No general latency gain or specific regression attributable to the audit was established.
The planned extended active calculation and simulation timing matrix was stopped at the operator's request. Prior evidence for camera, menus and cancellation
is limited to the earlier [live control checks](operation-responsiveness.md#during-computation-and-playback).

In the heavy 20-operation page, translation record creation fell from 2,336 to 203 at opening and from 6,010 to 3,600 in ten editing cycles in both Portuguese and English.
Those cycles still included 70 program renders, 110 material refreshes and 100 fixture overlay draws.
Investigate repeated preset parsing, reading parameters and repainting with unchanged input before considering any cache.
Keep stock invalidation, permissions, geometry and output validation independent of display optimizations.

In six offline pairs, median startup to the visible prompt was 999.8 to 937.8 ms for portable and 894.2 to 870.1 ms for the local web HTML.
First portable calculation response moved from 54.2 to 57.7 ms. In a separate 16-pair series with a 400 ms settling delay, it moved from 49.4 to 48.4 ms.
Different starting conditions and variance preclude a speed claim.

## Remaining checks and rollback

Windows debug, offline HTML and local web checks do not establish macOS, Linux, signed installer or production deployment compatibility.
No remote CI result belongs to this local tree yet. Before integrating, confirm the remote tip and candidate tree again.
Prefer reverting the smallest affected commit, newest first within a dependent group, and verify the affected contracts.
Keep recovery data, permission checks, review gates and historical fixtures. Never turn a failed safety assertion into a performance exception.
