## Oficina CAM 0.96.0

### Custom post-processors

- Build a post from a generic profile or duplicate an existing one. Edit commands and program sequences, run sample toolpaths and compare the NC preview before saving.
- Start with the supplied FANUC 0i-MF Plus and SINUMERIK 828D examples. These are reference profiles. Check the configuration, offsets, tool changes and machine-specific commands before use.
- Exchange profiles as `.ofpost` files and keep the selected revision inside the `.ofcam` project. The illustrated manuals include a step-by-step FANUC example and comparison tables for native posts.

### Controllers and pocket machining

- **MASSO G3** adds XYZ output with optional drilling cycles and controller-managed tool changes. Review work offsets, coolant and tool lengths. Supported A-axis workflows require the corresponding machine setup.
- **Estlcam** now supports validated dovetail paths in Trace and 2D Contour. At the M00 pause, verify that the cutter head has cleared the stock and fixtures before resuming the Z retraction.
- **2D Roughing** can finish each pocket before moving to the next or machine successive depths across pockets.

### Hole making and threads

- Mill holes and threads, chamfer edges, prepare screw seats and choose additional drilling cycles. The tool library includes reference thread mills and taps.
- Rigid tapping requires a supported LinuxCNC configuration and verified spindle synchronization. Check the tool, thread pitch, depth and clearance on the actual machine.

Back up projects before editing them in a new version. Review the simulation and NC output and verify your setup with a safe dry run. Software checks cannot certify a machine or a custom controller profile.

### Downloads

- **Windows x64** — EXE or MSI
- **macOS** — separate DMG installers for Apple Silicon and Intel
- **Linux x64** — AppImage or DEB

Signed updater files and `SHA256SUMS.txt` are included. [Web app](https://app.oficinacam.com/) · [Illustrated manual](https://app.oficinacam.com/manual-en.html#novidades) · [Website](https://www.oficinacam.com/)
