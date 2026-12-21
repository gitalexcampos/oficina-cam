## Oficina CAM 0.96.0

Mill holes and threads, finish screw seats and create a post-processor for your controller. The same machining tools are available in the [web app](https://app.oficinacam.com/) and on desktop.

### Download 0.96.0

| System | Installer |
| --- | --- |
| Windows x64 | [EXE](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.96.0/Oficina-CAM_0.96.0_windows-x64.exe) · [MSI](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.96.0/Oficina-CAM_0.96.0_windows-x64.msi) |
| macOS | [Apple Silicon DMG](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.96.0/Oficina-CAM_0.96.0_macos-arm64.dmg) · [Intel DMG](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.96.0/Oficina-CAM_0.96.0_macos-x64.dmg) |
| Linux x64 | [AppImage](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.96.0/Oficina-CAM_0.96.0_linux-x64.AppImage) · [DEB](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.96.0/Oficina-CAM_0.96.0_linux-x64.deb) |

[Checksums](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.96.0/SHA256SUMS.txt) · [Latest stable release](https://github.com/gitalexcampos/oficina-cam/releases/latest) · [Website](https://www.oficinacam.com/)

### Five new operations

Open the arrow beside **Drilling** for the first four operations. Find **2D Chamfer** under **2D Contour**.

- [Bore milling](https://app.oficinacam.com/manual-en.html#furacao-fresamento) opens or enlarges a hole with a helical path or circular depth passes.
- [Screw seats](https://app.oficinacam.com/manual-en.html#furacao-alojamentos) produces a conical countersink or a cylindrical counterbore on a prepared hole.
- [Thread milling](https://app.oficinacam.com/manual-en.html#furacao-rosca) is experimental. Set the pitch, hand and number of starts for internal or external threads. Check clearance at the pilot hole or boss. The simulated profile cannot certify thread fit.
- [Rigid tapping](https://app.oficinacam.com/manual-en.html#furacao-macho) uses a cutting or forming tap in a prepared hole. It requires LinuxCNC G33.1 and verified spindle synchronization. It is disabled by default.
- [2D Chamfer](https://app.oficinacam.com/manual-en.html#contorno-externo-chanfro) finishes selected horizontal edges with a compatible cutter.

### Drilling and 2D Roughing

- [Drilling](https://app.oficinacam.com/manual-en.html#furacao-ciclos) now offers seven cycles, including chip breaking, dwell, center drilling, countersinking and reaming. The tool library includes example thread mills and taps.
- [2D Roughing](https://app.oficinacam.com/manual-en.html#desbaste-2d-ordem) can finish a pocket before traveling to the next one. Choose depth order to machine each layer across multiple pockets.

### Post-processors

- Create, duplicate, test and share [custom profiles](https://app.oficinacam.com/manual-en.html#pos-processadores) offline as `.ofpost` files. Each project keeps the selected revision. The editor includes FANUC 0i-MF Plus and SINUMERIK 828D XYZ examples. [Build the FANUC example step by step](https://app.oficinacam.com/manual-en.html#pos-fanuc).
- [MASSO G3](https://app.oficinacam.com/manual-en.html#gcode-masso) brings the total to ten native posts. It supports optional G81/G82 cycles and controller-managed tool changes in XYZ, plus compatible indexed and continuous A-axis jobs.
- [Estlcam](https://app.oficinacam.com/manual-en.html#gcode-estlcam) supports validated dovetail paths in Trace and 2D Contour. At the M00 pause, check that the entire head is clear of stock and fixtures before resuming the Z retraction.
- Compare native posts by [G-code](https://app.oficinacam.com/manual-en.html#pos-codigos) and [operation](https://app.oficinacam.com/manual-en.html#pos-operacoes).

Back up projects before editing them in a new version. Check the simulation, offsets, tool changes and clearances, then verify the NC program with a safe dry run. Software checks cannot certify your machine or a custom profile.

### Illustrated manuals

[English](https://app.oficinacam.com/manual-en.html#novidades) · [Português](https://app.oficinacam.com/manual.html#novidades) · [Español](https://app.oficinacam.com/manual-es.html#novidades) · [Deutsch](https://app.oficinacam.com/manual-de.html#novidades) · [Italiano](https://app.oficinacam.com/manual-it.html#novidades) · [Français](https://app.oficinacam.com/manual-fr.html#novidades)
