# Level 1 rotary plugins

Desktop and HTTPS support two separate parametric reviews and a native editor chooser. The [SDK](plugin-sdk.md) supplies only the signed strategy and candidate geometry. The host owns the machine, stock, coordinate transforms, links, validation, simulation and post. Portable HTML and MCP have no rotary plugin command.

## Reproduce the software fixtures

Build the app and site first. Use Node.js 24 and a Rust toolchain with the `wasm32-unknown-unknown` target. The [builder](../../sdk/plugins/rotary-example.mjs) creates a disposable publisher key and writes six packages to a new or empty directory. Use fresh test profiles and the **same files** on each edition. The end user needs no compiler.

```sh
node sdk/plugins/rotary-example.mjs trial
node sdk/plugins/package.mjs verify trial/indexed-js.ofplugin
node sdk/plugins/package.mjs verify trial/cylinder-wasm.ofplugin
node --test tests/auto/core/plugin-rotary.test.mjs
```

1. In Settings → Plugins inspect and install `indexed-js.ofplugin` and `cylinder-js.ofplugin`. Check the publisher against the test fingerprint from the build. Each independent package has three signed releases, JS 1.0.0, Rust/Wasm 1.1.0 and hybrid 1.2.0. A fresh invocation makes a different key.
2. Start in a new XYZ tab with no imported model, saved operations, fixture list, stock history, draft or assisted session. Choose Mach3, G54, output mm, clearance height and no extra post options. Use the default project rotary machine for preview. **Example hardware blocks download.** The temporary review uses its own cylindrical blank. It leaves the model, tab, native workbench and original setup untouched.
3. In Operations choose **Six grooves** or **Cylinder band**. Review the sign, stock Ø38 × 100 mm, axial span 40 mm, depth 1 mm, flat centre-cutting tool Ø4 mm, Ø4 shank, 8 mm flute, 20 mm stickout, Ø28 × 35 holder, clearance 5 mm, 500 mm/min feed, 100 mm/min plunge and 12,000 rpm. Set one quarter turn for the band. These are software fixtures. Never use the sample dimensions as measurements or run these files on equipment.
4. Calculate, rotate the main camera and simulate. The panel shows a developed view with 0° at the upper seam. Playback samples the native 3D stock and shows the tool tip in G54. Cancel closes the review and stops work. For the default machine, compare the following results at standard quality.

| Review | Expected motion | Time | Approximate removal |
| --- | --- | ---: | ---: |
| Six grooves | Six stopped angles from 0° to 300° in 60° steps, axial endpoints ±18 through ±13 mm | 158.36 s | 775.65 mm³ |
| Cylinder band | One constant-depth line through axial stations −18, 0, 18, 0, −18 mm, ending at 90° | 23.91 s | 331.94 mm³ |

5. View code. Verify G54 at the cylinder centre, Z18.000 at depth, common lift Z34.275 and the selected output letter. Compare negative angles and positive angles. Repeat with the native machine mounted along Y. B/Y emits B unless the operator explicitly selected A as the output address. DDCS 3.1 cannot emit B. This external review accepts only Mach3 and rejects every DDCS combination before generating bytes. Existing native posts retain their own rules.
6. For a software-only test of the download gate use an isolated test profile with a complete simulated measured assembly and 38 mm jaw opening. Keep the four jaws, chuck, tailstock, safety margin and holder from the fixture. In real use enter independently verified dimensions only. View code, check the setup and limitations, then confirm and export. Any parameter or setup edit, tab change, hidden action, revocation, package update or closure invalidates the review. The host stages and verifies the complete program again, compares every byte and checks authority after the desktop picker.
7. Repeat separately with `indexed-wasm.ofplugin`, `cylinder-wasm.ofplugin` and then both `-hybrid.ofplugin` updates. With identical values, machine, language and sign, the three implementations must agree on paths, stock removal, elapsed machining time and NC. Verify that disabling a package during calculation or playback discards the result and leaves the native project unchanged.
8. In the native indexed workbench, apply the stock and choose **Rotary editors** from the indexed package. Select a face or another eligible strategy. In the continuous workbench repeat for roughing and finishing. Only one native editor opens per choice. Confirm tool, source, stock and dependencies there. Native operation creation, calculation, sequencing, stock reconstruction, save and reopen follow the ordinary native path. No package code applies an operation.

## Signed contract

Declare capabilities `ribbon` and the exact family below. Contribute a local button targeting `operations`, an unscoped version 1 action and one schema 1 operation, mode `rotary`, unit `mm`, with an explicit algorithm version and at least one supported mount from `A/X` and `B/Y`. Keep package, action and operation IDs stable across releases. Only a signed strategy enables a command. Old rotary metadata without a strategy stays inert.

| Family | Strategy kind | Action input → output | Signed maxPoints |
| --- | --- | --- | --- |
| `rotary.indexed` | `indexed-flutes/1` | `faces` → `cuts` | 12–96 |
| `rotary.cylinder` | `cylinder-band/1` | `cylinder` → `cuts` | 5–96 |
| `rotary.native` | `native-editor/1` | `none` → `message` | 1, no geometry |

For cuts, sign `compensation: "tool-center/1"` and exactly two strategy parameters, `span` and `depth`. Each carries `unit: "mm"`, minimum, initial and maximum as `min`, `initial`, `max` in 0.01–50 mm. Host constraints still apply. Use 0.002 mm increments for length, stock and cutter diameters and span, 0.001 mm for remaining linear fields, and integer speeds. The blank is 60–300 mm long and 20–80 mm in diameter. Span must exceed cutter diameter by over 10 mm. Each end reserves jaw depth plus safety margin and 1 mm. Depth must fit the flute with 0.1 mm clearance and stay within one eighth of blank diameter. Cutter diameter cannot exceed one quarter of blank diameter. Stickout exceeds flute length by at least 0.1 mm.

The input is exactly two mm triples, `[[span, cutterDiameter, -depth], [length, stockDiameter, arc]]`. A zero arc identifies indexed slots. Otherwise arc equals π × stock diameter × quarter turns / 4. The host alone retains the sign, physical mount, output letter, hardware, post, feeds, authorization and job identity. Return one complete `{kind:"cuts",unit:"mm",paths:[...]}` record. Every point has three finite numbers. Set h = (span − cutter diameter) / 2, once.

* Indexed paths occupy slots 0–5 in order. Slot i contains two local points `[-(h-i), 0, -depth]` and `[h-i, 0, -depth]` in either traversal direction. Each slot shortens the groove by 1 mm at each end. The host resolves each local centre against the fixed pivot and commands the signed absolute angle i × 60°. Every transfer and index occurs at full clearance.
* The band has one path of five points. Axial coordinates are `[-h,0,h,0,-h]` or the reflected sequence. At station j the developed coordinate is arc × j / 4 and Z is −depth. Only floating-point noise below 10⁻¹⁰ mm is snapped to the exact station. The seam starts at zero. One to four quarters produce 90° to 360° of monotone signed travel. A full turn finishes at the seam without angular rollover. The host requires a continuous drive and an inverse-time post. Every cutting block carries G93 feed, followed by G94 before retract.
* The native strategy has only `kind`. Its [JS action](../../sdk/plugins/example/editors.js) takes no project input and returns one message with a JSON array of unique native editor IDs. The host intersects the proposal with the active workbench, source and setup. Invalid IDs and pending stock edits block the handoff. Editor labels and the operator's selection belong to the host.

[Pure JS](../../sdk/plugins/example/js-rotary.js) and the [standalone Rust planner](../../sdk/plugins/example/rotary.rs) independently construct compensated geometry. The [hybrid](../../sdk/plugins/example/hybrid-rotary.js) appends six untrimmed half-extents or five developed vertices to the original triples. The required Rust helper applies the radius and constructs the ordered output. Standalone binary input is 52 bytes. Hybrid inputs are 196 and 172 bytes respectively. Binary output is 316 or 128 bytes. The separate JS editor action never runs during the indexed Wasm calculation. Existing cumulative SDK limits remain in force.

## Validation and retention

The [adapter](../../src/plugins/plugin-rotary.js) checks the entire batch, known travel spans and signed angular limits. The native planner checks the complete fixture and mounted tool against the swept motion. The host audits rounded native segments, index stops, plunge and lift, timed G93 blocks, axial feed and angular rate. The native cylinder ceiling of 500,000 moves includes links and retracts. The Node suite drives a 250,000-point input directly through the native planner so the final retract exceeds the ceiling. The signed strategies have much smaller independent quotas.

The shared manual gate enforces the native hardware verdict, current identities, and a single exact Mach3 G21 program. The adapter verifies comments and independently matches the executable block sequence. Direct NC, arbitrary simultaneous paths, variable depth or radius, multiple turns, extra operations and mixing cylindrical and surface operations are excluded. Physical work-offset location, actual tool measurement, safe initial position, drive behavior, material, clamping and unmodelled obstacles still require operator verification. Simulated stock is approximate.

The external review is transient. The in-memory recipe distinguishes signed operation and helper versions, machine configuration, values, frame and source identities from calculated geometry. No external operation or derived toolpath goes into a v2 project, undo history or autosave. Closing a tab requires recalculation. Dependency-aware project storage and restoration remain separate work. Historical `rotaryA` and `workbench` fields retain their original meanings. Missing orientation still means A/X.
