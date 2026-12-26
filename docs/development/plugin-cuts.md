# External XYZ operations

The desktop and HTTPS editions support one local operation family, `orthogonal-raster/1`. Its output is a complete proposal of compensated flat-mill centre lines in model millimetres. The host owns selection, motion, collision checks, simulation and manual NC review. Guest code cannot open a file, call a post, change the project, approve output or address a machine. The portable build and shipping MCP configuration do not offer this operation.

## X1 desktop candidate only

Keep the [host policy](../../src/desktop/mcp-xyz-policy.js) empty in distributed builds pending X2 and qualification. In a disposable desktop candidate, return up to eight reviewed records with `{calculation, generation, signal, cutter}`. Pin the complete `calculationIdentity` of the independently reviewed signed contract, including entry and helper hashes, plus the exact active catalog generation. Supply a stable host-owned `AbortSignal` per approval and abort it on withdrawal. Pin only the eight numeric fields of `cutterFields` from the reviewed setup. Do not generate approvals from installed packages or project, guest or client data. The [desktop adapter](../../src/desktop/mcp-xyz.js) checks the editor registry, live lease and physical setup again before using a pin.

Use the isolated DXF example below in an active, unassisted tab without saved operations, inherited stock or pending edits. A contract 2 session with project changes enabled requests `get_capabilities` with scope `prepare`. Only eligible entries appear in `candidates`. Discovery runs no guest code. The STEP pilot and legacy strategies retain their own contracts.

1. Send the listed `operation` as `candidate` and include `catalogVersion` in `begin_draft`. Use the exact project, setup and base revision. Keep the negotiated policy and a fresh intent per mutation.
2. Read `get_operation_schema` with the draft tuple, `operation` and `catalogVersion`. Pass `propose_plan` that catalog version and one row in `operations` containing `operation`, the returned `selectionRef` and `parameters` with explicit metric `pitch` and `depth`. The host resolves both loops, the cutter, feeds, origin and machine.
3. Call `validate_plan`, then `apply_plan` and `calculate_operations` with the returned plan ID, single operation ID in `operationIds`, catalog version and current draft revision. Poll `get_job` at the submission revision. A successful result reports the path count and an opaque ID. No path coordinates, stock, project edits, commit, post, NC, physical approval or rotary execution are available from this draft.
4. Run `node --test tests/auto/mcp/xyz-candidate.test.mjs` with the Rust target below. Change the signed helper while a worker runs. Expect stale work, discard it and repeat discovery with a fresh approval and plan. Compare the complete accepted result and every motion against the local editor. Verify that revocation invalidates polling and replay, blocks dependent output and leaves independent native drilling usable. These checks establish software behavior only. They do not qualify a real tool, material or machine.

## Reproduce the reference

Build the application first. With Node.js 24 and a Rust toolchain that already includes `wasm32-unknown-unknown`, create a new package directory outside the application build.

```sh
node sdk/plugins/crosshatch-example.mjs trial
node sdk/plugins/package.mjs verify trial/js.ofplugin
node sdk/plugins/package.mjs verify trial/wasm.ofplugin
node sdk/plugins/package.mjs verify trial/hybrid.ofplugin
node --test tests/auto/core/plugin-cuts.test.mjs
node tests/browser/plugin-cuts-browser.cjs
```

The [builder](../../sdk/plugins/crosshatch-example.mjs) creates three updates of the same operation, signed by one disposable P-256 key. It also writes source manifests, sources, compiled modules, a test fingerprint and `region.dxf`. Use the same generated files in fresh profiles on both editions. A new invocation generates a different publisher key. End users only need the signed packages. The optional browser test uses Playwright Core, `CAM_BROWSER` and an existing site build (`CAM_SITE` or `site/`). It exercises real navigation and cancellation during a delayed worker launch and simulation.

1. Open Settings → Plugins, inspect `js.ofplugin` and verify the test publisher fingerprint. Use the local installation flow. Keep ordinary project and machine settings separate from the guest.
2. Import `region.dxf` into an empty XYZ tab. Choose millimetres, thickness 5 mm, zero margins and G54 with the lower-left origin, X+ and top Z zero. Select the native Mach3 post, clearance-height retract and no extra options. The example project machine has a 28 × 35 mm holder.
3. Choose **Crosshatch** in the operations ribbon. Check outline #0 (32 × 24 mm) and protected island #4 (X 12–20, Y 8–16 mm). The form uses metric values even for inch NC. Review the unlinked centre-cutting flat mill, diameter and shank 4 mm, flute 8 mm, stickout 20 mm, clearance Z 5 mm, 500 mm/min feed, 100 mm/min plunge and 12,000 rpm. Set pitch 3 mm and depth 1 mm. These are software test inputs only. Verify actual stock, material, tool, feeds and equipment independently.
4. Calculate and simulate. The centre lines begin at (2.1, 2.1, −1) and run through (29.9, 2.1, −1). The row at Y 8.1 ends at X 9.9 and resumes at X 22.1. The second family runs along Y. Expect 25 paths, 99 moving segments, one spindle dwell and approximately 157.59 s and 673.69 mm³ removed at standard simulation quality on the default machine. The sampled stock is for visualization. Collision checks use entire segments.
5. **View code** shows the staged manual program. The panel shows the work origin, orientation, stock and assembly. Review the instructions, physical limits and NC before checking the confirmation. Export re-stages the program, compares every byte with the reviewed text and consumes the confirmation. Do not run this software fixture on equipment.
6. Close the review and install `wasm.ofplugin`, then repeat with `hybrid.ofplugin`. Expect identical centre lines, simulated stock, time and NC with unchanged setup, units and language. Editing parameters, closing the panel, switching projects or invalidating the active package discards the temporary review. Cancel remains available during calculation and playback.

To repeat this review later, choose **Keep in project** after calculation and save the project. [External operation recovery](plugin-recovery.md) explains the locked tree row, reinstall and update flow. The original DXF remains embedded. Closing the panel discards the result and any NC confirmation.

## Signed operation and geometry

Use a unique operation ID and action ID within a signed package. The installation ID, signed manifest digest, package and algorithm versions, action entry, helper versions and generation identify a calculation. Keep the operation ID stable across updates. A hidden, missing, changed or revoked action cannot authorize results.

Declare `xyz` and `ribbon` capabilities, a local ribbon contribution targeting `operations`, an unscoped version 1 action with input `region` and output `cuts`, and one matching schema 1 XYZ operation. Use `mode: "xyz"`, `family: "xyz"`, `mounts: []`, `unit: "mm"`, an explicit algorithm version and `maxPoints` between 8 and 96. Only operations with this signed strategy qualify for the editor.

```json
{
  "kind": "orthogonal-raster/1",
  "compensation": "tool-center/1",
  "parameters": {
    "pitch": {"unit":"mm","min":0.1,"max":10,"initial":3},
    "depth": {"unit":"mm","min":0.01,"max":5,"initial":1}
  }
}
```

The host validates two closed, axis-aligned rectangular outlines in the accepted native drawing, exactly eight straight edges, no additional contours, approximations, gaps or ambiguous joins. The outer box must span the model. Use a dedicated setup with one flat stock layer, zero margins, a known holder and an unrotated DXF. Other setups may share the document. A grid origin may use any of nine stock or model points, four XY orientations and either top reference. The setup must map to a 0.001 mm grid. Missing assembly data, pending edits, existing operations, stock history, assisted projects and incompatible posts or options block the calculation.

The [SDK region encoding](plugin-sdk.md) carries exactly six XYZ triples, in this order.

| Index | Values in mm |
| --- | --- |
| 0–1 | Outer minimum and maximum XY, Z zero |
| 2–3 | Island minimum and maximum XY, Z zero |
| 4 | Cutter diameter, pitch, negative cut depth |
| 5 | Additional radial gap, stock thickness, clearance Z |

This fixed geometric strategy has no material-dependent logic. No identifiers, raw drawing, library, machine settings, fixture data, feeds or controller commands enter the guest. Depth must leave at least 0.1 mm of stock and flute clearance. Stickout must exceed flute length by at least 0.1 mm. Pitch must be at most 80% of diameter. Dimensions use integer micrometres, diameter an even number of micrometres. Host limits still apply if the signed editor allows a larger range.

## One complete response

Return `{kind:"cuts",unit:"mm",paths:[[[x,y,z],[u,v,z]],...]}` using the standard [planner or helper ABI](plugin-sdk.md). Do not emit a header, feeds, links, compensation codes or machine moves. Subdivide neither a path nor the response. Use radius plus the supplied gap once to inset the outer rectangle and expand the island conservatively in both axes. Start horizontal lanes at the minimum safe Y, increment by pitch up to the maximum safe Y inclusive, then use the same rule for vertical lanes. A lane meeting the expanded island, including its boundary, must cover both remaining intervals. The guest controls the cutting direction of each interval and the order of the two sides. Lane order and complete coverage remain mandatory.

* [JS](../../sdk/plugins/example/js-raster.js) calculates and clips both families in isolated QuickJS.
* [Rust](../../sdk/plugins/example/raster.rs) implements a standalone `planner/1` compiled with `--cfg planner`. It performs all compensation, spacing and splitting without QuickJS.
* [Hybrid](../../sdk/plugins/example/hybrid-raster.js) builds untrimmed compensated lanes in JS. It appends each pair of endpoints to the six input triples and calls the required `raster.clip` function of the same Rust source compiled as `helper/1`. The helper replaces intersecting lines with two safe intervals. For the fixture, 17 untrimmed lanes become 25 paths. The standalone binary input is 148 bytes, the helper input 964 bytes and each binary response 1,304 bytes.

The full intermediate input must fit 84 points and the signed maximum. The final response must fit the signed maximum, at most 48 two-point paths. These bounds intentionally stay inside the existing worker quotas. The cumulative 16 KiB transfer and 6 KiB output limits can reject a smaller job. The proposed larger CAM task budgets are unqualified. The Node regression reports measured bytes, calls, compute time and elapsed time for each engine on the local host.

## Host checks and limitations

The [adapter](../../src/plugins/plugin-cuts.js) verifies the exact record shape, finite coordinates, full lane coverage, ordering, depth, swept cutter envelope, axial clearance of shank and holder, and configured fixtures. Every move uses the engine's vertical plunge, linear cut, full vertical retract and transfer at clearance. The clearance plane must lie above all configured fixtures plus their clearance and 0.1 mm. The fixture query uses a further 0.001 mm collision allowance. The adapter checks native motion after work-coordinate transformation and independently decodes the complete staged Mach3 G20 or G21 program, including directed inch rounding. It requires G40, G49, G61, G54 and the expected linear commands, speeds, dwell and stop. Any difference from canonical native output, including comments, fails review.

The shared manual output gate checks known travel spans, fixture and holder identity, stock and project state. The review binds in-memory drawing and model identities, physical settings, setup, tab, project generation and revision to the accepted result. The host checks the active package before showing code, before download and after the desktop picker. There is no automatic tool change. The first motion assumes an already mounted tool at a safe starting position. Machine coordinates of G54, initial approach from the actual machine position, controller configuration, tool measurement, material suitability and unmodelled obstacles remain operator responsibilities. A clean simulation establishes no machine authorization.
