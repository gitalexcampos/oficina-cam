# Read-only setup reports · SDK 2 preview

Use `plugins/official/setup-sheet/manifest.json` as the source example. SDK 1 continues to run with its original checks.
An SDK 2 report action requires `setup.summary.read`, a JavaScript entry and the pair `setup-summary` and `setup-report`.
The entire package is limited to reports, ribbon and workbenches. No connector, Wasm helper, planner, storage or browser access.
The SDK 2 translation keys include `pl` and `zh-TW`. The signed envelope remains `ofplugin/1`.

The host passes `run({input})` a copy for the active setup only. Lengths are in mm, times in seconds.
`stock` is three dimensions, `zero` is a position, `offset` is G54–G59. A fixture row is
`[round,x,y,z,width,depth,height,rotationDegrees,onTable]` with numeric flags and diameter in both width and depth for cylinders.
Tool rows contain number, diameter and nullable reach. Saved operations contain tool indexes, state and nullable seconds.
States 0–7 are ready, pending, dirty, stale, review, calculating, error and collision.
A null total means no reliable complete estimate. Names and model contents stay in the host.

Return `{kind:"setup-report",sections:[0,1,2,3],tools:[...]}`. Use every index exactly once.
Sections are stock and zero, fixtures, tools and operations. The operator's machining order and all displayed values are host-owned.
The summary is limited to 8192 bytes and the result to 2048 bytes within the existing 16384-byte transfer budget.
Invalid results and expired authorizations cannot print. The host renders plain text and handles the print gesture.

The included files use a disposable preview identity and two reviewed hashes. 1.0.0 places operations before tools.
1.0.1 is the current source and lists tools first. Only the trial key was used. Its private half was never persisted.
Use a separate, protected publisher key and independent review before distribution. For third-party packages choose a different ID.
The installed desktop and HTTPS versions support plugins. The single HTML portable edition excludes them.

Run `npm run test:plugins` and, after building, `node tests/browser/plugin-setup-sheet.cjs`
with `CAM_BROWSER` and Playwright Core. For isolated screenshots and PDFs set `SHEET_EVIDENCE` to a test folder.
