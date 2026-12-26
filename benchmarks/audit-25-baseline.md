# Issue 25 · A0 regression baseline

Reference commit `c362c77f58e9a716e0b1f6a3b595e2bc8aa049df`, Git tree `32dd40917c4bbf24e32d9fa31404857b306a6f39`.
The 33 tracked fixtures have tree ID `c137b5d0b4ccc6a5a03abd0503103137d7771aa5`. Keep [expected CAM results](../tests/fixtures/cam-reference.json) fixed.
Windows x64 10.0.26200, Core i7-13620H (16 logical CPUs), 16 GiB installed, Node 24.21.0, Edge and WebView2 159.
Power plan observed at A0 review: Balanced. Record it again for each run. The original logs do not establish the power plan.
Embedded Wasm SHA-256 `b62671724995d773b010653a6c816ad21cc7b74d5e8ac0a49607b3d7f886db86`.

## Reproduction

Use a clean disposable checkout, synthetic data, fresh profiles and a distinct Tauri debug app ID. Disable automatic updates for the test.
Use loopback only, with no live equipment or services. Keep logs and build inventories outside the checkout. Start at the repository root.
Follow [the prerequisites](../CONTRIBUTING.md) for Rust, Tauri, Playwright Core and `CAM_BROWSER` (configure Playwright after `npm ci`).
Leave both `OFICINA_CAM_CORE_JS` and `OFICINA_ROUGHING_JS` unset for the Wasm runs.

```powershell
git status --short --branch
git rev-parse HEAD "HEAD^{tree}" "HEAD:tests/fixtures"
powercfg /getactivescheme
npm ci
npm test
node --test --test-concurrency=1 --experimental-test-coverage --test-coverage-include="src/**/*.js" --test-coverage-exclude="src/vendor/**" "tests/auto/**/*.test.mjs"
npm run build
npm run portable
npm run manual
npm run desktop:prepare
npm run test:portable
npm run test:rust
npm run test:tauri
npm run test:browser
node benchmarks/cam-reference.mjs
node tests/helpers/operation-ui.mjs ../audit25-empty-fixtures
```

Record clean output before tests add screenshots. Compare sorted relative paths, bytes and SHA-256 per file.
Web: 66 files / 102,095,014 bytes. Portable with manual: 8 / 98,777,895. Desktop frontend: 426 / 98,478,612.
Serial Node: 1,407 passes in 485 files (1,221.87 s elapsed). V8 coverage: 72,760/79,678 lines, 43,553/46,866 branches, 8,015/8,453 functions.
Rust: 42/42. Tauri: 45/45 with loopback after 11 socket failures in the restricted run. Portable: startup and 9/9. Browser: eight journeys.
[CAM reference](cam-reference.md): five cases, cold and warm, all ten fingerprints matched in 29.30 s total. Under concurrent load the warm heavy case took
2,423.44 ms to calculate, 170.17 ms to post and 1,579.43 ms to prepare the display. Process peak RSS reached 501.7 MiB. Repeat before inferring a gain.
Independent A0 control under lighter load matched all ten fingerprints. Warm heavy: 1,304.37 ms calculation, 2,169.13 ms to ready, 531.33 MiB peak RSS.

## Editor control without intentional concurrent load

Use the [packaged-page probe](operation-responsiveness.md#how-to-repeat) at 1440 × 880 on the 80,000-triangle relief.
Load each file in a fresh page. After Grid and the expected row count appear, wait 650 ms, collect garbage, wait 150 ms and run 30 cycles.
Use 19 active rows for heavy19 and 9 for heavy49 before adding. Collect again after 1,250 ms. No new workers appeared in the 120 control cycles.
SHA-256 for heavy19.ofcam is `05d6e970181e2cf36f716c70f1d124f51e6d0b7ff57f1b645bf5ee9ddf8409d5`.
SHA-256 for heavy49.ofcam is `c3d73d9b6439bdafe7e57b15ac309943a3ed96dc632db97f6930d01c2ae720d8`.

| Host | Total after add | Add P50 / P95 / max (ms) | Commit P50 / P95 / max (ms) | JS heap before / after (MiB) |
| --- | ---: | ---: | ---: | ---: |
| Web | 20 | 23.7 / 33.1 / 37.7 | 31.4 / 41.6 / 44.8 | 38.35 / 44.01 |
| Web | 50 | 23.5 / 32.9 / 33.4 | 27.8 / 38.8 / 39.6 | 35.95 / 40.01 |
| Desktop | 20 | 28.7 / 44.4 / 49.1 | 35.0 / 49.1 / 49.2 | 39.85 / 45.51 |
| Desktop | 50 | 28.8 / 40.2 / 45.2 | 29.1 / 38.0 / 38.4 | 37.45 / 41.42 |

Nearest-rank P95 uses the larger of the first two frame gaps. It excludes GPU presentation. Heap growth alone cannot establish a leak.
Keep the 300 cycles with concurrent work separate. Desktop commit P95 reached 83.3 ms at 20 operations in that series.

## Mutation controls

Run `node tests/auto/<suite>.test.mjs` unchanged first, then once per row in a fresh process. Use a Node `module.registerHooks` load hook
to replace one unique match in memory. Confirm the hook ran and inspect the failure. A timeout or loader error is inconclusive.

| ID | Suite | Single change | Local baseline |
| --- | --- | --- | --- |
| M01 | kernel/cam-core-loader | Accept ABI ≥ 1 instead of exactly 1 | Survived |
| M02 | kernel/cam-core-loader | Count completion before invocation returns | Survived |
| M03 | kernel/simulation-kernel-parity | Freeze stock revision | Detected at checkpoint 3/108 |
| M04 | postprocessors/safe-retract | Skip preflight before first yield | Detected by 3/10 cases |
| M05 | mcp/plate-comparison | Allow equality at the processing limit | Detected |
| M06 | mcp/plate-comparison | Use minimum gain or uncertainty, whichever is lower | Detected |
| M07 | mcp/plate-comparison | Compare every trial to the initial reference | Detected |
| M08 | projects/project-persistence | Reject exactly 10,000 valid slots | Survived |
| M09 | projects/project-persistence | Skip duplicate slot ID check | Survived |
| M10 | projects/project-persistence | Append without replacing the previous slot | Detected |
| M11 | projects/project-persistence | Leave latest pointer stale on deletion | Detected indirectly by DataError |

## Acceptance and rollback for A0–A9

At each step record revisions, risk, commands, duration, before/after results and retained tests. Require independent diff review and reruns.
A0 fixes the reference. A1 must retain all seven detections and catch M01, M02, M08 and M09. Prove equivalent fault detection before replacing tests.
For A2–A9 preserve recovery data, permissions, review gates, compatibility and tolerances. Limit contract changes to approved recovery and MCP fixes.
Compare ordered moves, units, G54, tools, cumulative stock and exact NC bytes per controller, with cache on/off, forced JS and confirmed Wasm. Freeze variable fields.
For latency compare three alternating baseline/candidate pairs, 30 cycles each at 1/10/20/30/50 operations, light and heavy, idle, calculating and simulating.
Target P95 below 50 ms per action. Investigate median P95 increases above max(3 ms, 5% of baseline), time or RSS increases above 5%, and existing misses.
Stop on unexplained failures, security changes or any material repeatable regression. Never adjust expectations to hide a mismatch.
Revert only approved commits of the affected step, newest first, using `git revert <commit>`. Preserve unrelated work and repeat the last accepted checks.
Windows results leave Linux and macOS unqualified. Simulation provides no machine qualification. No signing, publishing or CNC transfer is part of this protocol.
