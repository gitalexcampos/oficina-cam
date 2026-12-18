Oficina CAM 0.94.0 brings localized G-code comments, support for tapered ball end mills in continuous rotary finishing and cylindrical relief, and a dedicated spoilboard setting for three-axis contour cuts.

### Export and post-processors

- All eight post-processors now use the app language for generated comments in the preview and the exported file. This includes setup instructions, tool changes and safety warnings. Motion commands, feeds and coordinates stay the same.
- Select **Comments in English** in the post-processing panel to share a program in English without changing the interface. The Russian interface always uses English comments for controller compatibility. The output uses ASCII, and long instructions wrap to fit the controller.

### Machining

- **2D Contour** on three axes can cut into a spoilboard. In **Heights**, choose **Spoilboard** as the bottom reference and enter the penetration as a positive distance. The stock dimensions and G54 stay unchanged. Check the actual thickness, support and clearance before cutting.
- **Continuous rotary finishing** and **Cylindrical relief** now accept tapered ball end mills, including the default T3. Confirm the tip diameter, taper angle per side and cutting length. Review the remaining stock and holder clearance in simulation. Four-axis machining is experimental.

### Help and development

- The support and project submission forms now open in English from every interface language.
- The repository groups application code, tests, build scripts and manuals by purpose. See the [contributor guide](https://github.com/gitalexcampos/oficina-cam/blob/v0.94.0/CONTRIBUTING.md) for setup and test commands.

### Downloads

- **Windows x64** — EXE or MSI
- **macOS** — separate DMG installers for Apple Silicon and Intel
- **Linux x64** — AppImage or DEB

Signed updater files and `SHA256SUMS.txt` are included. [Web app](https://app.oficinacam.com/) · [Manual](https://app.oficinacam.com/manual-en.html) · [Project website](https://www.oficinacam.com/)
