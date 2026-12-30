# Oficina CAM 0.100.0 project guide

Plan CNC jobs in the browser or on the desktop. Choose three axes, indexed 3+1 or continuous four-axis machining before importing your work. Calculate toolpaths, inspect material removal and preview controller-specific G-code.

**[Open Oficina CAM](https://app.oficinacam.com/)** · [Website](https://www.oficinacam.com/) · [Desktop downloads](https://github.com/gitalexcampos/oficina-cam/releases/latest) · [Version 0.100.0](https://github.com/gitalexcampos/oficina-cam/releases/tag/v0.100.0)

## Illustrated manuals

[English](https://app.oficinacam.com/manual-en.html) · [Português](https://app.oficinacam.com/manual.html) · [Español](https://app.oficinacam.com/manual-es.html) · [Deutsch](https://app.oficinacam.com/manual-de.html) · [Italiano](https://app.oficinacam.com/manual-it.html) · [Français](https://app.oficinacam.com/manual-fr.html) · [Türkçe](https://app.oficinacam.com/manual-tr.html) · [Polski](https://app.oficinacam.com/manual-pl.html)

Use **Help → Documentation** for the manual in the current interface language. Russian uses the English manual. First use defaults to English when there is no saved preference. Switch languages at startup, beside **Help** or in **Application settings**. The browser profile and desktop installation remember their preferences separately.

## What’s new in 0.100.0

- [Desktop AI assistance](#mcp-server-for-ai-assistants-desktop-only) and [installable plugins](#installable-plugins) use shared project and operation services with independent permissions.
- Set G54 XY from a circular hole while preserving Z. Desktop help downloads localized manuals automatically. The interface and manual now include Polish and revised Turkish terminology.

### Earlier highlights

- **[2D Chamfer](https://app.oficinacam.com/manual-en.html#contorno-externo-chanfro-lados).** Select individual edges or connected chains at the same Z height. Click an arrow to reverse the cutting side on a specific edge, even across multiple parts.
- **[Rotary A or B](https://app.oficinacam.com/manual-en.html#quatro-orientacao).** Choose A parallel to X or B parallel to Y for indexed and continuous machining on compatible machines and posts. Set the NC output letter separately when the controller requires it.
- **Turkish terminology.** Updated Scallop, Z-Level 3D Contour, part orientation and the 3B view button across the interface and manual. Thanks to Ramazan for the review.

### Also introduced in 0.98.0

- **Millimeters and inches.** Choose one display unit per project. Type fractions or explicit units such as `1/4 in` or `6.35 mm`. Select the NC output unit separately for compatible posts.
- **[Continuous ramp in 2D Contour](https://app.oficinacam.com/manual-en.html#contorno-externo-rampa).** Set the maximum drop per revolution, angle and ramp feed, then finish with one to ten laps at final depth.
- Native form controls now follow the dark theme for improved legibility.

### Also introduced in 0.97.0

- Import compatible [Fusion .cps scripts](https://app.oficinacam.com/manual-en.html#pos-editor-cps) alongside .ofpost profiles. Inspect tool data, optional XY arcs, coolant and the original output in the NC preview.
- Choose Clearance Height or supported machine return methods. Native Estlcam adds optional M6 formats, auxiliary outputs and a pause for manual RPM adjustment.
- Set lead-ins and lead-outs, finish pockets individually in 2D and 3D Roughing and inspect improved Scallop coverage and 3D Parallel transfers.

[Illustrated tour](https://app.oficinacam.com/manual-en.html#novidades) · [Release notes](docs/releases/release-notes-0.100.0.md)

## Four-axis setup

Choose the workbench in the upper-left corner before importing the model. Start another project to change modes after import. Both four-axis modes use one model with A parallel to X or B parallel to Y. Enter your actual machine and workholding dimensions before checking clearances.

**Indexed 3+1** holds A still during each cutting pass. Select several A positions under Geometry to calculate the same operation at different angles. In Heights, set the safety plane and the stock to preserve at each end. The cutter cannot descend below the A centreline (G54 Z0). Simulate the checked operations in order to see the accumulated cuts.

**Continuous rotation** moves A during cutting. Use cylindrical Trace for vectors, cylindrical relief for height maps, or rotary roughing and finishing for a solid or mesh. Restrict work to an axial range or an angular sector as needed. Check the actual A direction and supported feed mode before exporting.

## First job

1. Choose **Import model** to open a local file, or **Open project** for an existing `.ofcam`. The startup window also offers a new project, recovery and settings import. The gear lets you restore the startup window if you hid it.
2. Check the dimensions in millimeters. In **Setup**, review orientation, stock, G54 origin, fixtures and machine. Confirm that the work origin matches the intended setup.
3. Select an operation, check **Passes**, **Tool**, **Geometry** and **Heights** as applicable, then calculate and add it to the tree. Open an existing operation to edit, recalculate and update it.
4. Check the operations you intend to run. Examine entries, retracts and the final surface in **Simulate**. Review warnings and resolve interference before export.
5. Save the editable project. In **Post process**, select the controller and inspect the NC preview before exporting. Verify the resulting program against your controller and physical setup.

### A rosette from drawing to simulation

The DXF defines a closed band with a central opening. V-Carve varies cutting depth across the band. The tree shows the operation, cutter and time estimate.

![English workspace with the selected DXF rosette, V-Carve toolpaths, G54 origin and operation tree](docs/screenshots/screenshot-oficina-cam-workspace.jpg)

The same job after **Inspect finish**. An oak preview shows the groove and the material preserved in the center. Changing the stock appearance leaves the toolpath unchanged.

![Finish inspection of the carved rosette in simulated oak](docs/screenshots/screenshot-oficina-cam-simulation.jpg)

## Privacy, local processing and ownership

Oficina CAM is free and open source under the [MIT license](LICENSE). There is no account, subscription, usage tracking or online license check. Models, image preparation, toolpaths, simulation and NC generation are processed on your computer.

The web edition downloads application files, including the CAD and local-contrast components when requested. The portable HTML and installed desktop application can do CAM work offline. Desktop checks GitHub for updates and retrieves missing localized manuals from the official release. External links and the optional forms under **Help** use the network. You choose what to submit. Hosting, downloads, Tally forms and videos on the separate product site are subject to their providers’ policies.

SolidCraft and the optional desktop MCP server communicate locally. An AI client may send information to its own provider. Review that client’s settings before sharing a project. SpaceMouse support uses the local 3DxWare driver.

## Models, drawings and setup

**Import model** is the single entry point for supported files. On an empty desktop tab, choose **From computer** or **From SolidCraft**. If the active project already has a model, importing another file opens a new project tab. To inspect the current part, click the model in the tree. This opens **Configure model**.

| Input | What to check |
| --- | --- |
| STL | Binary or ASCII, in millimeters. Check scale and orientation. The model limit is 3,000 mm per axis. |
| STEP and IGES | Import one part. Open CASCADE converts units to millimeters and builds the mesh. Supported operations can use [original STEP geometry](#original-step-geometry-in-machining). |
| OBJ | Set the source units and confirm dimensions. Polygonal faces can be concave. Materials and textures are ignored. |
| DXF | Use planar ASCII lines, arcs, circles and polylines. Check units and physical stock thickness. |
| SVG | Check the size in millimeters and confirm ambiguous scale. Review warnings about unsupported elements. Convert text to paths in your drawing program. |
| PNG and JPEG | Set the physical size and crop, then choose a relief, a photo engraving or vectors. See [image preparation](#images-and-engraving). |

A STEP project stores the original bytes and the transformation into the mesh coordinates. Use **Export original STEP** to recover the file. The model panel can export the embedded mesh as binary STL. Refresh a linked file where permissions allow. After a change, check the orientation, selections and any operations marked for recalculation.

- Rotate about X, Y and Z. Set X and Y margins independently, plus top and bottom stock. A lower margin adds support below the model. Review any cut referenced to **Stock bottom**.
- Pick the G54 origin at a corner, edge midpoint or center on the top or bottom of the stock. Check the XY reference, Z plane and positive X direction. Model bounds and custom coordinates are also available.
- For a hole on the top face, point at its highlighted circular rim in the same picker. Check the center and axis preview, then click the rim. On touch, tap to preview and tap again to apply. Only XY changes. The picker uses STEP geometry when available and accepts a mesh only with a verified bore. Zoom in if rims overlap. Use custom XY if the opening cannot be verified. The saved coordinates do not follow later placement or model changes. Recheck the position and recalculate before export.
- Under **Setup → Fixtures**, represent clamps, stops and supports with boxes and cylinders. Enter their actual position, size and clearance. A composite clamp may need several volumes. Set the cutter’s shank and free length, plus the holder dimensions in the machine profile. Recalculate after changing the assembly and run the path checks before exporting. A detected fixture collision blocks export.

[Model import](https://app.oficinacam.com/manual-en.html#modelo) · [Stock and G54](https://app.oficinacam.com/manual-en.html#bloco-origem) · [Fixtures](https://app.oficinacam.com/manual-en.html#fixadores)

### Images and engraving

Import a PNG or JPEG through **Import model**. The three tabs share the source, crop and scale. Review the preview and confirm the chosen result. Switching tabs or canceling leaves the project unchanged.

| Tab | Result and checks |
| --- | --- |
| **3D Relief** | Use a height map. Light pixels are high by default and transparent pixels stay at the base. Set width, relief height and base thickness. Compare the original and edited surface, adjust it with the brushes and create a relief model. Program a finishing operation such as 3D Parallel separately. |
| **Photo V-Carve** | Choose a V-bit and compare the photo with the groove preview. Inspect the spacing, depth, line angle, tone settings, remaining land and any warnings. Confirm to create a variable-depth engraving operation. |
| **Vectorize drawing** | For a clean logo, preview closed edges for V-Carve or a centerline for Trace. Showing both overlays still sends only the chosen output. Photo preparation offers additional methods, including local contrast with OpenCV. Check holes, small regions and any loss at the selected resolution before creating vectors. |

For imported vectors, use **Trace** for open strokes or closed paths at a chosen depth. For **V-Carve**, select a closed region and check its holes, the depth limit and any leftover material. A flat tip can leave narrow corners uncut. An image-derived vector goes directly to the same selection tools.

[Image preparation](https://app.oficinacam.com/manual-en.html#preparacao-imagens) · [Trace DXF](tests/fixtures/trace.dxf) · [DXF with a hole](tests/fixtures/vcarve/Letra-O.dxf) · [Equivalent SVG](tests/fixtures/vectors/Letra-O.svg) · [Transparent PNG](tests/fixtures/vectors/Letra-O.png)

## Machining strategies

| Operation | Purpose |
| --- | --- |
| **Face Milling** | Plane the stock top, extend passes beyond X/Y edges where clear and add depth passes when needed. |
| **2D Roughing** | Clear a bounded region at a selected height or in layers. Review the reference height, islands and stock allowance. |
| **2D Contour** | Follow a closed profile with automatic, climb or conventional travel. Continuous ramps on eligible circles can use helical G2/G3. Legacy ramps retain G1. Choose the side, depths, entry and holding tabs. You can also machine individual straight lines. |
| **2D Chamfer** | Open the arrow next to 2D Contour. Pick the free side of a prepared horizontal edge. Enter width or depth and verify the resulting tip position. |
| **3D Roughing** | Clear stock by levels, with intermediate passes along walls. Use previous operations to target remaining stock where supported. |
| **3D Parallel** | Sweep across a surface at a chosen G54 angle. Use one finishing stage or multiple layers with a maximum stepdown. |
| **Z-Level 3D Contour** (experimental) | Finish steep walls at successive Z levels in a selected, pre-roughed region. |
| **Scallop** (experimental) | Finish a pre-roughed surface with a ball end mill and a target cusp height. Review the coverage report. |
| **Bore milling** | Open the arrow next to Drilling. Use a ramp-capable flat end mill to open solid stock or enlarge a verified pilot in helical or circular layers. |
| **Thread milling (experimental)** | Use a single- or multi-form thread mill, never a tap. Check the inner pilot or external boss, thread pitch, starts, hand, tip limit and actual usable length. |
| **Tapping** | Cut or form a single-start internal thread in verified pilot holes on a synchronized LinuxCNC machine. |
| **Screw seats** | Under Drilling, choose a countersink for a flat head, a counterbore for a socket head or a shallow spotface for a washer. Verify the prepared pilot before cutting. |
| **Drilling** | Select compatible STEP holes, circular profiles or XY centers with a common top and tip depth. Choose simple, deep, chip-breaking, dwell, center drilling, countersinking or reaming. |
| **V-Carve** | Fit the V profile inside a closed region, varying depth with available width. |
| **Trace** | Follow an open chain, individual segment or closed path on the centerline. Separate strokes use safe transfers. |
| **Photo V-Carve** | Engrave parallel lines at depths derived from the image. Create this operation in the image dialog. |

**2D Contour approaches.** On each new approach, rapid travel ends 2 mm above the stock or at safe Z if it is lower. If the lead starts higher, rapid travel ends at that height. The remaining descent uses the plunge feed. Side-entry form tools and lead-ins on open lines keep descending at feed from safe Z.

**Continuous ramp feed.** Changing RPM, flute count, feed per tooth or cutting speed (Vc) scales the ramp feed in proportion to the cutting feed. Editing the cutting feed directly leaves the ramp feed unchanged. Edit the ramp feed to set a new ratio. The plunge feed stays the same.

**[Vertical plunge per layer](https://app.oficinacam.com/manual-en.html#contorno-externo-passadas).** In **2D Contour → Passes → Depth passes**, select this mode for a closed profile on a single XYZ part. Start at the stock top, set maximum stepdown, leave additional width at zero and disable lead-ins and lead-outs. Each layer starts with a plunge at the same XY point followed by one lap, with no extra leveling lap. Older projects keep their saved mode.

Use a center-cutting flat end mill rated by the manufacturer for vertical plunging. After choosing the mode, enter the feed under **Tool → Plunge** or reapply the library tool and check its value. Verify reach to the bottom and clearance between the plunge and any tabs. Secure the workpiece and cutout until the cut ends. A loose cutout remains hazardous. See how to [reapply the cutter](#tool-library) when you reopen the file.

In **2D Contour → Geometry → [Select lines](https://app.oficinacam.com/manual-en.html#contorno-externo-linhas)**, use a flat, corner radius or tapered flat end mill. Choose **Left of arrow** or **Right of arrow**. Click a selected line’s white arrow to switch sides for that line without reversing the ramp. Click the arrow again to restore the side. While selecting, click the line away from the arrow to remove it.

### Chamfer a bore or outside edge

1. Open **2D Contour → 2D Chamfer**. Choose a V-bit or chamfer mill, a tapered flat end mill, or a custom straight conical profile without undercuts, neck or bearings. Confirm the actual angle and tip diameter. Chamfer presets require review and apply only feed, plunge and spindle speed.
2. In **Geometry**, select horizontal edges at one height. Use STEP profiles, including linked SolidCraft bodies with STEP data, circles, model lines, unbranched DXF/SVG chains or verified planar mesh boundaries. Choose Inside for a prepared bore, Outside for an external edge, or Left/Right relative to the arrow on an open line.
3. Select **Sharp edge** to cut a new bevel. For **Existing chamfer**, pick the upper rim and enter the existing size with the matching cutter angle. Pick width or depth, then adjust radial stock to leave, pass count and direction.
4. Check **Heights**. A 90° included angle and 0.50 mm width give 0.50 mm depth at zero allowance. A 0.20 mm tip offset puts the tip 0.70 mm below the edge. Confirm that the bore or outside space is clear. A vector drawing alone cannot verify clearance in Z. Simulate the ramp and all passes before exporting.

### Machine a seat over a prepared hole

1. Open **Drilling → Screw seats**. Select circles or enter XY centers for identical pilot holes starting at the stock top.
2. Choose a metric reference for a countersunk head (ISO 10642), socket head cap screw (ISO 4762) or washer (ISO 7089), or enter custom dimensions. Compare the proposed seat with the actual hardware.
3. For a countersink, match the V-bit’s included angle to the head. A 90° cone from Ø6 to Ø10 mm is 2 mm deep. Check the additional tip travel in the profile. For a counterbore or spotface, use a flat end mill smaller than the pilot and set the diameter and depth.
4. The suggested pilot is a medium clearance hole. Check thread-specific drill sizes when threading. Spotface diameter (washer diameter plus 1 mm) and depth (0.2 mm) are editable starting points.
5. Confirm the actual pilot diameter and clear depth from the stock top. Simulate the approach, the cut and each transfer to check clearance at the bottom and around fixtures.

### Tap a prepared hole with LinuxCNC

1. In **Setup → Machine**, enable synchronized tapping only on a machine verified for [LinuxCNC G33.1](https://linuxcnc.org/docs/stable/html/gcode/g-code.html#gcode:g33.1). Check spindle position and index feedback, the at-speed signal and reversal in both directions. Save the tested RPM range and the largest axial overtravel measured at either reversal for the pitches and speeds in use. The feature is off by default.
2. Open **Drilling → Tapping**. Select a cutting or forming tap for a single-start internal thread. Check the hand, pitch, lead length and the manufacturer's pilot size for that tap and material. Feed in mm/min is pitch in mm per revolution times RPM. Check the Z-axis limit.
3. Select the hole centers and confirm the actual pilot diameter and usable cylindrical depth from the stock top. Exclude the drill point cone. Set the opening, the start height above it and the tip's reversal Z. For example, a 2 mm lead on a tap programmed 8 mm below the opening leaves about 6 mm of full thread before reversal.
4. Keep free space beyond both reversals. Pilot depth must exceed the programmed tip depth from the stock top plus the measured overtravel. Check the return against safe Z and fixtures. LinuxCNC synchronizes Z to spindle position on the way in and out. The post emits one native cycle per hole. Other posts are blocked for this operation.
5. Simulation shows the pilot and nominal axial travel. Check actual tool reach, clamping and bottom clearance separately. Thread form, material displacement, spindle dynamics and actual synchronization are outside the simulation.

### Roughing choices

Open **2D Roughing** or **3D Roughing**, then choose **Passes → Roughing strategy**. Both operations offer the same four choices. Review the strategy in saved jobs and recalculate before use.

| Strategy | When to try it |
| --- | --- |
| **Standard roughing** (default) | Use conventional passes with the chosen stepover and depth limits. |
| **Adaptive** (experimental) | Limit radial engagement using a flat end mill. Check entry space, load and remaining material. |
| **Trochoidal** (experimental) | Try cyclic passes in narrow passages where the cutter can turn safely. Review the actual number of cycles. |
| **Adaptive + automatic trochoidal** (experimental) | Let the planner use trochoidal cycles when they fit. A job can contain only adaptive passes. |

For experimental strategies, **Mach3 motion** offers **Hybrid**, **G61** and **G64**. Hybrid can use continuous motion on verified sections and exact stops at critical points. G61 favors exact stops and may take longer. G64 favors speed and may round transitions according to the machine’s settings. The load target is geometric. Acceleration, runout, cutter deflection and machine blending can affect real engagement.

**Stock to leave in 2D Adaptive.** The operation’s `allowance` protects the walls. For a STEP pocket, the final Z is the higher of the lower machining limit and the CAD floor plus allowance. For a mesh, allowance is added to the effective lower limit, which may be constrained by a detected floor. A DXF profile keeps the selected depth. Check the resulting Z before exporting.

If you call `planAdaptive2D` directly, supply the resolved cutting heights in `topZ` and `bottomZ`, including any axial allowance. Its `stockToLeave` applies only in XY. Applying the same axial adjustment again changes the intended depth.

**Roughing a selected face.** For a single part in XYZ, choose standard 2D or 3D Roughing and select a recessed flat floor by face. A flat end mill may descend outside the stock and enter sideways where the floor reaches an edge without a margin and the opening and clearance are verified. Levels without a clear approach keep the original entry, as do custom leads, rest machining and 3D engagement control. Simulate each level, including any helices. Check fixture clearance and machine travel outside the stock.

**Drilling after roughing.** In the same setup, add **Simple drilling** or **Deep drilling** with a twist drill after roughing the selected flat face. Recalculate the sequence. Roughing can cross a planned hole center only when the model confirms a complete cylindrical hole with compatible center, diameter and Z limits. The roughing feed and floor allowance stay unchanged. Moving, editing or removing the drilling operation may require recalculating roughing. Unchecking it for export leaves the physical operation order intact.

**Open-ended rectangular slots.** For a single part in XYZ, use standard 2D Roughing on a slot parallel to X or Y. Select the recessed flat face or STEP pocket floor. A flat end mill can travel beyond either end where the opening reaches the stock edge with no added margin and cutter clearance is verified. Check the corners in simulation, then verify actual stock, fixture clearance and machine travel beyond the part.

**Machining several pockets in standard 2D Roughing.** In **Geometry**, select separate cavities, closed DXF profiles or planar CAD pocket floors. Enable **Multiple passes** and set the depth and maximum stepdown. Under **Passes → Machining order**, new operations default to **By pocket**. The cutter completes all depths in one pocket before moving to the next. For two pockets 500 mm apart, this avoids crossing the gap at every level.

Select **By depth** to machine all pockets at the current Z before going deeper. Existing operations without a saved order keep this behavior. Simulate the transfers and check fixture clearance.

In standard 2D Roughing, **Previous operation** takes its height from the preceding operation, including an unchecked one. A single low point does not establish that the entire area is clear. For layered clearing, review the bottom reference and maximum depth per layer. In standard 3D Roughing, verified clear rapid links can share a 0.3 mm lift and return at plunge feed. Local corner feeds can vary from 60% to 100% of the programmed feed.

**Use stock from previous operations** reconstructs material from previous toolpaths and cutter geometry, including unchecked predecessors. Only use that result if those cuts will have been made. Missing or modified paths can invalidate dependent operations. The residual-stock map is a sampled prediction of stock accessible from above.

### Finishing and links

In **3D Parallel**, 0° follows G54 X, 90° follows Y and 45° gives diagonal passes. Stepover is perpendicular to the passes. Adjacent passes can use tangent links where the cutter clears the model, fixtures and selected boundary. Compatible curves can use G2/G3. Other sections retain validated linear motion or retracts.

**Smooth toolpath** filters compatible cutting moves within a tolerance, initially 0.01 mm. It preserves pass boundaries, entries, exits and changes of feed or machine state. Preview, simulation, remaining stock and export use the resulting path.

For **Z-Level 3D Contour** and **Scallop**, use a ball end mill, select a supported region and confirm previous roughing only after checking the material left for finishing. Review slope limits, omissions and estimated coverage. The target scallop height is a planning input. Inspect the resulting surface before relying on it.

Existing **Layer Roughing** jobs can still be reopened. Use **3D Parallel → Passes → Multiple layers** for new layered raster operations.

### Geometry and height limits

Depending on the operation, limit the cut by the whole stock, part silhouette, selected faces or cavity openings. Select multiple connected flat or curved surfaces, or several cavities. Face selections use their top-view silhouette and preserve holes and gaps. Their chain angle controls where surface selection stops at edges. Selections belong to individual operations and are restored when editing them.

The full silhouette in 2D Roughing and 2D Contour supports **Inside** or **Outside**. Inside means inside the whole outline, not only its holes. Upper and lower limits restrict the cutting tip's height independently of the XY boundary. Selecting a region does not make inaccessible undercuts reachable in a 3-axis setup.

#### Original STEP geometry in machining

These workflows use STEP files imported locally or transferred by the SolidCraft desktop link. In the **Geometry** tab, click a visible face from a view where you can distinguish it, including angled views.

| Operation | What the STEP source provides |
| --- | --- |
| [2D Contour](https://app.oficinacam.com/manual-en.html#contorno-externo) | Open **Select by Face** and click the desired closed loop parallel to setup XY. Choose an inner hole or add several loops. Set **Inside** or **Outside**, apply an optional offset before cutter compensation, and set cutting depth under **Heights**. Eligible constant-depth circles and validated planar curves can export as G2/G3. |
| [2D Roughing](https://app.oficinacam.com/manual-en.html#desbaste-2d) | Select a planar pocket floor parallel to setup XY to use its Z, original boundary and island loops. Heights and stock to leave limit the depth. |
| [2D Roughing with Adaptive](https://app.oficinacam.com/manual-en.html#desbaste-2d) | Use a planar pocket floor with islands or a supported CAD projection. Check the helical entry and links for the selected region. |
| [3D Parallel](https://app.oficinacam.com/manual-en.html#paralelo-3d) | Use original CAD face boundaries. Cutter contact uses supported planar, cylindrical and spherical surfaces with mesh protection. Freeform surfaces and IGES use the mesh for contact. |
| [Drilling](https://app.oficinacam.com/manual-en.html#furacao) | **Detect STEP holes** uses eligible cylindrical walls aligned with setup Z to suggest center, diameter and entry. When a floor or exit is verified, review the suggested depth and confirm drill tip Z. |

STL and mesh-only SolidCraft links use the available mesh geometry selectors. After updating a model, review flagged selections before recalculating. [CAD workflows in the manual](https://app.oficinacam.com/manual-en.html#modelo-cad)

### Tool reach analysis

Use **Analyze tool reach** from the toolbar action menu or model panel before programming a finish. Select a tool and run the analysis in the current setup orientation. The overlay shows **green** for certified accessible sample contact, **red** for identified obstruction and **amber** for inconclusive regions. Large triangles are subdivided and sampled; details below the chosen resolution may require a finer analysis.

Analysis considers the cutting profile, including tapered sides and lateral contact, plus optional cylindrical shank and holder envelopes. The UI identifies the included components. Unknown dimensions are not invented. Repeat analysis after changing model or tool geometry.

Reach and remaining stock are different: a reachable surface can still contain stock because no programmed trajectory passed over it. The map is a sampled geometric assessment of access from above, not a continuous-surface or complete CNC-program certification. It does not model fixtures, flex, machine travel or unremoved stock. The cutting planner retains its own separate checks.

## Tools, presets and machine

### Tool Library

The initial library contains five tool geometries. Review the saved tool and measure the physical assembly before applying parameters.

| Cutter | What to enter |
| --- | --- |
| Flat end mill | Diameter, flute length and free length. The initial T1 is Ø4 mm. |
| Ball end mill | Diameter of the ball. The initial T2 is Ø4 mm. Use a ball end mill for Scallop and Z-Level 3D Contour. |
| Tapered ball end mill | Tip diameter and taper angle **per side** relative to Z. A 0.5 mm tip radius means a 1 mm diameter. |
| V-bit | **Included angle**, tip diameter (zero for a sharp point), maximum cutting diameter and usable flute length. Check both the length and the depth at which the cone reaches maximum diameter. |
| Drill | Choose a twist drill, center drill, countersink or reamer. Enter diameter, included point angle and usable cutting length. For a center drill with a pilot, include the pilot diameter, length to the tip and point angle. Boring tools are for registration only. |

The starter set includes 30°, 60° and 90° V-bits and Ø3, Ø5, Ø6 and Ø8 mm drills. For tool reach and collision checks, enter the shank diameter, stickout and machine holder dimensions. The project keeps a copy of each operation’s cutter data.

**Choosing a cutter for vertical plunges.** In **Drilling**, choose the flat end mill for the operation. In **2D Contour**, select **Vertical plunge per layer** with that cutter. The editor keeps your choice for that operation and cutter throughout the session. Calculations, recalculations, previews and exports require no further confirmation of this choice. A shared T number does not carry that choice to another operation.

After reopening a file, copying an operation or receiving a new AI or plugin proposal, select the cutter under **Passes → Choose from library** and click **Apply tool**. Verify the axial feed. Before releasing the program, the operator must check the physical cutter’s center-cutting and plunge capability and secure the workpiece and any cutout.

### Presets and cutting data

In tool and preset editors, changing feed per tooth updates feed and vice versa. Editing RPM or flute count preserves feed per tooth. Editing cutting speed Vc changes RPM and feed. Editing diameter updates Vc. The effective cutting diameter of a tapered tool depends on contact depth.

Presets are indexed by tool, material and operation. Milling profiles include stepover, stepdown and cutting data where applicable. Select a matching profile and use **Apply to this operation**. Saving a library preset alone leaves the project unchanged. Treat defaults as examples and verify them against the actual tool, stock and machine.

Bore and thread milling use analytic STEP, DXF and SVG circles or manual XY centers. Check selections made with **Select same diameter**. A final bore diameter of zero follows each circle. For manual centers enter a positive diameter. A pilot diameter of zero opens solid stock on a ramp. Confirm the tool manufacturer's ramp capability. After a pilot operation, allow room below the thread mill tip. Usable thread length excludes the first tooth offset and radial lead-out. Metric and inch tables provide reference sizes, not fit certification. The simulation represents symmetric V teeth on a stock grid. On a standalone cut it starts from the preparation you confirm. Review the complete sequence as well as each operation.

**Drilling with the contour cutter.** On a single XYZ part, outside assemblies and rotary setups, choose **Simple drilling** or **Deep drilling** (full-retract pecks). Apply the same flat end mill from the tool library as in **2D Contour**. Verify the physical cutter and T number. The hole must match the cutter diameter. Final Z sets the flat bottom with no conical point.

Verify that the manufacturer permits center cutting and vertical plunging at the selected Z feed. A name such as “corn teeth” does not establish either capability. Check the library’s **Plunge** value or enter the **Drilling feed** explicitly. Check flute length, reach, bottom clearance, fixtures and chip evacuation.

Secure the workpiece. When reopening a file, [reapply the cutter in the operation](#tool-library) and check the Z feed.

**Drilling with a drill bit.** Drilling presets provide feed, RPM and an optional maximum peck depth. **Heights** shows the calculated drill point length and uses the final depth measured at the tip. One operation shares a drill, hole top and tip depth across selected centers. Full-retract peck drilling returns above the opening between pecks and moves between centers at safe Z. Simulation and Mach3, GRBL and LinuxCNC exports use the same explicit G0/G1 moves.

In **Drilling → Passes**, choose the cycle and match the tool. Indexed setups support simple and full-retract deep drilling. These additional cycles use three axes.

- **Chip breaking** uses a twist drill. Between pecks the drill retracts at feed by at least 0.001 mm and less than the peck depth, then feeds down to the next depth.
- **Bottom dwell** pauses the twist drill once per hole at the final tip depth. Set 0.001 to 60 seconds in steps of 0.001 s. For Mach3, select milliseconds if **General Config → G04 Dwell in ms** is checked and seconds otherwise. Other supported posts convert the time automatically. Estlcam cannot export this cycle.
- **Center drilling** uses a center drill with an optional pilot. Set the pilot diameter to zero for a plain cone.
- **Countersinking** uses a countersink. Make sure its cone reaches the pilot rim without exceeding the cutting length. To size the seat by screw head, use **Screw seats**.
- **Reaming** feeds a reamer beyond the lead taper until the full diameter enters the stock and retracts at feed above the hole.

Center drilling, countersinking and reaming use one descent per hole. For countersinking and reaming, confirm the actual pilot diameter and clear depth from the stock top at every center. The pilot diameter must exceed the tip diameter and stay below the cutter diameter. The pilot must reach at least 0.001 mm beyond the final tip position. This is a geometric check only. Verify physical clearance below the tip and around the clamps separately.

### Machine library and time estimates

Under **Setup → Machine**, select or edit a machine and click **Apply to project**. The initial machine uses **3,000 mm/min** maximum speed and **150 mm/s²** acceleration. Advanced settings include rapid feed, X/Y/Z overrides, a corner-deviation parameter for the time model and estimated manual tool-change duration. Blank axis fields inherit general limits.

Each project keeps a separate snapshot of the applied machine. Editing the library alone leaves existing projects untouched. Applying different motion limits updates timing and restarts the simulation. A change in holder geometry affects clearance checks and can require recalculation.

The time model includes acceleration, braking, continuity across collinear segments, corner slowdowns, arcs, axis limits, rapids and the exported **G4 P3** pause for each operation. Manual waiting is included only when a tool change is required and a duration has been configured. A value of zero excludes human waiting time. Travel from the machine's unknown position before program start is not included.

This is a kinematic approximation, not an exact emulator of Mach3 CV, LookAhead, jerk, overrides or communication delay. Its corner-deviation field does not configure the controller or round the actual toolpath. Compare estimated times with measured CNC jobs. See the [Mach3 CV notes](https://www.machsupport.com/wp-content/uploads/2013/02/Mach3_CVSettings_v2.pdf).

## Operation sequence and G-code

| Controller profile | XYZ | Indexed 3+1 | Continuous rotation (G93) |
| --- | --- | --- | --- |
| Mach3, Mach4, LinuxCNC, FluidNC, DDCS 3.1, MASSO G3 | Yes | Yes | Yes |
| DDCS 4.1, DDCS Expert | Yes | Yes | No |
| GRBL 1.1, Estlcam | Yes | No | No |

The table describes the app’s export profiles. Check the supported commands and settings on your own controller.

Keep up to 20 saved operations in the project tree. Use the arrows to order them and the checkboxes to choose what to simulate or export. When leaving an unfinished edit, save it to the sequence, discard it or return to the editor.

**Recalculate operations** appears when saved paths are pending. A progress panel reports results by operation. Use the context menu to recalculate one operation. Recheck the model, selections, tool and stock assumptions if a calculation fails.

Open **Post process** to choose a controller. The selection is stored per project. Mach3 is the default for new projects. Mach3 and Mach4 export **.tap**, LinuxCNC exports **.ngc** and the other posts export **.nc**. Checked operations retain tree order. Review the NC preview and check that your controller supports the selected motions.

In XYZ, select **One file per tool** on Mach3 or Mach4, or leave tool changes disabled on a single-tool post such as DDCS 4.1. Preview each file before exporting. Consecutive operations with the same tool and geometry share a file. T1 → T2 → T1 produces three numbered programs in that order. The browser downloads a ZIP. On desktop, choose a destination folder. Run the programs in numerical order and verify the tool, work offset and tool-tip zero before each one. This automatic split does not apply to rotary programs.

The **Mach3** post uses the planned motion mode, including G61/G64 transitions for eligible hybrid paths. It supports manual tool changes using **Tn M6** after retracting to safe Z and stopping the spindle with **M5**. In Mach3, select **Config → General Config → Tool Change → Stop Spindle, Wait for Cycle Start**, and check the installed **M6Start/M6End** macros and motion-controller plugin. **Ignore Tool Change** skips the required change. Re-zero the new tool tip in the same G54 Z reference, preserving X/Y. The first tool must already be mounted, zeroed and correctly recorded as the current tool; its initial T selection does not request an M6. Export accepts **T1–T255**. The app does not install macros or configure Mach3; jogging and resuming depend on that installation and have not been validated on physical hardware. See the [manual tool-change procedure](https://app.oficinacam.com/manual-en.html#gcode-troca), including the case of different cutters sharing a T number.

**GRBL 1.1** requires one physical cutter and T number per file. Export the selection, then run the numbered files in order and set the new tip Z in the same reference between files. GRBL leaves trajectory planning to its firmware. See the [official GRBL command list](https://github.com/gnea/grbl/blob/master/README.md).

**Native Estlcam.** Export one setup per file. A single tool is the default. For a verified XYZ sequence with distinct tool numbers, enable experimental M6 Tn for Estlcam 12 or the legacy M6 (Tn) form. Check the tip zero and return path at M00. Select auxiliary outputs only after checking the wiring. For a **dovetail cutter**, use a straight line in **Trace** or **2D Contour** with a verified lateral exit. In a blind slot the tool returns along the slot at cutting depth. Estlcam pauses with `M00` in air before each Z retract. Confirm the entire cutter head is clear of the stock and fixtures, then resume manually. Never lift Z while the head is trapped. The exit check also applies to compatible T-slot, side-entry Keyhole and custom lateral profiles.

**MASSO G3.** Use a single tool by default. Check T1–T100, length, clearance and work offset before starting. The .nc program uses mm, incremental IJK and dwell in milliseconds. M7/M8 are optional and M9 shuts coolant off.

- **Tool changes.** Enable controller changes for added XYZ operations only. The post stops the spindle with M5 before [Tn M6](https://docs.masso.com.au/supported-m-codes/m06-tool-change). Select manual change or an ATC in F1 → Tool Changer. Check the loaded tool, [Auto Tool Zero or F4 offsets](https://docs.masso.com.au/wiring-and-setup/tool-changers/mill-tool-changers/manual-tool-changer), and start clear of the stock. Check the next origin, tool and transfer at each M0 between G54–G59 setups. The machine controls changer and setter movements.
- **Drilling.** Optional G81/G82 applies to verified simple and bottom-dwell XYZ holes. G98 returns to the initial safe height and G80 cancels the cycle for each hole. Peck and special cycles retain explicit motion to preserve the planned approach, depths and re-entry.
- **Rotary.** Use one tool per file in G54. Select A/X or B/Y and check direction, accumulated angular travel and safe Z. The post indexes with G94 in degrees per minute. Cylindrical Trace and continuous finishing use [G93 with F per cutting block](https://docs.masso.com.au/supported-g-codes/g93-inverse-time-mode). The simulator does not model controller blending, the brief 1 ms synchronization waits or hardware tool changes. Rigid tapping and paths requiring exact stops remain blocked. Verify on the configured controller with an unloaded dry run.

**Coolant per operation.** Select the required mode next to the operation name. An untouched selection follows the export or profile default (normally off). Choosing Off explicitly overrides that default. The project retains each choice, including an unsupported one after a post change. Resolve the warning before exporting. Program and tool-file exports stop coolant between operations. Native LinuxCNC, FluidNC and MASSO support mist and flood. Recognized CPS dialects expose only verified modes. Air requires a distinct auxiliary M command and a working off command in a custom declarative profile. Verify their actual wiring and behavior on the controller.

**LinuxCNC and FluidNC** default to one tool per file with no coolant commands. Review the following settings before exporting.

- **Work offsets.** XYZ programs support G54 through G59 and G59.1, G59.2 and G59.3. Set the selected offsets on the machine. Rotary programs retain G54. Check the installed FluidNC firmware against the [v4.1.1 parser](https://github.com/bdring/FluidNC/blob/v4.1.1/FluidNC/src/GCode.cpp#L584-L623).
- **Manual change.** M0 is only for tools preset to the same gauge length. LinuxCNC stays in Auto mode during the pause. Do not count on jogging or touching off mid-program.
- **Controller change.** Enable Tn M6 for XYZ operations already added to a single setup. FluidNC also accepts it for rotary programs, both indexed and simultaneous. Give each cutter a unique T. On LinuxCNC, verify the tool table and [change routine](https://linuxcnc.org/docs/html/gcode/m-code.html#mcode:m6). G43 Hn applies the length offset after M6. On FluidNC, verify that your macro or automatic tool changer preserves or sets the correct offset and returns safely. G49 would cancel that offset. [FluidNC can continue without a pause](https://github.com/bdring/FluidNC/blob/v4.1.1/FluidNC/src/GCode.cpp#L1668-L1693) if no changer is configured or the requested tool is already active.
- **Coolant.** With configured outputs, use M7 for mist or M8 for flood. M9 switches the coolant off before stopping.
- **Rotary.** Check A in degrees, unrestricted by automatic rollover, and the full accumulated angle range. For LinuxCNC, use a free angular axis with WRAPPED_ROTARY = 0 and no locking indexer. Indexing and simultaneous G93 interpolation use G61.1 exact stops. Each G93 feed block in Trace and surface machining includes F.
- **Path control.** Continuous LinuxCNC XYZ uses [G64 P… Q0](https://linuxcnc.org/docs/html/gcode/g-code.html#gcode:g64). P is capped at 0.01 mm or the smaller positive operation tolerance, rounded down to six decimals. Exact XYZ paths and tolerances below 0.000001 mm use G61. Simulation does not reproduce controller blending. FluidNC uses G4 P0 to synchronize protected stops. Its post uses explicit G0/G1 drilling moves and does not rely on G64, G81 or G83.

Each calculated operation and the footer display hours, minutes and seconds. The footer includes all saved operations, even unchecked ones; simulation and export use the selected subset. Pending paths produce a subtotal. Unsaved draft estimates appear separately.

## Simulation and 3D navigation

Select the operations in the tree and choose **Simulate**. Simulated removal accumulates in tree order. Play, pause, restart or jump to the end. Drag the playback bar to move it. The 1×, 10×, 50× and 200× speeds affect playback only.

- **Inspect finish** selects the detailed finishing grid, switches to simulated stock, hides the tool and uses raking light. Compare the reported XY spacing with the smallest feature you need to inspect.
- **Stock material** offers Default, Walnut, Oak, Pine, Ipe, Peroba, MDF, Plywood, Aluminum, Graphite and Steel. This changes the preview. To change feeds, use the tool and material presets.
- **Show toolpaths** reveals the paths during simulation. Red marks entries, green cutting and yellow travel outside stock or rapid movement. Close the simulation to return to the model and selected paths.

Left-drag rotates, right-drag pans and the wheel zooms. The orientation cube provides standard views. In **Application settings → SpaceMouse**, check the connection, connect or disconnect, and set the automatic connection preference. The app uses the **3DconnexionJS** SDK and the local **3DxWare** driver. Use **Connect** manually if your browser requires interaction. [SDK terms](src/vendor/3dconnexion-LICENSE.txt)

## Projects, saving and recovery

Click **+** next to the project tabs to start another job. **Open project** preserves existing work in its own tab. Each tab has its own model, setup, operation sequence, draft parameters, paths, file destination, autosave state and optional CAD link. Switching tabs keeps calculated paths. Tool, machine and preset libraries are shared across projects.

Close a project with its tab's **×**. For unsaved changes, choose **Save**, **Discard** or **Cancel**; canceling or failing to save keeps the tab open. A calculation or file operation must finish or be canceled before switching projects. Each project's local backup is stored independently; the recovery selector under **Application settings → Project and recovery** lets you choose which project to recover.

A `.ofcam` project stores geometry, setup, origin, fixtures, operations, selections, cutting data, the applied machine and controller. Depending on the source it can include the original STEP, imported vectors or editable image data. Reopen an editable relief or Photo V-Carve operation to adjust the stored settings. Older mesh-only projects may lack the original image.

Reopening the file requires **Recalculate operations** before simulation or export. Generated toolpaths and simulated stock are rebuilt from the saved inputs.

**Save project** writes directly from the toolbar. The **Project name** is stored inside the OFCAM and can be edited under **Application settings → Project and recovery**. It supplies the suggested filename, but remains independent of the actual filename: choosing another filename or opening an externally renamed file preserves the saved project name. The first save opens a destination picker where supported; later saves update the same authorized file. Use **Save project as…** to choose another destination. Browsers without persistent file access ask for **Project name** on the first save or Save as and download a file named after it.

**Opening an existing project enables autosave immediately**, without requiring a manual save first. After opening or the first save, changes are saved on a debounced schedule. Where supported and authorized, the linked file is updated; otherwise a local recovery copy is maintained. Permission is requested only when needed. The status below the tree distinguishes file updates from local-only recovery; autosave cannot replace a previously downloaded file in a browser without persistent file access.

Recovery is available in the startup dialog and under **Application settings → Recover local copy**. It belongs to the same browser, profile and address and may be erased when clearing browser data. Save a current OFCAM before transferring work.

### Transfer application settings

Open the **gear to the right of GitHub → Export settings** to download one JSON containing the **tool, machine and material preset libraries**, selected language and startup-window preference. On another computer, use **Import settings** in the startup dialog or the settings gear, inspect the counts in the preview and click **Apply import**. Canceling or pressing Esc during the startup preview abandons that import while keeping the startup dialog and typed project name. Applying updates the libraries and preferences without opening, creating or recovering a project. Import replaces the local libraries rather than merging them; export the destination's settings first if you want to keep a copy.

The settings file excludes models, machining projects, local recovery copies, file permissions and MCP credentials. Transfer your `.ofcam` separately. The open project retains its operation data and applied machine.

## Desktop integrations

### SolidCraft connection (desktop only)

On an empty desktop project tab, use **Import model → From SolidCraft** to select a body from the active SolidCraft document and connect it to the CAM project. Both applications run on the same computer. If needed, enable **Preferences → Assistant → Agents through MCP → Let AI agents connect** in SolidCraft; see its [official control protocol](https://github.com/tangency-labs/solidcraft/blob/main/docs/control-protocol.md). Activate another document in SolidCraft to choose one of its bodies.

After importing, select the model in the tree to open the **Configure model** panel. For a computer file, it offers linked-file refresh, embedded STL export and part orientation. For a SolidCraft model, it also provides document/body selection, **Import and link**, **Update automatically**, **Update now** and **Unlink**. There is no separate SolidCraft header button. Export and orientation remain available for the embedded CAD mesh.

Automatic updates are enabled initially. Only the active CAM project tab synchronizes; other tabs retain their own embedded mesh and link. Synchronization waits during calculations, simulation, pending edits or when another CAD document is active. Return to the linked CAD document and CAM project tab to resume. Geometry changes preserve machining parameters, invalidate toolpaths and retain recognizable region selections; review flagged regions and recalculate before exporting. Unchanged geometry keeps calculated paths. Deleted or recreated bodies require explicit selection.

The project keeps its embedded mesh, so CAM continues working with SolidCraft closed. For a saved CAD document, the link also stores an opaque saved-file identifier. With automatic updates enabled, reopening SolidCraft or restoring the CAM project reconnects when the same saved file and body are uniquely identified, even when the CAD session ID changes. With automatic updates disabled, **Update now** can reconnect that saved link explicitly. Matching names alone never restores a connection. Unsaved documents, moved files, older links without this identifier, or ambiguous matches require selecting and linking the body again. Tokens and raw local paths are excluded from portable projects.

When SolidCraft can export the chosen body as STEP, the desktop connection stores the original STEP alongside its corresponding mesh and makes the CAD geometry available to compatible operations. Mesh bodies and unavailable STEP exports use STL transfer. The import places minimum X/Y at zero and the top at Z0 before CAM orientation. The CAM setup defines G54 independently of global CAD translations. Review the setup and selections after changes to the model bounds. [Illustrated SolidCraft integration guide](https://app.oficinacam.com/manual-en.html#solidcraft-desktop)

### Installable plugins

Open **Settings → Plugins** on desktop or web. Choose the signed `.ofplugin` file, verify the publisher and review the requested access. A valid signature identifies the signing key. It does not certify machining safety. Install only packages you trust. A PCB workbench or a new machining operation can reuse the host’s tools and validation within its declared scope. Check the [qualification examples](docs/development/plugin-qualification.md) before testing with copies of real projects.

### MCP server for AI assistants (desktop only)

Open **Settings (gear) → MCP · AI assistants**. Select **Enable MCP server** and click **Apply**.
Oficina CAM connects to the supported assistants it finds. It looks for the Codex and Claude Code commands
and for existing configuration folders for Claude Desktop, Cursor, VS Code, Windsurf, Zed, OpenCode,
Gemini CLI, GitHub Copilot CLI, Muse Code and AtomCode. Some assistants need a restart.
If you install an assistant later, click **Connect** next to it. **Connect** also starts the server if needed.
The server and project changes are both off by default.

**Configured** means the settings are saved. It does not tell you whether a conversation is active.
Keep Oficina CAM open. Start a new conversation in the assistant and ask it to list your projects.
**Last call** shows the latest command the server received. Use **Refresh status** to check the server and find assistants again.
Click **Disconnect** to remove that assistant’s configuration. This leaves the server running if it was on.
Claude Desktop may have several configurations. If one is blocked, the action applies only to the others.
Resolve the problem, then click **Refresh status** and use **Connect** or **Update** if offered.
Oficina CAM leaves conflicting entries named `oficina-cam` alone. Before editing an existing configuration file
directly, it saves the original beside it with the suffix `.oficina-cam.bak`. Keep this backup private.
Avoid editing the file during setup. A change between the final check and replacement can still be overwritten.
To stop all requests, clear **Enable MCP server** and click **Apply**.

For another local client, select **Enable MCP server** and click **Apply**.
Open **Manual configuration** and click **Copy HTTP configuration**. Paste the settings into the client.
The default MCP Streamable HTTP address is `http://127.0.0.1:49731/mcp`. A remote service cannot reach this loopback address.
Every HTTP request needs the installation’s Bearer key, even for read access.
After generating a new key, update only manual connections. Connections made with **Connect** keep working.

An assistant can inspect projects, setup, operations and libraries. With **Allow project changes** enabled, the exposed commands can create a project, import STL content, change setup and operations, organize the sequence and start calculation jobs. Calls identify the target `projectId`; mutations check its revision to avoid applying stale changes to another tab or a newer edit. Calculations return a job identifier for status/cancellation. See `tools/list` for the command schemas.

A client that negotiates MCP v2 and has the required scope can work on a private draft. In the supported P01 example, review a single-body STEP, the stock, support and tools, then plan the pocket and four through holes. Inspect the calculated paths and simulation report before accepting a draft locally. Recalculation invalidates the previous report. The demo lacks complete physical evidence and remains blocked for NC release. An AI session cannot grant plugin access or approve a machine program.

Review and export NC locally in Oficina CAM. The legacy `export_gcode` command always returns `NC_ACCESS_DENIED`, even with **Allow project changes** enabled. A `get_project` summary can target an inactive tab or setup with `projectId`, `setupId` and `expectedRevision`. For a full OFCAM copy, `export_project` requests separate, one-time approval in the desktop app. Check the requested tab and revision before the timer expires. The copy includes CAD and all setups. The server identifies the requester as an authenticated MCP client, so accept only requests you expect. With `read_artifact`, each chunk is checked against the current revision and session. Editing or closing the project revokes access. Projects containing custom post templates require local export because templates can contain NC commands. Reconfiguring MCP or rotating the key invalidates existing artifact IDs. MCP does not accept arbitrary filesystem paths or run CNC hardware.

The connection panel shows status, masks the key initially, can rotate it and reports the last command without its arguments. Preferences are remembered per desktop installation; the key is excluded from OFCAM files and exported application settings. Client configuration formats vary: adapt the copied HTTP configuration to the client's URL/header fields. Data returned to the client is handled by the chosen client and AI provider. This MCP server is separate from the SolidCraft mesh connection and is not included in the browser application. See the dedicated [MCP and AI assistants guide](https://app.oficinacam.com/manual-en.html#mcp-desktop) for setup, project revisions, jobs and troubleshooting.

## Verification and limits

On long blanks the 3D preview distributes samples over the stock area. For small holes choose Finish and compare the diameter with the displayed spacing. In Fast mode a hole may look square or disappear. Collision checks and removed volume still use the reference grid.

In three-axis mode, Oficina CAM plans machining from above. Undercuts may need another setup. The three-axis stock simulation uses a sampled height field. Features smaller than the sampling interval can disappear. Reach analysis checks component envelopes at sampled locations. It cannot establish that a complete program is collision-free.

Review G54, safe heights, tool dimensions, fixture positions, approach moves, retracts, spindle commands and controller settings before machining. CAM tolerance and controller blending are independent. Verify the code on your actual setup before cutting material.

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

The installed app calculates paths and includes the complete English manual offline. On startup, after an upgrade and when you switch languages, it checks the local copy against the size and SHA-256 pinned in the installed version. If needed, it downloads the selected edition in the background. Offline, it uses a compatible copy or English and retries when connectivity returns. A partial download never replaces a verified edition. To clear a cached edition, close the app and remove only its `manual-xx.html` file from the app’s local data `manuals` directory. The next launch retrieves it again if selected. Initial dependency installation and external links may require internet. Local data is stored separately from installed files. Transfer work using .ofcam projects and tool/preset/machine JSON backups; the desktop app does not automatically read private browser storage.

Desktop packages use ad-hoc macOS signing without Apple notarization and have no commercial Windows signing certificate. Release `SHA256SUMS.txt` files allow installer integrity checks. The updater has its own signature verification; this is separate from operating-system code signing.

### Update an installed desktop app

The version button in the header displays the installed version. The desktop app checks the latest stable GitHub release on startup. When a newer release is available, the button offers **Update**. Clicking it checks again, saves the project and settings when possible, downloads the matching package, verifies its signature and starts installation. Finish calculations and save or discard pending operation and library edits first. The app restarts after installation and offers a retry if automatic restart fails.

No update is installed just by launching the app. If a successful check finds no newer version, the dialog says the installed version is current. A connection or server error is shown as a failed check, never as confirmation that you have the latest version. The browser application does not show the desktop updater.

The updater supports Windows NSIS/MSI, Linux AppImage/DEB and macOS Intel/Apple Silicon. The operating system may require installation permissions. If the installed version has no updater, back up projects and settings and use the [latest installer](https://github.com/gitalexcampos/oficina-cam/releases/latest).

### Run the source

Install Git and Node.js. The application is tested with Node.js 24. Browser calculations use JavaScript ES modules and native APIs, independently of Tauri.

```sh
git clone https://github.com/gitalexcampos/oficina-cam.git
cd oficina-cam
npm ci
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The server reads `src/`; reload after editing source. Stop it with Ctrl+C. Use the local server for the modular app so ES modules and Workers load correctly.

### Build the web app and manuals

```sh
npm run build
```

This generates `site/index.html`, eight illustrated manuals, the CAD loader, workers, OpenCV files, license notices and GitHub Pages configuration. Serve the **entire** `site/` directory. The web build loads some components separately. To host it under your own domain, review `site/CNAME` first.

### Build the portable app and offline manuals

After `npm ci`, run these commands from the repository root.

```sh
npm run portable
npm run manual
```

Open `portable-output/Oficina-CAM.html` in a browser. The portable build embeds the CAM, CAD and image components. To read the English guide offline, open `portable-output/manual-en.html` directly. The other files are `manual.html` (Portuguese), `manual-es.html`, `manual-de.html`, `manual-it.html`, `manual-fr.html`, `manual-tr.html` and `manual-pl.html`. Each standalone manual embeds navigation, search, diagrams and screenshots. The browser’s **Help → Documentation** opens the online guide.

The repository includes CAM Core compiled to WebAssembly. After editing the Rust sources in `cam-core/`, follow the [CAM Core build and test instructions](cam-core/README.md) and run `npm run build:cam-core` before rebuilding the app.

### Build the desktop application

Install Node.js 24, stable Rust and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your system. Run the following from the repository root.

```sh
npm ci
npm run desktop:dev
```

To generate installers locally:

```sh
npm run desktop:build
```

`scripts/build/build-desktop.mjs` copies public application assets, the English manual, the reader and the versioned digest list into `desktop-dist/` and switches to the desktop bootstrap. `src-tauri/` contains the native window and file integration. Do not edit or commit generated `desktop-dist/` or `src-tauri/target/` content.

For a desktop release, keep versions synchronized in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, together with their lockfiles. For preflight, use **Installer comparison (no publication)** on the development branch. Never create a test release tag. For an authorized release, use **Actions → Release desktop → Run workflow** on the verified revision with the matching version tag and keep the draft until verification. The workflow tests the application and builds Windows x64, Linux x64 and both macOS architectures. A published version is not overwritten; fixes need a new release version. Ordinary web updates do not require this workflow.

Signed updater artifacts require the GitHub Actions secrets `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (the password used for that key). The matching public key is configured in `src-tauri/tauri.conf.json`. Keep the private key and password out of source, logs and release assets, and retain a secure backup: installed versions trust that public key for future updates. The release workflow publishes signed packages and `latest.json` for the official latest-release endpoint only after validation. See the [Tauri updater documentation](https://v2.tauri.app/plugin/updater/) for key generation and signing configuration. Operating-system signing/notarization is a separate process.

### Validate changes

```sh
npm test
npm run build
```

The suite covers geometry, tool clearance, residual stock, post-processing, simulation, project persistence, libraries, timing and user-interface flows. The multilingual manual build also checks chapter IDs, internal links and standalone navigation scripts.

## Source and contributions

See the [architecture guide](docs/development/architecture.md) for module ownership and [CONTRIBUTING.md](CONTRIBUTING.md) for the test matrix.

- `main` holds source, tests and documentation. The editable browser application is in `src/`, the shared CAM Core engine is in `cam-core/` and the native desktop shell is in `src-tauri/`.
- `gh-pages` contains the generated web files. Web publishing and desktop releases are separate. The desktop pipeline is in `.github/workflows/release.yml`.
- Edit localized chapters in `docs/manual/`. English, Spanish and Portuguese use `workflow.mjs`, `operations.mjs`, `tools.mjs` and `diagrams.mjs` in the `en/`, `es/` and `pt/` folders. German, French and Italian each use `edition.mjs` in their own folder. The Turkish and Polish editions keep chapter modules in `tr/` and `pl/`. Keep chapter IDs and links aligned across editions.
- `docs/manual/shared/news.mjs` holds the current release highlights. `docs/manual/shared/pictures.mjs` and `docs/manual/screenshots/` supply localized illustrations. See [the capture script](tests/browser/manual-screenshots.cjs) for regenerating the interface photos. Run `npm run manual` to check all eight manuals.
- Interface translations are in `src/i18n/i18n*.js`. Keep user-entered names, numeric values, internal operation identifiers and NC commands unchanged.

When reporting a bug, include the operation, parameters, platform and steps to reproduce it. Only share models and projects you have permission to publish.

## License

Original Oficina CAM code and documentation are licensed under the [MIT License](LICENSE), copyright © 2026 Alex Campos.

Third-party components retain their own licenses and notices. Local STEP and IGES import uses occt-import-js and Open CASCADE. The packages include the LGPL 2.1 texts, the OCCT exception and links to the exact corresponding source. See [CAD license and rebuild instructions](licenses/CAD-LICENSE.txt). In particular, the bundled **3DconnexionJS SDK is not covered by Oficina CAM's MIT license**: its separate terms and the notices for its dependencies are preserved in [src/vendor/3dconnexion-LICENSE.txt](src/vendor/3dconnexion-LICENSE.txt). Desktop packages include the Oficina CAM license and the SDK notices; the portable HTML embeds both.

The local contrast option uses [OpenCV.js 4.10.0](src/vendor/opencv-4.10.0/LICENSE.txt). The web app loads it on demand. Offline distributions bundle it locally.
