## Oficina CAM 0.95.0

### Multiple setups in one project

- Save up to 32 independent setups in a single `.ofcam` file. Each setup keeps its models, stock, origins, fixtures and operations. Duplicate a setup with or without operations, or import one from another project.
- Share linked CAD sources across setups when appropriate. Check affected operations after a source update.
- Reuse remaining stock between compatible setups. For combined NC output, verify the work offsets on the controller and review the stops and travel between setups.

### Cutters and simulation

- Machine dovetails, T-slots and keyholes with supported side-entry workflows. Configure custom profiles, including undercuts and bearings, and review the required entry and exit space.
- The library also includes corner-radius, flat-tip tapered, indexable face, round-over and barrel cutters. Each operation filters tools by compatibility.
- Inspect the side of the simulated stock to see material removed beneath a lip and the curved sides of a barrel cut. Small details depend on the simulation resolution.

### Post-processors

- **Estlcam** supports three-axis jobs with one tool per file.
- **DDCS 4.1 and DDCS Expert** support 3+1 indexing with setup checks. Optional XY radius arcs remain experimental. These profiles do not enable simultaneous four-axis cutting.
- **LinuxCNC and FluidNC** add work offset, coolant and tool change options. Confirm the controller configuration and length compensation before enabling a tool change. Rotary programs keep G54.

Review tool geometry, fixtures, offsets and machine travel before machining. Four-axis features remain experimental. Keep a backup of projects before saving them with features that older versions cannot read.

### Downloads

- **Windows x64** — EXE or MSI
- **macOS** — separate DMG installers for Apple Silicon and Intel
- **Linux x64** — AppImage or DEB

Signed updater files and `SHA256SUMS.txt` are included. [Web app](https://app.oficinacam.com/) · [Illustrated manual](https://app.oficinacam.com/manual-en.html#novidades) · [Website](https://www.oficinacam.com/)
