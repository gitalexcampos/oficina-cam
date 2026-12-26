# Plugin menus and workbenches

The [installer](plugin-installation.md) and this UI use the same signed package on HTTPS and Tauri desktop. The standalone HTML and the HTTP development page retain the manual editor. The sample connectors below only return messages. They do not access files, credentials, networks, models or project selections. For the separate, privileged Open and Save commands see [project connectors](plugin-connectors.md).

## Try the local fixtures

Use Node.js 24, a new directory under an existing folder, and a fresh application profile.

```sh
node sdk/plugins/ui-example.mjs ui-demo
node sdk/plugins/package.mjs verify ui-demo/alpha.ofplugin
node sdk/plugins/package.mjs verify ui-demo/beta.ofplugin
```

The builder creates readable sources and two signed packages. It prints two reports with the same disposable publisher fingerprint. No private key is saved. A fresh build uses a different key. Test these examples in their own profile. For real packages, verify the fingerprint through an independent trusted channel.

1. Before installing, check that Open and Save have no extra arrow. For a local fixture, save the local builder's fingerprint alone in a text file. Select Alpha in **Settings → Plugins**, then select that file and authorize the publisher. Follow the [publisher verification procedure](plugin-installation.md) for real packages. Each native primary should still perform its original local action.
2. Install Beta. Both menus list Beta first (priority 10), followed by Alpha (20). Arrow Down opens a menu and moves focus, Home and End move within the page, Enter chooses an action and Escape returns focus to the toggle. Check that opening the menus starts no worker, compilation, sign-in or network request.
3. Change the language between Portuguese and English. Native Open and Save keep the host translation. The contributed labels use the signed dictionary when present. Try the Inspect button, the Alpha group and the Methods split button. **Inspect** displays literal `<b>Alpha</b>` text. **Echo** returns your input. **Review** asks for a second confirmation and accepts an optional reply. Cancel discards the continuation.
4. Open an existing project with saved work. Choose **Alpha inspection** from the workspace selector and expand the parts tree. Switch to a new project tab and back. The selection should return only on the original tab, with the same machining mode, stock, tool, setup and operations. Closing the plugin panel leaves the native workbench available.
5. In **Settings → Plugins → Configure**, hide Alpha’s Open action. Disable Beta and check that the Open arrow disappears while Save remains. Disable Alpha or revoke the disposable publisher, then check the last arrow, workbench and pending plugin controls disappear. Revocation persists in this profile.

Run `node --test tests/auto/core/plugin-ui.test.mjs` for signed package, registry, failure and isolated action tests. After `npm run build`, use the [browser prerequisites](../../CONTRIBUTING.md) and `node tests/browser/plugin-ui-browser.cjs` for an intercepted HTTPS origin backed by local build files.

## Signed presentation

SDK 1 supports package capabilities `ribbon` and `workbench`. These describe presentation only. Scope-free JS actions with input `none` or `message` and output `message` are eligible for this view, including actions backed by a signed private helper. Unsupported, hidden and unavailable actions are omitted. Settings visibility grants no access.

Each action and contribution has a unique local ID. The host resolves it as `package.id:local-id`, independently of language. Action and contribution names are plain text. A signed translation dictionary maps a local ID to its translated label, with the signed name as fallback. For a button the contribution name is used, and a group uses action names inside it. A signed PNG on the contribution, action or package can provide the icon. The host uses a local glyph for missing or undecodable images. No guest controls markup, styles, URLs, callbacks or keyboard shortcuts.

A ribbon entry has `id`, `name`, `placement`, `target`, integer `priority` from 0 through 10000 and an ordered nonempty `actions` array of distinct local action IDs. The optional `icon` references the inventory.

| Placement | Destination and behavior |
| --- | --- |
| `menu` | Exactly one command under `project.open` or `project.save`. The native primary and shortcuts remain intact. |
| `button` | One command in the selected public group. |
| `group` | A named group following the selected host group, with commands in signed order. |
| `split` | At least two commands. The first is the primary, and the rest are alternatives. Hiding the primary exposes surviving alternatives as independent commands. |

The other targets are `project` (File), `model` (Preparation), `tools` (Library), `operations`, `inspect` (Actions), or a local workbench ID. A local workbench target appears beside Actions only while that workbench is selected. Use a distinct local name to avoid shadowing a public group within your own package. Contributions are sorted by target, ascending priority and qualified ID using ordinal comparisons. The ribbon reserves six extra command positions. Further commands appear under Plugins, deduplicated by action. Long menus use 24 command rows per page.

A workbench has `id`, `name`, `actions`, optional `icon` and optional `sections`. The host renders up to eight read-only sections with at most 256 cells or tree entries in total. Lists and trees allow up to 32 items per level with a tree depth of four. Tables have 1–8 columns and at most 32 rows of matching width. All names, labels and cells follow the package label rules.

```json
{
  "id":"bench","name":"Inspection","actions":["inspect"],
  "sections":[
    {"type":"list","name":"Checks","items":["Outline","Dimensions"]},
    {"type":"table","name":"Samples","columns":["ID","mm"],"rows":[["A","10"]]},
    {"type":"tree","name":"Parts","items":[{"name":"Assembly","children":[{"name":"Plate"}]}]}
  ]
}
```

An action with message input gets a text field by default. An optional signed `fields` array on that action accepts one to eight fields with distinct local IDs. The host passes `input.text` as a JSON object string using explicit field values. Check the schema in the guest. Text fields accept up to 96 characters in a multi-field form, numbers are required and finite, checkboxes return booleans and a select has 1–16 distinct signed options. No values are persisted by this form. The [runtime budgets](plugin-isolation.md) still apply.

```json
{"fields":[
  {"id":"width","name":"Width (mm)","type":"number"},
  {"id":"plane","name":"Plane","type":"select","options":["XY","XZ"]},
  {"id":"details","name":"Details","type":"checkbox"},
  {"id":"note","name":"Note","type":"text"}
]}
```

## Host boundary and lifetime

Idle restoration requests a detached presentation of active slots. It rechecks signatures, inventory, publisher pins, compatibility and generation. It yields between verification batches. No plugin worker, helper or action module is started by listing. A failed optional load leaves the manual editor available. The registry is a presentation filter. A host adapter must resolve an installed action through the current generation and the [supervisor](plugin-isolation.md) before accepting a result. The message adapter passes only a token, package ID, action ID and bounded input. It accesses no project data.

Only the qualified workbench key and signed release identity travel with the tab’s transient view. They never enter a saved CAM document. Switching tabs or workbenches closes the outstanding form and cancels its own supervisor. Suspension discards the rendered projection and continuations. Resume verifies the catalog before restoring a still-available selection. Updates invalidate old commands and a changed release requires a new selection. A native calculation and its controls have independent ownership.

### Visual updates and disposal (O6)

The store checks focus and cross-document changes immediately. Each observed generation invalidates its leases and notifies subscribers. Only the workbench's visual refresh waits for the next frame. A burst of resume, pageshow and visibility events starts one presentation. The signed active slot is checked again against storage before a populated view is returned. Focus can cause one additional read. Action admission and acceptance keep their own authority checks. A suspended or superseded presentation stops between package checks, and a late read or module import cannot recreate its host. Already running storage operations and signature checks may finish. Closing the document releases the channel, listeners and pending frame.

The editor records every accepted job report and updates the current operation immediately. It paints the first progress message, then combines intermediate messages using the newest text and highest fraction for that worker attempt. Cancellation, errors, commits and completion remain synchronous with their existing handlers. A hidden document can accept its own calculation result without drawing the scene. Its camera and simulation resume from the current state. Switching projects releases the outgoing view's transient display buffers and preparation work. The busy guard still requires an operator to finish or cancel foreground work before switching project tabs within one editor. Independent browser documents have separate job owners.

Persisted pagehide preserves native work for browser restoration. Final pagehide terminates the editor's workers and releases render resources without marking the document dirty. The portable editor uses the same progress handling without requiring plugin storage. The optional GPU path renderer, asynchronous path preparation, worker reuse and geometry cache retain their existing defaults.

Run `node --test tests/auto/core/calculation-timeout.test.mjs tests/auto/core/plugin-lifecycle.test.mjs tests/auto/ui/camera-redraw.test.mjs` for controlled frame delays, suspension, release changes and repeated closure. These checks count publications and owned resources. Whole-process memory and latency require separate browser and desktop measurements.
