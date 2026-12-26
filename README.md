<p align="center">
  <img src="src-tauri/icons/128x128.png" width="96" height="96" alt="Oficina CAM logo">
</p>

<h1 align="center">Oficina CAM</h1>

<p align="center">
  <strong>Open-source CAM for 3-axis and 4-axis CNC milling.</strong><br>
  Plan, simulate and export toolpaths in your browser or on Windows, macOS and Linux.
</p>

<p align="center">
  <a href="https://github.com/gitalexcampos/oficina-cam/releases/latest"><img src="https://img.shields.io/github/v/release/gitalexcampos/oficina-cam?label=release&amp;color=167ba3" alt="Latest release"></a>
  <a href="https://github.com/gitalexcampos/oficina-cam/actions/workflows/release.yml"><img src="https://github.com/gitalexcampos/oficina-cam/actions/workflows/release.yml/badge.svg" alt="Desktop release checks"></a>
  <a href="https://www.oficinacam.com/#downloads"><img src="https://raw.githubusercontent.com/gitalexcampos/oficina-cam/download-stats/downloads.svg" alt="Desktop downloads" title="Installer downloads across stable releases, including repeat downloads"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-167ba3" alt="MIT license"></a>
</p>

<p align="center">
  <img src="docs/screenshots/three-axis-walnut.gif" width="100%" alt="Oficina CAM simulating a ball end mill following the carved details of a walnut cross in X, Y and Z">
  <br>
  <em>3D Parallel finishing on a walnut cross. The workpiece stays fixed as the cutter moves in X, Y and Z.</em>
</p>

<p align="center">
  <strong><a href="https://app.oficinacam.com/">Open in browser</a></strong> ·
  <strong><a href="https://github.com/gitalexcampos/oficina-cam/releases/latest">Download desktop</a></strong> ·
  <a href="https://www.oficinacam.com/">Website</a> ·
  <a href="https://app.oficinacam.com/manual-en.html">Manual</a> ·
  <a href="GUIDE.md">Project guide</a> ·
  <a href="https://github.com/gitalexcampos/oficina-cam/issues">Issues</a>
</p>

## New in 0.100.0

**Oficina CAM is now AI-ready.** A compatible, authorized [MCP client](GUIDE.md#mcp-server-for-ai-assistants-desktop-only) can inspect a project and prepare a private draft for a supported plate on desktop. The CAM engine calculates the paths. You review the setup, simulation and NC output.

- **[Installable plugins](GUIDE.md#installable-plugins).** Review a signed package and its permissions on desktop or web. Plugins and AI clients use shared application services with separate grants.
- **[G54 at a hole center](https://app.oficinacam.com/manual-en.html#bloco-origem-clique).** Preview a highlighted rim and set XY while keeping your chosen Z reference.
- **Offline help.** English ships with the desktop app. Other editions download automatically and stay available offline after verification.
- **Languages.** Polish joins the interface and manual. Turkish machining terms and illustrations have been updated.

[Release notes](docs/releases/release-notes-0.100.0.md)

## Features

- **3-axis milling.** Arrange multiple parts on one blank. Face stock, rough pockets, drill holes and finish curved surfaces with parallel, constant Z or scallop passes.
- **Indexed 4-axis machining (3+1).** Choose several A angles for one operation. The stock rotates between cuts, and the simulation carries the remaining material from one position to the next.
- **Continuous 4-axis machining.** Wrap a drawing or height map around a cylinder. Rough a 3D part, revisit remaining stock and finish with longitudinal, circular or spiral passes.
- **Engraving and reliefs.** Follow open or closed lines with Trace, carve lettering with V-Carve, or turn an image into engraving passes with Photo V-Carve.
- **Simulation and workholding.** Inspect stock removal, tool reach and estimated machining time. Check the holder, chuck, jaws and tailstock for close approaches and possible collisions.
- **Local workflow.** Import STL, OBJ, STEP, IGES, DXF, SVG, PNG and JPEG files. Save editable `.ofcam` projects. The desktop app also supports [SolidCraft](GUIDE.md#solidcraft-connection-desktop-only) and [MCP](GUIDE.md#mcp-server-for-ai-assistants-desktop-only).
- **Custom post-processors.** Create an `.ofpost` profile or use a compatible Autodesk Fusion `.cps` script (experimental). [Using CPS scripts](https://app.oficinacam.com/manual-en.html#pos-editor-cps)
- **G-code.** Choose Mach3, Mach4, GRBL 1.1, LinuxCNC, FluidNC, DDCS 3.1, DDCS 4.1, DDCS Expert, MASSO G3 or Estlcam. LinuxCNC and FluidNC support indexed and simultaneous A motion, optional coolant control and tool changes. Check the [controller guide](GUIDE.md#operation-sequence-and-g-code) for machine requirements and XYZ-only options.

> Four-axis machining is experimental. It uses one model with A parallel to X or B parallel to Y. Continuous rotation requires inverse-time feed (G93). Check your controller, actual fixture dimensions, work offsets and tool clearances before cutting.

## For developers

Start with the [architecture guide](docs/development/architecture.md) and [contribution guide](CONTRIBUTING.md) for the project layout, focused tests and build commands.

Use Node.js 24. From the repository root, run `npm ci` and `npm start`, then open [localhost:4173](http://127.0.0.1:4173/).

- **Web.** Edit the source in [`src/`](src/). Run `npm test` for regressions and `npm run build` to generate the web app and eight manuals in `site/`.
- **CAM Core.** The web, portable and desktop editions share the [Rust calculation engine](cam-core/README.md) compiled to WebAssembly. After editing `cam-core/`, run `npm run build:cam-core` before testing the app.
- **Desktop.** Follow the [Tauri setup](GUIDE.md#build-the-desktop-application), then use `npm run desktop:dev`. The [portable build](GUIDE.md#build-the-portable-app-and-offline-manuals) runs from a local HTML file. Generate the app and offline manuals with `npm run portable` and `npm run manual`.
- **Contributing.** Include the operation, tool, settings and steps to reproduce a bug. Share only models you have permission to publish. See the [MIT license](LICENSE) and [third-party notices](GUIDE.md#license).
