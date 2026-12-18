Oficina CAM 0.89.2 improves the experimental 2D Adaptive Clearing operation.

### 2D Adaptive Clearing

- Eligible open STEP floors can use a continuous, rounded path that enters from the stock edge and works inward around a circular island.
- In closed pockets, the planner compares eligible cutting layouts and chooses the fastest validated option for the configured machine. It can reuse already cleared paths to reduce retracts.
- Identical rounded XY moves now share their engagement and clearance checks across layers. Each helical entry is checked at its own depth.
- On the supplied STEP pocket with a 4 mm flat end mill and 1.6 mm optimal load, the repeat calculation fell from 20.3 to 10.7 seconds with identical Mach3 output. Independent replay measured a peak engagement of 77.25° against the 78.46° limit.

### Desktop downloads

- **Windows x64** — `.exe` or `.msi`
- **macOS** — separate `.dmg` installers for Apple Silicon and Intel
- **Linux x64** — `.AppImage` or `.deb`

The release includes signed updater files and `SHA256SUMS.txt`. [User manual](https://app.oficinacam.com/manual-en.html) · [Official download page](https://www.oficinacam.com/#downloads)
