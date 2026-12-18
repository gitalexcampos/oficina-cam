Oficina CAM 0.92.0 brings faster local CAM calculations and a clearer view of the machined surface in the browser and desktop app.

- **Toolpaths and geometry.** A shared Rust and WebAssembly kernel now handles core calculations for 2D and 3D roughing, parallel and Z-level finishing, rest machining, offsets, links and retracts.
- **Engraving and reliefs.** V-Carve, Photo V-Carve and height-map processing use the new kernel. You can reopen the original image settings in editable projects.
- **Simulation and clearances.** Material removal, fixture checks and tool assembly clearance calculations use the new kernel. Volumetric materials and contact shadows make surface detail easier to read in simulation, Photo V-Carve and relief previews.
- **Machining time and export.** The machine-profile time estimator and G-code motion writer now run in WebAssembly. Mach3, GRBL 1.1 and LinuxCNC retain their controller-specific output and preflight checks.
- **Operation setup.** Improved field alignment in Parallel 3D and decimal handling when switching operations.

Adaptive, trochoidal and automatic roughing strategies remain experimental. Check stock, work offsets, tool and holder dimensions, fixtures and the simulated paths before running a program on your machine.

### Downloads

- **Windows x64** — EXE or MSI
- **macOS** — separate DMG installers for Apple Silicon and Intel
- **Linux x64** — AppImage or DEB

The release includes signed updater files and `SHA256SUMS.txt`. [Web app](https://app.oficinacam.com/) · [Manual](https://app.oficinacam.com/manual-en.html) · [Project website](https://www.oficinacam.com/)
