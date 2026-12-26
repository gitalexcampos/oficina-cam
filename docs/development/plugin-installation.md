# Plugin installation candidate

The HTTPS build and Tauri desktop share one installation contract. Open **Settings → Plugins**, select a local `.ofplugin` file and review the publisher, version and requested access. Follow the trust status shown above the package details. The author and display name are signed claims and do not confer a status.

* **Official, store or verified test publisher** — select **Install**. The host has already matched the signed publisher ID and key to a reviewed pair. An example is labeled separately from an official package.
* **Previously authorized publisher** — the same identity and key can sign other packages and updates in this profile. Selecting **Install** or **Update** still requires a user action.
* **New external publisher** — get the publisher's public P-256 key in SPKI PEM format or their fingerprint file (`.txt` or `.sha256`) over a separate trusted channel. Choose that file and select **Authorize publisher and install**. Do not use a private key or proof supplied alongside an untrusted package. The text file must contain just the 64 hexadecimal digits, with optional surrounding whitespace. The limit is 1 KiB. Neither the proof file nor its path is stored. Cancelling or failing verification leaves trust unchanged.

Updates and rollbacks that introduce access require an extra explicit confirmation. The review includes changed origins and connector clients and compares scopes per command. Installation grants no account, network or project access. The connector's per-use consent still applies. Revocation, substitution and downgrade checks apply to every source.

## Provisioning a build

The host-owned `publisherPins` array in [plugin-service.js](../../src/plugins/plugin-service.js) defaults to empty. Before packaging, a maintainer can add independently reviewed records with an exact publisher `id`, its lowercase SPKI SHA-256 `fingerprint` and a `source` of `official`, `store` or `example`. The store label describes offline publisher approval, not a live storefront or review of each version. Keep test pins in isolated builds only. Never generate the allowlist from a selected package, a plugin, a project or a remote response. Rebuild and test both editions after a policy change. A conflicting saved publisher stays inactive. Removing a pin alone does not revoke an existing local grant. Revoke the publisher in Settings to block that key locally.

Run `npm run test:plugins` and, after building the site with the default empty policy, `node tests/browser/plugin-installer-browser.cjs` using the browser prerequisites in CONTRIBUTING.md.

Settings supports installation and management only. No plugin action, imported module or initializer runs during installation, listing, recovery or project editing. Configuration controls the visibility of commands in [menus and workbenches](plugin-ui.md). It grants no permissions. The [isolated runtime](plugin-isolation.md) runs scope-free actions on explicit host requests. See the [SDK candidate](plugin-sdk.md) for the offline packer, verifier and guest contracts. The portable HTML omits installation and execution.

## Wire format

The file is UTF-8, no BOM, no trailing newline. Its single object is serialized with JavaScript `JSON.stringify` and no extra whitespace. The decoder checks the exact round trip, including key order, escapes and number spellings. This rejects duplicate JSON keys. The envelope contains exactly these fields.

| Field | Meaning |
| --- | --- |
| `format` | Literal `ofplugin/1` |
| `manifest` | Signed object, with the schema in [plugin-package.js](../../src/plugins/plugin-package.js) |
| `publicKey` | Base64 of canonical DER SubjectPublicKeyInfo for an uncompressed ECDSA P-256 public key |
| `signature` | Base64 of the 64-byte IEEE P1363 ECDSA signature, SHA-256, over UTF-8 of `'ofplugin/1\n' + JSON.stringify(manifest)` |
| `files` | Ordered list of `{path,data}` entries. Each `data` is standard, padded base64 of the exact bytes. |

The independent fingerprint is SHA-256 of the DER public key, 64 hexadecimal digits. The manifest binds each file by path, decoded byte count and lowercase SHA-256 digest. File order must match. No links, compression, remote code, arbitrary extraction or native libraries are supported. The wire limit is 3 MiB, the signed data limit is 128 KiB and up to 48 files may contain a combined 2 MiB. Paths use lowercase ASCII with at most four directory components and a single extension. Only JS, Wasm, bounded PNG metadata and JSON translation dictionaries are recognized. Installation checks Wasm headers and declared interfaces. The worker independently validates selected modules and enforces resource limits during action execution.

The manifest requires a qualified publisher namespace and one local name for the package. Release versions are three nonnegative integer components. SDK 1 requires an inclusive integer SDK range and explicit editions. The external dependencies array must be empty. Every entry point, translation, icon and helper must resolve inside the inventory. IDs of contributions and actions are local to their package. Actions declare version, input, output, scopes, requirements and optionality. The host denies unsupported mandatory capabilities. Unsupported optional actions remain unavailable. Recognizing JS or Wasm as a package format never creates a runtime or a permission.

[The installation tests](../../tests/auto/core/plugin-installation.test.mjs) generate ephemeral keys and signed packages. They include a minimal manifest and negative cases. Run them with `node --test tests/auto/core/plugin-installation.test.mjs`. Keep private signing keys outside source control and distributed packages.

## Storage and recovery

The web catalog lives in the origin's dedicated IndexedDB database `oficina-cam.plugins.v1`, object store `catalog`, key `current`. Keep your original packages. Browser quotas apply and clearing site data removes installations and trust records. Desktop stores `plugins-v1.json` under Tauri's per-user application data directory. Neither catalog belongs to a project or settings backup.

The host verifies a candidate in a dedicated worker, then switches the active and rollback copies in a single compare-and-swap commit. IndexedDB uses one read-write transaction. Desktop writes, syncs and rereads a same-directory temporary file, checks the generation under a file lock and atomically replaces the catalog. A failed check leaves the prior generation in control. Reopen Settings after a storage failure or a concurrent change to inspect the committed state. A damaged package stays inactive. If a known-good previous copy exists, review it and explicitly roll back. No automatic downgrade occurs.

Each update retains one valid previous copy. Manual rollback consumes it. Removing a package retains the publisher pin and highest accepted release identity, so older or modified releases cannot silently return. Revoking a publisher blocks all of its packages permanently in this profile. Review this action before confirming.

Safe mode persists across restarts. For a single HTTPS session use `?plugins=off`. The host reads the catalog on demand and checks the persisted generation when resuming and before accepting effects. Executors use the catalog lease's abort signal and recheck `assertCurrent()` immediately before accepting a result. [Project connectors](plugin-connectors.md) require fresh consent for each command and destination. **Revoke active access** invalidates outstanding leases without uninstalling a package.
