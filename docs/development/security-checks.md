# Security checks for maintainers

Use a pull request to change main. Keep the existing CI complete rule. In a public repository, enable the dependency graph,
Dependabot alerts and CodeQL default setup with extended queries for JavaScript/TypeScript, Rust and GitHub Actions.
Preserve secret scanning and push protection. Require the GitHub Actions checks **Security checks passed** and **Security review**
and a CodeQL merge rule for new high or critical security alerts. These repository settings live outside Git.
Install the required review status only after the trusted workflow is on the default branch.

## Reviewing a pull request

Dependency Review checks newly introduced high and critical advisories, including development dependencies.
Dependabot monitors published advisories. Neither can identify every newly compromised package.
The unprivileged workflow tests the policy and previews findings. Its job has read access and no signing inputs.
Changes to the scanner, workflows or release scripts also exercise Defender against two hash-pinned public reference packages.
The reference executable hash comes independently from the corresponding build artifact. Both packages must match it, accounting for the Tauri marker described below.
No installer is executed. For a manual check, run **Security checks** on main.

After CI runs for a PR, **Security review** loads policy from main in a separate runner.
It fetches the exact PR revision as Git objects. It never checks out PR files, installs dependencies, imports PR code,
restores caches or downloads PR artifacts. Only this review needs to send a commit status. Never add PR scripts to that job.

1. Open the review log from the check on the PR. Inspect the actual diff, including added dependencies, hooks, network destinations,
   application permissions, binary provenance, release credentials, safety checks and workflow permissions as applicable.
2. Critical indicators need a code change. An owner approval cannot override these findings.
3. For a legitimate sensitive change, wait for CI, copy the complete PR head SHA and open Actions → Security review → Run workflow.
   Use **main**, the PR number and the exact 40-character SHA. Only the repository owner can confirm the review.
   The trusted policy runs again. Changes to the head invalidate the approval. Rerunning CI triggers a fresh inspection.
4. GitHub's [default CodeQL setup](https://docs.github.com/en/code-security/concepts/code-scanning/setup-types) excludes fork PRs.
   If a fork lacks required analysis, keep the merge blocked. A maintainer can review the patch and submit a reviewed internal PR
   preserving contributor attribution. Never push unreviewed fork code to a branch with access to repository secrets.
5. If the status is missing, check the CI trigger and the trusted workflow, including access to the PR ref.
   Resolve failures before merging. Never bypass a failed check by reporting success manually.

The indicator scan is heuristic. It checks new lines and sensitive paths and flags binaries, links and oversized changes.
It cannot prove intent or detect all obfuscation. Keep write access restricted to trusted maintainers.
For forks keep workflow approvals enabled, write tokens and repository secrets disabled. The owner should maintain the signing
credentials in a protected release environment when provisioning or rotating them. Changing a workflow alone cannot move existing secrets.

## Before publishing

Wait for successful push CI and all three CodeQL analyses on the exact main commit. Review open high and critical CodeQL
findings before starting a release. The release workflow stops if checks or analyses are missing, or those alerts remain open.
Resolve alerts individually on their evidence. Never dismiss warnings in bulk to unblock a build.

The static Windows job has no signing inputs or publication rights. It inspects EXE and MSI packages, extracted NSIS/MSI payloads
and the original executable in an isolated directory. Each embedded executable must match the build with exactly the package type marker
written by [Tauri CLI 2.13.0](https://github.com/tauri-apps/tauri/blob/tauri-cli-v2.13.0/crates/tauri-bundler/src/bundle.rs#L37-L95).
The comparison hashes the original three-byte UNK value in place of NSS (NSIS) or MSI. It checks all other bytes.
This read-only comparison never edits a package or a payload. Defender examines the original files.
If the bundler or executable signing changes, investigate any mismatch before changing this check.
Microsoft Defender must be active for on-demand scans and its security intelligence updated within 48 hours.
The custom scan uses -DisableRemediation to inspect archives and ignore scanner exclusions without changing machine preferences.
An unavailable scanner, failed update, incomplete extraction, changed bytes or a nonzero scan result stops publication.
The publication job verifies both SHA-256 values after collecting artifacts and preserves the signed updater checks.

For a detection, keep the file quarantined, record the threat name, affected item, engine version and package hash.
Ask Microsoft for review if a false positive is suspected. Do not add exclusions or restore detected files to proceed.
A clean run is evidence only for the tested files, engine and signatures. It does not certify runtime behavior or CNC safety.

### Installation and first launch

Only after the static scan succeeds, two separate disposable GitHub-hosted Windows Server 2025 machines
install the verified EXE and MSI respectively. Security PR checks use the pinned public 0.100.2 packages.
For a release the two tests use the exact artifacts from that run and check each against the digest from
the independent package scan. Neither installation job has a signing key or publication permissions.

The [runner image](https://github.com/actions/runner-images/blob/main/images/windows/scripts/build/Configure-WindowsDefender.ps1)
starts with protection disabled and whole drives excluded. Only on these disposable VMs, the preparation step
turns on monitoring and removes exclusions. If any remain or the protection is unavailable, installation is blocked.
Each job requires current signatures, real-time, on-access and behavior protection and a working Defender
Operational log. It checks the installed application against the original build before launch, scans the
installation directory and checks for a responsive WebView2 startup control and clean exit. It checks the
event history even when installation or startup fails. Missing evidence, a detection, a quarantine, an
interruption or changed bytes stops publication. Inspect the failed job and the reported event ID and
record number before a new attempt. No exclusions or quarantine restores are part of this test.

This exercises unattended installation and first launch in a fresh profile. It does not reproduce Windows 11
SmartScreen reputation, a browser download, an upgrade over an existing installation or every user's local policy.

## Local checks

Run `node --test --test-concurrency=1 tests/security/*.test.mjs` and `pwsh -NoProfile -File tests/security/windows.ps1`.
These tests use inert fixtures and simulated return codes. The actual Defender check runs on Windows in Actions.
