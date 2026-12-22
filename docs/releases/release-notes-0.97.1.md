Oficina CAM 0.97.1 fixes multi-tool XYZ exports and adds a Turkish interface and illustrated manual.

### Export selected operations in machining order

- Fixed a silent failure when exporting multiple tools in single-tool mode, reported on DDCS 4.1 in the browser and Linux AppImage.
- Preview each program before saving. The web app downloads one ZIP. The desktop app prompts for a folder and creates a new numbered set without overwriting previous files.
- A roughing pass with T1, a finishing pass with T2 and a contour with T1 produce three files. Consecutive operations using the same tool and geometry stay together.
- Mach3 and Mach4 users can select **One file per tool**. Single-tool posts split the job automatically when in-program tool changes are disabled. Existing manual pauses and controller-managed changes remain available where supported.
- Run the files in numerical order. Check the tool, tool-tip zero and work offset before each program. Rotary programs retain their existing export rules.

### Türkçe

Başlangıç penceresinden veya Yardım menüsünün yanındaki listeden **Türkçe** seçin. [Türkçe kullanım kılavuzunu açın](https://app.oficinacam.com/manual-tr.html).

The app remembers your language choice. New installations still start in English.

[Open the web app](https://app.oficinacam.com/) · [Export guide](https://app.oficinacam.com/manual-en.html#gcode)

### Download 0.97.1

| System | Installer |
| --- | --- |
| Windows x64 | [EXE](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.1/Oficina-CAM_0.97.1_windows-x64.exe) · [MSI](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.1/Oficina-CAM_0.97.1_windows-x64.msi) |
| macOS | [Apple Silicon DMG](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.1/Oficina-CAM_0.97.1_macos-arm64.dmg) · [Intel DMG](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.1/Oficina-CAM_0.97.1_macos-x64.dmg) |
| Linux x64 | [AppImage](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.1/Oficina-CAM_0.97.1_linux-x64.AppImage) · [DEB](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.1/Oficina-CAM_0.97.1_linux-x64.deb) |

[Checksums](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.97.1/SHA256SUMS.txt) · [Latest stable release](https://github.com/gitalexcampos/oficina-cam/releases/latest) · [Website](https://www.oficinacam.com/)
