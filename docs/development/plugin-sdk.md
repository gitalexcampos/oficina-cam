# Plugin SDK candidate 1

For a full rehearsal, [qualify the six reference families together](plugin-qualification.md). Freeze both builds before authoring the packages. Use one run for the entire trial so that every installation and signed update has the same publisher key. Individual example commands below generate separate disposable keys.

HTTPS and desktop execute the same signed [package](plugin-installation.md) inside the [isolated runtime](plugin-isolation.md). The portable HTML excludes plugins. The message runner accepts scope-free messages and **inert candidate paths**. A candidate is untrusted data. It has no authority to modify a document or stock, run a machine, claim safety or produce NC. The [external XYZ adapter](plugin-cuts.md) adds a signed operation family, geometric checks and local review for one bounded raster strategy. See [menus and workbenches](plugin-ui.md) for signed message commands and form examples. See [project connectors](plugin-connectors.md) for the separately authorized object protocol, binary helper and offline examples.

See [Oficina PCB](plugin-vectors.md) for a signed file-pair importer, temporary highlights and native XYZ editor proposals.

[Level 1 rotary operations](plugin-rotary.md) use signed `faces` or `cylinder` inputs and separate host review. A third capability proposes native rotary editors. These commands are local to the desktop and HTTPS editions.

## Build a local example

Use Node.js 24 and Rust with the `wasm32-unknown-unknown` target already installed. The examples use no registry packages. Run these commands in an offline checkout with a new or empty destination under an existing directory.

```sh
node sdk/plugins/example.mjs demo
node sdk/plugins/package.mjs verify demo/demo.ofplugin
```

[The builder](../../sdk/plugins/example.mjs) writes readable sources, two compiled guests, a source manifest, a signed example and its publisher fingerprint. The example uses a disposable P-256 key. Use a fresh test profile for each build because the key changes. Only the author needs Rust. The built package is complete. The optional `--probes` argument adds two deliberately failing actions for isolated testing. Keep these out of distributed packages.

Select the local package under Settings → Plugins in an HTTPS or desktop test profile. For a real installation, independently check the publisher fingerprint before authorizing the package. No code runs while installing, listing or selecting the package. The following **trusted host** example uses the application context bound by opening Settings. Use the runtime URL relative to the application page.

```js
const {installedPlugins,pluginSupervisor}=await import('./plugin-runtime.js');
const {token}=await installedPlugins().snapshot();
const host=pluginSupervisor();
const id='org.example.candidate';
const input={unit:'mm',points:[[1,2,3],[4,5,6]]};
for(const action of ['js','planner','hybrid']){
 const result=await host.run({id,token,action,input});
 console.log(result,host.report());
}
const message=await host.run({id,token,action:'inspect',input:null});
```

Each variant returns `{kind:'cuts',unit:'mm',paths:[[[1,2,3],[4,5,6]]]}`. The fixture repeats the supplied polyline to check data transfer. It is unsuitable for machining. The non-CAM inspection calls another function of the same private module and returns `{kind:'message',text:'5 mm'}`. The example uses distinct action IDs to exercise all implementations in one installation. To change an existing operation's implementation, keep its signed operation and action IDs stable and publish a higher package version.

## Package and verify

Start with the generated `manifest.json`. In a source manifest, `files` is an explicit ordered list of relative file names. The packer reads regular files under that manifest directory and builds the signed inventory with lengths and SHA-256 digests. Keep the signing key outside package directories and source control. Provide a P-256 private PEM file readable only by the publisher.

```sh
node sdk/plugins/package.mjs pack demo/manifest.json private.pem release.ofplugin
node sdk/plugins/package.mjs verify release.ofplugin
```

Both commands check the signature, inventory, every declared edition and the static guest ABI. They print the package ID, version, signed manifest identity and publisher fingerprint. The packer refuses to replace an output. Verification does not instantiate any module or run JS. It cannot prove that a function will finish, return a valid batch or compute a safe path. A valid signature alone does not establish trust or grant capabilities.

## Action and module contracts

Use SDK 1 actions with empty scopes, version 1 and only `js` or `wasm` requirements. A JS action can consume `none` (null), `message`, `measurements`, `bytes` or `region` and return a message. The continuation protocol remains available to message actions. For the XYZ transfer example, use exactly one signed XYZ operation per action with schema 1, mode and family `xyz`, unit `mm`, no mounts, explicit algorithm version and `maxPoints`. Set input to `region` and output to `cuts`. The example region contains only one test polyline. The XYZ and rotary reviews define their own geometry and validation contracts.

* A pure JS entry provides synchronous `function run({input,state,reply})`. Return plain data with enumerable own properties and dense arrays. Accessors, additional fields, promises and nonfinite coordinates fail closed.
* A standalone planner declares one `planner/1` module whose path is the action entry. Declare exactly one processing export, with the operation's input schema and output `cuts`. The host calls it directly in the worker without starting QuickJS.
* A hybrid action uses a JS entry and lists the individual functions it may call in `helpers`. Declare each signed module once in `contributions.modules`. The signed inventory binds its path to exact bytes. Every required function must complete at least once before the host accepts a final result.

For example, these fragments grant inspection access to only one function of a two-function module.

```json
{
  "id": "board", "path": "board.wasm", "version": "1.0.0",
  "abi": "helper/1", "memoryPages": 4,
  "functions": [
    {"id":"distances","input":"measurements","output":"measurements","maxInput":20,"maxOutput":12},
    {"id":"trace","input":"region","output":"cuts","maxInput":4096,"maxOutput":4100}
  ]
}
```

```json
{"helpers":[{"module":"board","function":"distances","required":true}]}
```

```js
function run(){
 if(!wasm.hasFunction('board.distances'))throw Error();
 const batch=wasm.call('board.distances',{unit:'mm',values:[3,4]});
 return {kind:'message',text:batch.values[0]+' mm'};
}
```

The frozen `wasm` facade exposes two synchronous methods inside QuickJS. Discovery reports the task's fixed allowlist. An unknown or ungranted name returns false from discovery and fails the task on invocation. JS waits while the worker decodes and copies the batch, executes a fresh private instance and copies back a checked result. Only compiled code can be reused within a step. No memory, function reference or host object enters the VM. Calls cannot nest. Traps, nonzero status, bad spans, denied calls, failed verification and exhausted budgets terminate the task even if JS catches the exception.

The default host offers optional helpers. Only a trusted adapter with evidence of a tested equivalent may mark them unavailable before launch via `pluginSupervisor(read,{optionalWasm:false,equivalent})`. The synchronous callback receives the signed manifest identity and action ID. It must return exactly true. All helpers must be optional and the action must not require Wasm. The host checks signed module bytes and static ABI without executing them. Discovery stays false throughout both steps. The same JS entry supplies its qualified equivalent. An absent or invalid promised module cannot trigger this choice. If the browser lacks WebAssembly entirely, QuickJS is also unavailable and execution is disabled.

## Binary interface

These ABIs are independent of each other and of CAM Core. Compile ordinary local Wasm, with no imports, WASI, start section, shared memory or host callbacks. Export one private wasm32 memory named `memory` with an explicit maximum no greater than the signed `memoryPages`. A page is 65,536 bytes. A guest may declare one bounded funcref table of at most 1,024 entries. SDK 1 supports scalar numeric function signatures, up to 32 arguments and one result, 1,024 types, 4,096 functions and 128 exports.

| Export | Signature | Meaning |
| --- | --- | --- |
| `helper_abi` or `planner_abi` | `() -> i32` | Exactly one matching version getter. SDK 1 requires a constant body, hex `00 41 01 0b` including the empty local vector. |
| `alloc` | `(i32) -> i32` | Request input byte length and return a positive offset. Zero fails. |
| Signed function ID | `(i32,i32) -> i32` | Input offset and length in bytes. Zero means success. |
| `result_ptr`, `result_len` | each `() -> i32` | Positive offset and positive byte length of the complete response. |

The host checks linear memory before input copy and reacquires the current buffer after exports that may grow it. The output may reuse the input buffer. No release export is needed. The host discards the instance after each call. See the [Rust guest](../../sdk/plugins/example/guest.rs) and the [shared compiler flags](../../sdk/plugins/compile.mjs).

All numbers are little-endian. Counts are unsigned 32-bit integers. Each scalar coordinate or measurement is a finite IEEE 754 binary64 number in millimetres. No padding, extra dimensions or trailing bytes are allowed.

| Schema | JS data | Binary layout |
| --- | --- | --- |
| `measurements` | `{unit:'mm',values:[3,4]}` | Count followed by that many scalars |
| `region` | `{unit:'mm',points:[[x,y,z],...]}` | Point count followed by XYZ triples |
| `faces`, `cylinder` (input only) | `{unit:'mm',points:[[span,diameter,z],[length,stockDiameter,arc]]}` | Count and mm triples with [rotary semantics](plugin-rotary.md) |
| `cuts` (output only) | `{kind:'cuts',unit:'mm',paths:[points,...]}` | Path count followed by one region encoding per ordered path |
| `bytes` | `{values:[0,1,255]}` | Raw nonempty octet sequence without a count |

## Limits and diagnostics

The [isolation limits](plugin-isolation.md) remain cumulative across a pause. Apply the smallest applicable limit. Each entry or selected module is capped at 256 KiB. Distinct selected source files count once per launch toward 384 KiB over the task. Compiled code and VM overhead are implementation dependent.

* A task can use 16 Wasm calls and 256 pages (16 MiB) cumulatively. Each new instance reserves its declared memory maximum. The QuickJS heap budget is separate.
* Each batch must fit the signed function's byte ceilings. Binary input and output count toward the same 16 KiB task transfer budget as serialized steps and results. Binary output and serialized results also count toward 6 KiB of cumulative output. Thus a planner pays for both binary and JSON forms. Messages, state and replies retain the 4 KiB UTF-8 string limit.
* Measurement batches contain 1–1,024 values. Region and cut paths contain at least two points. A cut set contains at least one path. Region input and the whole result each allow at most 1,024 points, reduced by the operation's signed maximum. A byte batch can contain at most 16,384 octets. Encoded size limits often bind first. The examples cap each operation at 128 points.
* The 500 ms compute budget covers guest compilation and processing across launches. A separate 4 s active watchdog includes startup and verification. For Wasm-enabled tasks a trusted worker signal starts a second external timer for remaining computation. Up to 34 fixed control records identify launch, call start and completion, each bound to the worker nonce. These are separate from the four typed step messages.

`host.report()` returns a detached summary of the most recent completed or failed task, or null after a new launch or rejected preflight. It records the effective engine, signed versions, task status, units, limits, measured usage and call outcomes. Interrupted calls are incomplete. A completed call does not imply that the task was accepted. Reports omit payloads, guest errors, signing material and project context. They grant no authority.

Run `node --test tests/auto/core/plugin-sdk.test.mjs` offline. The Node suite assembles small valid and malformed Wasm fixtures in memory. The Rust integration runs when the compiler and target are available. It builds only in a temporary directory and checks the same signed bytes through the distributed worker.
