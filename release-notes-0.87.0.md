Oficina CAM 0.87.0 brings the latest web improvements to Windows, macOS and Linux.

### What's new

- **Fixtures in the setup:** add box and cylinder fixtures, position them visually and save them with the project. Toolpaths account for registered fixture geometry; detected conflicts block export. The check includes the registered cutting profile, shank and holder. Missing geometry is reported and cannot be assumed collision-free.
- **Fixture-aware toolpaths:** accessible machining regions are retained and transfers are checked against fixtures. Where a safe ramp or connection cannot be kept, the operation reports the obstruction instead of silently replacing it with a vertical plunge.
- **Smoother 3D Parallel connections:** fixture avoidance preserves certified direct and curved connections away from obstacles, reducing unnecessary Z lifts. Retractions remain where clearance cannot be established.
- **Holder dimensions belong to the machine:** holder diameter and length are edited in the machine library and used by the selected setup. Cutter geometry and stickout remain tool properties. Existing holder data is handled through the migration rules rather than copied blindly between tools.
- **More complete localization:** fixture errors, machining warnings and related help now follow the selected English, Portuguese or Spanish interface.
- **New official addresses:** [website](https://www.oficinacam.com/) and [browser app](https://app.oficinacam.com/). The browser and desktop still share the CAM engine; SolidCraft linking and the local MCP server are desktop features.

### Downloads

- Windows x64: `.exe` or `.msi`.
- macOS: separate `.dmg` installers for Apple Silicon and Intel.
- Linux x64: `.AppImage` or `.deb` with WebKitGTK 4.1.

The release also contains signed updater payloads, `latest.json` and `SHA256SUMS.txt`. Existing 0.85.0 and 0.86.0 desktop installations can update through the version button beside SpaceMouse. Save active projects and settings before updating.

### Validation and limits

The release workflow runs the complete JavaScript regression suite, prepares the desktop and web packages, runs native Rust tests and builds all four platform targets from the same source commit. Apple Silicon test binaries are cross-compiled on Intel macOS; they are not executed on ARM hardware. Update signatures and file hashes are verified before publication.

These are software tests and simulated geometries, not physical CNC validation. Fixture checks depend on the geometry and dimensions entered by the user; they do not model an unspecified spindle, machine structure or every real setup component. Review the generated program and actual setup before machining.

Windows installers do not have a commercial code-signing certificate. macOS packages are ad-hoc signed and are not notarized by Apple.

[English manual](https://app.oficinacam.com/manual-en.html) · [Portuguese manual](https://app.oficinacam.com/manual.html) · [Spanish manual](https://app.oficinacam.com/manual-es.html)
