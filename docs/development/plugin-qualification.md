# Qualifying the six SDK examples

Use the same twelve signed files on every candidate. Keep the exercise offline and in simulation. An accepted example demonstrates a software path only. It gives no approval to machine a part, publish a plugin or ship a host.

## Freeze before signing

Use a clean test checkout, Node.js 24, installed dependencies and Rust 1.94.0 with `wasm32-unknown-unknown`. Only the author needs the compiler. Run these commands at the repository root. Use a new output directory under an existing parent, outside all distributions. Treat the builds and the evidence directory as trusted local test inputs. The test imports host modules from the recorded paths.

```sh
npm ci
npm run test:plugins
npm run desktop:prepare
npm run build
node tests/qualification/plugins.mjs ../trial desktop-dist site
node tests/qualification/plugins.mjs --test ../trial
node tests/qualification/plugins.mjs --check ../trial
```

For an installed candidate, finish the desktop build and stage the exact HTTPS publication first. Supply the matching frontend directories and append paths to the executable, installers, resource directories and portable HTML to the **first** Node command. Include only regular files and directories. Keep profile data outside those paths. Compare the deployed site and installed resources with that baseline and check platform signatures independently. Never rebuild between phases. For each installation, update, rollback and removal, run `--check` again. A changed inventory, missing file, altered envelope, signature error or unavailable compiler during authorship fails the exercise.

The [guest build regression](../../tests/auto/core/plugin-guest-build.test.mjs) compares the eight qualification modules and three diagnostic modules in two different directories. The [compiler wrapper](../../sdk/plugins/compile.mjs) keeps local source paths out of Rust panic locations. Compare guest bytes across runs with the same toolchain. Fresh keys and signatures change the envelopes.

The [runner](../../tests/qualification/plugins.mjs) checks that the embedded CAM Core matches across builds, has no imports and returns kernel version 1. It writes `frozen.json` with OS, tool versions, core hash and per-file SHA-256 inventories **before** building any guest. A disposable P-256 key signs all six families in memory. The runner checks every package for both editions and validates the module ABI. Keep the printed fingerprint separately and compare it with the author’s record before trusting the first installation. Standalone demo commands use different keys for the same publisher namespace. Use a new profile for each independently generated set.

Keep `packages.json` for file hashes, manifest identities and publisher fingerprints. The successful test writes `results-*.json` with build and package hashes, update pairs, restored identities, input hashes, deterministic path and program hashes, duration, removed volume and transfer results. Preserve the original records separately from the local trial. The files include local paths. Redact those paths before sharing logs. The [CI test](../../.github/workflows/plugin-qualification.yml) also rebuilds the locked offline [CAM Core](../../cam-core/README.md), compares the checked-in payload and runs the [loader checks](../../tests/auto/kernel/cam-core-loader.test.mjs) for a single compilation per loader and separate memory.

## Run the packages

Keep the localized help cache outside the frozen application inventory. Switching help languages must not change installed plugin fingerprints, grants, the active project or any MCP session permissions. Verify the bundled help and digest list as part of the desktop build.

Start each host in an empty disposable profile. In **Settings → Plugins**, review the signed version and scopes. Listing and installation must leave guest execution idle. Use each family alone, remove it, then reinstall the highest accepted release of each family together. The package files below are relative to the trial directory.

| Family and files | Required observation | Deliberate failure |
| --- | --- | --- |
| [PCB](plugin-vectors.md) · `pcb/pcb.ofplugin` | Import both supplied layers. Check one outline, two traces and four holes. Inspect the first two centers with `50,0` and expect 50 mm. Recalculate native work after removal. | Enter `probe` in Centre distance. The worker must deny the importer’s private `rectangle` export even inside a catch block. |
| [Crosshatch](plugin-cuts.md) · `crosshatch/{js,wasm,hybrid}.ofplugin` | Select the outer loop and island of `region.dxf`. Compare 25 clipped paths, simulated stock and the full Mach3 program. | Cross the protected island with the cutter or replace the active release during calculation. |
| [Indexed](plugin-rotary.md) · `rotary/indexed-{js,wasm,hybrid}.ofplugin` | Check the six ordered faces, origin, full retracts and final 300° position on A/X and B/Y. | Remove a face or limit travel below the final angle. |
| [Cylinder](plugin-rotary.md) · `rotary/cylinder-{js,wasm,hybrid}.ofplugin` | Without DXF, check the seam, fixed depth, direction, 90° endpoint and G93 on both mounts. Reopen before a fresh review. | Change depth mid-path, request five quarters or choose an unsupported post. |
| [Blocks](plugin-connectors.md) · `connectors/blocks.ofplugin` | Save and reopen a project, compare its exact SHA-256 and observe one private call per block in each direction. | Replay a PUT receipt, then reject an oversized expansion before opening a tab. |
| [Plain](plugin-connectors.md) · `connectors/plain.ofplugin` | Repeat the same journey with identical project bytes and zero codec calls. | Cause a revision conflict, interrupt a write and revoke access. Reconcile an uncertain write before retrying. |

Use signed updates in order for every cut family. Versions 1.0.0, 1.1.0 and 1.2.0 select JS, standalone Wasm and hybrid execution respectively. At each transition try a modified manifest, a storage failure and a concurrent stale write. Confirm the last intact version before continuing. After a successful update, explicitly roll back, run that previous implementation again and verify direct downgrade is refused. Reapply the exact signed update. Repeat [recovery in a copy](plugin-recovery.md) when the algorithm changes. A previous preview cannot authorize a new download.

## Evidence and remaining host checks

The [Node exercise](../../tests/qualification/plugin-host.mjs) loads each distribution’s catalog, store, verifier, runtime, action and object workers, recipe validator, cut adapters and rotary modules. It supplies in-memory IndexedDB and desktop IPC boundaries, simulated gestures and an [object service](../../tests/helpers/plugin-object-service.mjs) without DNS or sockets. The site inlines its engine. Both passes therefore use the frozen desktop engine and project reader as a common comparison fixture. The rotary fixture models measured hardware for software regression. Keep example hardware warnings and output blocks intact in the application.

A local run on Windows NT 10.0.26200 x64 with Node 24.21.0, Rust 1.94.0 and host sources at `acc12bb` passed 99 focused checks with no skips. Both Node adapter passes agreed exactly on all five cut cases, including after rollback and reinstallation. At the default fixture settings, duration and removed volume rounded to three decimals were 157.585 s and 673.690 mm³ for XYZ, 158.363 s and 775.652 mm³ for indexed faces, and 23.909 s and 331.938 mm³ for the cylinder. Each rotary mount has its own expected NC hash. The two object adapters restored the same 140,000-byte fixture with three codec calls per direction for Blocks and zero for Plain.

| Group | Automated evidence | Desktop evidence still required | HTTPS evidence still required |
| --- | --- | --- | --- |
| W1 · Distribution | Signed inventory, common pin, unchanged frontend hashes and any supplied artifacts | Match signed installer, executable and installed resources | Compare actual served assets before and after each phase |
| W2 · Installation | Six update transitions per edition, failed commits, rollback, stale tokens, erased store and fresh trust | Interrupt an on-disk commit or migration and recover on restart | Exhaust actual quota, race tabs, clear site data and reinstall |
| W3 · Execution | Denied private call, suspension, fresh work and [JS cancellation](../../tests/auto/core/plugin-runtime.test.mjs) plus [Wasm probes](../../tests/auto/core/plugin-sdk.test.mjs) | Suspend the webview and revoke from another window during a job | Freeze and resume a tab, revoke elsewhere and deliver a late result |
| W4 · Permissions | Scoped refusal, conditional writes, digest, expansion and [authorization faults](../../tests/auto/core/plugin-connectors.test.mjs) | Exercise a controlled HTTPS destination and native cancellation. Desktop rejects the external sign-in example. | Test real CORS, blocked popup, incorrect return, expiry and discarded credentials |
| W5 · Portability | Five serialized hybrid projects, missing package validation, fresh recalculation and [independent setup edits](../../tests/auto/projects/plugin-recovery.test.mjs) | Open the HTTPS copy, edit an independent setup, save and return | Repeat in reverse, checking order, stock links, opaque bytes and absent permissions |
| W6 · Parity | Native trace after removal and [full path, time, volume and program comparison](../../tests/qualification/plugin-machining.mjs) | Repeat on installed hardware profiles, record all four PCB editors | Run the actual inline engine, repeat both mounts and investigate any difference |
| W7 · Output | Last authorization loses `stockFrom` independence. Staged output becomes invalid. [Local output tests](../../tests/auto/postprocessors/local-output.test.mjs) cover last-file and handoff failures. | Exercise native picker, batch cancellation, legacy export and rotary MCP restriction | Check actual download, legacy routes and portable HTML without plugin installation |

For each row and host record system, browser or webview version, build hash, profile, package hash, input, expected and observed result, recovery and evidence location. Record failures and skipped checks explicitly. Run Windows, macOS and Linux desktop and Chromium, Firefox and Safari over HTTPS separately. The Node run establishes no platform support claim. A security failure on any supported target blocks joint release. Keep startup and performance comparisons separate from this functional exercise.
