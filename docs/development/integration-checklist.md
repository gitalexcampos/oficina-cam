# Integrated CAM regression and rollback (X2)

Use simulation, disposable profiles and copies of public inputs. Keep controllers disconnected. Record each case's host, OS, browser or webview, profile, build and package hashes, input, expected and observed outcome, recovery and evidence path. Mark failures and omissions explicitly. A skipped prerequisite leaves that check open.

## Repeat on a clean candidate

Use Node 24, Rust 1.94.0 with `wasm32-unknown-unknown` and the [desktop prerequisites](../../CONTRIBUTING.md). Run sequentially from the root. Set up the [local browser driver](../../CONTRIBUTING.md) **after** `npm ci`. Finish tests that regenerate the desktop frontend before freezing files.

```sh
npm ci
npm test
npm run test:rust
npm run test:tauri
node benchmarks/cam-reference.mjs
npm run build
npm run portable
npm run manual
npm run desktop:prepare
npm run test:portable
npm run test:browser
node tests/browser/recalculation-navigation.cjs
node tests/qualification/plugins.mjs ../trial desktop-dist site portable-output/Oficina-CAM.html
node tests/qualification/plugins.mjs --test ../trial
node tests/qualification/plugins.mjs --check ../trial
```

Use a new trial directory. Include the actual desktop binary, installer and resources in the initial inventory when available. Repeat `--check` after every host exercise. Record the [W1–W7 matrix](plugin-qualification.md) per host, including failures of updates, permissions, cancellation, cross-edition recovery and final handoff. Run every signed family alone and together. Reuse the same envelopes for both hosts.

| Boundary | Required observation |
| --- | --- |
| Manual CAM and guests | [C5](../../tests/auto/core/plugin-cam-isolation.test.mjs) lists 20 enabled workbenches without running a guest. Force JS CAM, run a real signed Wasm helper, install a failing update and run another publisher's package. Facing and P01 retain [B0](../../benchmarks/cam-reference.md) fingerprints. With WebAssembly absent the guest is unavailable and manual facing still works. |
| Desktop MCP | Start disabled in a fresh profile. With explicit local opt-in, check authentication, read-only access, cancellation and expiry. The default XYZ qualification list stays empty. Repeat the [candidate-only test](../../tests/auto/mcp/xyz-candidate.test.mjs) with helper replacement and revocation. Require fresh plans, no stale results, no rotary offer and no MCP NC or artifact access to NC, including [inactive rotary tabs](../../tests/auto/rotary/rotary-nc.test.mjs). Repeat the [P01 comparison](../../benchmarks/plate-comparison.md) with extensions installed. |
| Manual output | [A8](../../tests/auto/postprocessors/local-output.test.mjs) checks order, unchecked predecessors, separate tools, multiple setups, last-file failure and the final picker handoff. The [browser check](../../tests/browser/rotary-loader-browser.cjs) changes a stock link after staging. Require stale handoff, legacy output, new preview and download to fail, then recompute an independent preview. Compare complete web and offline NC. Portable has no plugin installer. |

## Desktop help and G54

- Compare unsigned packages built on the same runner from the candidate and its main baseline. Record installed payload and compressed sizes separately. Verify every desktop manifest against the seven release documents using [check-manuals](../../scripts/release/check-manuals.mjs). Hashes for an unsigned comparison cannot replace validation of signed updater artifacts.
- In disposable profiles exercise first launch, an upgrade retaining a localized preference, offline restart, reconnect, interrupted transfer and a corrupt cache. Check search, chapter links, printing and return to the project. Distinguish browser transport fixtures from native execution.
- Pick a displaced top hole on a rotated part, retain a nondefault Z and check mm and inch output. Reopen, verify that ambiguous rims leave the origin untouched, recalculate and compare simulation and NC positions. Do not use machine motion for this check.

## Rollback drill

1. Preserve the candidate, prior known-good build, inventories, original projects and recovery data separately. Stop MCP, cancel work, close other tabs and reconcile uncertain connector writes before retrying. In **Settings → Plugins**, use safe mode. Confirm the actions disappear and native work still calculates. Roll back the affected package, leave safe mode and run the restored version. Reject an older file install. The [previous slot is consumed](plugin-installation.md). Never reuse a preview, grant or output approval.
2. For a host switch, prepare separate clean copies of X1 (`6913109`) and P10 (`8defb84`). Build each with its own lockfiles. Use fresh desktop test profiles. On X1, then P10, then X1, recalculate a native project and open a copy of a [locked XYZ project](plugin-recovery.md). Deny MCP NC, hide the external project from MCP and require explicit reinstall of the identical signed package and a fresh review. Compare the complete local preview with the original. Verify original input and distribution hashes again. Keep B1's MCP NC denial in any desktop fallback.
3. Exercise an older reader separately in a disposable browser profile. Generate native fixtures with `node tests/helpers/operation-ui.mjs ../fixtures` in a new directory. On the candidate, install the hybrid example, calculate the nine rows of `demo9.ofcam` and save a native-only copy. Keep a separate version 48 project containing an XYZ recipe. Record the catalog generation and package identities. Switch only the served files to the pre-change site (`65a3a3f`) on the same isolated origin, bypass caches and reload. Recalculate the native copy, then try version 48. Require rejection without losing the nine ready rows or changing tabs. Switch back, reload, compare the catalog, reopen the recipe and confirm no guest ran. Never downgrade a file by editing its version.

## Local observations and outstanding gates

See [integrated measurements](../../benchmarks/integration-qualification.md) for the tested application revision, comparisons and limits of the Windows data.

On Windows 10.0.26200 x64, Node 24.21.0 and Rust 1.94.0, the X1 application passed the two frozen adapter runs with 12 signed files and four unchanged inventories. The embedded core SHA-256 began `b62671724995d773`. Windows debug WebView2 159, Edge 159 and Firefox 162.0.2 reached catalog generation 30 after updates, removals and reinstalls, then recalculated nine native operations. The isolated desktop loopback test retained 40 tools, denied NC and offered no unqualified XYZ operation.

The signed helper rollback recovered 1.0.0 after failure of 1.1.0. The isolated Windows debug sequence used X1, the P9 host retained by P10, then X1 again. All three runs denied MCP NC, recalculated nine operations and restored the same local XYZ preview after reinstall (SHA-256 prefix `2e5fbd53dc507e`). No installer downgrade or live profile migration was exercised.

The Edge 159 packaged web and offline tests agreed on the complete facing program. The modular frontend check used desktop CSP without a native bridge. The same-origin browser rollback preserved the native version 2 project and catalog, rejected version 48 on the older site and restored the locked recipe with no guest launch. The first harness run stopped on duplicate dialog handling. The corrected run completed.

**Release remains unqualified.** Require installed, signed desktop evidence on Windows, macOS and Linux and deployed HTTPS evidence on Chromium, Firefox and Safari. Keep actual storage, provider, picker, client interoperability, machine profiles, independent geometry and physical checks open wherever untested. The [paired operator study](../../benchmarks/plate-comparison.md) remains separate. Any critical false approval, stale authorization, unsafe motion, ignored restriction, unexplained path or NC difference, or security failure blocks release.

For performance, compare the baseline with empty and 20-enabled idle profiles, assistance off. Use the same machine, model, camera, resolution, stock, post and settings. Alternate at least 30 pairs per scenario and environment. Separate cold, warm and workbench return. Report median and P95 with paired 95% bootstrap intervals. Upper bounds must be within 5% for startup and resident memory, 2% for native calculation and export, 3% for simulation preparation and frames. A lower bound above target fails. Extend samples when intervals cross a target. Separate first activation, copies, compilation, calculation, validation, publication, peak memory, CAD and remote costs.

Repeat [editor and playback probes](../../benchmarks/operation-responsiveness.md), including cancellation, tab switches, repeated close and recovery. Require zero guest execution on discovery, orphan jobs, persistent leaks or stale publications. Keep optional rendering, asynchronous display, worker reuse and geometry caching off by default. Before enabling them, require equivalent complete motion and NC, [40,000-segment rendering](../../benchmarks/path-renderer.md) at a median of at most 3 ms with context-loss recovery, and heavy-result delivery pauses below 50 ms at P95. Never relax validation or resolution to meet a timing target.
