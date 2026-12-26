# CAM Core

The shared Rust crate `oficina-cam-core` supplies geometry, toolpath,
simulation, image processing and NC routines as one offline WebAssembly
module. The JavaScript adapters call `camKernel()` from `src/cam/cam-kernel.js`.
The loader compiles the embedded bytes on first use per worker and creates
independent instances. The desktop host in `src-tauri` is a separate crate.

## Roughing and engagement

The 2D and 3D engagement, trochoidal and automatic planners share the Rust
stock index, continuous engagement check, tentative turn checks, wave estimates
and local frontier selection. Rust ranks candidates for one step length per
call and proves full swept passages against the stock. For 3D roughing,
Rust also clips the mesh at the cutting height, builds the projected
triangle BVH and evaluates nearest points and continuous segment clearances.
The controlled planners use an early-exit collision query at the same
clearance threshold. Conventional 3D
roughing with adaptive mesh resolution uses exact distances. JS still controls
step lengths, coverage, candidate sequencing, progress and output.

The browser, single-file HTML and Tauri WebView run the same WebAssembly code
inside the calculation worker. Only the compiled module is cached. Each stock
owns a separate instance, so overlapping levels, hybrid rechecks and rejected
layouts cannot see each other's cuts. A terminated worker releases its stocks.
There is no network request or per-point desktop IPC.

## Conventional roughing, Z contours and rest machining

The conventional 2D and 3D planners share the exact squared Euclidean
distance transform and marching squares implementation. Pocket offsets
must close. Z-level roughing also keeps open fronts and splits junctions.
The intersection order, tie handling and endpoint conventions are specific
to each planner. Conventional operations share the surface rasterizer with
parallel finishing. The legacy raster roughing operation uses the same
fixed-grid and adaptive surface queries.

* For 2D pockets Rust computes offsets, sweep coverage and residual connector
  candidates. JavaScript retains boundary certification and NC rounding.
* For 3D levels Rust builds the mask and connected components, tracks
  complete cells and partial boundary sweeps, and checks clearances, volume,
  retracts and residual material. JavaScript sequences levels, refines
  fronts, checks fixtures, selects entries and assembles the paths.
* Z-contour finishing intersects clipped mesh and CAD patches with each
  plane in Rust. It shares the surface and tool assembly queries with
  parallel finishing. JavaScript joins and orders certified segments.
* For rest machining Rust replays the exact prior motions with a conservative
  upper bound over every stock cell. Arcs use points on the actual circle.
  The worker exports an owned height array, independent of Wasm memory.

The Node-only switches OFICINA_POCKET_JS, OFICINA_CONVENTIONAL_JS,
OFICINA_Z_CONTOUR_JS and OFICINA_REST_JS select the respective reference
implementations when set to 1. Project files do not store these switches.

## Planar geometry, links and collision checks

* Rust indexes projected triangles and closed chains, clips covered edges,
  checks for crossings, measures signed point and continuous segment clearance
  and certifies whole support cells. It samples offset fields and traces
  isolines, including adaptive boundary splits at collinear overlaps. JS keeps
  the stable split order, input normalization, analytic CAD arcs, final
  refinement and NC rounding. A group of profiles shares one Wasm instance
  and scratch field, with separate edge trees for each contour.
* For local links Rust updates conservative stock heights and tests direct
  moves and retract heights. It also calculates machine timing and checks
  swept stock for controlled transfers. JS sequences candidates and applies
  the surface, area and fixture constraints before accepting a move.
* For fixtures Rust checks boxes and cylinders against the cutter, shank and
  holder along linear moves and rapid envelopes. JS supplies the arc segments
  and reports the first hit. Reach analysis shares the parallel finishing
  BVH for contact with the part and keeps the original JS classifications
  and handling of incomplete tool data. For planar walls Rust checks the
  true shank and holder radii against closed rectangles of uncut stock,
  including material left by earlier operations.

The individual reference paths can be enabled in Node with
`OFICINA_PLANAR_JS=1`, `OFICINA_LINK_JS=1`, `OFICINA_FIXTURE_JS=1` or
`OFICINA_REACH_JS=1`. The normal portable build embeds the kernel.
The geometry and stock checks retain their original budgets.

## V-carving, images, machine timing and NC output

The vector V-carve kernel checks closed-ring topology and nearby edges,
finds tangent disks, verifies swept segments and measures residual areas.
The host keeps SVG fill rules, exact CAD circles, angular sampling, ordering
and G54 quantization. The portable vector worker receives the embedded Wasm
bytes from the page when it starts.

Photo V-Carve uses Rust to limit depth along each scanline, preserve mask
clearance and build paths. Relief processing uses Rust for grayscale,
tone balance, smoothing, resampling, mesh generation and streamed binary STL
facets. Image decoding, interactive editing and saved sources stay with the
host. No Wasm view is serialized as project state.

With a machine profile, the timing kernel computes acceleration, axis limits,
junction speeds, lookahead and movement durations. The host enumerates the
same rounded commands used for playback and maps them to operations. The
legacy numeric feed-only interface still uses the constant-speed model.

Each NC export owns a streaming Rust writer. It consumes validated line,
rapid, plunge, arc and exact-stop events in bounded batches. G54 coordinates,
XYZ and IJK decimals, modal feeds, plane changes and end commands are emitted
in Rust for Mach3, GRBL and LinuxCNC. The decimal conversion uses the actual
binary64 significand to match Number.toFixed at half ticks. Timing reuses
the same rounding rule. JavaScript retains controller setup, program and
tool-change policy, preflight, comments, and the public iterator API.

For differential checks set OFICINA_VCARVE_JS, OFICINA_IMAGE_JS,
OFICINA_TIMING_JS or OFICINA_NC_JS to 1 in Node. These switches are
independent and are never written into a project.

## Material removal during playback

The main thread uses a separate instance of the same module for each live
simulation. JavaScript prepares the initial envelope or rest stock, bounds
the active cutter profile and advances the rounded motion timeline. Rust
evaluates each swept flat, ball, tapered-ball, drill or V-bit surface on the
display grid and accumulates the removed volume in row-major order. The
renderer reads a stable Float64Array view, so a sweep never copies the grid.
The reset snapshot stays outside Wasm. No allocations or memory growth are
allowed once the view has been returned.

Missing Wasm, manual stock objects and the Node setting
`OFICINA_SIMULATION_JS=1` use the JavaScript implementation. Run
`node tests/auto/kernel/simulation-kernel-parity.test.mjs` to compare both implementations,
including changes of tool, resolution, rest material and resets.

## Rebuild

The prebuilt module is checked in as `src/cam/cam-bytes.js`. Normal builds
need no Rust installation for this module. To regenerate it from the repository
root with Rust 1.94.0 and the wasm32-unknown-unknown standard library installed:

```sh
cargo test --manifest-path cam-core/Cargo.toml --lib --locked --offline
npm run build:cam-core
node tests/auto/kernel/cam-core-loader.test.mjs
node tests/auto/3d/roughing-stock-parity.test.mjs
node tests/auto/3d/roughing-stock-cache.test.mjs
node tests/auto/3d/roughing-hybrid-parity.test.mjs
node tests/auto/geometry/roughing-geometry-parity.test.mjs
node tests/auto/3d/roughing-passage-parity.test.mjs
node tests/auto/3d/roughing-ranking-parity.test.mjs
node tests/auto/3d/roughing-history.test.mjs
node tests/auto/kernel/cam-kernel-parity.test.mjs
node tests/auto/adaptive/adaptive-calculation-parity.test.mjs
node tests/auto/kernel/pocket-kernel-parity.test.mjs
node tests/auto/kernel/conventional-kernel-parity.test.mjs
node tests/auto/kernel/z-contour-kernel-parity.test.mjs
node tests/auto/kernel/rest-kernel-parity.test.mjs
node tests/auto/kernel/planar-kernel-parity.test.mjs
node tests/auto/core/planar-batch.test.mjs
node tests/auto/kernel/link-kernel-parity.test.mjs
node tests/auto/kernel/fixture-kernel-parity.test.mjs
node tests/auto/kernel/reach-kernel-parity.test.mjs
node tests/auto/kernel/vcarve-kernel-parity.test.mjs
node tests/auto/kernel/image-kernel-parity.test.mjs
node tests/auto/kernel/timing-kernel-parity.test.mjs
node tests/auto/kernel/nc-kernel-parity.test.mjs
node tests/auto/3d/rest-worker.test.mjs
```

The crate has no external dependencies. Commit source and generated payload
together. The loader checks ABI version 1 and falls back to JavaScript if
WebAssembly cannot start. A failure in an active calculation propagates to
the worker's existing error handler. It never resumes on a fresh stock.

## Numeric contract

- Keep coordinates, offsets and projected sector widths in f64. JS supplies
  the exact trigonometric tables and Mach3 coordinate rounding.
- Each proposed chord crosses the JS boundary as a unit. The kernel checks
  the same 180 angular bins and travel intervals. Unknown contact contributes
  to the load. Shortcuts require proof of clearance.
- Sweep IDs start at one. JS retains original endpoint references for hybrid
  turn restoration. A sweep contains six consecutive f64 fields in C layout.
  Refresh typed-array views after memory growth.
- Only previously proved chords of the current tentative revolution count
  toward its clearance. Resetting a trial leaves the accepted stock intact.

## Hybrid validation and stock memory

JS keeps the Mach3 planner, step-up fallback and exact-stop decisions. For
each proposed blend, Rust checks the same 181-sector windows, tangent rays
and margins. JS retries half and quarter turns in the original order. The
final annulus check uses 16 wedges with at most seven subdivisions. Custom
overlap predicates still use JS. Each hybrid instance receives the runtime's
trig values and sums only unresolved sectors in their original order.

A separate nominal index keeps the latest witness for each restoration. It
has no raster and cannot certify a move. Only the protected stock can do so,
after the planner locks the affected turns. Each stock allocates its raster
on the first accepted sweep. A tagged cache of up to 16,384 entries holds
candidate lists and last-witness hints. Collisions discard hints, never
accepted sweeps. A hint is rechecked for the exact query and margin.

The straight-cut check may end early when the angular budget already fits
and charging every remaining sector still satisfies the radial budget.
The bound adds the nonnegative widths in the original floating-point order.

## Passage, ranking and history

The clearance checks visit the original 108 probes and the same sequence
of subdivided squares. The rectangle proof checks the endpoint disks first
and uses up to 1,800 subdivisions/visits. A custom JS disk predicate still
runs at the endpoints. Extra tentative sweeps never enter the stock.

Directions are snapped in JS and scored in batches of up to 20. Equal
scores keep the input order. A compact ranking records a count and direction
indices for each length actually tried. Every selected move must still
pass the live collision and engagement checks.

Main levels share only a matching prefix of up to 100,000 stock events.
Keys use paged f64 coordinates, including the sign of zero. Hybrid checks
use a separate log. A mismatch invalidates the remaining prefix. The final
level needs no new log entries. Only operations with step-ups need the
list of accepted segments to rebuild the stock and coverage.

Each descending layer and its step-ups share limits of 250,000 rejected
proposals and 250,000 accepted segments. The operation report counts all
rejections, including cache hits. The guards on scheduled heights, geometry
queries and per-front work remain independent.

## Mesh projection

Each height owns its own Wasm instance. This keeps the previous level valid
during step-ups. Triangles are streamed in batches of 1,024 through a fixed
f64 buffer. Horizontal floors at the cutoff are machinable. A clipped facet
can be a quadrilateral, triangle, segment or point. Stable median splits,
right-first ties and strict comparisons preserve the nearest witness.

The 200,000 active-face limit applies per projection and the 250 million
primitive-check budget spans the operation. The latter counts actual visits,
including queries against a previous height. A collision can stop on the
first proven violation. Reaching a limit aborts the calculation.

## Parallel 3D finishing

Parallel finishing uses independent instances of the same offline Wasm
module. The support grid streams 1,024 triangles at a time. It keeps the
original cell, clipping and probe limits, rasterizing only if an envelope
or the fixed-resolution path needs actual cells. An exported envelope is a
copy, never a view into Wasm memory.

For tolerance-driven passes, Rust stores the source facets, planar STEP
facets, support planes and a balanced bounding volume hierarchy. The JS
adapter orders integer IDs with the original stable comparator to preserve
ties at shared boundaries. Each point query returns a height and its contact
witness. Each segment query checks the endpoints, vertices and interior edge
supports, with a bounded numeric fallback for nearly parallel edges. Row
certificates cover planes and parallel edges in both cardinal and oblique
frames. JS supplies the tool profile's trigonometric constants and owns the
arc budget. Analytic curved STEP contacts, recursive path refinement, clipping,
ordering, arc fitting, links and output stay in the existing planner.

Use `OFICINA_PARALLEL_JS=1` in Node to compare with the reference implementation.
When Wasm cannot initialize, the same reference is used in the browser.
Once calculation starts, errors are propagated instead of replacing state.
Run `node tests/auto/3d/parallel-surface-parity.test.mjs` and `node tests/auto/3d/parallel-grid-parity.test.mjs`
to compare contacts, margins, row certificates, budgets, envelopes and NC output.

Fixed-resolution parallel finishing still samples one height per call by
default. For a private in-process replay, import `parallelGridReplay` from
`src/cam/3d/parallel-grid.js` and call
`generate(model, p, undefined, {[parallelGridReplay]: {size: 1024}})`.
The symbol key does not survive project serialization or worker messages.
Only compatible Wasm grids use this option. Adaptive passes are unchanged.
Each block reuses triangle scratch for ordered f64 XY pairs and then heights.
An optional `signal` is checked at block boundaries. A synchronous worker
cannot process queued messages mid-pass, so worker termination still applies.

Run `node tests/auto/3d/parallel-grid-batch.test.mjs` for exchange and output
parity. Run `node benchmarks/parallel-grid-benchmark.mjs` to compare scalar
and 256, 1024 and 4096 pairs per block on a generated strip with long passes.
Each mode runs in its own Node process with one cold and five warm generations.
Peak RSS covers the process through generation. Separate runs measure block
preparation, calculation, copy-out and Node worker termination. These timings
do not measure interactive WebView latency or establish a default speedup.

## Multi-model layout

Each distinct orientation exposes its projected triangles once. The assembly
kernel builds a pair of spatial indexes for overlap and minimum-gap queries.
Translations are query parameters, so a rectangular pattern shares its source
index. The same test checks a cutter sweep or the full XY bounding rectangle
of a rapid against another part. Contact without overlap is allowed in a
zero-gap layout. Machining checks always account for a positive clearance.

The browser and desktop use the same optional Wasm module for transformed
mesh bounds and visible-depth picking. Small meshes use JavaScript directly.
The JS adapter limits the number of resident indexes, never serializes
pointers and falls back to JS if Wasm is unavailable. In Node,
`OFICINA_ASSEMBLY_JS=1` selects the reference implementation. Run
`node tests/auto/kernel/assembly-kernel.test.mjs --bench` to check parity and time repeated
queries with warm indexes, followed by a complete fill of a 150 × 100 mm
sheet with Ø24 mm rings and a 1 mm margin and gap. The fill includes
building the indexes from fresh input and verifies identical placement.
Both tests exclude rendering, toolpath generation and machining.

## Compare a saved project

Use a single-operation .ofcam project with an experimental roughing strategy.
Run the following in separate Node processes (PowerShell 7 or a POSIX shell).

```sh
node benchmarks/cam-kernel-benchmark.mjs --js pocket.ofcam > reference.json
node benchmarks/cam-kernel-benchmark.mjs --compare reference.json pocket.ofcam
```

The runner checks SHA-256 signatures of points, links, stops, feeds, statistics
and complete Mach3 output. It measures generation time in milliseconds and
peak process RSS in KiB before NC export. Use repeated runs on an idle
machine to estimate speedups. `OFICINA_CAM_CORE_JS=1` selects the reference
engine in Node. The legacy flag `OFICINA_ROUGHING_JS=1` is also accepted.
This setting has no effect on saved operations.

For a 3D comparison against the previous Rust stock kernel with JavaScript
mesh queries, run the first command with `--js-geometry` instead of `--js`.
That switch also works as `OFICINA_GEOMETRY_JS=1` in Node.
