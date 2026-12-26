# Contributing to Oficina CAM

Use Node.js 24 and run commands from the repository root. See the [architecture guide](docs/development/architecture.md) for a map of the code. The [developer guide](GUIDE.md#run-the-source) also covers Windows and desktop prerequisites.

## Run the application

```sh
npm ci
npm start
```

Open [the local development server](http://127.0.0.1:4173/). Reload after changing a file. Restart the server after adding, deleting or renaming a module so it can rebuild its list of public URLs. The checked-in WebAssembly module is ready for normal JavaScript development.

## Find the right tests

Run `npm test` for all self-contained Node regressions. To check one area while editing, use a command such as `npm run test:2d`, `npm run test:3d`, `npm run test:rotary`, `npm run test:simulation` or `npm run test:build`. Run `npm run` to list all groups.

Add a regression as `tests/auto/<domain>/<feature>.test.mjs`. Node discovers it automatically. Each file runs in its own process. Some tests prepare the desktop frontend, so avoid building desktop artifacts in the same checkout during the suite. If a new domain is needed, add its focused command to `package.json`.

[Shared helpers](tests/helpers) include isolated DOM doubles (`operation-dom.mjs`), extraction of real application functions and bindings (`app-source.mjs`), and an independent flat-tool sweep calculation (`flat-sweep.mjs`). Both storage adapters use `recovery-index-cases.mjs` for boundary cases. For portable tests, `portable-workers.mjs` reads the actual Blob parts from the generated HTML.

| Check | Commands | Prerequisites |
| --- | --- | --- |
| Web and eight manuals | `npm run build` | Installed npm dependencies |
| Portable HTML and manuals | `npm run portable` and `npm run manual` | Installed npm dependencies |
| Portable regression tests | `npm run test:portable` | Current web and portable builds |
| Browser smoke tests | `npm run desktop:prepare` then `npm run test:browser` | Current web and portable builds, Chromium and Playwright Core |
| CAM Core (Rust) | `npm run test:rust` | Rust toolchain |
| Plugin SDK | `npm run test:plugins`, then [frozen qualification](docs/development/plugin-qualification.md) | Install Rust 1.94.0 and `wasm32-unknown-unknown` to include every guest |
| Desktop backend | `npm run test:tauri` | Rust and [Tauri prerequisites](GUIDE.md#build-the-desktop-application), local loopback for integration tests |

Browser tests are optional for a normal checkout. Use a local Chromium-based browser. The following PowerShell example installs the test driver without changing the dependency manifest or lockfile. Adjust the browser path to your system.

```powershell
npm install --no-save --package-lock=false playwright-core
$env:CAM_BROWSER = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
npm run build
npm run portable
npm run desktop:prepare
npm run test:browser
```

Browser checks exercise startup, all eight manuals, language changes, the OpenCV worker, default rotary setup, safety limits and on-demand loading. Screenshots and other evidence belong in ignored output directories. Use the individual scripts under [tests/browser](tests/browser) for scenarios that need specific projects.

If desktop help or the manual renderer changes, run `npm run desktop:prepare`, then `node scripts/build/build-desktop-manuals.mjs ../trial-manuals` and `node tests/browser/desktop-manual.cjs desktop-dist ../trial-manuals`. This offline browser test substitutes the transport. Check the native cache and upgrade separately.

Before qualifying a combined desktop, web and portable candidate, run the [integration checklist and rollback drill](docs/development/integration-checklist.md).

After editing Rust code in `cam-core/`, rebuild the embedded WebAssembly with `npm run build:cam-core` before running `npm run test:kernel` and the affected operation tests. See the [CAM Core notes](cam-core/README.md) for the toolchain, parity checks and benchmark methodology.

## Keep changes reproducible

For audit #25, see the [baseline and acceptance criteria](benchmarks/audit-25-baseline.md) and [recorded results](benchmarks/audit-25-results.md).

- Put small redistributable inputs in [tests/fixtures](tests/fixtures) and shared parsers or model builders in [tests/helpers](tests/helpers).
- Keep tests requiring private projects in [tests/external](tests/external). For example, `node tests/external/coletor-adaptive.test.mjs "path/to/Suporte Coletor 60mm.stl"` requires the specific collector model. Run benchmarks separately from functional tests.
- For machining changes, record the operation, workbench, tool, stock, origin, limits, controller and expected toolpath. Check clearance moves, simulation and exported NC before and after saving the project. Use simulation for software regressions.
- Keep generated frontend folders, native build outputs, signing material and private models out of commits. Share only files you have permission to publish.
