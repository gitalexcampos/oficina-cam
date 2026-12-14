# Oficina CAM

**Oficina CAM** is a CAM application for **3-axis XYZ CNC milling machines**. Import STL, STEP, IGES or OBJ models and DXF drawings, prepare machining operations, preview toolpaths, simulate material removal and export G-code for **Mach3, GRBL 1.1 or LinuxCNC**. A manufacturing toolbar, operation tree and interactive 3D viewport keep the workflow in one place.

Calculations run locally on your computer: the application does not upload your model to a machining server. It is available as a browser application, a portable HTML file and a Tauri desktop application sharing the same CAM source. Desktop installers are published separately; updating the website does not update an installed desktop application.

**[Open Oficina CAM](https://app.oficinacam.com/)** · **[Official website](https://www.oficinacam.com/)** · **[Latest desktop downloads](https://github.com/gitalexcampos/oficina-cam/releases/latest)**

**Illustrated manuals:** [English](https://app.oficinacam.com/manual-en.html) · [Spanish](https://app.oficinacam.com/manual-es.html) · [Portuguese](https://app.oficinacam.com/manual.html)

The interface supports **English, Portuguese and Spanish**, with English as the default for a new installation. Choose a language beside **Help**, in the startup dialog or in **Application settings**. The preference is saved for the current browser or desktop installation. Open **Help → Documentation** to read the manual in the selected language. **Help** also contains optional Tally forms for reporting a problem or submitting a finished project. The forms require an internet connection and you decide what to share.

The compact startup dialog lets you **import a local model**, open an existing project, start without saving, create and save a new project, or recover a local copy. **Import settings** previews a settings JSON from another computer and applies it after confirmation. Use **Do not show this window next time** to open the workspace directly on later launches. You can restore the dialog with **Show startup window on opening** in **Application settings**.

## Privacy, local processing and ownership

**Your work stays yours. Oficina CAM is free, open source and yours to keep.**

- **Entirely local CAM:** toolpath calculations, material-removal simulation and G-code generation run on your own computer. The app does not upload your models or machining projects to an Oficina CAM server. Desktop and portable versions can perform CAM work offline.
- **No usage monitoring:** the app has no usage analytics, telemetry or advertising trackers. Oficina CAM does not monitor your activity, and no account is required.
- **No subscription or expiration:** there is no trial period or expiring license. The version you download remains yours to use under the [MIT license](LICENSE), which also permits studying, modifying and redistributing the software subject to its terms. This does not depend on an active subscription or an online license check.

### Network connections and optional services

Local CAM processing does not mean zero internet connections. The browser must load the web app from its host; the desktop app checks GitHub for updates and downloads installers when requested. Hosting and download providers may process technical connection data under their own policies. These requests do not upload your machining project for CAM calculation.

The SolidCraft connection and the optional MCP server operate locally. If you enable MCP and connect an AI client, any data you choose to share with that client is handled according to the client and its provider; a cloud-based AI provider is not made local by connecting through MCP. SpaceMouse support communicates with the local 3DxWare driver.

The official product website is separate from the CAM app. It embeds YouTube videos, queries GitHub for the latest downloads and links to external services. Those services have their own privacy policies; the app's no-tracking statement is not a promise that third-party websites or hosting providers keep no connection logs.

## Screenshots

**Cross model: machining toolpaths and the operation tree**

![Oficina CAM showing machining toolpaths for a cross STL and its operation tree](https://raw.githubusercontent.com/gitalexcampos/oficina-cam/315369ca5f764edd9fc31dff4f6e25bec078a2f4/screenshot-oficina-cam-workspace.jpg)

**Cross model: material removal simulation**

![Oficina CAM simulating material removal for the cross STL](https://raw.githubusercontent.com/gitalexcampos/oficina-cam/315369ca5f764edd9fc31dff4f6e25bec078a2f4/screenshot-oficina-cam-simulation.jpg)

These screenshots show the Portuguese interface. The same workflow is available in English and Spanish.

## New in 0.89.0

- **Drilling** supports simple and full-retract peck cycles, drill bits in the tool library and material presets. Detect compatible blind and through holes in STEP, select STEP or DXF circles, or enter XY positions.
- **Experimental 2D Adaptive Clearing** uses a radial engagement target and verified helical entries. It supports regions from mesh models, STEP and DXF.
- **STEP face selection** works from angled views in 2D Roughing and 2D Contour. 2D Roughing can use original STEP pocket floors and islands, and 3D Parallel can use supported CAD surfaces for tool contact.
- **DXF stock setup** supports margins and a physical stock-bottom height reference. The startup screen can import models directly, and the web toolbar links to desktop downloads.

[0.89.0 release notes](https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.89.0) · [Illustrated 0.89 manual](https://app.oficinacam.com/manual-en.html#novidades-089)

## New in 0.88.0

- **Image relief** imports PNG and JPEG as closed 3D heightmap meshes. Set the physical width, relief height, base thickness and sampling resolution before importing. White is high by default, the image's top edge is +Y and fully transparent pixels stay at the base. Use Parallel 3D to follow the surface. Saving an OFCAM project embeds the mesh and conversion settings; updating from the image lets you revise them.
- **Experimental planar Trace** follows selected DXF centerlines at a depth below the physical stock top. Use Geometry to pick whole chains or individual segments. Separate strokes retract to safe Z. The V-bit library geometry uses the included angle, tip diameter (zero for a sharp point), maximum diameter and flute length. Trace checks both the cutting length and the depth at which the V reaches its maximum diameter. Try [the metric DXF example](tests/fixtures/trace.dxf).
- **Local model and drawing import** supports STL, STEP, IGES, OBJ and 2D DXF. Full-size STL sheets such as 2,440 × 1,220 × 18 mm keep their original scale.
- **2D Contour** can follow several selected profiles, including original CAD edges from an imported STEP file or a STEP-capable SolidCraft link. Compatible planar arcs export as G2/G3.
- **3D Parallel** can remove stock in multiple layers. **2D Roughing**, previously Flat Finishing, can work at one height or in multiple depth passes. **3D Roughing** is the new name for 3D Adaptive Clearing.
- **Help** groups Documentation and the two optional feedback forms. SpaceMouse controls are in **Application settings → SpaceMouse**.

[Desktop release 0.88.0](https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.88.0) provides Windows x64, Linux x64 and macOS Intel and Apple Silicon installers.

## New in 0.87.0

- **Fixture-aware machining on desktop and web:** visually position box/cylinder fixtures in the setup. Paths account for registered fixture geometry; detected collisions block G-code export. Check results depend on the supplied cutter, shank and holder dimensions.
- **Fewer unnecessary Z lifts in 3D Parallel:** certified direct and curved links are retained away from fixtures; clearance checks still govern retractions near obstacles.
- **Machine holder settings:** holder diameter and length now belong to the machine library, while cutting geometry and stickout remain properties of the tool.
- **Localized fixture feedback:** English and Spanish now cover additional fixture errors and machining messages.
- **Dedicated domains:** [oficinacam.com](https://www.oficinacam.com/) presents the project and downloads; [app.oficinacam.com](https://app.oficinacam.com/) runs the browser app.

[Desktop release 0.87.0](https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.87.0) includes Windows x64, Linux x64 and macOS Intel/Apple Silicon packages. Desktop 0.85.0 and newer can use the built-in updater. See the [release notes](release-notes-0.87.0.md) for validation and limitations.

## New in 0.86.0

- **Independent project tabs:** keep several jobs open, each with its own model, setup, operations, calculated paths, save destination and SolidCraft link. **New** and **Open project** preserve work already in the current tab.
- **SolidCraft connection on desktop:** import and link a CAD body from **Import model → From SolidCraft**, follow geometry changes, and reconnect a uniquely identified saved file and body after restarting SolidCraft. Review affected selections and recalculate changed toolpaths. The new [illustrated integration chapter](https://app.oficinacam.com/manual-en.html#solidcraft-desktop) covers the complete workflow.
- **Desktop MCP for AI assistants:** an opt-in, authenticated local server exposes project inspection and CAM commands. Project changes require a separate setting; it does not control CNC hardware. See the [MCP guide](https://app.oficinacam.com/manual-en.html#mcp-desktop).
- **Mach3, GRBL 1.1 and LinuxCNC export:** select the controller in **Post process → Controller**. Mach3 remains the initial default, and each project retains its selection. GRBL and LinuxCNC currently require the same physical cutter and T number throughout each file; export tool changes as separate files.
- **English by default, with Portuguese and Spanish retained:** saved language preferences remain unchanged. The browser also displays its version, and all three manuals include the SolidCraft and post-processor guides.

[Desktop release 0.86.0](https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.86.0) provides Windows x64, Linux x64 and macOS Intel/Apple Silicon packages. Desktop 0.85.0 users can update through the version button beside SpaceMouse; older installations need a manual download. Software validation does not replace a machine-specific CNC check.

## Features

### Model, stock and work origin

- Import binary or ASCII STL in millimeters at its original scale, up to 3,000 mm per axis. Rotate the part about X, Y and Z.
- Import single-part STEP (`.step`, `.stp`, `.ste`) or IGES (`.igs`, `.iges`) locally. Open CASCADE converts the file units to millimeters and tessellates with 0.05 mm linear deflection and 0.25 rad angular deflection. Compatible operations can also use the [original STEP geometry](#original-step-geometry-in-machining).
- Import OBJ geometry with polygon faces, including concave faces. Select the source units and confirm the resulting dimensions before importing. Materials and textures are ignored.
- Import 2D ASCII DXF drawings with lines, arcs, circles and planar polylines. Check the drawing units and enter the stock thickness. Import opens stock setup so you can adjust the margins. The project retains the vectors for Contour and Roughing regions or Drilling centers. Choose **Stock bottom** where applicable to include the lower margin in the cut depth.
- A project with STEP stores the original bytes and their millimeter translation into the embedded mesh coordinates. The usual setup rotation is saved alongside the mesh. Use **Export original STEP** in the model panel to recover the file after reopening. These projects require a reader that supports the new project format.
- In the browser, **Import model** opens the file picker directly. On desktop, choose **From computer** or **From SolidCraft**. Once a model is loaded, the command becomes **Configure model**. It opens the same model panel as clicking the model in the tree, with controls for that model's origin.
- Configure independent X, Y, top and bottom stock margins, initially zero. Model and stock dimensions remain visible in the viewport.
- Pick a G54 origin at corners, edge midpoints or the center of the stock top or bottom. Clicking the bottom also updates the Z reference. XY defaults to stock bounds; model bounds and custom coordinates are available.
- Set axis directions and edit the setup after creating operations. Affected toolpaths are marked for recalculation while their parameters are retained.
- Update a linked mesh or CAD file from its panel or context menu. Geometry changes invalidate affected paths and flag selections that need review. File linking depends on browser capabilities and permissions.

### SolidCraft connection (desktop only)

Use **Import model → From SolidCraft** on desktop to select a body from the active SolidCraft document and connect it to the CAM project. Both applications run on the same computer. If needed, enable **Preferences → Assistant → Agents through MCP → Let AI agents connect** in SolidCraft; see its [official control protocol](https://github.com/tangency-labs/solidcraft/blob/main/docs/control-protocol.md). Activate another document in SolidCraft to choose one of its bodies.

After importing, **Configure model** and the model tree open the same panel. For a computer file, it offers linked-file refresh, embedded STL export and part orientation. For a SolidCraft model, it also provides document/body selection, **Import and link**, **Update automatically**, **Update now** and **Unlink**. There is no separate SolidCraft header button. Export and orientation remain available for the embedded CAD mesh.

Automatic updates are enabled initially. Only the active CAM project tab synchronizes; other tabs retain their own embedded mesh and link. Synchronization waits during calculations, simulation, pending edits or when another CAD document is active. Return to the linked CAD document and CAM project tab to resume. Geometry changes preserve machining parameters, invalidate toolpaths and retain recognizable region selections; review flagged regions and recalculate before exporting. Unchanged geometry keeps calculated paths. Deleted or recreated bodies require explicit selection.

The project keeps its embedded mesh, so CAM continues working with SolidCraft closed. For a saved CAD document, the link also stores an opaque saved-file identifier. With automatic updates enabled, reopening SolidCraft or restoring the CAM project reconnects when the same saved file and body are uniquely identified, even when the CAD session ID changes. With automatic updates disabled, **Update now** can reconnect that saved link explicitly. Matching names alone never restores a connection. Unsaved documents, moved files, older links without this identifier, or ambiguous matches require selecting and linking the body again. Tokens and raw local paths are excluded from portable projects.

When SolidCraft can export the chosen body as STEP, the desktop connection stores the original STEP alongside its corresponding mesh and makes the CAD geometry available to compatible operations. Mesh bodies and unavailable STEP exports use STL transfer. The import places minimum X/Y at zero and the top at Z0 before CAM orientation. The CAM setup defines G54 independently of global CAD translations. Review the setup and selections after changes to the model bounds. [Illustrated SolidCraft integration guide](https://app.oficinacam.com/manual-en.html#solidcraft-desktop)

### MCP server for AI assistants (desktop only)

Open **the settings gear → MCP · AI assistants** to connect a compatible local AI client. The server is **disabled by default**, with project changes separately disabled. Enable it and apply to serve MCP Streamable HTTP at `http://127.0.0.1:49731/mcp`; the local port is configurable. Every request requires the installation's Bearer key, including read-only queries. **Copy HTTP configuration** provides the endpoint and authentication for your client. The application must remain open, and a cloud-hosted MCP client cannot reach this loopback address.

An assistant can inspect projects, setup, operations and libraries. With **Allow project changes** enabled, the exposed commands can create a project, import STL content, change setup and operations, organize the sequence and start calculation jobs. Calls identify the target `projectId`; mutations check its revision to avoid applying stale changes to another tab or a newer edit. Calculations return a job identifier for status/cancellation. Project and G-code exports return content in chunks; MCP does not accept arbitrary filesystem paths or run CNC hardware. The authoritative command schemas are published through `tools/list`. `export_gcode` uses the project's selected post unless its optional `postProcessor` argument overrides that export with `mach3`, `grbl` or `linuxcnc`; the override does not change project settings.

The connection panel shows status, masks the key initially, can rotate it and reports the last command without its arguments. Preferences are remembered per desktop installation; the key is excluded from OFCAM files and exported application settings. Client configuration formats vary: adapt the copied HTTP configuration to the client's URL/header fields. Data returned to the client is handled by the chosen client and AI provider. This MCP server is separate from the SolidCraft mesh connection and is not included in the browser application. See the dedicated [MCP and AI assistants guide](https://app.oficinacam.com/manual-en.html#mcp-desktop) for setup, project revisions, jobs and troubleshooting. This MCP server is included in desktop 0.86.0 and later.

### Machining strategies

| Operation | Purpose |
| --- | --- |
| **Face Milling** | Pass across stock top, optionally extending beyond X/Y bounds. Extra depth passes can remove stock thickness. |
| **2D Roughing** | Clear a bounded XY region at one height or in multiple depth passes. Use original planar STEP pocket floors and islands, or set a fixed depth or the stock bottom for closed DXF regions. |
| **2D Adaptive Clearing (experimental)** | Clear pockets in layers with a radial engagement target and verified helical entry. Use STEP, mesh or closed DXF regions with a flat end mill. Find it under the arrow beside 2D Roughing. |
| **2D Contour** | Follow a silhouette, face, cavity, closed DXF profile or original planar CAD profile. Supports inside and outside cuts, ramp entries, multiple depths and holding tabs. |
| **3D Roughing** | Use layered contours, helical pocket entries where they fit, and intermediate upward passes along walls. Use stock from previous operations to target remaining material. |
| **3D Parallel** | Follow a relief at a configurable angle in G54. Use a single finishing stage or enable multiple layers and set the maximum stepdown. Supported STEP surfaces can refine cutter contact. |
| **Drilling** | Drill multiple centers to a shared tip depth using simple drilling or full-retract pecks. Use STEP hole detection, circular STEP or DXF profiles, or manual XY positions. |

Saved projects with the former **Layer Roughing** strategy can still be reopened. Use **3D Parallel → Passes → Multiple layers** for new layered raster operations.

**3D Roughing** uses layered contours. Verified clear internal rapid links lift by **0.3 mm**, travel in XY and return at plunge feed. Consecutive clear links at one height share a lift and return. Verification considers the complete cutting profile. Without a clearance certificate, cutting links or the required retract are retained.

Local corner feeds range from **60% to 100%** of the programmed feed based on direction changes. Small corner blends are accepted only when geometric checks permit. These heuristics **do not implement industrial constant-engagement control**: engagement can still increase at corners or links.

Enable **Use stock from previous operations** under **3D Roughing → Passes** to reconstruct remaining stock from actual preceding trajectories and cutter geometry. This includes unchecked predecessors in the same setup. It can detect both narrow corners a larger cutter missed and material outside an earlier operation's selected area. Missing or changed predecessor paths require dependent operations to be recalculated. This is predicted stock, assuming those programs have actually run, not a measurement of the physical part. The representation is a conservative height map for machining from above, with resolution limits.

**3D Parallel** supports arbitrary pass angles: **0°** follows G54 X, **90°** follows Y and **45°** creates diagonal passes. Adjacent passes may use tangential loop links when the full cutter motion is verified clear against the model and selection. Compatible curves use G2/G3; otherwise verified linear links or retracts remain.

Enable **Smooth toolpath** in 3D Parallel to filter compatible cutting moves with a configurable tolerance, initially **0.01 mm**. It preserves pass boundaries, entries, exits, feed changes and machine-state transitions. Proposed shortcuts and arcs must pass geometric validation against the STL and complete cutting profile. Unsupported or uncertified sections retain their original moves. Preview, simulation, residual stock and post-processing use the final trajectory.

### Geometry and height limits

Limit each operation by the whole stock, part silhouette, selected faces or cavity openings. Select multiple connected flat or curved surfaces, or several cavities. Face selections use their top-view silhouette and preserve holes and gaps. Their chain angle controls where surface selection stops at edges. Selections belong to individual operations and are restored when editing them.

The full silhouette in 2D Roughing and 2D Contour supports **Inside** or **Outside**. Inside means inside the whole outline, not only its holes. Upper and lower limits restrict the cutting tip's height independently of the XY boundary. Selecting a region does not make inaccessible undercuts reachable in a 3-axis setup.

#### Original STEP geometry in machining

These workflows use STEP files imported locally or transferred by the SolidCraft desktop link. In the **Geometry** tab, click a visible face from a view where you can distinguish it, including angled views.

| Operation | What the STEP source provides |
| --- | --- |
| [2D Contour](https://app.oficinacam.com/manual-en.html#contorno-externo) | Open **Select by Face** and click the desired closed loop parallel to setup XY. Choose an inner hole or add several loops. Set **Inside** or **Outside**, apply an optional offset before cutter compensation, and set cutting depth under **Heights**. Eligible constant-depth circles and validated planar curves can export as G2/G3. |
| [2D Roughing](https://app.oficinacam.com/manual-en.html#desbaste-2d) | Select a planar pocket floor parallel to setup XY to use its Z, original boundary and island loops. Heights and stock to leave limit the depth. |
| [2D Adaptive Clearing](https://app.oficinacam.com/manual-en.html#adaptativo-2d) | Use a planar pocket floor with islands or a supported CAD projection to bound clearing. The planner validates helical entries and links for the selected region. |
| [3D Parallel](https://app.oficinacam.com/manual-en.html#paralelo-3d) | Use original CAD face boundaries. Cutter contact uses supported planar, cylindrical and spherical surfaces with mesh protection. Freeform surfaces and IGES use the mesh for contact. |
| [Drilling](https://app.oficinacam.com/manual-en.html#furacao) | **Detect STEP holes** uses eligible cylindrical walls aligned with setup Z to suggest center, diameter and entry. When a floor or exit is verified, review the suggested depth and confirm drill tip Z. |

STL and mesh-only SolidCraft links use the available mesh geometry selectors. After updating a model, review flagged selections before recalculating. [CAD workflows in the manual](https://app.oficinacam.com/manual-en.html#novidades-089-cad)

### Tool reach analysis

Use **Analyze tool reach** in the toolbar or model panel before programming a finish. Select a tool and run the analysis in the current setup orientation. The overlay shows **green** for certified accessible sample contact, **red** for identified obstruction and **amber** for inconclusive regions. Large triangles are subdivided and sampled; details below the chosen resolution may require a finer analysis.

Analysis considers the cutting profile, including tapered sides and lateral contact, plus optional cylindrical shank and holder envelopes. The UI identifies the included components. Unknown dimensions are not invented. Repeat analysis after changing model or tool geometry.

Reach and remaining stock are different: a reachable surface can still contain stock because no programmed trajectory passed over it. The map is a sampled geometric assessment of access from above, not a continuous-surface or complete CNC-program certification. It does not model fixtures, flex, machine travel or unremoved stock. The cutting planner retains its own separate checks.

### Tools and material presets

One Tool Library holds **flat end mills**, **ball end mills**, **tapered ball end mills** and **drills**. New milling operations default to T1, with T2 for 3D Parallel. Drilling shows drill bits and uses their diameter, included point angle and usable flute length, with editable feed and RPM. The initial library includes Ø3, Ø5, Ø6 and Ø8 mm HSS drills. Saved operations retain their own tool data when a library record is absent on another computer.

**Feed per tooth** and **cutting speed Vc** are synchronized in tool and preset editors:

- Editing feed per tooth recalculates feed; editing feed recalculates feed per tooth.
- Editing RPM or flute count preserves feed per tooth and recalculates feed.
- Editing Vc recalculates RPM and feed. Editing diameter updates Vc while keeping RPM and feed.
- Vc uses the entered diameter, including tip diameter on tapered cutters; effective contact diameter varies during cutting.

Presets are organized by **tool, material and operation**. Initial materials include aluminum, MDF/pine/softwood, plywood/medium wood, hardwood and graphite. Each operation profile stores stepover, stepdown, feed, plunge, RPM, feed per tooth and Vc. The first profile entered for a new material populates other operations, which can then be edited independently.

Drilling presets provide feed, RPM and an optional maximum peck depth. **Heights** shows the calculated drill point length and uses the final depth measured at the tip. One operation shares a drill, hole top and tip depth across selected centers. Full-retract peck drilling returns above the opening between pecks and moves between centers at safe Z. Simulation and Mach3, GRBL and LinuxCNC exports use the same explicit G0/G1 moves.

**Apply to this operation** copies only the profile matching the current operation. Saving a preset does not automatically alter operations. Initial 25% stepover and 150% stepdown values are editable library defaults, not universal machining recommendations. Applied depth is constrained by applicable tool lengths and operation behavior. Export and import JSON backups to transfer libraries between computers.

### Machine library and time estimates

Under **Configuration → Machine**, select or edit a machine and click **Apply to project**. The initial machine uses **3,000 mm/min** maximum speed and **150 mm/s²** acceleration. Advanced settings include rapid feed, X/Y/Z overrides, a corner-deviation parameter for the time model and estimated manual tool-change duration. Blank axis fields inherit general limits.

Create, save, delete, import and export machine records. The project stores an independent snapshot of the applied machine. Library edits do not change existing projects. Applying a machine updates timing and restarts simulation without changing toolpaths or G-code.

The time model includes acceleration, braking, continuity across collinear segments, corner slowdowns, arcs, axis limits, rapids and the exported **G4 P3** pause for each operation. Manual waiting is included only when a tool change is required and a duration has been configured. A value of zero excludes human waiting time. Travel from the machine's unknown position before program start is not included.

This is a kinematic approximation, not an exact emulator of Mach3 CV, LookAhead, jerk, overrides or communication delay. Its corner-deviation field does not configure the controller or round the actual toolpath. Compare estimated times with measured CNC jobs. See the [Mach3 CV notes](https://www.machsupport.com/wp-content/uploads/2013/02/Mach3_CVSettings_v2.pdf).

### Operation sequence and G-code output

Add operations to the left-hand tree, edit their parameters and check which paths to display, simulate or export. A saved operation's strategy is fixed. Leaving an unsaved edit offers add/update, discard or continue editing.

**Recalculate operations** appears when paths are pending and opens a progress panel. Context menus can update one operation or the model. The toolbar **Calculate** command operates on saved tree entries.

Open **Post process**, then use **Controller** in **NC program → G-code** to choose **Mach3** (initial default), **GRBL 1.1** or **LinuxCNC**. The project saves this choice independently in each tab; older projects default to Mach3. Exports use **.tap**, **.nc** and **.ngc**, respectively. Checked operations retain tree order. All posts use millimeters, feed in **mm/min**, G54, incremental arc centers and modal commands. Changing the post does not recalculate the planned motion. Verified compatible curves use **G2/G3**; other sections remain linear. Proximity ordering and verified local retracts reduce travel. Program start, end and operation transitions retain safe clearance.

The **Mach3** post retains its existing **G64** output and supports manual tool changes using **Tn M6** after retracting to safe Z and stopping the spindle with **M5**. In Mach3, select **Config → General Config → Tool Change → Stop Spindle, Wait for Cycle Start**, and check the installed **M6Start/M6End** macros and motion-controller plugin. **Ignore Tool Change** skips the required change. Re-zero the new tool tip in the same G54 Z reference, preserving X/Y. The first tool must already be mounted, zeroed and correctly recorded as the current tool; its initial T selection does not request an M6. Export accepts **T1–T255**. The app does not install macros or configure Mach3; jogging and resuming depend on that installation and have not been validated on physical hardware. See the [manual tool-change procedure](https://app.oficinacam.com/manual-en.html#gcode-troca), including the case of different cutters sharing a T number.

**GRBL 1.1 and LinuxCNC currently require one physical cutter and the same T number per file.** Multiple same-tool operations can share a file; a change in tool number or geometry blocks export. Export consecutive groups in machining order, complete a program, then change the cutter and set the new tip Z in the same G54 before running the next file. Both posts use **G49**, without tool-table length compensation or **M6**. GRBL emits no **G64/G61** and leaves trajectory planning to its firmware. LinuxCNC uses **G64 P… Q0**, with P bounded by the smaller of 0.01 mm and positive operation tolerance, rounded down; exact-mode paths or tolerances below 0.000001 mm use **G61**. LinuxCNC also declares **G97** for spindle RPM and ends with **M2**. Controller blending adds to CAM approximation and is not reproduced in simulation. See the [post-processor guide](https://app.oficinacam.com/manual-en.html#gcode-pos-processador), [official GRBL command list](https://github.com/gnea/grbl/blob/master/README.md) and [LinuxCNC path-control documentation](https://linuxcnc.org/docs/html/gcode/g-code.html#gcode:g64). New dialects are software-tested; they have not been validated on physical CNC hardware.

Each calculated operation and the footer display hours, minutes and seconds. The footer includes all saved operations, even unchecked ones; simulation and export use the selected subset. Pending paths produce a subtotal. Unsaved draft estimates appear separately.

### Simulation and 3D navigation

Simulate accumulated removal for selected operations and choose quality levels to inspect the result. Stock appearance can be **Default, Wood, Graphite or Aluminum**. The draggable progress panel contains play/pause, restart and **1×, 10×, 50× or 200×** playback controls. Playback speed does not change estimated CNC time.

Toolpaths start hidden during simulation. **Show toolpaths** reveals them. Closing restores the original model/stock view and checked operation paths. Colors are **red for entry ramps/helices**, **green for cutting** and **yellow for rapid or outside-stock travel**.

Left-drag rotates, right-drag pans and the wheel zooms. The orientation cube provides standard views. In **Application settings → SpaceMouse**, check the connection, connect or disconnect, and set the automatic connection preference. The app uses the **3DconnexionJS** SDK and the local **3DxWare** driver. Use **Connect** manually if your browser requires interaction. [SDK terms](dist/3dconnexion-LICENSE.txt)

### Portable projects and recovery

Use **New**, to the left of **Open**, to start another project. If the current tab already contains work, **New** and **Open project** create another tab instead of replacing it. Each tab keeps its own model, setup, operations, draft parameters, calculated paths, file destination and autosave state. Switching between open tabs preserves calculated paths; reopening a project from an OFCAM still requires recalculation. Tool, machine and preset libraries remain shared application settings.

Close a project with its tab's **×**. For unsaved changes, choose **Save**, **Discard** or **Cancel**; canceling or failing to save keeps the tab open. A calculation or file operation must finish or be canceled before switching projects. Each project's local backup is stored independently; the recovery selector under **Application settings → Project and recovery** lets you choose which project to recover.

A **.ofcam project embeds the geometry**, setup, origin, operations, selections, tool parameters and applied machine. It stores the mesh and original STEP where available, or the vectors for a DXF project. Open it on another computer without locating the original file. The model panel can export an embedded mesh as binary STL or recover the original STEP when present.

Projects store editable programming, **not calculated toolpaths or simulated removal**. Reopened operations therefore need **Recalculate operations** before simulation or export. Recalculation is not started automatically.

**Save project** writes directly from the toolbar. The **Project name** is stored inside the OFCAM and can be edited under **Application settings → Project and recovery**. It supplies the suggested filename, but remains independent of the actual filename: choosing another filename or opening an externally renamed file preserves the saved project name. The first save opens a destination picker where supported; later saves update the same authorized file. Use **Save project as…** to choose another destination. Browsers without persistent file access ask for **Project name** on the first save or Save as and download a file named after it.

**Opening an existing project enables autosave immediately**, without requiring a manual save first. After opening or the first save, changes are saved on a debounced schedule. Where supported and authorized, the linked file is updated; otherwise a local recovery copy is maintained. Permission is requested only when needed. The status below the tree distinguishes file updates from local-only recovery; autosave cannot replace a previously downloaded file in a browser without persistent file access.

Recovery is available in the startup dialog and under **Application settings → Recover local copy**. It belongs to the same browser, profile and address and may be erased when clearing browser data. Save a current OFCAM before transferring work.

### Transfer application settings

Open the **gear to the right of GitHub → Export settings** to download one JSON containing the **tool, machine and material preset libraries**, selected language and startup-window preference. On another computer, use **Import settings** in the startup dialog or the settings gear, inspect the counts in the preview and click **Apply import**. Canceling or pressing Esc during the startup preview abandons that import while keeping the startup dialog and typed project name. Applying updates the libraries and preferences without opening, creating or recovering a project. Import replaces the local libraries rather than merging them; export the destination's settings first if you want to keep a copy.

The open project retains its own operations, tool parameters and applied machine. The settings file does not contain STL models, projects, the local recovery copy or file-access permissions; transfer the OFCAM separately for a machining job. Presets whose tool is unavailable are flagged and retained. The gear also provides language selection, **Update current STL**, **Show startup window on opening** and **Recover local copy**.

## Limitations

Oficina CAM is a geometric CAM prototype. Its height-field approach is intended for machining from above. Simulation approximates material removal and does not certify physical surface finish, fixtures, shank/holder clearance or machine travel. Finish operations assume suitable stock preparation. The separate reach-analysis map includes registered component envelopes but does not replace complete program collision checking.

CAM tolerance does not configure controller G64 smoothing. Real motion depends on the machine and controller. Check setup, depths, workholding and generated code before machining. Documentation describes implemented behavior and its limits; synthetic software tests are not physical CNC validation.

## Source and contributions

Editable application modules are in **dist/**. Despite its name, this directory contains source, not generated build output. Tests are in the repository root.

- **main** contains source, tests, documentation and public screenshots.
- **gh-pages** contains generated website files.
- Manual chapters are in `manual-workflow.mjs`, `manual-operations.mjs`, `manual-tools.mjs`, their `manual-en-*` / `manual-es-*` counterparts, and `manual-release-089.mjs`. Diagrams are editable SVG strings.
- Interface translations are in `dist/i18n-ui.js` and `dist/i18n-help.js`; `dist/i18n.js` manages language selection and display translation. User-entered names, numeric values, internal strategy identifiers and NC code remain unchanged.

Website publishing is separate from desktop releases. Build and test first, then publish `site/` at the root of `gh-pages`. Pushing ordinary source changes does not create installers. Desktop releases use `.github/workflows/release.yml`.

When reporting a bug, include operation, parameters, browser and reproducible steps. Share only models and projects you are entitled to publish. Run tests and update documentation when contributing behavior changes.

## License

Original Oficina CAM code and documentation are licensed under the [MIT License](LICENSE), copyright © 2026 Alex Campos.

Third-party components retain their own licenses and notices. Local STEP and IGES import uses occt-import-js and Open CASCADE. The packages include the LGPL 2.1 texts, the OCCT exception and links to the exact corresponding source. See [CAD license and rebuild instructions](CAD-LICENSE.txt). In particular, the bundled **3DconnexionJS SDK is not covered by Oficina CAM's MIT license**: its separate terms and the notices for its dependencies are preserved in [dist/3dconnexion-LICENSE.txt](dist/3dconnexion-LICENSE.txt). Desktop packages include the Oficina CAM license and the SDK notices; the portable HTML embeds both.

## Installation and local use

### Install on Windows, macOS or Linux

Download an installer from [Releases](https://github.com/gitalexcampos/oficina-cam/releases):

| Platform | Package |
| --- | --- |
| Windows x64 | `.exe` (NSIS) or `.msi` |
| macOS Apple Silicon | `macos-arm64.dmg` |
| macOS Intel | `macos-x64.dmg` |
| Linux x64 | `.AppImage` or `.deb` |

Full filenames include the application name and version. Windows may require WebView2 on first installation. On macOS, open the DMG and copy the app to Applications. On Linux, install the DEB with your package manager or allow execution of the AppImage; the DEB declares WebKitGTK 4.1 dependencies.

The installed app calculates paths and opens its bundled manual offline. Initial dependency installation and external links may require internet. Local data is stored separately from installed files. Transfer work using .ofcam projects and tool/preset/machine JSON backups; the desktop app does not automatically read private browser storage.

Desktop packages use ad-hoc macOS signing without Apple notarization and have no commercial Windows signing certificate. Release `SHA256SUMS.txt` files allow installer integrity checks. The updater has its own signature verification; this is separate from operating-system code signing.

### Update an installed desktop app

Starting with **0.85.0**, the version button in the header displays the installed version. The desktop app checks the latest stable GitHub release on startup. When a newer release is available, the button offers **Update**. Clicking it checks again, saves the project and settings when possible, downloads the matching package, verifies its signature and starts installation. Finish calculations and save or discard pending operation and library edits first. The app restarts after installation and offers a retry if automatic restart fails.

No update is installed just by launching the app. If a successful check finds no newer version, the dialog says the installed version is current. A connection or server error is shown as a failed check, never as confirmation that you have the latest version. The browser application does not show the desktop updater.

Updates cover Windows NSIS/MSI, Linux AppImage/DEB, and macOS Apple Silicon/Intel installations. The operating system may request installation permissions or an administrator password, particularly for DEB packages. Keep the app installed in a writable or authorized location. **Version 0.84.0 and earlier need a one-time manual installation of 0.85.0 or later** from [Releases](https://github.com/gitalexcampos/oficina-cam/releases) to obtain the updater. Projects and libraries stay in their existing data location; keep OFCAM and settings backups for transfer or recovery.

### Run the source

Install Git and Node.js. The application is tested with Node.js 24. Browser calculations use JavaScript ES modules and native APIs, independently of Tauri.

```sh
git clone https://github.com/gitalexcampos/oficina-cam.git
cd oficina-cam
npm ci
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The server reads `dist/`; reload after editing source. Stop it with Ctrl+C. Use the local server for the modular app so ES modules and Workers load correctly.

### Build portable web files

```sh
npm run build
```

This creates **site/index.html**, **site/manual.html**, **site/manual-en.html**, **site/manual-es.html** and **site/.nojekyll**. The app bundles code, styles, translations and its Worker into one HTML file. Each manual embeds navigation, search, diagrams and screenshots and can be opened offline. `site/` is generated output, not the source-editing location.

To generate `Oficina-CAM.html` in another directory:

```sh
node portable.mjs portable-output
node build-manual.mjs portable-output
```

The generated files can be opened in a browser without Node.js or a server. Persistent file access and SpaceMouse still depend on browser features and local permissions. The app's Documentation link uses the published manual; generated manuals can also be opened directly offline.

### Build the desktop application

Install Node.js 24, stable Rust and the [official Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your system, then:

```sh
npm ci
npm run desktop:dev
```

To generate installers locally:

```sh
npm run desktop:build
```

`build-desktop.mjs` copies public application assets and generated manuals into `desktop-dist/` and switches to the desktop bootstrap. `src-tauri/` contains the native window and file integration. Do not edit or commit generated `desktop-dist/` or `src-tauri/target/` content.

For a desktop release, keep versions synchronized in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, together with their lockfiles. Use **Actions → Release desktop → Run workflow**, or a `v*` tag when deliberately publishing a release. The workflow tests the application and builds Windows x64, Linux x64 and both macOS architectures. A published version is not overwritten; fixes need a new release version. Ordinary web updates do not require this workflow.

Signed updater artifacts require the GitHub Actions secrets `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (the password used for that key). The matching public key is configured in `src-tauri/tauri.conf.json`. Keep the private key and password out of source, logs and release assets, and retain a secure backup: installed versions trust that public key for future updates. The release workflow publishes signed packages and `latest.json` for the official latest-release endpoint only after validation. See the [Tauri updater documentation](https://v2.tauri.app/plugin/updater/) for key generation and signing configuration. Operating-system signing/notarization is a separate process.

### Validate changes

```sh
npm test
npm run build
```

The suite covers geometry, tool clearance, residual stock, post-processing, simulation, project persistence, libraries, timing and user-interface flows. The multilingual manual build also checks chapter IDs, internal links and standalone navigation scripts.
