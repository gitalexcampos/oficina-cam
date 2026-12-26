# Isolated plugin execution candidate

The HTTPS and Tauri builds include an internal, on-demand action runner. The standalone HTML omits it. The host binds a read-only context for the active project and lists [installed packages](plugin-installation.md). Listing, installation, restoration and project loading never launch an action. [Menus and workbenches](plugin-ui.md) dispatch scope-free messages on request. The [SDK candidate](plugin-sdk.md) adds private helpers and standalone planners. Only a separate [connector mediator](plugin-connectors.md) can request an HTTPS transfer or a new tab after explicit approval. The message runner and guest have no network or project authority.

## Host and guest

A trusted host adapter imports `plugin-runtime.js` when an operator requests an action. The default supervisor needs the live context bound during idle restoration or by Settings → Plugins. A test or another trusted adapter can supply a synchronous context reader for `tabId`, `projectId`, `setupId`, `revision` and `authorization`. These values never enter QuickJS. The active application's session generation changes when a document is replaced or another tab becomes active.

```js
const {installedPlugins,pluginSupervisor}=await import('./plugin-runtime.js');
const {token}=await installedPlugins().snapshot();
const host=pluginSupervisor();
const result=await host.run({token,id:'org.example.inspection',action:'inspect',input:null});
```

The host accepts an installed action ID. It rejects source text, paths, scopes, extra fields and unsupported schemas. The following message example uses a signed version 1 action with a local JS entry, no scopes or helpers, and only JS requirements. Use input schema `none` with `null` or `message` with `{text:string}`. The output schema is `message`. A synchronous guest entry may compute a message directly or ask for one pause.

```js
function run({input,state,reply}){
 if(state===null)return {kind:'pause',state:input?.text??'Inspection'};
 return {kind:'message',text:state+' '+reply.text};
}
```

The host receives `{kind:'pause',token}` after terminating the first worker. A single `await host.resume(result.token,{text:'complete'})` starts a new VM. Only the validated initial input, bounded state and reply enter the new guest. The returned message is untrusted plain text. Display it using `textContent`. No partial result authorizes any project or file change.

## Enforcement

The supervisor acquires a catalog lease and pins the signed envelope, action, edition, generation and publisher. A dedicated worker verifies the package again and selects the entry from the signed inventory. JS uses its own bundled QuickJS Wasm instance, separate from the CPS executor and CAM Core. A frozen facade can dispatch only signed helper grants. No module loader, path, clock or shared buffer is installed in the guest. The VM driver extracts bounded data through own data properties. The worker and supervisor independently validate results.

One task can run per host realm. The supervisor consumes the continuation token before validating its reply and retains ownership during the wait. It checks the live context, deadlines and persisted lease before each step and before accepting the result. Revocation, catalog changes, page hiding, suspension, `host.cancel()` or a deadline discard the worker and continuation. Late replies cannot complete another task. Missing Worker or WebAssembly support and blocked assets fail closed.

| Budget | Limit |
| --- | --- |
| Execution | Two calls and four messages in total |
| Guest time | 500 ms across both steps, measured by elapsed time in the worker |
| Supervisor | 4 s total active elapsed time including startup and validation, plus a separate 30 s maximum wait |
| VM | 8 MiB QuickJS heap per step, 16 MiB reserved cumulatively, 256 KiB stack per VM |
| Signed UTF-8 envelope | 3 MiB per package, 4 MiB total across launches |
| Decoded entries and selected modules | 256 KiB per file, 384 KiB total |
| Text, state or reply | 4 KiB per string in UTF-8 |
| Typed payloads | 16 KiB total encoded inputs and outputs, including up to 6 KiB of outputs |
| Guest Wasm | Up to 16 calls, 256 pages cumulatively and 34 fixed worker control records, detailed in the [SDK](plugin-sdk.md) |

The fixed VM allowance covers QuickJS allocations. Browser and Wasm runtime overhead are separate. The worker interrupt handler enforces the guest deadline. An independent host timer can terminate a worker even if the interpreter stops yielding. The host checks both monotonic and wall time when activity resumes.

Run `node --test tests/auto/core/plugin-installation.test.mjs tests/auto/core/plugin-runtime.test.mjs` for signed fixtures, the distributed worker in a separate Node thread, and deliberate host failures. For browser and desktop checks, use the same package in each build. Block the worker and Wasm separately, revoke during execution, suspend the page and change the active project during a pause. After each failure, verify that no partial response was accepted, then run a valid action and a native calculation.
