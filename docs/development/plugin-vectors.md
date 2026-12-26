# Oficina PCB and native vector editors

Use this SDK 1 example to test a signed workbench on HTTPS and desktop. The example reads a **synthetic pair** only. It has no Gerber or Excellon parser and provides no machining qualification. All numbers below are software regression inputs. Keep the exercise in simulation.

## Reproduce the workflow

Freeze the host builds first. In a checkout with Node.js 24 and installed dependencies, choose an empty directory outside the builds.

```sh
node sdk/plugins/pcb-example.mjs pcb-demo
node sdk/plugins/package.mjs verify pcb-demo/pcb.ofplugin
node --test tests/auto/core/plugin-vectors.test.mjs
```

The [builder](../../sdk/plugins/pcb-example.mjs) prints a fingerprint and writes the editable source, manifest, signed package and three small input files. The signing key is disposable. Run once and use the **same** package in clean profiles on both hosts. Check the publisher fingerprint independently in Settings → Plugins before installation. The portable HTML has no installation path.

The [six-family qualification](plugin-qualification.md) also builds a PCB variant with a required private Wasm helper. Its importer checks the outline perimeter. Its **Centre distance** command accepts two comma-separated offsets in mm. Enter `50,0` for the two lower centers. Enter `probe` to attempt the reader-only function and verify the host rejects the action. The inspection has no access to the project.

1. Start in XYZ with an existing document. Note its setup, camera, saved operations and pending edits. Select **Oficina PCB** in the workspace chooser. The workbench is a view on that tab. Its command group and panel disappear when you leave it.
2. Choose **Import board**. Select `board.pcbxy` for `layout` and `board.pcbdr` for `holes`. Choose **Inspect drawing**. Verify the 60 × 40 × 1.6 mm drawing, lower-left origin, positive X to the right and positive Y upward. Review every layer, path, center and diameter. The first two centers are 50 mm apart. Cancel once and check the original tab.
3. Repeat and choose **Import in new tab**. This creates an ordinary XY drawing in its own XYZ setup. Click the layer, profile and center-distance buttons to highlight features. **Clear highlight**, changing tabs, leaving the workbench and disabling the package release the temporary view. Switching back rebuilds the table from the current native drawing.
4. Open and review one native editor at a time. Save each draft through the ordinary editor or discard it. A pending edit blocks another proposal. The host opens a draft only and keeps native validation, tool selection, simulation, calculation, save and NC review separate.

| Command | Native editor and profiles | Initial lower limit relative to model top |
| --- | --- | --- |
| Trace paths | Trace on open paths 4 and 7, depth 0.1 mm | −0.1 mm |
| Drill smaller holes | Simple drill, Ø1 mm, centers (5, 5) and (55, 5), IDs 10 and 11 | −0.8 mm at tip |
| Drill larger holes | Simple drill, Ø2 mm, centers (5, 35) and (55, 35), IDs 12 and 13 | −0.8 mm at tip |
| 2D profile | Outside of the closed outline, ID 0 | −0.8 mm |

The board has zero margins and the initial upper reference is stock top. The defaults stop inside the material. The drill diameter comes from the selected native circles. A suggested unused T number has no library binding. Check the actual tool, geometry and limits. Fill in flute length, RPM and feed explicitly. For the automated simulation only, enter 5 mm, 3000 rpm and 60 mm/min respectively. The native drill editor uses the same feed for plunge. Leave reach and shank diameter unspecified in this fixture. No library record is updated.

5. Recalculate, simulate and save the native project. Remove the package, reopen the file and recalculate. Verify the operation order, parameters, paths and simulation. Returning to the original tab must preserve the previous view and work.
6. For a separate reuse check with the package installed, import `pocket.dxf` through the native DXF chooser in another tab. Select millimeters and 6 mm thickness. In Oficina PCB choose **2D pocket**. Review the single 40 × 30 mm boundary and 1 mm fixed depth. Compare the same conventional 2D roughing operation in XYZ.

## Host contract

* Request `workbench`, `importer` and `geometry` for a JS action with `files` input and `geometry` output. A single signed importer binds the action to one required file per role. Extensions are unique across roles. The example allows 1024 bytes for layout, 768 for holes and 1536 total. The adapter ceiling is 3072 bytes, subject to the existing 4096-byte text limit after JSON encoding. It checks the full selection before reading, then checks received lengths, strict UTF-8 and duplicate contents. The guest receives only an object encoded in `input.text` mapping each role to its text.
* The [reader](../../sdk/plugins/example/board.js) accepts compact JSON that round-trips through `JSON.stringify`, with matching part IDs and explicit frame. The role markers are `paths/1` and `centers/1`. Unknown fields, including extra cutouts, are rejected. A scope-free guest returns a single `message` carrying JSON. It receives no document, view, filename, path or handle.
* The [host validator](../../src/plugins/plugin-geometry.js) accepts exactly `unit`, `origin`, `axes`, `thickness`, `outline`, `traces` and `holes`. Use millimeters, `lower-left`, `+X+Y`, one explicitly closed counterclockwise axis-aligned rectangle from (0, 0), open XY polylines and [x, y, diameter] triples. The bounded initial contract excludes islands, touching or intersecting geometry and centers whose circles reach the boundary. The native reader reconstructs each profile before approval. The host draws the preview and checks the catalog, tab, setup, revision and document generation through the final outgoing autosave flush.
* Request `workbench` and `native` for a JS action with input `none` and output `operation`. Return a message such as `{"kind":"message","text":"{\"operation\":\"drill\",\"version\":1,\"selection\":\"smaller\"}"}`. The [editor registry](../../src/application/operation-registry.js) allows only `trace/open`, `drill/smaller`, `drill/larger`, `profile2d/outline` and `contours2d/outline`. The [selection service](../../src/application/selection-service.js) resolves current native geometry. Drill requires exactly two diameter groups. Pocket requires a single noncircular closed profile. The workbench inspector is limited to 256 segments, 64 simple profiles and 4096 sampled points. These commands do not expose an MCP strategy or start a rotary job.
* Both actions require JS, an empty scope set and a local workbench. Signed [helper/1](plugin-sdk.md) grants can expose individual functions using bytes, measurements or regions. The same helper inventory can serve two actions with disjoint grants. The standard example uses JS alone. The regression adds a real Wasm module and verifies that the inspection action cannot call the reader's private export even inside a catch block.
* The accepted drawing, profile references and physical operations use normal project serialization. The plugin owns no undo history, saved geometry or result. To abandon an import, close its new tab. To discard an unaccepted edit, use the native editor. Temporary decorations and permission state never enter the project.

## Evidence

The [Node regression](../../tests/auto/core/plugin-vectors.test.mjs) runs the distributed QuickJS worker, invalid file and topology cases, authorization failures and project round trips. It compares paths, motion, simulated stock and in-memory Mach3 output. For conventional pockets it counts successful nonempty returns from both `pocket_field` and `pocket_level` and compares the JS fallback. These tests run without a compiler or network.

For the full UI comparison use the [browser prerequisites](../../CONTRIBUTING.md) and a frozen web build. Set `CAM_SITE` to that build's site directory if it is outside the checkout. Run `node tests/browser/plugin-vectors-browser.cjs`. The [test](../../tests/browser/plugin-vectors-browser.cjs) intercepts requests locally in a clean Chromium profile. It opens real editors and checks the preview on two viewport sizes. After removal, it rebuilds the four operations from an independently specified DXF using native screen picks and repeats the pocket. It compares parameters and tool numbers, paths, simulation duration, removed material, final stock digest and in-memory Mach3 output. It never sends NC to a machine. Record browser, platform, package identity and build separately for each tested edition.
