Oficina CAM 0.98.0 adds project units and continuous ramping for closed 2D contours.

- **Millimeters and inches.** Choose one display unit per project. Type fractions or explicit units such as `1/4 in` or `6.35 mm`. Select the NC output unit separately for compatible posts.
- **[Continuous ramp in 2D Contour](https://app.oficinacam.com/manual-en.html#contorno-externo-rampa).** Set the maximum drop per revolution, angle and ramp feed, then finish with one to ten laps at final depth.
- Native form controls now follow the dark theme for improved legibility.

### Before machining

- Switching display units keeps the physical geometry unchanged. Check the output unit and work offset in the NC preview, especially if a controller uses an external unit setting.
- A 5 mm descent at up to 0.5 mm per turn takes 10 turns when the compensated perimeter and angle allow it. Short profiles can require additional turns. Check flute length, tab lifts and transfers in simulation. Single and multiple passes remain available.

[Open the web app](https://app.oficinacam.com/) · [Units guide](https://app.oficinacam.com/manual-en.html#unidades)

### Download 0.98.0

| System | Installer |
| --- | --- |
| Windows x64 | [EXE](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.98.0/Oficina-CAM_0.98.0_windows-x64.exe) · [MSI](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.98.0/Oficina-CAM_0.98.0_windows-x64.msi) |
| macOS | [Apple Silicon DMG](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.98.0/Oficina-CAM_0.98.0_macos-arm64.dmg) · [Intel DMG](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.98.0/Oficina-CAM_0.98.0_macos-x64.dmg) |
| Linux x64 | [AppImage](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.98.0/Oficina-CAM_0.98.0_linux-x64.AppImage) · [DEB](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.98.0/Oficina-CAM_0.98.0_linux-x64.deb) |

[Checksums](https://github.com/gitalexcampos/oficina-cam/releases/download/v0.98.0/SHA256SUMS.txt) · [Latest stable release](https://github.com/gitalexcampos/oficina-cam/releases/latest) · [Website](https://www.oficinacam.com/)
