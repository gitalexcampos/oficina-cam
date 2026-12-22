## Oficina CAM 0.97.0

Import compatible Fusion posts, plan how the cutter enters and leaves a cut, and machine distant pockets in a more efficient order. Try it in the [web app](https://app.oficinacam.com/) or download the desktop edition.

### Download 0.97.0

| System | Installer |
| --- | --- |
| Windows x64 | [EXE](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.0/Oficina-CAM_0.97.0_windows-x64.exe) · [MSI](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.0/Oficina-CAM_0.97.0_windows-x64.msi) |
| macOS | [Apple Silicon DMG](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.0/Oficina-CAM_0.97.0_macos-arm64.dmg) · [Intel DMG](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.0/Oficina-CAM_0.97.0_macos-x64.dmg) |
| Linux x64 | [AppImage](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.0/Oficina-CAM_0.97.0_linux-x64.AppImage) · [DEB](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.0/Oficina-CAM_0.97.0_linux-x64.deb) |

[Checksums](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.0/SHA256SUMS.txt) · [Latest stable release](https://github.com/gitalexcampos/oficina-cam/releases/latest) · [Website](https://www.oficinacam.com/)

### Post-processors

- Import a trusted [Fusion .cps file](https://app.oficinacam.com/manual-en.html#pos-editor-cps) alongside existing .ofpost profiles. Run a sample, inspect the NC preview and save the selected revision with your project. Processing runs locally in an isolated runtime. Only a subset of the Fusion post API is supported.
- Test compatible XYZ jobs with Estlcam, UCCNC, Mach3Mill and GRBL. The script controls the output. Oficina CAM checks recognized motion and machine states without rewriting the program. Review warnings about commands the checker cannot interpret.
- Enable optional XY arcs with incremental I/J centers. The verifier checks rounding against the remaining path tolerance. Tool metadata now reflects the cutter geometry. Flood coolant is available for all four profiles and mist for UCCNC and Mach3Mill.
- Review [safe retracts](https://app.oficinacam.com/manual-en.html#pos-editor-retracoes). Clearance Height uses the work offset. G53 and G28 are offered for compatible jobs and controllers. Verify machine references, fixtures and the starting position before running a program.
- The [native Estlcam post](https://app.oficinacam.com/manual-en.html#gcode-estlcam) adds optional M6 formats, auxiliary outputs and a manual spindle-speed pause. Keep the head clear before raising Z on supported lateral-entry cuts. Use a compatible native post for protected undercut exits.

### Toolpaths

- Adjust [lead-ins and lead-outs](https://app.oficinacam.com/manual-en.html#operacoes-ligacoes) on supported tracing, contouring, roughing and 3D finishing operations. Choose entry and exit locations for separate pockets where available.
- Finish disconnected regions by pocket or work by depth in 2D and 3D Roughing. The 2D pocket-order fix covers additional selection modes.
- Improve Scallop coverage on complex surfaces and reduce unnecessary 3D Parallel transfers where clearance can be verified.

Back up existing projects, inspect the simulation and review the file in your controller. Software tests do not certify a machine, its macros or the post you import.

### Illustrated manuals

[English](https://app.oficinacam.com/manual-en.html#novidades) · [Português](https://app.oficinacam.com/manual.html#novidades) · [Español](https://app.oficinacam.com/manual-es.html#novidades) · [Deutsch](https://app.oficinacam.com/manual-de.html#novidades) · [Italiano](https://app.oficinacam.com/manual-it.html#novidades) · [Français](https://app.oficinacam.com/manual-fr.html#novidades)
