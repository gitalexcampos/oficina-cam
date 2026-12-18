Oficina CAM 0.93.0 adds two four-axis workflows alongside three-axis machining. Choose the mode in the upper-left menu before importing a model. Four-axis jobs use one model and an A axis parallel to X.

### Machining and simulation

- **Indexed 3+1.** Select multiple A angles for one operation. The part turns between positions, and material removal carries over to the next position. In Heights, check the safety plane and the reserves at each end. Cutting stops at the A centreline or a shallower limit.
- **Continuous rotation.** Wrap a vector drawing or a height map around a cylinder. Rough a 3D part, track remaining stock and finish with longitudinal, circular or spiral passes. Select axial bands and angular sectors to restrict the job.
- **Workholding.** Configure the chuck, jaws, tailstock and holder. Inspect their dimensions in simulation, watch for proximity warnings and review any automatic pause for a possible collision.
- **Three-axis layouts.** Arrange multiple models on one stock and inspect selected regions in detail.
- **Controllers and languages.** Mach3 remains the default. New profiles include Mach4, FluidNC, DDCS 3.1, DDCS 4.1 and DDCS Expert. The app now supports Russian.

### Before machining

Four-axis machining is experimental. Replace example dimensions with actual measurements. Verify travel, cutter reach, clamps, angular direction, zero and controller support. Continuous cutting requires inverse-time feed (G93). Simulation cannot certify a physical setup. Recalculate older projects and save a separate copy. Projects with end reserves use file format 32 and require this version or a compatible reader.

### Downloads

- **Windows x64** — EXE or MSI
- **macOS** — separate DMG installers for Apple Silicon and Intel
- **Linux x64** — AppImage or DEB

The release includes signed updater files and `SHA256SUMS.txt`. [Web app](https://app.oficinacam.com/) · [Manual](https://app.oficinacam.com/manual-en.html) · [Project website](https://www.oficinacam.com/)
