# Shared roughing kernel

The 2D and 3D engagement, trochoidal and automatic planners share the Rust
stock index, continuous engagement check, tentative turn checks, wave estimates
and local frontier selection. The existing JavaScript planner still controls
geometry, clearance, candidate order, coverage, linking, progress and output.
Conventional roughing and legacy pilot-based operations keep their original
code paths.

The browser, single-file HTML and Tauri WebView run the same WebAssembly code
inside the calculation worker. Only the compiled module is cached. Each stock
owns a separate instance, so overlapping levels, hybrid rechecks and rejected
layouts cannot see each other's cuts. A terminated worker releases its stocks.
There is no network request or per-point desktop IPC.

## Rebuild

The prebuilt module is checked in as `dist/roughing-bytes.js`. Normal builds
need no Rust installation for this module. To regenerate it from the repository
root with Rust 1.94.0 and the wasm32-unknown-unknown standard library installed:

```sh
cargo test --manifest-path roughing-core/Cargo.toml --lib --locked --offline
npm run build:roughing
node roughing-stock-parity.test.mjs
node roughing-kernel-parity.test.mjs
node adaptive-calculation-parity.test.mjs
node rest-worker.test.mjs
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

## Compare a saved project

Use a single-operation .ofcam project with an experimental roughing strategy.
Run the following in separate Node processes (PowerShell 7 or a POSIX shell).

```sh
node roughing-kernel-benchmark.mjs --js pocket.ofcam > reference.json
node roughing-kernel-benchmark.mjs --compare reference.json pocket.ofcam
```

The runner checks SHA-256 signatures of points, links, stops, feeds, statistics
and complete Mach3 output. It measures generation time in milliseconds and
peak process RSS in KiB before NC export. Use repeated runs on an idle
machine to estimate speedups. `OFICINA_ROUGHING_JS=1` selects the reference
engine in Node. This setting has no effect on saved operations.
