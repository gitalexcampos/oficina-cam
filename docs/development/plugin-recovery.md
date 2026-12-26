# Recovering external operations

**Keep in project** saves the inputs for another calculation. It is available after the complete preview passes the normal host checks. The command closes the review and marks the project as edited. Use **Save project** to create a file. The existing autosave and local recovery rules apply after saving or opening a file.

## Reopen on another computer

1. On desktop, follow the [XYZ fixture](plugin-cuts.md) or [rotary fixture](plugin-rotary.md). Before closing the review, record the inputs and the reviewed program for comparison. Choose **Keep in project** and save the `.ofcam`.
2. Open the file on HTTPS in a clean profile. Find the locked row below its setup. The row identifies the package, release, operation and algorithm. Selecting **Review** without the package shows how to install it. Opening a file, activating a setup, duplicating it and restoring a backup never request a guest calculation.
3. Add an independent setup, or make an empty copy to reuse the geometry. Edit and calculate a native operation there. Save with the native setup active. A full duplicate retains a separate locked recipe. The original setup remains in place. Selecting an operation that depends on unavailable stock cannot yield a partial program.
4. Open the saved file on desktop. Activate the affected setup. Verify the publisher independently and [reinstall the same signed package](plugin-installation.md) if needed. Choose **Review** or the corresponding ribbon action. Check the restored fields, machine, units, post, work origin, fixtures, blank and tooling. Choose **Calculate**, simulate and review the complete code again. Compare geometry, motion and NC with the original under identical conditions. The original confirmation has expired. Example rotary hardware still blocks download.
5. Repeat in the opposite direction. Test indexed and cylindrical operations on both mounts, including sign and explicit output letter. Also repeat with a full duplicate and the recovery selector. The portable HTML reader can preserve the row and edit independent setups. It has no plugin installation or review runtime.

A setup holds at most one external recipe at position zero, with no native operations alongside it. Local review requires G54 and fresh stock. A recipe cannot supply calculated stock to another setup. The host blocks stock consumers through the entire `stockFrom` chain, including unchecked predecessors. Use an independent setup for ordinary calculation and output. MCP excludes projects containing external operations. A native editor opened from a plugin and an accepted, self-contained drawing continue to use their existing native formats.

## Update in a copy

A current, visible action and a fresh catalog lease are required. Reinstallation can change the local generation. It cannot change the signed calculation identity of an exact restore. An altered release at the same version, a downgrade, an unrelated publisher or an incompatible family remains blocked. A changed drawing reference or rotary mount and address also blocks the saved review.

A newer signed release can reuse the current recipe schema when the publisher, package, action, operation, strategy, family, unit and SDK still match. Check the displayed versions and explicitly accept the proposed change. Recalculate and choose **Keep in project**. The host validates a detached project, checks the complete output and current lease again, then replaces the active setup's recipe in one synchronous step. Closing, canceling, changing the project, revoking the lease or failing preflight leaves the old recipe in place. Reopen after committing an update and calculate again before manual export. There is no guest-defined migration. Keep a file copy before committing if an earlier version may be needed later.

## File contract

- Native projects retain their existing format, including v2 where applicable. A file with any external operation uses version 48 and `configurationVersion` 34–37. Each setup retains its native inner format, model assets, compression, links and stock ordering. Older readers reject the outer version.
- The setup UUID and position identify the operation. The host validates `configurations[i].externalOperation` even when the native model is lazy. Its schema 1 record contains `position`, `calculation`, `values`, `reference`, `dependencies` and `opaque`. A stock dependency must match the setup link. Import remaps both references together.
- Calculation metadata includes the publisher fingerprint, package ID, signed manifest identity, package and algorithm versions, operation and action IDs, unit, family, strategy, schema, SDK, entry digest, planner ABI and version, and each declared helper's module, version, ABI, function, required flag and digest. Recipe dimensions are metric. The XYZ reference contains eight ordered edges and thickness. Rotary references carry the physical mount and output letter. The host revalidates values and geometry before execution.
- The opaque field holds at most 4,096 uninterpreted octets. Current strategies produce an empty array. No entry path, guest code, grant, account, token, cached result, NC or approval is part of the recipe. Unknown recipe fields, unsupported schema, malformed dependencies, mixed operations and incompatible envelope versions fail closed. The project size limit remains 64 MiB.

## Regression checks

```sh
node --test tests/auto/projects/plugin-recovery.test.mjs tests/auto/core/plugin-cuts.test.mjs tests/auto/core/plugin-rotary.test.mjs tests/auto/ui/configuration-tree.test.mjs
```

The optional Rust cases require the `wasm32-unknown-unknown` target. Software fixtures are for regression testing only. They do not establish that a physical setup is safe.
