Oficina CAM 0.89.1 improves STEP selection around raised islands.

### Fixes

- **2D Adaptive Clearing** can select a planar area around a raised island even when the outer edge is open. It uses the original STEP floor and island boundaries and checks the projection of supported round island fillets at the machining depth.
- **2D Contour** lists the eligible CAD profiles after a face is picked. Choose the intended profile from the list or by clicking its blue outline. The calculation message now explains the next step when a face has several profiles.
- **3D Roughing** points to **Select by Face** when a STEP area around an island opens to the outside and the cavity picker cannot select it.

### Desktop downloads

- **Windows x64** — `.exe` or `.msi`
- **macOS** — separate `.dmg` installers for Apple Silicon and Intel
- **Linux x64** — `.AppImage` or `.deb`

This release includes signed updater files and `SHA256SUMS.txt`. [User manual](https://app.oficinacam.com/manual-en.html) · [Official download page](https://www.oficinacam.com/#downloads)
