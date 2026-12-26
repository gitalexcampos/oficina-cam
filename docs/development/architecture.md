# Oficina CAM architecture

The same JavaScript modules power the web app, single-file portable edition and Tauri desktop frontend. All three editions use CAM Core, a Rust crate compiled to WebAssembly for geometry, machining, simulation, image processing and NC calculations. A separate Rust crate handles native desktop integration through Tauri.

## Where to make a change

| Area | Source | Starting points |
| --- | --- | --- |
| Startup and interface | [app](../../src/app), [ui](../../src/ui), [translations](../../src/i18n) | [HTML entry](../../src/index.html), [application](../../src/app/app.js), [workspace](../../src/ui/workspace.js) |
| Model and image input | [importers](../../src/importers), [images](../../src/images), [geometry](../../src/geometry) | [model import](../../src/importers/model-import.js), [vector session](../../src/images/vector-session.js) |
| Project storage and multiple models | [projects](../../src/projects), [assembly](../../src/assembly) | [project format](../../src/projects/project.js), [model assembly](../../src/assembly/assembly.js) |
| Tools, machines and fixtures | [tools](../../src/tools), [machines](../../src/machines), [safety](../../src/safety) | [tools](../../src/tools/tool-library.js), [machine profiles](../../src/machines/machine-profile.js), [fixtures](../../src/safety/fixtures.js) |
| Toolpath generation | [CAM](../../src/cam), [workers](../../src/workers) | [engine](../../src/cam/engine.js), [calculation worker](../../src/workers/worker.js), [2D](../../src/cam/2d), [3D](../../src/cam/3d), [adaptive](../../src/cam/adaptive), [rotary](../../src/cam/rotary) |
| Verification and output | [simulation](../../src/simulation), [postprocessors](../../src/postprocessors) | [stock simulation](../../src/simulation/simulation.js), [program assembly](../../src/postprocessors/program.js), [controllers](../../src/postprocessors/post-processors.js) |
| CAM Core | [Rust sources](../../cam-core/src) | [WebAssembly loader](../../src/cam/cam-kernel.js), [build and parity checks](../../cam-core/README.md) |
| Shared application API | [application](../../src/application) | [project access](../../src/application/project-access.js), [operation registry](../../src/application/operation-registry.js), [calculation jobs](../../src/application/calculation-jobs.js), [local release](../../src/application/local-release.js) |
| Extensions and assistants | [plugins](../../src/plugins), [desktop MCP](../../src/desktop/mcp-app.js) | [package validation](../../src/plugins/plugin-package.js), [runtime](../../src/plugins/plugin-runtime.js), [MCP tools](../../src/desktop/mcp-tools.json) |
| Native integration | [desktop modules](../../src/desktop), [Tauri](../../src-tauri) | [desktop bootstrap](../../src/app/desktop-bootstrap.js) |

On first use, `camKernel()` decodes the embedded bytes and compiles the WebAssembly module. Each worker caches its own compiled module. Each call creates a separate instance so callers can keep their stock data independent. If initialization fails, the loader returns `null` for callers that support a JavaScript fallback.

The [internal ABI check](../../scripts/build/cam-core-abi.mjs) compares Rust and Wasm function exports against the same list of names. It requires version 1, exported memory and no imports. It does not check parameter types.

## Shared behavior

- **Authorization and calculation.** UI, plugins and desktop MCP share project, operation and output services where applicable. Preserve the caller, revision, grant and job identity at every boundary. A plugin grant cannot enable MCP or authorize local release. The [P01 planner](../../src/application/plate-plan.js) prepares a private pocket and drilling draft. Review, calculation, simulation and [release checks](../../src/application/plate-release.js) remain separate. A simulation report cannot waive missing machine evidence.
- **Origin.** [Hole selection](../../src/geometry/origin-holes.js) works in oriented model millimetres. It prefers STEP topology and reuses the [mesh bore checks](../../src/cam/2d/future-drill-caps.js) for non-CAD models. Commit existing custom XY values through the normal setup invalidation path. Recheck placement after a model change.
- **Recovery.** IndexedDB and desktop storage use the same [recovery index](../../src/projects/recovery-index.js). At 10,000 slots, an existing copy can be replaced. Adding a slot fails with `RECOVERY_INDEX_FULL` before writing the copy or index. Older versions could leave 10,001 valid slots with a matching `latest` pointer. In that case, callers can list and read copies, but must explicitly remove an existing slot by ID before saving again. Neither adapter evicts a copy automatically. Both retain the pre-tab `legacy` copy under its original storage key.
- **Desktop MCP.** The [adapter](../../src/desktop/mcp-app.js) and lazy V2 host use the same [error mapping](../../src/application/input-failure.js) before and after host activation. Unknown codes become `INVALID_ARGUMENT`. V2 requests never fall back to legacy handlers.
- **Plugin packages.** The [offline SDK](../../sdk/plugins/package.mjs) reuses parsed files for guest compilation. It still passes the original package text to the [canonical verifier](../../src/plugins/plugin-package.js) separately for each declared edition.
- **Geometry.** The JavaScript paths for 2D contours and adaptive 3D share [squared distance to the nearest excluded grid cell](../../src/cam/boundary-distance.js). Callers apply the square root and grid spacing when they need physical distance.
- **NC preview.** The application calls `checkedOutputTarget(true)`, which uses the same [output staging](../../src/application/local-output.js) as export. [`stageNcText`](../../src/postprocessors/tool-files.js) keeps up to 180,000 characters per preview but consumes the full stream so validation can still reject the final move. The UI calls `output.check()` before displaying the result.

## Source paths and public URLs

Use native relative imports between source files. The [shared asset catalog](../../scripts/build/sources.mjs) maps each runtime filename to its source. The development server and desktop build expose stable URLs such as `/app.js` and `/worker.js`. Their on-disk locations are `src/app/app.js` and `src/workers/worker.js`. OpenCV keeps its versioned vendor path. The desktop backend embeds the private MCP tool catalog directly from `src/desktop/mcp-tools.json`.

1. Pick a unique runtime filename across `src/`, including capitalization. Keep static ESM imports on individual lines. The desktop and development adapters rewrite these imports to public URLs, and the portable builder removes them when composing the bundle.
2. Reference Worker and HTML assets by public URL. Keep relative dynamic imports in the same directory as their target. Update the [portable builder](../../scripts/build/portable.mjs) when introducing a new module or worker, including any separate worker scope it needs.
3. Keep rotary features behind the [rotary loader](../../src/cam/rotary/rotary-loader.js). Update its asset list for new lazy modules. The web build splits CAD, OpenCV and rotary code. The portable HTML embeds their payloads for offline use.
4. Run `npm run test:build`, the affected domain tests and the distribution checks in [CONTRIBUTING.md](../../CONTRIBUTING.md). The build test checks script locations, relative dependencies and public worker URLs.

Dynamic paths also include the desktop adapter's import of `./mcp-model-input.js` and that host's import of `./mcp-xyz.js`. The portable calculation and fixture workers share immutable script bytes in a Blob. Each has its own URL, message handler, Wasm memory and cancellation lifecycle.

## Build inputs and outputs

| Command | Entry | Generated output |
| --- | --- | --- |
| `npm start` | [Development server](../../scripts/development/serve.mjs) | Local HTTP on port 4173 |
| `npm run build` | [Web build](../../scripts/build/build-pages.mjs) | `site/` |
| `npm run portable` | [Portable builder](../../scripts/build/portable.mjs) | `portable-output/Oficina-CAM.html` |
| `npm run manual` | [Manual renderer](../../scripts/build/build-manual.mjs) | Eight manuals in `portable-output/` |
| `npm run desktop:prepare` | [Desktop builder](../../scripts/build/build-desktop.mjs) | `desktop-dist/` with English, a packaged reader and `manual-editions.json` |
| `npm run build:cam-core` | [CAM Core builder](../../scripts/build/build-cam-core.mjs) | [Checked-in WebAssembly payload](../../src/cam/cam-bytes.js) |

The [desktop builder for manuals](../../scripts/build/build-desktop-manuals.mjs) removes scripts from the documents and normalizes line endings, including embedded text examples. The [desktop session](../../src/desktop/desktop-manual.js) coalesces requests, discards stale responses and retries. The [native commands](../../src-tauri/src/manual.rs) only accept editions pinned by the executable, check every cached read and replace a file atomically after verification. The installed reader controls the sandboxed page. Web and portable builds still generate all eight standalone manuals. Russian UI uses English help.

The [release scripts](../../scripts/release) handle packaging metadata and artifacts. [Assets](../../assets) and [license notices](../../licenses) are source inputs. Third-party browser components retain their own notices under [src/vendor](../../src/vendor).

## Documentation and validation

The [manual sources](../manual) are grouped by language. English, Portuguese, Spanish, Polish and Turkish have chapter modules. German, Italian and French each have an edition module. Shared material, localized screenshots and example drawings are in [shared](../manual/shared), [screenshots](../manual/screenshots) and [examples](../manual/examples). Keep release archives under [releases](../releases) and project screenshots under [docs/screenshots](../screenshots).

The [automatic tests](../../tests/auto) mirror functional areas. Offline bundles have [separate checks](../../tests/portable). [Browser scenarios](../../tests/browser) cover real interaction. [Benchmarks](../../benchmarks) measure performance and can require a reference checkout or a specific model.
