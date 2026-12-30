export const operationChapters = [
{
 id:'faceamento',title:'Face Milling',group:'Operations',
 summary:'Cover the stock top, extend coverage in X/Y and remove thickness with optional extra passes.',
 html:`
<p class="lead">Face Milling traverses the stock top with a flat-bottom cutter. It can simply skim the nominal top or, with multiple passes enabled, remove a programmed thickness.</p>
{{diagram:faceamento}}
<h2 id="faceamento-comportamento">What the operation does</h2>
<p>The starting reference is always the <strong>stock top</strong>, including its top margin. It is neither the STL top nor the height of a clicked face. In default mode there is a single cutting height: the tool travels over that plane without descending or removing thickness from the nominal stock. Face Milling does not add stock to leave.</p>
<p>External margins extend toolpath coverage to compensate for a small difference between the actual stock and its registered size. They belong to this operation: they do not change the setup stock, G54 zero or other operations' toolpaths. Simulation still uses the nominal stock and therefore does not show unknown material beyond it.</p>
<p>An insert face mill requires <strong>Entire stock</strong> and entry outside the material. For a bull nose or tapered flat mill, keep the stepover within the flat base diameter. Check that the tool and holder clear fixtures beyond the stock.</p>
<h2 id="faceamento-campos">Passes tab fields</h2>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>Effect on the toolpath</th></tr></thead><tbody>
<tr><td>Direction</td><td>Chooses cutting lines along G54 X or Y. The setup's axis orientation is taken into account.</td></tr>
<tr><td>Stepover · mm</td><td>Defines the maximum spacing between neighboring lines. Calculation distributes lines over the area; actual spacing may be slightly smaller to cover the full width.</td></tr>
<tr><td>External X margin · mm / External Y margin · mm</td><td>Add coverage on both sides of each axis. They start at zero and work with <strong>Entire stock</strong>. A 2 mm X margin increases total X coverage by 4 mm.</td></tr>
<tr><td>Multiple passes</td><td>Unchecked: only the initial top pass. Checked: enables additional passes below the top and the maximum stepdown.</td></tr>
<tr><td>Extra passes below the top</td><td>Number of additional heights. The total number is always one greater because it includes the top.</td></tr>
<tr><td>Maximum stepdown · mm</td><td>How far each extra pass descends. It must fit within the cutter's cutting length. Calculation rounds the stepdown downward to the G-code precision of 0.001 mm.</td></tr>
<tr><td>Extension beyond cutter · mm</td><td>Entry and exit space along the lines, beyond cutter-radius compensation. Different from external X/Y margins.</td></tr>
<tr><td>Face milling pattern</td><td><strong>Continuous zigzag</strong> alternates line directions. <strong>One way with retract</strong> maintains the cutting direction and separates lines with retracts.</td></tr>
<tr><td>Toolpath tolerance · mm</td><td>A shared geometric parameter. Straight face-milling passes are calculated directly; reducing tolerance does not bring lines closer together—that is controlled by stepover.</td></tr>
</tbody></table></div>
<h2 id="faceamento-programar">How to program it</h2>
<ol><li>Open <strong>Face Milling</strong> in the upper toolbar. In the Tool tab, check the selected flat end mill, tool number, flute length and stickout against the installed assembly.</li><li>Under <strong>Geometry</strong>, keep <strong>Entire stock</strong> to cover all the material. Selecting a silhouette, faces or cavities disables the external margins and confines the toolpath to the selection.</li><li>Under <strong>Passes</strong>, adjust direction, stepover, margins, extension and pattern.</li><li>To remove thickness, check <strong>Multiple passes</strong>, enter the extra count and stepdown, and read the summary of count, total removal and final G54 plane.</li><li>Check <strong>Heights</strong> and the tool's safe Z. Calculate, inspect and add the operation to the project.</li></ol>
<h2 id="faceamento-exemplo">Geometry example</h2>
<p>Consider nominal 80 × 50 mm stock. External margins X = 2 mm and Y = 1 mm extend the covered region to 84 × 52 mm, before additional cutter entry and exit space. With the top at G54 Z0, <strong>3 extra passes of 0.5 mm</strong> produce levels Z0, Z−0.5, Z−1.0 and Z−1.5: four heights and 1.5 mm removed. The example demonstrates counting; it does not prescribe a suitable depth for every material or tool.</p>
<h2 id="faceamento-conferir">What to check and how to resolve problems</h2>
<p>The top and all extra passes must fit inside the <a href="#alturas">Heights</a> range. If the final plane exceeds the lower line, calculation rejects the operation; it does not silently cut fewer layers. Reduce the count or stepdown, or intentionally adjust the range. Total reach is checked using free length, separately from the cutting length needed per layer.</p>
<p>A bounded selection can require a vertical entry. Check that the tool can plunge. Verify clamp clearance and travel over the entire swept area, including entry and exit extensions. Inspect the result in <a href="#simulacao">Simulation</a>; to store and combine the result, see the <a href="#operacoes">Operation tree</a> and <a href="#gcode">post-processors and export</a>.</p>`
},
{
 id:'desbaste-camadas',title:'Layer Roughing (older projects)',group:'Operations',
 summary:'Remove material using parallel lines at successive levels while respecting the STL relief.',
 html:`
<p class="lead">Layer Roughing removes material with parallel strips along X or Y and successive Z stepdowns. This is raster roughing: lines traverse the region instead of following its contours.</p>
{{diagram:desbaste-camadas}}
<p>Layer Roughing is available for existing saved operations. For new jobs with parallel passes at successive depths, use Multiple layers in 3D Parallel.</p>
<h2 id="desbaste-camadas-comportamento">When to use it and how it works</h2>
<p>Use this strategy when a line-based toolpath suits the part and you want to divide vertical removal into layers. Each layer has a nominal level, but the tip rises wherever cutter contact with the STL requires a higher position. Thus, a line can follow the relief above that level, preserving model protrusions with the defined stock to leave.</p>
<p>Calculation queries the surface accessible from above. It cannot reach undercuts hidden beneath a protrusion or create fourth-axis motion. Face selection bounds the XY region but does not remove protection of other parts of the model. Interpret the result as geometric three-axis roughing, without constant-engagement control.</p>
<h2 id="desbaste-camadas-campos">Fields controlling roughing</h2>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>How to use it</th></tr></thead><tbody>
<tr><td>Direction</td><td>Chooses the G54 axis along which the lines run. Rotating only the camera does not change this direction.</td></tr>
<tr><td>Stepover · mm</td><td>XY distance between neighboring lines. Reducing it increases line count and predicted time; it does not change each layer's stepdown.</td></tr>
<tr><td>Maximum stepdown · mm</td><td>Limits vertical spacing between main levels. The final layer may be smaller to finish at the lower line. It cannot exceed the entered cutting length.</td></tr>
<tr><td>Stock to leave · mm</td><td>Stock left for the next operation. Check the saved value before recalculating.</td></tr>
<tr><td>Toolpath tolerance · mm</td><td>Controls how closely lines approximate contact with the STL. Curves and changes in relief may receive more points than simple sections.</td></tr>
<tr><td>Support grid · mm</td><td>Participates in area and boundary preparation. A widely spaced grid may fail to represent a narrow selection even when toolpath tolerance is small.</td></tr>
<tr><td>Geometry and Heights</td><td>The XY area defines where lines may pass; upper and lower lines define the tool tip's cutting range. A bottom stock margin does not automatically extend that range.</td></tr>
</tbody></table></div>
<h2 id="desbaste-camadas-programar">How to program it</h2>
<ol><li>Check the stock, orientation and origin before editing <strong>Layer Roughing</strong>.</li><li>Check the saved cutter geometry. A flat end mill, ball nose and tapered ball nose produce different contact heights. Recalculate after a tool change.</li><li>Under <strong>Geometry</strong>, select the entire stock or bound it by a silhouette, face or cavity projection. Use <strong>Clear all selections</strong> to remove old boundaries from this draft.</li><li>Under <strong>Passes</strong>, choose direction, stepover, stepdown and stock to leave. If applying a preset, review the values copied to the operation.</li><li>Under <strong>Heights</strong>, check where material starts and how far the tip may descend. Calculate, inspect the lines and simulate before adding the operation to the sequence.</li></ol>
<h2 id="desbaste-camadas-exemplo">Level example</h2>
<p>A range starting at Z0 and ending at Z−5 with a maximum 2 mm stepdown has nominal levels at Z−2, Z−4 and Z−5. If the protected model is at Z−1 at a particular point, the tool is not forced to the lower level: the line rises according to cutter contact with the surface and stock to leave. This explains why a toolpath layer is not necessarily entirely flat.</p>
<p>Across a 30 mm wide region, reducing stepover from 1 mm to 0.5 mm approximately doubles the line count per level. Tolerance controls each line's shape; stepover controls the distance between lines. Changing tolerance alone does not replace a stepover appropriate to the goal.</p>
<h2 id="desbaste-camadas-limites">Limits and troubleshooting</h2>
<p>This strategy does not use material removed by other operations as remaining stock. Cumulative simulation displays the sequence, but does not turn this roughing strategy into automatic rest machining. Moves over already open regions and vertical entries may occur. Local links are shortened only when the app can prove a clear passage.</p>
<p>If there are too many points, check stepover, layer count and the selected area before simply increasing tolerance. If a narrow region disappears, check the cutter diameter and support grid. An insufficient-reach message refers to the assembly's free length; artificially increasing cutting length does not solve it. See <a href="#ferramentas">Tools</a>, <a href="#geometria">Selections</a> and <a href="#simulacao">Simulation inspection</a>.</p>`
},
{
 id:"adaptativo-3d",title:"3D Roughing",group:"Operations",
 summary:"Plan main layers, intermediate wall passes and entries. Choose between contour stepover and radial engagement control.",
 html:`
<p class="lead">3D Roughing → Passes → Roughing strategy</p>
{{diagram:adaptativo-3d}}
<h2 id="adaptativo-3d-comportamento">Standard roughing</h2>
<p>The default strategy follows offset contours at successive depths. A fixed XY stepover can increase engagement in corners and on connecting cuts. Check the first entry and the material left at each level.</p>
<p>Use a flat end mill. On an <a href="#geometria-faces">open face</a>, the cutter may enter from the stock edge. In pockets it looks for a helix and cuts outward toward the walls. Confirm that the chosen tool and orbit fit within the boundary after allowing for stock to leave.</p>
<h2 id="adaptativo-3d-estrategias">Control engagement in 3D</h2><p>Clear <strong>Use stock from previous operations</strong> to unlock the three experimental strategies. Return to <strong>Standard roughing</strong> to use rest machining.</p>
<ul><li><strong>Adaptive (experimental)</strong> — Tracks remaining material at each level. Shortens the lateral advance where a fixed stepover would engage too much of the tool.</li><li><strong>Trochoidal (experimental)</strong> — Favors cutting arcs with a return through cleared space. Adaptive cuts complete areas where a loop will not fit.</li><li><strong>Adaptive + automatic trochoidal (experimental)</strong> — Tries loops in channels and adaptive passes in open areas. Compare the full estimated time, including entries and transfers. A valid result may use no loops.</li></ul>
<p><strong>Radial engagement · mm</strong> replaces <strong>XY stepover · mm</strong>. Use 1.1% to 50% of cutter diameter with a shank no wider than the cutting edge. Check the helix separately. The target describes radial width during cutting and cannot guarantee constant force.</p><p><strong>Mach3 motion</strong> starts at G64 in 3D. Corner blending can increase engagement. Choose hybrid to request exact stops at critical points, or G61 throughout for exact stops at every move. <a href="#adaptativo-2d-mach3">Compare the motion modes</a>.</p>
{{screenshot:roughing3d}}
<h2 id="adaptativo-3d-campos">Passes tab fields</h2>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>What it controls</th></tr></thead><tbody>
<tr><td>Maximum stepdown · mm</td><td>Main layer depth. Must be positive and cannot exceed cutting length. The last layer may be smaller.</td></tr>
<tr><td>XY stepover · mm</td><td>Requested spacing between roughing contours. Must be greater than zero and at most 80% of cutter diameter. This software input limit is not a machining recommendation.</td></tr>
<tr><td>Wall step-up · mm</td><td>Intermediate-pass increment, working upward after the main layer. Zero disables this stage. The increment cannot exceed the main stepdown.</td></tr>
<tr><td>Helix diameter · mm</td><td>Diameter of the cutter <em>center's</em> orbit, not the cavity or total cut. Must be positive and no greater than 80% of tool diameter.</td></tr>
<tr><td>Ramp angle · °</td><td>Helical descent angle, greater than zero and up to 10°. A smaller angle may require more revolutions to reach the layer.</td></tr>
<tr><td>Stock to leave · mm</td><td>Preserves material for finishing by offsetting the toolpath from the part. A new operation defaults to 0.4 mm.</td></tr>
<tr><td>Toolpath tolerance · mm</td><td>Refines contours relative to the geometry. This strategy accepts 0.005 to 5 mm; smaller values may generate more calculation work and points.</td></tr>
<tr><td>Support grid · mm</td><td>Helps locate regions and plan contours. It can limit detection of narrow features; it is not the same parameter as final tolerance.</td></tr>
</tbody></table></div>
<h2 id="adaptativo-3d-programar">How to program it</h2>
<ol><li>Create the operation and check the flat end mill record, especially diameter, cutting length and free length.</li><li>Under <strong>Geometry</strong>, choose the entire stock, silhouette, faces, or one or more cavities. The selection belongs only to this operation.</li><li>Under <strong>Heights</strong>, bound the actual removal range. Check safe Z separately.</li><li>Adjust the main layer, XY stepover, wall step-up and helix. Use the curved-island example button to learn the pattern before working on your own project.</li><li>Calculate and check level order, red entries, green cuts and yellow transfers. Add it to the tree only after reviewing the result.</li></ol>
<h2 id="adaptativo-3d-exemplo">Stepdown and step-up example</h2>
<p>To understand the geometry, consider a top at Z0, a 4 mm main layer and 1 mm wall step-up. The first main layer is near Z−4. After it, intermediate passes appear near Z−3, Z−2 and Z−1 in cleared bands along the walls; the next main descent follows. The final plane also depends on the lower line, stock to leave and small geometric calculation clearances.</p>
<p>A Ø4 mm cutter with a Ø2 mm helical orbit geometrically sweeps a total diameter of about 6 mm. Calculation clearances are still required. Therefore, a 4 mm opening cannot accommodate that helix. Increasing depth alone does not create lateral entry space.</p>
<p>The micro-lift and corner rules below describe standard roughing. The corner feed reduction does not control engagement. For an experimental strategy, review the calculated radial engagement, entries and motion mode separately.</p>
<h2 id="adaptativo-3d-ligacoes">Micro-lifts on clear links</h2>
<p>When the app proves that an entire link fits in space already cleared by <strong>this operation</strong>, or by reconstructed previous stock when enabled, it may traverse that link rapidly with a <strong>0.3 mm</strong> micro-lift. Calculation considers the complete cutter and the rounded coordinates that will be exported. Merely being near a previous pass is insufficient: the passage must be proven free of material.</p>
<ol><li>The tool rises 0.3 mm in <strong>G0</strong> while keeping X and Y fixed.</li><li>It follows the XY link in <strong>G0</strong> at the raised height.</li><li>It returns to cutting height in <strong>G1</strong> using the <strong>Plunge · mm/min</strong> feed.</li></ol>
<p>Consecutive clear sections at the same height are grouped: one rise before the group and one return at the end, without descending at each small segment. If passage or a safe micro-lift cannot be proven, the cutting moves or necessary retract remain. The start, end and operation changes still use <strong>safe Z</strong>.</p>
<p>The micro-lift provides clearance on links; it differs from <strong>Wall step-up</strong>, which cuts steps at intermediate heights. It does not imply that the entire cavity is empty, and it reuses previous stock only when <strong>Use stock from previous operations</strong> is enabled. In simulation, rapids are yellow and the feed return appears as a red entry.</p>
<h2 id="adaptativo-3d-cantos">Corner rounding and local feed</h2>
<p>The planner attempts small tangent rounds at direction changes, with deviation bounded by tolerance and the tool and passage geometry. There is no fixed radius applied to every corner. Full-cutter verification must allow the change without entering the protected model; where clearance is insufficient, the original geometry remains.</p>
<p>Feed may also be reduced locally according to direction change, including already rounded corners. It uses steps of <strong>100%, 90%, 80%, 70% and 60%</strong> of nominal feed. Straights and broad curves keep nominal feed; the path returns to it on leaving the corner. Helices continue to use Plunge feed. At 1800 mm/min nominal feed, 60% is 1080 mm/min: this illustrates the relationship, not a cutting recommendation.</p>
<p>This reduction is an <strong>angle-based geometric rule</strong>. It neither measures tool force nor calculates constant engagement. The operation's Feed field continues to show the nominal value; reductions belong to toolpath sections and do not change the tool or preset record. Stepover, depth, tool and material still determine cutting conditions.</p>
<h2 id="adaptativo-3d-conferir">What to check in the result</h2>
<p>Intermediate step-ups remove steps near walls; they do not necessarily repeat the entire pocket. The planner orders contours by proximity and reduces air motion where geometry permits. Local retracts depend on the material this operation has already cleared; they do not authorize crossing walls or workholding.</p>
<p>With <strong>Use stock from previous operations</strong> off, the planner starts with the stock for this operation. If an entry fails, review the cutter, orbit, area and support grid. If the calculation limit is reached, isolate the pocket or reduce the Z range. Only relax tolerance or increase radial engagement within verified finish and tooling limits.</p>
<h2 id="adaptativo-estoque-restante">Rest machining</h2>
<p>Under <strong>Passes</strong>, enable <strong>Use stock from previous operations</strong>. The operation uses all predecessors in the tree, including unchecked ones, starting from the initial stock. It considers the volume removed by each cutter's cutting portion along the final programmed movements, including entries and arcs. An area that the previous tool could reach but never traversed still contains material.</p>
<p>Stock is represented by conservative heights: an entire cell is considered removed only when the trajectory proves its removal. This can retain small fringes of material at grid edges. Calculation looks for remaining material accessible to the current tool at each layer while preserving stock to leave and limits. Entries, links and rapids are checked against this material state, which is updated during the operation itself.</p>
<p>Predecessors must have valid toolpaths in the same setup. An error message identifies the first operation requiring recalculation. Changing a tool, limits, toolpath or order invalidates dependent roughing operations. <strong>Recalculate operations</strong> processes the sequence from top to bottom; the project stores the option and reconstructs stock on recalculation, without embedding recursive copies of toolpaths.</p>
<p>A simulation starting with rest machining begins with the predicted stock from its predecessors. If it starts earlier, include the necessary operations in the selection: the program does not invent omitted intermediate removal. Exporting only the rest operation assumes its predecessors have already run on the real part. The stock map does not prove CNC execution or model lower cavities and undercuts.</p>
<p>G-code, simulation and estimates include micro-lifts, returns and local feeds. Each lift adds Z moves and may increase time. Compare results using the same machine profile. Axis limits, pauses and controller blending affect actual run time.</p>
<p>See <a href="#geometria">Face and cavity selection</a>, <a href="#alturas">Heights</a>, <a href="#ferramentas">Tool lengths</a> and <a href="#gcode">Exported moves</a>.</p>`
},
{
 id:"desbaste-2d",title:"2D Roughing",group:"Operations",
 summary:"Choose the roughing strategy, boundary and cutting depths for flat regions. Compare a single plane with multiple passes.",
 html:`
<p class="lead">In Passes → Roughing strategy, Standard roughing is the default. A flat end mill follows offset XY contours. Stepover sets the spacing. The planner calculates enough passes to cover the accessible area at each height.</p>
<p>For a single plane, first verify that the material above it is clear. To descend through stock, enable <strong>Multiple passes</strong> and check <strong>Vertical stepdown · mm</strong>. For engagement control, see <a href="#adaptativo-2d">adaptive and trochoidal strategies</a>. The following fields describe standard roughing.</p>
{{diagram:desbaste-2d}}
<p>With a STEP model, choose <strong>Select by Face</strong> in Geometry and click the planar pocket floor from any view where it is visible. The toolpath uses the floor Z and original CAD contours, including islands. A shallower lower limit and stock to leave restrict the cut. In Multiple passes, the vertical stepdown descends to this target. STL uses the existing face, cavity and silhouette selections.</p>
<p><strong>Multiple passes</strong> uses the <strong>vertical stepdown</strong> to descend from the programmed top to the lower limit while protecting the STL. For DXF or SVG, select a closed region and choose either a fixed depth from the programmed top or the stock bottom.</p>
{{screenshot:roughing2d}}
<h2 id="desbaste-2d-comportamento">Choosing the silhouette side</h2>
<p>Under <strong>Geometry</strong>, click <strong>Use entire silhouette</strong>. Under <strong>Silhouette side</strong>, choose <strong>Inside · within the silhouette</strong> to finish the area inside the entire outline, or <strong>Outside · beyond the silhouette</strong> to make passes around it. The default is <strong>Inside</strong>. This choice changes neither zero nor the height reference.</p>
<p>Inside means the space within the entire boundary, not just holes. In 2D Roughing, holes in the projected area remain protected. Outside uses the space between the outer outline and stock bounds; sufficient margin is required for the cutter. Filling respects boundaries, islands and the protected STL volume. A region too narrow for the tool remains inaccessible.</p>
<p>Faces and cavities remain available for bounding other regions. The side field applies only to the entire silhouette. To cut a channel with ramp entry and one or several depths, use <a href="#contorno-externo">2D Contour</a>.</p>
<h2 id="desbaste-2d-ordem">Machining several pockets in one operation</h2>
<p>In <strong>Geometry</strong>, select separate cavities, closed DXF profiles or planar CAD pocket floors. Enable <strong>Multiple passes</strong> and set the depth and maximum stepdown. Under <strong>Passes → Machining order</strong>, new operations default to <strong>By pocket</strong>. The cutter completes all depths in one pocket before moving to the next. For two pockets 500 mm apart, this avoids crossing the gap at every level.</p>
<p>Select <strong>By depth</strong> to machine all pockets at the current Z before going deeper. Existing operations without a saved order keep this behavior. Simulate the transfers and check fixture clearance.</p>
<p>With STEP, choose <strong>Select by Face</strong> in Geometry and click the flat floors of the pockets to machine together. Check each floor’s dimensions and Z in the list. Click a floor again or use × to remove it. Finish the selection and simulate all depths, checking the islands. For DXF or SVG drawings, select closed profiles.</p>
<h2 id="desbaste-2d-campos">Fields and height references</h2>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>Effect</th></tr></thead><tbody>
<tr><td>Stepover · mm</td><td>Distance between contours. The required count is calculated to cover the accessible area at the chosen height, accounting for the cutter and limits.</td></tr>
<tr><td>Silhouette side</td><td>In Geometry, chooses which side of the complete outline the cutter works on. The center is offset from the line by the radius, stock to leave and calculation clearances.</td></tr>
<tr><td>Finishing height: Previous operation</td><td>A new operation's default. Uses the lowest actual cutting Z of the immediate predecessor in the tree. Adds stock to leave and constrains the result between the current lower and upper lines.</td></tr>
<tr><td>Finishing height: Selected faces / openings / STL top</td><td>Uses selected horizontal-face heights, each cavity opening's height, or the STL top when the area is its silhouette.</td></tr>
<tr><td>Finishing height: Lower line</td><td>Uses a common height defined by the operation's lower line plus stock to leave. It does not create a sequence of stepdowns to reach it.</td></tr>
<tr><td>Stock to leave · mm</td><td>Added to the height reference and offsets the cut from boundaries. A new operation defaults to zero. In Previous operation mode, the final height is constrained to the current range after this addition.</td></tr>
<tr><td>Toolpath tolerance · mm</td><td>Refines curves and contours relative to the area geometry and protected part.</td></tr>
<tr><td>Support grid · mm</td><td>Helps locate regions. A narrow passage may need a smaller grid independently of tolerance.</td></tr>
<tr><td>Geometry</td><td>Choose a silhouette, faces or cavities. This strategy needs a bounded region; Entire stock does not replace that selection.</td></tr>
</tbody></table></div>
<h2 id="desbaste-2d-altura-anterior">How previous-operation height works</h2>
<p>The reference comes from the operation <strong>immediately before it in tree order</strong>, even when its checkbox is unchecked. Calculation uses the lowest height actually reached by its cutting toolpath, not merely its lower-line value. For a new draft at the end of the sequence, the reference comes from the last added operation.</p>
<p>If the predecessor exists but its toolpath is pending, <strong>recalculate the previous operation</strong> before finishing. Recalculating the entire sequence processes steps in tree order. Changing, removing or reordering the predecessor may leave dependent finishing operations pending because their reference needs updating.</p>
<p>If no previous operation exists, the app reports that it will use <strong>Selected faces / openings / STL top</strong>. For faces, this fallback requires horizontal faces at the same height; for cavities, it can use a separate height for each opening. Surface and Lower line references can also be selected directly.</p>
<p>This reference chooses a plane. It <strong>does not select only remaining material</strong> from the previous operation or turn finishing into <em>rest machining</em>. The lowest height reached at one point does not mean the entire area is already clear at that depth. Shank protection, described below, checks predicted stock; finishing still covers the accessible region in the chosen plane.</p>
<h2 id="desbaste-2d-paredes">Shank protection near walls</h2>
<p>A wall may retain stock after roughing and be wider than the STL silhouette. When this material extends above the tool's <strong>Cutting length</strong>, 2D Roughing offsets passes so the shank does not touch it. Clearance accounts for tool geometry and predicted material at that height instead of applying an identical margin across the entire operation.</p>
<p>Calculation starts from the stock and valid earlier toolpaths in sequence. If a required toolpath is pending, recalculate the indicated operation. With no earlier history, initial stock is the reference. The result reports when protection reduces the machinable region; the preserved strip near the wall remains for another tool or stage.</p>
<p>This check uses a height map of predicted stock, not a measurement of the real part. Map resolution may preserve a wider strip than the geometric minimum. Check the tool's actual cutting length, shank diameter and stickout; with no registered shank diameter, calculation assumes the cutter diameter and reports that assumption. The holder is checked only when its diameter and length are registered, starting at the stickout length.</p>
<p>Check <a href="#fixadores">registered fixtures</a> separately on the final operation sequence. The stock map cannot detect missing clamps or tool deflection.</p>
<h2 id="desbaste-2d-programar">How to program it</h2>
<ol><li>Calculate the roughing or other operation that should supply the height. Open <strong>2D Roughing</strong> and check the proposed flat end mill.</li><li>Under <strong>Geometry</strong>, use the entire silhouette and choose Inside or Outside. To use a specific region instead, select its <a href="#geometria-faces">faces</a> or cavities.</li><li>Under <strong>Passes</strong>, retain Previous operation or choose the surface or Lower line. Check the predecessor in the tree and the current operation's limits.</li><li>Adjust stepover, stock to leave and tolerance. Calculation determines the contour count needed to cover the accessible area.</li><li>Calculate and inspect the cut heights and links. Add or update the operation, select it together with the preceding roughing operation, then simulate the sequence.</li></ol>
<h2 id="desbaste-2d-exemplo">Coverage and height example</h2>
<p>In an oval region, a 0.8 mm stepover makes calculation add contours at that spacing until the accessible area is filled. The first path already accounts for cutter radius and calculation clearances. With Outside, coverage lies between the silhouette and stock bounds; switching sides does not create a margin or change the Z reference. For pockets with an adaptive mesh, the calculation checks coverage along walls and islands. In narrow passages, use simulation to check for room for the cutter diameter, stock allowance and clearances on both sides.</p>
<p>For a single part in XYZ, select the flat bottom of a rectangular slot parallel to X or Y. Use face selection or pick the STEP pocket floor. Choose a flat end mill that fits the slot and has enough flute length for the full depth. In <strong>2D Roughing</strong> (standard, adaptive, trochoidal or automatic) and <strong>3D Roughing</strong> (standard or engagement-controlled), the toolpath may automatically extend past one or both ends to clear the corners.</p>
<p>The planner checks that the floor shares an edge with the outer face across the full opening, with no stock margin in that direction. Blind ends stay protected. Experimental 2D strategies and 3D roughing also require an unobstructed path, no registered fixtures and no explicit lead-ins or lead-outs. Simulate the cut to check for material left in the corners and see how far the cutter travels beyond the stock. Check the actual stock, workholding and available machine travel.</p>
<p>Suppose the predecessor actually reaches G54 Z−6, current stock to leave is 0.2 mm, and the current range runs from Z−8 to Z0. Finishing uses Z−5.8. If the current lower line is Z−4, Previous operation mode constrains the plane to Z−4. This example compares heights in the same setup; it does not define suitable cutting conditions for every cutter.</p>
<p>With two cavities opening at Z0 and Z−2, the explicit <strong>Selected faces / openings / STL top</strong> reference can create a group at each height. Previous operation uses the predecessor's reference plane, and Lower line uses the configured plane. None of these choices proves that all volume above the plane has already been removed.</p>
<h2 id="desbaste-2d-problemas">Links, entries and limits</h2>
<p>The program orders contours by proximity and seeks a <strong>link without raising Z</strong> when it can prove clear passage. Verification accounts for the complete cutter, selected-region bounds and protected STL islands and walls. The link is a G1 cutting move and may remove a small residual between contours; it does not prove the stock is empty. If geometric passage cannot be proven, a safe retract is retained. There is no promise of a single continuous path between islands or separate regions.</p>
<p>G2/G3 arcs can reduce segment count where geometry is verified. Links do not turn entry into a helix; vertical entries remain possible. Mach3 acceleration and G64 settings affect actual time and remain independent of CAM tolerance.</p>
<p><strong>“The cutter does not fit in the area at this height”</strong> may indicate excessive diameter, a narrow region, a height intersecting the protected model, or a support grid that failed to find the passage. <strong>“Automatic height requires horizontal faces”</strong> calls for a compatible flat selection or another reference. If the predecessor is pending, recalculate it before retrying finishing.</p>
<p>Geometric simulation does not certify workholding, the shank or holder. Continue with <a href="#geometria">Geometry</a>, <a href="#alturas">Heights</a> and <a href="#simulacao">Simulation</a>.</p>`
},
{
 id:'contorno-externo',title:'2D Contour',group:'Operations',
 summary:'Follow a closed profile or selected straight lines. Choose the cutting side and check the entry and exit for your cutter.',
 html:`
<p class="lead">Use a closed profile to cut around a part or an opening. For an open groove or a single edge, use <a href="#contorno-externo-linhas">Select lines</a>. The available entry, depth and tab options depend on the tool and selection.</p>
{{diagram:contorno-externo}}
<h2 id="contorno-externo-comportamento">Silhouette and entry</h2>
<p>Under <strong>Geometry → Use entire silhouette</strong>, the program obtains the complete part outline seen from above. <strong>Outside · beyond the silhouette</strong> is the default and places the cut outside that outline. <strong>Inside · within the silhouette</strong> places it inside the same outline. Inside does not mean selecting only holes; holes do not become independent channels in this strategy.</p>
<p>For a flat end mill, the center shifts by the tool radius and stock to leave toward the selected side. A new operation starts with T1 and zero stock to leave. Bull nose and tapered flat end mills are also supported in XYZ. Check the effective cutting width at the programmed depth.</p>
<p>On a closed contour, the tool follows a <strong>ramp along the profile</strong> in both single and multiple passes. It may take several turns to reach depth, then completes the contour at that level. Short rises and descents over rectangular tabs can be steeper than the entry ramp.</p>
<p>On each new approach, rapid travel ends 2 mm above the stock or at safe Z if it is lower. If the lead starts higher, rapid travel ends at that height. The remaining descent uses the plunge feed. Side-entry form tools and lead-ins on open lines keep descending at feed from safe Z.</p>
<h2 id="contorno-externo-rampa">Continuous ramp</h2>
<p>Under Passes → Depth passes, choose Continuous ramp on a closed inside or outside profile. Use a ramp-capable flat, bull nose or tapered flat end mill with enough flute length for the full depth.</p>
<p>Choose Climb or Conventional under Cutting direction. The contour side and spindle rotation determine travel. Recalculate after reversing the spindle. On STEP or DXF circles without tabs, Continuous ramp can use G2/G3 with Z. If the helix cannot be verified, the descent uses G1. Original (G1) keeps the previous ramp in older projects.</p>
<p>For a 5 mm drop, set 0.5 mm per turn, a maximum angle of 2° and one finishing lap. Set the ramp feed for the tool. If the compensated perimeter allows it, the tool descends over 10 turns without retracting between them and completes lap 11 at constant Z. A short contour can require extra turns to respect the angle limit. The drop is distributed evenly.</p>
<p>After calculating, check the actual pitch, turns and estimated time. Simulate local lifts over tabs and transfers between profiles. Choose 1 to 10 finishing laps. Individual line selections cannot use this mode.</p>
<p>Changing RPM, flute count, feed per tooth or cutting speed (Vc) scales the ramp feed in proportion to the cutting feed. Editing the cutting feed directly leaves the ramp feed unchanged. Edit the ramp feed to set a new ratio. The plunge feed stays the same.</p>
<h2 id="contorno-externo-passadas">Passes and lateral compensation</h2>
<p>For <strong>Passes → Depth passes → Multiple passes → Ramp angle 90°</strong>, select a closed profile on a single XYZ part. Start at the stock top, set the maximum stepdown, leave additional width at zero and disable lead-ins and lead-outs. At each layer the cutter plunges at the same XY point and follows the profile once, with no extra leveling lap. Older projects keep their saved mode.</p>
<p>Use a center-cutting flat end mill rated by the manufacturer for vertical plunging. After selecting the mode, enter the axial feed under <strong>Tool → Plunge</strong> or <a href="#ferramentas-cadastrar">reapply the library tool</a> and verify the value. Check reach to the bottom. Tabs require a verified clear plunge location. Secure both the workpiece and the cutout until cutting ends. A loose cutout remains hazardous.</p>
<p>To use the original geometry of a STEP file or a linked SolidCraft body with STEP available, open <strong>Geometry → Select by Face</strong> and click a visible face in the current view. If it has several closed loops parallel to XY, click the intended blue loop. You can choose an inner hole loop or add several loops. Click the same loop again to remove it. For DXF or SVG, choose <strong>Select vector profiles</strong>. Silhouette, mesh faces and cavities remain available.</p>
<p>CAD circles without tabs and at constant depth can export as G2/G3 XY arcs. Ramps and sections without validated arcs use G1. The offset changes the target before cutter radius compensation. After updating the model, check any profiles flagged for review in Geometry.</p>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>How it works</th></tr></thead><tbody>
<tr><td>Silhouette side</td><td>Inside cuts within the complete outline; Outside cuts beyond it. Located in Geometry and initially set to Outside.</td></tr>
<tr><td>Depth passes</td><td><strong>Single pass</strong> reaches the lower line with one ramp entry. <strong>Multiple passes</strong> divides the height using maximum stepdown.</td></tr>
<tr><td>Maximum stepdown · mm</td><td>Applies to multiple passes and vertical plunges per layer. The last step may be smaller. Single-pass and vertical modes require enough flute length to reach the bottom.</td></tr>
<tr><td>Additional width · mm</td><td>Zero opens a channel the width of the cutter itself. A larger value adds passes inward for Inside or outward for Outside. It does not alter stock or switch the chosen side.</td></tr>
<tr><td>Stepover · mm</td><td>Spacing between passes that widen the channel. Relevant when additional width is greater than zero.</td></tr>
<tr><td>Ramp angle · °</td><td>On closed profiles, multiple passes keep full ramp turns up to 10°. From 10.1° to 89.9° the ramp can end partway around the profile. Enter 90° for a vertical plunge when supported. Continuous ramp allows up to 45° and also limits the drop per turn. Single pass is limited to 10°. Single and multiple passes use the plunge feed on the ramp. A continuous ramp has its own feed.</td></tr>
<tr><td>Stock to leave · mm</td><td>Offsets cutting from the silhouette to preserve wall material. Defaults to zero. This is not the channel's additional width.</td></tr>
<tr><td>Tolerance / Support grid · mm</td><td>Help approximate and verify cutter offset on the chosen side. The toolpath retains geometric clearances; it is not simply a copy of the pink line.</td></tr>
</tbody></table></div>
<p><strong>Geometry → Enable offset</strong> moves the target profile toward the chosen side before applying tool radius and stock to leave. A 2 mm outside offset changes a Ø30 mm circle to Ø34 mm. Inside gives Ø26 mm. Additional width widens the channel at that target. For an open stroke, use <a href="#gravacao-linha">Trace</a>.</p>
<h2 id="contorno-externo-linhas">Straight lines, roundovers and side entry</h2>
<p>On a single model in XYZ, open <strong>Geometry → Select lines</strong>. Click a visible horizontal straight edge away from its endpoints, or a straight segment of a DXF or SVG.</p>
<p>With a flat end mill, corner radius end mill or tapered flat end mill, choose <strong>Left of arrow</strong> or <strong>Right of arrow</strong>. Click the white arrow on a selected straight line to switch sides for that line alone. The ramp direction stays the same. Click the arrow again to restore the original side. To deselect the line, click it away from the arrow. Yellow shows the offset tool centerline. Choose <strong>Finish line selection</strong>. Each line is machined separately.</p>
<p><strong>Cutter center</strong> removes the side offset and stock allowance. In <strong>Heights</strong>, use the stock top and set the bottom limit for the tip. Line mode excludes tabs, additional width and spoilboard penetration.</p>
<p>For an edge rounding bit, use a cutting tip without a bearing. Choose a top edge and a positive depth no greater than the corner radius. For a custom form cutter with side compensation, check that the selected reference point reaches the material.</p>
<p>Dovetail, T-slot and side-entry keyhole cutters use a single level. At least one end must open onto the actual stock edge, including any margin. In a blind slot the head returns along the groove before retracting. Check the exit in simulation and review the <a href="#gcode-estlcam">Estlcam pause</a>. For a hanger slot see <a href="#gravacao-linha-canais">Trace</a>.</p>
<p>An undercut form tool also needs lateral access. With a bearing, use a straight outer stock edge and check the automatic outward shift. A lower bearing counts toward tool depth. The bearing, neck and shank must clear the material.</p>
<h2 id="contorno-externo-placa">Cutting through into a spoilboard</h2>
<ol><li>In 3-axis mode, open <strong>2D Contour → Heights</strong>. Under <strong>Bottom limit reference</strong>, choose <strong>Spoilboard</strong>.</li><li>In <strong>Penetration · mm</strong>, enter a positive value of at least 0.001 mm. The tool tip travels this far below the stock bottom, which already includes any bottom margin. Leave the margin unchanged.</li></ol>
<p>For 10 mm stock with no bottom margin and G54 zero on the stock top, enter <strong>0.2</strong>. Check that the bottom limit reads <strong>G54 Z−10.200 mm</strong>. A 1 mm tab still stands 1 mm above the stock bottom.</p>
<p class="note">The simulation shows the stock and toolpath. It does not model the spoilboard. Before machining, check tool reach, workholding and whether the installed spoilboard is thick enough for the selected penetration.</p>
<h2 id="contorno-externo-guias">Tabs in the Geometry tab</h2>
<p>Enable <strong>Holding tabs</strong> to preserve small bridges of material. They span the channel toward the chosen side: inward for Inside and outward for Outside. They are retained at the cutting heights, on ramps and across all lateral passes. To hold the material, they must reach material on both sides of the channel.</p>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>Meaning</th></tr></thead><tbody>
<tr><td>Tab shape</td><td>Rectangular: a section at constant height. Triangular: height increases toward the center and decreases on either side.</td></tr>
<tr><td>Tab width · mm</td><td>Width of preserved material along the silhouette. The raised tool-center section is longer because it includes radius compensation.</td></tr>
<tr><td>Tab height · mm</td><td>Measured from the bottom limit or, with Spoilboard selected, from the stock bottom. The tab must be shorter than the machined material thickness and reach the part.</td></tr>
<tr><td>Tab positioning</td><td>By distance along each contour, by count on each contour, or by manual clicks in the top view.</td></tr>
<tr><td>Select tabs in 3D view / Clear tabs</td><td>In manual mode, click near the silhouette to position a tab. Clicking the same position again lets you remove it. Clear removes this operation's manual positions.</td></tr>
</tbody></table></div>
<h2 id="contorno-externo-programar">How to program and check it</h2>
<ol><li>Check stock, the G54 reference and the space needed for the channel.</li><li>Create <strong>2D Contour</strong>, check the cutter and select the entire silhouette under Geometry. Choose the inside or outside according to the side to cut.</li><li>Set the bottom limit in Heights. For a through cut in 3-axis mode, check the <a href="#contorno-externo-placa">spoilboard penetration</a>.</li><li>Choose the depth mode. Set the angle if using a ramp. Configure tabs and check their markers in the view.</li><li>Calculate and simulate. Check the cut side and whether tabs connect both sides of the channel. Then add and order the operation in the tree.</li></ol>
<h2 id="contorno-externo-exemplo">Depth and tab example</h2>
<p>With a top at Z0, lower line at Z−6 and maximum stepdown of 2 mm, multiple-pass mode programs three nominal levels: Z−2, Z−4 and Z−6, with ramp entries. A 1 mm tab measured from Z−6 preserves material up to approximately Z−5, plus calculation clearances. If the actual part bottom lies above that, the tab may not reach the part.</p>
<p>With a Ø4 cutter and 2 mm additional width, the nominal channel is about 6 mm wide, plus calculation clearances. Inside extends this widening into the silhouette; Outside extends it outward. Stepover determines the number of required toolpaths. Check that material remains for tabs after widening the channel.</p>
<h2 id="contorno-externo-limites">Warnings and limits</h2>
<p>If the inside outline is too narrow for the cutter or requested width, calculation may reject that geometry. The app also warns when tabs lack support or lie below the model bottom. These warnings do not evaluate the mechanical strength of workholding. When updating the STL, recognizable manual positions can be preserved; lost positions require review. In-plane rotations may carry positions along, but tilting requires another check.</p>
<p>An open chain prevents finding the outside silhouette: review STL integrity. If compensation cannot be verified, check the support grid and geometry. See <a href="#ferramentas">Tool and reach</a>, <a href="#alturas">Heights</a>, <a href="#simulacao">Simulation</a> and <a href="#gcode">G-code</a>.</p>
<h2 id="contorno-externo-chanfro">2D Chamfer</h2>
<p>Open the arrow beside <strong>2D Contour</strong> and choose <strong>2D Chamfer</strong>. For a hole, prepare the bore first and select the inside. For an outside edge, clear space around the part. Use a V-bit or chamfer mill, a tapered flat end mill or a custom straight conical profile without an undercut, neck or bearing. Check tip diameter and review cutting data before applying a preset.</p>
{{screenshot:chamfer}}
<ol><li>In <strong>Geometry</strong>, select one or more horizontal edges at the same height. Choose STEP profiles, including SolidCraft bodies with STEP data, circles, model lines or unbranched DXF/SVG chains. On a mesh, a silhouette, face or cavity boundary must match a verifiable planar rim. On open lines, left and right follow the selection arrow.</li>
<li>In <strong>Passes</strong>, choose <strong>Sharp edge</strong> to create a bevel. For <strong>Existing chamfer</strong>, select its upper rim, enter the drawing dimension and match the tool angle to the bevel. Set width or depth. The app calculates the other dimension. Radial stock to leave reduces the machined width. Choose the pass count and cutting direction.</li>
<li>In <strong>Heights</strong>, check edge height and tool tip limit. With a 90° included angle, 0.50 mm width, zero stock to leave and a 0.20 mm tip offset, the chamfer is 0.50 mm deep and the tip travels 0.70 mm below the edge.</li></ol>
<p>In XYZ, enter the included angle for a V-bit or the angle per side for a tapered flat end mill. Use 1 to 100 passes with at least 0.001 mm of effective depth per pass. The depth after stock allowance plus the tip offset must fit within the cutting cone. The 2D Chamfer preset changes only feed, plunge and RPM.</p>
<p class="note">Confirm edge preparation and tip clearance before calculating. Simulate the ramp and each pass. Check the floor, shank, clamps and nearby walls. A vector drawing does not describe the stock in Z.</p>`
},
{
 id:'paralelo-3d',title:'3D Parallel',group:'Operations',
 summary:'Finish reliefs and 3D surfaces with parallel lines whose Z follows cutter contact with the part.',
 html:`
<p class="lead">3D Parallel is a finishing operation. Lines advance at the selected angle relative to G54 X and vary in height to follow the part surface, accounting for cutter geometry.</p>
<p>In <strong>Geometry → Select by Face</strong>, click the STEP faces you want to include. The selection uses the original boundaries and preserves openings. Analytic contact covers planar faces with straight convex outlines, full horizontal or vertical cylinders, and supported upper spherical caps. The calculation combines these surfaces with mesh protection. Freeform (NURBS) surfaces and IGES files still use the mesh. If a STEP face cannot be confirmed, pick another face or use the whole silhouette.</p>
{{diagram:paralelo-3d}}
<p>Enable <strong>Multiple layers</strong> in Passes and set the <strong>Maximum stepdown</strong> to work from the stock top down to the final surface. A lower top limit sets the starting height. With the option off, the cutter follows the surface in a single stage.</p>
<h2 id="paralelo-3d-comportamento">How finishing is calculated</h2>
<p>The app uses CAD contact where supported and mesh triangles in the remaining areas. In both cases, it refines the toolpath according to tolerance. Curved sections or changes in relief may receive more points; simple sections retain longer segments. This adaptation happens along the trajectory. Lateral distance between lines remains an independent parameter.</p>
<p>With the original tool library, a new operation starts with the <strong>T2 Ø4 ball end mill</strong> and <strong>zero stock to leave</strong>. If you edited the library, check the proposed tool and its dimensions. Flat, ball and tapered ball end mills are supported. The cutter geometry determines the contact height. A name or T number alone cannot define it.</p>
<p>XYZ also supports bull nose and tapered flat end mills. For a barrel mill or compatible convex form cutter, use a single finishing layer and verify roughing first. The finishing tool needs clearance along the entire approach.</p>
<h2 id="paralelo-3d-campos">Passes tab fields</h2>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>Meaning</th></tr></thead><tbody>
<tr><td>Pass angle · °</td><td>Defaults to 0°, along G54 X. Use 90° for Y, 45° for diagonals or another positive or negative angle. Positive is counterclockwise when viewed from above (+Z), from G54 X toward Y. The engine reduces full turns to the equivalent angle. It does not rotate the STL; each operation retains its value. Older projects using direction Y open as 90°.</td></tr>
<tr><td>Stepover · mm</td><td>Perpendicular distance between lines at any angle. Reducing it brings passes closer together and usually reduces residual ridges between them, while increasing trajectory count.</td></tr>
<tr><td>Stock to leave · mm</td><td>Material preserved above the calculated surface. Zero is the default for final finishing; a positive value leaves material for another step.</td></tr>
<tr><td>Toolpath tolerance · mm</td><td>Target geometric approximation along the lines. It is neither a guaranteed height for marks between lines nor the CNC's total accuracy.</td></tr>
<tr><td>Support grid · mm</td><td>Participates in preparing boundaries and locating the selected area. It does not replace adaptive triangle contact or stepover.</td></tr>
<tr><td>Choose from library / Presets for this operation</td><td>Apply tool data or the current operation's material profile. The preset does not change pass angle or turn Parallel into layered roughing.</td></tr>
</tbody></table></div>
<h2 id="paralelo-3d-programar">How to program it</h2>
<ol><li>Prepare the material with suitable roughing before finishing. Viewing a valid toolpath does not guarantee the cutter can remove an entire uncut block in one pass.</li><li>Create <strong>3D Parallel</strong>. Check the proposed tool. For a tapered ball end mill, enter the spherical tip diameter and angle per side.</li><li>Under <strong>Geometry</strong>, use the entire stock or limit by silhouette, faces or cavities. You may select multiple faces or multiple cavities; calculation uses only the active area mode.</li><li>Choose pass angle, stepover, stock to leave and tolerance. Check feeds and RPM in the Tool tab or through presets.</li><li>Under <strong>Heights</strong>, bound the desired range. Calculate, examine sections excluded by the limits, and simulate finishing together with preceding operations.</li></ol>
<h2 id="paralelo-3d-exemplo">Stepover and tolerance are different</h2>
<p>Consider a region measuring 20 mm across the pass direction. A 0.2 mm step produces approximately one hundred intervals between lines; a 0.1 mm step produces approximately two hundred. The exact count depends on the area, its subdivisions and boundaries.</p>
<p>Now keep stepover at 0.1 mm and change tolerance from 0.05 to 0.01 mm. Lines remain 0.1 mm apart, but each can receive more points to follow curves. This example explains the fields' effects; it does not establish an ideal value for every part. Physical quality also depends on the cutter, material, machine and process.</p>
<h2 id="paralelo-3d-suavizacao">Smooth toolpath</h2>
<p>Under <strong>Passes</strong>, check <strong>Smooth toolpath</strong> and enter filter tolerance, initially <strong>0.01 mm</strong>. The option is off in older operations and new drafts. The filter acts on compatible cutting lines, preserving pass endpoints and separation at entries, exits, retracts and feed changes.</p>
<p>Each shortcut must meet tolerance and pass continuous cutting-body verification against STL triangles. A ridge between two points cannot be ignored merely because the endpoints are clear. Without proof, the original moves remain. Filter tolerance does not authorize exceeding the operation's tolerance.</p>
<p>The filtered result is the same one used by preview, simulation and predicted stock for subsequent operations. Arcs remain subject to the Mach3 post's planes and certificates; an XY curve with incompatible Z variation retains linear segments. Smoothing the file does not configure G64 or predict the controller's actual acceleration.</p>
<h2 id="paralelo-3d-ferramentas">Tapered cutter specifics</h2>
<p>For an R0.5 tapered cutter, the entered tip diameter must be 1 mm. The angle is per side, and cutting length defines how far the cone participates in the tool model. Geometric protection uses the cutting body, not just the small spherical tip. A cavity may fit the tip but still not fit the cone at the requested depth.</p>
<p>Verify vertical reach using the actual stickout. Run the reach analysis to locate inaccessible surfaces. Enter fixture volumes, shank diameter and holder dimensions for clearance checks. The part must remain accessible from above. <a href="#ferramentas-alcance">Tools and cutting parameters</a> · <a href="#fixadores">Workholding fixtures</a></p>
<h2 id="paralelo-3d-pre-desbaste">Automatic pre-roughing with a custom form cutter</h2>
<p>For 3D Parallel or Z-Level 3D Contour on a single XYZ model, choose a compatible convex profile without an undercut, neck or bearing. Keep smoothing off. If the region is not already roughed, open the tool settings and enable <strong>Automatic pre-roughing</strong>.</p>
<p>Choose a center-cutting flat end mill with a different T number. Enter a positive stepdown within its flute length and a positive extra allowance. The flat tool radius plus extra allowance must fit within the form cutter radius.</p>
<p>This clears material in layers along the finishing passes only. Simulate both stages together and check remaining stock, plunge capability and tool change clearance. Keep the pair in order when recalculating and exporting. Check Z zero after the tool change.</p>
<h2 id="paralelo-3d-conferir">Result, performance and inspection</h2>
<p>Use the machined area to control calculation size. On an imported height map, first check physical width, orientation, relief height and base. Restrict the test to a small detailed area, then inspect the simulation before reducing stepover or tolerance across the entire relief.</p>
<p>Between neighboring zigzag strips, the app attempts a <strong>smooth tangent semicircular turn in the XY plane</strong> without shortening the passes. The curve is accepted only when the complete cutter sweep preserves the STL and respects selection and Z limits. With <strong>Entire stock</strong>, it may briefly extend beyond stock by up to one stepover. With an explicit selection, the entire sweep must remain within the chosen area.</p>
<p>At constant Z, this turn uses <strong>G2/G3 in G17</strong>. When Z varies, it uses certified G1 segments. If the curve does not fit, a short lateral link may still be made in <strong>G1 at cutting feed</strong>, following the height difference between endpoints. These links can remove small ridges between strips; the operation assumes prior roughing without proving empty stock or constant engagement.</p>
<p>For passes aligned with X or Y (0°/90° and opposite directions), vertical curves may be fitted in <strong>G18/G19</strong>. Oblique passes use <strong>XYZ G1 segments</strong>: Mach3 cannot interpolate arcs in an oblique vertical plane. The calculation summary shows the angle, smooth turns and how many use XY arcs.</p>
<p>If a wall, island or break in the selection exists, or no cutting link can be verified, a retract remains. Not every transition becomes an arc or eliminates a retract. Separate regions and Z-limited cuts may still produce multiple sections. Accepted links appear in simulation and are exported in G-code; initial access, final exit and operation changes retain safe Z.</p>
<p>For a tapered ball cutter, the tip and tapered sides up to the usable cutting length are checked against the model, including walls above the selected range. Z limits apply to the tip. Sections where the cone would have to rise above the allowed range remain uncut.</p>
<p>Use <a href="#simulacao">Inspect finish</a> and compare the model with simulated material; the preview does not represent actual roughness or G64 smoothing. Also see <a href="#geometria">Selections</a>, <a href="#alturas">Heights</a> and <a href="#gcode">post-processors and export</a>.</p>`
},
 {id:'furacao',title:'Drilling',group:'Operations',summary:'Choose drilling, bore milling or threading. Check the tool, depth and clearance at each center.',html:`
<h2 id="furacao-escolher">Which operation do I need?</h2>
<p>In a three-axis setup, open the arrow beside Drilling for bore milling, screw seats and both threading operations. For a chamfer, use the arrow beside 2D Contour.</p>
<table><thead><tr><th scope="col">Task</th><th scope="col">Operation</th><th scope="col">What to check</th></tr></thead><tbody>
<tr><td>Drill a hole or finish a pilot hole</td><td><a href="#furacao-simples">Drilling</a></td><td>Match the tool to the cycle. For a flat end mill, check the conditions below. Depth is measured to the tip.</td></tr>
<tr><td>Mill a diameter larger than the cutter</td><td><a href="#furacao-fresamento">Bore milling</a></td><td>Use a flat end mill. Specify the final diameter and whether a pilot hole exists.</td></tr>
<tr><td>Make room for a screw head</td><td><a href="#furacao-alojamentos">Screw seats</a></td><td>Check the prepared hole and choose a conical countersink or a flat-bottom counterbore.</td></tr>
<tr><td>Mill an internal or external thread</td><td><a href="#furacao-rosca">Thread milling</a></td><td>Use a thread mill. Check pitch, clearance and the prepared hole or boss.</td></tr>
<tr><td>Tap an internal thread</td><td><a href="#furacao-macho">Tapping</a></td><td>Use a cutting or forming tap. Requires verified synchronization and LinuxCNC G33.1.</td></tr>
<tr><td>Break an edge without sizing a screw seat</td><td><a href="#contorno-externo-chanfro">2D Chamfer</a></td><td>Choose the horizontal edge, free side and chamfer size.</td></tr>
</tbody></table>
<h2 id="furacao-simples">Simple and peck drilling</h2>

<p><strong>With a flat end mill.</strong> For a single XYZ part, outside assemblies and rotary setups, choose <strong>Simple drilling</strong> or <strong>Deep drilling</strong>. To reuse the 2D Contour cutter, apply the same tool library entry and verify the physical cutter and T number. The hole must match the cutter diameter. Final Z sets the flat bottom with no conical point.</p>
<p>Check the manufacturer’s data for center cutting and vertical plunging at the selected Z feed. A name such as “corn teeth” does not establish either capability. Check the library’s <strong>Plunge</strong> value or enter an explicit <strong>Drilling feed</strong>. Check flute length, reach, bottom clearance, fixtures and chip evacuation.</p>
<p>Secure the workpiece. If you reopen the file, <a href="#ferramentas-cadastrar">reapply the cutter in the operation</a> and check the Z feed.</p>
<p><strong>With a drill.</strong> Under <strong>Passes → Presets for this operation</strong>, select a material for the registered drill. In the Preset Library, save the drilling feed, RPM and optional maximum peck depth. The Ø3, Ø5, Ø6, and Ø8 mm HSS drills include starting values for wood, 6061 aluminium, mild steel, and graphite. For other drills, enter the manufacturer’s cutting data. Check the spindle speed range and cutting lubrication for metals. Use full retraction and dust extraction for graphite.</p>
<p>Register a <strong>Drill</strong> in the Tool Library with a T number, diameter, included point angle and usable flute length. You can use its default feed and RPM or adjust them in the Tool tab.</p>
<p>In Geometry, select closed circles from STEP, DXF or SVG files in Top view or add centers using G54 X/Y coordinates. Check the numbered markers and remove centers using the remove button. Review flagged selections after updating or tilting the model.</p>
<p>For a STEP model, open <strong>Detect STEP holes</strong> in Geometry. The original cylindrical walls and edges identify the center, diameter and entrance. A verified exit or flat floor also provides the hole type and depth. Select the holes and use <strong>Review suggested heights</strong> to confirm the final tip Z in G54. Apply the suggestion in separate operations for holes with different sizes or levels. Check the setup and clearance for through holes.</p>
<p>In Heights, set the hole top, final Z measured to the drill tip, the retract above the opening, and safe travel Z. The hole top must be at or above the stock top. For full-diameter through holes, account for the displayed point length and plan physical clearance and backing geometry. The operation follows the programmed final Z without adding automatic breakthrough.</p>
<p>In Passes, choose <strong>Simple drilling</strong> for one feed descent or <strong>Deep drilling</strong> for full retracts with a maximum peck depth. A 10 mm hole with a 4 mm peck descends 4, 8 and 10 mm from the top. The tool returns to safe Z before traveling in XY between holes.</p>
<p>All ten XYZ posts use G0/G1 drilling moves by default. G81 and G82 are optional on MASSO G3. In <a href="#indexado">3+1</a>, the drill tip must stay at or above G54 Z0. Check for skipped holes near the jaws. Simulation uses the same moves and models the twist drill’s conical point on the sampled stock surface. Small holes may require higher preview quality. Simulation does not verify chip evacuation.</p>
<h2 id="furacao-ciclos">Additional three-axis cycles</h2>
<p>Choose a cycle in <strong>Passes</strong> and check the tool type. On indexed setups, use simple or full-retract deep drilling. All depths refer to the lowest point of the tool.</p>
<ul>
<li><strong>Chip breaking.</strong> The twist drill backs up at feed between pecks and feeds down to the next depth. Enter a short lift of at least 0.001 mm, smaller than the peck. Choose deep drilling instead if you need to clear the opening each time.</li>
<li><strong>Bottom dwell.</strong> The twist drill pauses once at final depth in each hole. Enter 0.001 to 60 seconds in steps of 0.001 s. For Mach3, match the G4 unit to <strong>General Config → G04 Dwell in ms</strong>. Checked means milliseconds, unchecked means seconds. Other supported posts convert the duration automatically. Estlcam cannot export this cycle.</li>
<li><strong>Center drilling.</strong> Use a center drill and specify its pilot diameter, length including the point, and point angle if present. Set pilot diameter to zero for a plain cone.</li>
<li><strong>Countersinking.</strong> Use a countersink whose cone reaches the pilot hole rim. Keep the final tip depth within the cutting cone. For a screw seat sized by head diameter, use <strong>Screw seats</strong>.</li>
<li><strong>Reaming.</strong> Use a reamer and feed past the lead taper until the full diameter enters the material. The tool retracts at feed above the opening.</li>
</ul>
<p>Center drilling, countersinking and reaming use one descent per hole. For countersinking and reaming, specify and confirm the actual pilot diameter and clear depth from the stock top at every center. The pilot diameter must exceed the tip diameter and stay below the cutting diameter. The depth check requires at least 0.001 mm beyond the final tip position. This is a geometric check only. Verify physical clearance below the tip and around the fixture before machining. Boring tools can only be registered in the library.</p>
<p>Check the drill type in the <a href="#ferramentas">library</a> before choosing the cycle. The preset applies feed and RPM. A saved maximum peck depth applies only to peck drilling and chip breaking. For spotting and countersinking, check the diameter at the opening. For a reamer, check the depth at full diameter.</p>
<h2 id="furacao-ponta">Check tip depth and travel</h2><p>On a Ø6 mm drill with a 118° included angle, the tip projects about 1.80 mm below the full diameter. At 10 mm tip depth, the cylindrical wall reaches about 8.20 mm. Verify the required depth against the flute length and check backing clearance before changing final Z.</p><p>Keep 1–1000 distinct centers inside the stock. Points that coincide at 0.001 mm output precision count as duplicates. Group holes with the same tool and heights. Check that safe Z clears the programmed retract plane and all <a href="#fixadores">fixtures</a>.</p>
<h2 id="furacao-fresamento">Bore milling</h2>
<p>Open the arrow next to Drilling and choose Bore milling. In Geometry, pick a STEP, DXF or SVG circle in Top view or enter X and Y. Select same diameter expands the selection. Review all centers. Final diameter zero uses the circle size.</p>
{{screenshot:bore}}
<p>For solid stock, use a ramp-capable flat end mill and observe its specified stepdown per turn. Choose helical or circular layers. Check radial and axial stock to leave. To enlarge an existing pilot, enter its actual diameter and confirm it is open.</p>
<p>Use a three-axis XYZ setup. Enter the final diameter for a manually entered center. A zero pilot diameter means solid stock. Even in circular layers, the cutter opens a solid center with a helix. An existing pilot must be at least 0.02 mm larger in diameter than the cutter.</p>
<p>A +0.05 mm radius correction increases the diameter by 0.10 mm with other settings unchanged. The application compensates the cutting-edge feed at the tool center. The flat end mill’s 2D Roughing <a href="#presets">preset</a> supplies only feed, plunge and RPM. Check the step sizes and stock to leave separately.</p>
<h2 id="furacao-rosca">Thread milling</h2>
<p>In Thread milling (experimental), choose the side, standard, pitch, hand and number of starts. Verify the pilot hole or the free space around the boss. The bottom limit is the tip. Usable length accounts for runout and the first tooth position. Multi-form cutters require a matching pitch. Simulated teeth are idealized and cannot certify fit. Never use a tap.</p>
{{screenshot:thread}}
<p><strong>Cutter and pitch.</strong> In three axes, choose ISO metric, fine metric, UNC, UNF or a custom size. The listed standards require a 60° profile. In the <a href="#ferramentas-iniciais">initial library</a>, T19 has one axial tooth for pitches from 1 to 1.25 mm and T20 has three teeth for a 1.25 mm pitch. Check the actual T number, neck and stickout. Review and save the feed, plunge and RPM for the material before applying the preset.</p>
<p><strong>Starts and passes.</strong> Use one axial tooth for 2 to 4 starts. The lead is the pitch multiplied by the number of starts. For example, two starts at 1 mm pitch advance 2 mm per turn. The usable height must accommodate at least one full turn. Choose 1 to 20 radial passes and 0 to 5 finishing repeats.</p>
<p><strong>Preparation.</strong> For an internal thread, measure the pilot hole and clearance below the tip. For an external thread, the boss must match the nominal diameter. Allow radial clearance of at least one cutter diameter plus 0.25 mm. Automatic minor diameter calculation applies only to 60° profiles. Confirm preparation at all centers.</p>
<p class="note">Simulate the pilot hole and thread together, in that order. If thread milling runs first in the simulation, the program starts with the confirmed pilot hole. Otherwise it uses the stock left by earlier operations. A narrow or shallow hole can cause a collision on entry.</p>
<h2 id="furacao-macho">Tapping</h2>
<p>Open <strong>Drilling → Tapping</strong> for single-start internal threads in existing pilot holes. Export requires the LinuxCNC post and its synchronized <a href="https://linuxcnc.org/docs/stable/html/gcode/g-code.html#gcode:g33.1">G33.1</a> cycle. Tapping is disabled by default.</p>
{{screenshot:tap}}
<ol>
<li>In <strong>Setup → Machine</strong>, enable tapping only after verifying synchronization, the at-speed signal, spindle position and index feedback, and reversal in both directions. Enter the tested RPM range and the largest axial overtravel measured at either reversal for the pitch and speed in use.</li>
<li>Choose a cutting or forming tap. Check the thread hand, pitch, lead length and the pilot diameter specified by the manufacturer for this material and tap type. Feed in mm/min equals pitch in mm per revolution times RPM.</li>
<li>Select the centers and confirm the pilot holes. In <strong>Heights</strong>, check the opening, the start height above it and the Z where the tip begins reversal. Subtract the lead length from travel below the opening to estimate full thread depth. Usable cylindrical depth from the stock top must exceed the programmed tip depth plus overtravel. Exclude the drill point cone.</li>
</ol>
<p>For XYZ, the initial library includes two M6 × 1 examples, the T21 cutting tap and T22 forming tap. They require different pilot holes and have no preset speed. The material preset applies only RPM. Use an integer within the verified range. The application calculates feed and checks the Z-axis limit. After changing the type, diameter or pitch, fill in the cleared fields and confirm the pilot holes again.</p>
<p>Allow enough starting height for Z to accelerate before contact. Safe Z must cover the start position and return overtravel. Recalculate after switching machines or changing the verified limits.</p>
<p>The spindle reverses at the bottom and again on return. Allow clearance at both ends. Simulation shows the pilot and nominal axial travel. It cannot reproduce the thread profile, material deformation, inertia or actual machine synchronization.</p>
<h2 id="furacao-alojamentos">Screw seats</h2>
<p>Open the arrow next to <strong>Drilling</strong> and choose <strong>Screw seats</strong>. In Geometry, select the pilot hole centers from circles or enter X and Y. Group only holes that start at the stock top and share the same dimensions.</p>
{{screenshot:screw-seat}}
<ul>
<li><strong>Countersink</strong> for a flat head screw (ISO 10642). Match the V-bit’s included angle to the head. The opening and pilot diameters determine cone depth. At 90°, widening a Ø6 mm pilot to a Ø10 mm opening gives a 2 mm deep cone. The tip may travel deeper.</li>
<li><strong>Counterbore</strong> for a socket head cap screw (ISO 4762). Use a flat end mill and check the recess diameter and depth.</li>
<li><strong>Spotface</strong> for a washer (ISO 7089). Use a flat end mill to remove just enough stock for a flat bearing surface.</li>
</ul>
<p>The M3 to M12 suggestions use medium clearance holes. Threading requires checking the drill size for the actual thread. For spotfacing, washer diameter plus 1 mm and a depth of 0.2 mm are adjustable starting values. For both flat-bottom seats, use a cutter smaller than the pilot. For countersinking, the entire depth including the tip offset must fit on the conical cutting edge.</p>
<p>Choose a metric size or enter custom dimensions. Check the suggested dimensions against the actual screw or washer. Confirm the diameter of the prepared pilot and its clear depth from the stock top. Review the profile and tip position. Calculate and simulate the entries and transfers, checking clearance above the hole floor and around clamps.</p>
<p>Use XYZ. The clear pilot depth must extend at least 0.01 mm beyond the lowest tip position, including any countersink tip offset. This is a geometric minimum. Verify physical clearance. The V-bit uses the 2D Chamfer preset and the flat end mill uses 2D Roughing. Only feed, plunge and RPM change.</p>`},
{
 id:"adaptativo-2d",title:"Experimental 2D roughing strategies",group:"Operations",
 summary:"Choose a cutting pattern, fit the helix and check engagement, links and Mach3 motion in a flat pocket.",
 html:`
<p class="lead"><a href="#desbaste-2d">2D Roughing</a> → <strong>Passes → Roughing strategy</strong></p>
<ul><li><strong>Standard roughing</strong> — The default. Cuts offset contours at the specified stepover, at one depth or in vertical steps. Engagement can rise at corners.</li><li><strong>Adaptive (experimental)</strong> — Tracks remaining material at each level. Shortens the lateral advance where a fixed stepover would engage too much of the tool.</li><li><strong>Trochoidal (experimental)</strong> — Favors cutting arcs with a return through cleared space. Adaptive cuts complete areas where a loop will not fit.</li><li><strong>Adaptive + automatic trochoidal (experimental)</strong> — Tries loops in channels and adaptive passes in open areas. Compare the full estimated time, including entries and transfers. A valid result may use no loops.</li></ul>
<p><strong>Select one pocket in Geometry.</strong> For STEP or a linked solid with STEP, choose <strong>Select by
Face</strong> and click the visible flat floor. For a mesh, choose <strong>Limit by cavity</strong> and click
inside the opening in top view. For DXF or SVG, choose <strong>Select vector profiles</strong> and click inside the
desired closed profile. A new Adaptive selection preserves the directly enclosed loops as islands. Existing
projects retain their original selections.</p>
<p>Blue outlines show available pockets. Yellow marks the pocket under the pointer, pink the selected area and
dashed green the islands. Check the count and floor Z when known. On a mesh or drawing, click another pocket to add
it or click again to remove it. If a pick is unclear, zoom in and click away from walls and islands. Fix crossing
or touching contours before calculating.</p>
<p>On meshes, blue outlines show closed openings at the selection height. A click can also find a pocket at another
level or with an open side. In a drawing, click the edge to choose an outer profile containing other
profiles.</p>
<h2 id="adaptativo-2d-programar">Set up the cut</h2><ol><li>Use a flat end mill with a shank no wider than the cutter. In <strong>Geometry</strong>, click a visible planar STEP floor or a pocket on an STL mesh. Check islands and the highlighted side of a projected silhouette. For DXF or SVG, select a closed region.</li>
<li>Set <strong>Optimal load · mm</strong> between 1.1% and 50% of cutter diameter. The first switch from standard roughing suggests 25%. With a Ø4 mm cutter, 1.2 mm is 30%. This geometric width does not measure cutting force.</li><li>Keep <strong>Maximum stepdown · mm</strong> within the flute length. Check stock to leave and both Z limits in <strong>Heights</strong>. On CAD and mesh models, stock to leave protects the pocket floor, and the cut respects the lower Z limit. For a fixed-depth DXF profile, axial stock to leave does not change the programmed depth.</li></ol>
<p>The grid limit depends on geometry and tolerance. No fixed part size requires a change of strategy. If the grid exceeds the limit, select a smaller region or increase the tolerance if the part allows it. The app rejects toolpaths that leave part of the reachable area uncovered.</p>
<p>If stock remains in the corners, the planner can try short passes between the walls before rejecting the path. Check
the simulation for stock along the walls. A round cutter cannot reach the tip of a sharp
corner.</p>
<p><strong>Finishing pass.</strong> Under Passes, enable the option and enter a reserve in mm, even for inch projects. The field starts blank. This temporary stock, from 0.001 mm up to the radial engagement, applies only to walls and islands. Check both values before calculating. With 0.2 mm reserved and 0.5 mm final stock, roughing leaves 0.7 mm on the wall and finishing leaves 0.5 mm. Roughing reaches the final floor Z with the specified allowance. DXF/SVG uses the drawing depth. There is no floor finishing pass. After roughing each pocket, the same flat end mill finishes the walls in levels down to the final Z. Use one XYZ part, a flat floor and hybrid or exact mode. Prefer automatic entry for open slots. If clearance, reach, engagement or coverage cannot be verified, review the tool or reserve. The reserve is never reduced automatically.</p><h2 id="adaptativo-2d-entrada">Fit the helix</h2><p>In Linking, enable custom entry and exit. Pick an entry or enter XY from work zero. The point is the helix center, the dashed line shows the orbit and the larger circle includes the cutter. With Preferred, check the actual center or free stock-edge entry. With Required, pick one point per pocket. Calculation stops if the helix does not fit. Choose Required helix with automatic center to require a helix without picking a point. Check reach and clearance. With fixtures, specify shank and holder dimensions. Work zero stays fixed.</p><p>Leave <strong>Helix diameter · mm</strong> empty for automatic placement, or specify a positive centerline diameter up to 80% of tool diameter. The helix angle starts at 4° and must be above 0° and at most 10°. If the entry fails, check the pocket width, allowance, helix and cutter before retrying.</p>
<h2 id="adaptativo-2d-mach3">Mach3 motion</h2><p>In hybrid or exact mode, 2D Adaptive also compares longer direct links at the same depth. The cutter stays down only if the whole transfer is clear and the cycle is faster. It still retracts between pockets or when clearance is uncertain.</p>
<p><strong>Hybrid · Best balance</strong> is the initial 2D choice. It uses G64 on verified sections and G61 at critical points. G64 alone favors speed, but corner blending can increase engagement and reduce accuracy. Review Mach3 CV settings. G61 requests an exact stop after each move and usually takes longer.</p>
<p>When an existing operation retains its original planner, <strong>Optimize links in cleared areas (experimental)</strong> is available and defaults to off. It attempts shorter links only where cleared stock provides verified room. Changing the experimental strategy, motion or helix diameter can switch planners. Recalculate and inspect entries and transfers in <a href="#simulacao">simulation</a>.</p>`
},
{
 id:"contorno-3d-z",title:"Z-Level 3D Contour (experimental)",group:"Operations",
 summary:"Finish steep walls at successive Z levels with a ball end mill. Check the entry clearance and any gaps in the contours.",
 html:`
<h2 id="contorno-3d-z-selecao">Geometry</h2><p>Confirm prior roughing only for the area you checked. Check again after changing or expanding the region, slope range, depth or tool. Optimized links also require confirmation after shrinking the region.</p>
<ol><li>Use a 3D model and a ball end mill, barrel mill or compatible custom form cutter. Select a cavity or compatible STEP faces. For an opening that reaches the edge, choose <strong>Bound XY region</strong> and click two opposite corners. Check the highlighted surfaces against the slope and height limits.</li><li>Simulate roughing first. Select <strong>Region already roughed for finishing</strong> only after checking entry clearance. This confirmation assumes material has already been removed. It does not run a roughing pass.</li></ol>
{{screenshot:z-contour}}
<p>For finishing with a barrel mill or a convex custom cutter, check geometry and reach under <a href="#ferramentas-especiais">Specialty cutters and custom profiles</a>.</p>
<p>With a compatible form cutter, you can also use <a href="#paralelo-3d-pre-desbaste">automatic pre-roughing</a>.</p>
<h2 id="contorno-3d-z-passadas">Passes</h2>
<p>0° is horizontal and 90° vertical. Choose a range within 1°–90°. A 45°–90° band isolates steep walls. Set <strong>Maximum stepdown · mm</strong> to at least 0.001 mm and <strong>Toolpath tolerance · mm</strong> from 0.01 to 1 mm. Set a positive Z range and check the finish allowance.</p>
<p>A 4 mm wall at a 0.4 mm step gives ten nominal intervals. The planner may split or omit sections to protect nearby surfaces. Inspect open chains, retracts and uncut bands. A smaller step cannot reach an undercut hidden from the vertical tool. For gentler slopes, compare <a href="#crista-constante">Scallop</a>.</p>`
},
{
 id:"crista-constante",title:"Scallop (experimental)",group:"Operations",
 summary:"Vary line spacing on shallow slopes to approach a target cusp height. Check local peaks as well as overall coverage.",
 html:`
<h2 id="crista-constante-selecao">Geometry</h2><p>Confirm prior roughing only for the area you checked. Check again after changing or expanding the region, slope range, depth or tool. Optimized links also require confirmation after shrinking the region.</p>
<ol><li>Use a 3D model and a ball end mill. Select a cavity or compatible STEP faces. For an opening that reaches the edge, choose <strong>Bound XY region</strong> and click two opposite corners. Check the highlighted surfaces against the slope and height limits.</li><li>Simulate roughing first. Select <strong>Region already roughed for finishing</strong> only after checking entry clearance. This confirmation assumes material has already been removed. It does not run a roughing pass.</li></ol>
{{screenshot:scallop}}
<h2 id="crista-constante-passadas">Passes</h2>
<p>Start with 0°–45° for shallow slopes. The valid range is 0°–85°. Set <strong>Target scallop height · mm</strong> between 0.003 mm and the smaller of 1 mm or one quarter of tool diameter. For Ø2 mm, the upper limit is 0.5 mm. Toolpath tolerance is independent and accepts 0.005–1 mm.</p>
<p>Spacing follows slope and curvature. P95 describes the height at or below which 95% of evaluated samples fall. Even with P95 below target, inspect the maximum, missed areas and coverage. Simulate both operations to check the transition to <a href="#contorno-3d-z">Z-Level 3D Contour</a>.</p>`
},
{
 id:"entalhe-v",title:"V-Carve",group:"Operations",
 summary:"Carve letters and filled shapes. The V-bit cuts deeper in wide sections and rises as the edges converge.",
 html:`
<h2 id="entalhe-v-regioes">Select a letter and preserve its center</h2>
<ol>
<li>Open a <a href="#modelo-vetores">DXF or SVG drawing</a> or create outlines in <a href="#vetor-desenho">Vectorize drawing</a>. Check the drawing size and the thickness of the flat stock. Choose <strong>V-Carve</strong>.</li>
<li>In <strong>Geometry</strong>, click <strong>Select closed regions</strong>. For an O, click inside the band between the two loops. Click again to deselect. Check that one hole is preserved and the center stays clear. Add other regions, then click <strong>Finish selection</strong>.</li>
<li>Choose a V-bit. Check its included angle, tip diameter (zero for a sharp point), maximum diameter and cutting length. In <strong>Passes</strong> set the maximum carving depth below the stock top. In <strong>Heights</strong> include the top and check the lower limit and safe Z.</li>
</ol>

{{screenshot:vcarve}}

<h2 id="entalhe-v-sobras">Read the result</h2>
<p>Pink marks the selected area. Solid green outlines enclose holes, dashed green outlines mark preserved islands. After calculation, cyan marks shallow cuts and violet marks deeper cuts. Orange shows estimated uncut material. Check the effective depth range, maximum swept width, residual area and boundary rejections. Rejected moves were left out of the path.</p>
<p>A flat tip may leave a narrow corner untouched. In a wide region the depth limit, flute length, V diameter or lower height limit can leave a strip across the floor. No second tool clears it automatically. Inspect the <a href="#simulacao">simulation</a>. Repair touching or crossing loops in the drawing. For open or unfilled SVG strokes use <a href="#gravacao-linha">Trace</a>.</p>
`
},
{
 id:"gravacao-linha",title:"Trace",group:"Operations",
 summary:"Follow a drawing at constant depth on flat stock. The tool center stays on the selected line.",
 html:`
<h2 id="gravacao-linha-selecao">Chains and segments</h2>
<p>Open DXF or SVG, or <a href="#vetor-desenho">create a centerline</a> from a signature. Open the <strong>V-Carve</strong> menu and choose <strong>Trace</strong>. In <strong>Geometry</strong>, click <strong>Select paths</strong>. Click an open chain or a closed loop to turn it pink. Click it again to remove it. The path follows the vector once, without side compensation. SVG stroke width and dashes do not create separate cuts.</p>
<p>At a branch, enable <strong>Select individual segments</strong> and click each required segment away from its junction. Selecting a segment replaces its whole-chain selection. Check both endpoints before <strong>Finish selection</strong>.</p>

{{screenshot:trace}}

<h2 id="gravacao-linha-canais">Three-axis slots and joints</h2>
<p>For a dovetail, T-slot or side-entry keyhole cutter, select a straight open trace reaching the actual stock edge. In 2D Contour, select model lines. Verify neck clearance. The head must leave the slot before Z rises.</p>
<p>In Trace, choose Female groove for the slot. For Male tenon, select one X or Y centerline from edge to edge. Set the clearance per side. Full roughing clears both sides, limited roughing clears a band on each side and None assumes both shoulders have been prepared. Choose a flat end mill with a different T number for roughing.</p>
<p>In keyhole hanger mode, the cutter returns to the entry opening before retracting. Use this mode only if the manufacturer permits axial plunging and cutting with the neck.</p>
<p>For T-slot and side-entry keyhole tools, the cutting head must be below the surface, the shank above it and the tip above the stock bottom. If the neck cannot cut, prepare and confirm a slot wider than the neck and narrower than the head. For a hanger, check the marked entry circle and reverse the direction if needed.</p>
<h2 id="gravacao-linha-profundidade">Depth and links</h2>
<p>Choose a V-bit or another compatible cutter. In <strong>Passes</strong>, a positive depth of 0.5 mm puts the tip 0.5 mm below the stock top. With G54 Z0 at that top the cut is at Z−0.5. Check the depth against <strong>Heights</strong>, the cutting length and the usable V diameter. In <a href="#simulacao">simulation</a>, an open line must end at its last point. Check retraction to safe Z between separate strokes and clearance above fixtures.</p>
`
},
{
 id:"photo-vcarve",title:"Photo V-Carve",group:"Operations",
 summary:"Engrave a picture in flat stock using parallel V-grooves of varying depth.",
 html:`<p>Open a PNG or JPEG in <strong>Import model</strong> and choose <strong>Photo V-Carve</strong>. Set the crop, width, line angle and contrast. Dark tones cut deeper by default. Invert to cut the light tones instead. Check the V-bit’s included angle and the diameter of the actual tip. The sampled grid is limited to 512 pixels on the longer side.</p>

<h2 id="photo-perfis">Choose a profile</h2>
<table><thead><tr><th>Profile</th><th>Initial spacing</th><th>Initial depth limit</th></tr></thead><tbody>
<tr><td>P1 · Balanced</td><td>0.90 mm</td><td>0.545 mm</td></tr>
<tr><td>P2 · Detail</td><td>0.80 mm</td><td>0.455 mm</td></tr>
<tr><td>Classic</td><td>0.90 mm</td><td>0.60 mm</td></tr>
</tbody></table>
<p>P1 is the default. P1 and P2 use groove width to reproduce tones. P2 places lines closer together and can increase entries. Set stock thickness and minimum cut, then compare fine features with smoothing on and off. <strong>Classic</strong> maps tone directly to depth and omits the gap controls.</p>

<h2 id="photo-reserva">Material between grooves</h2>
<p><strong>W = d + 2 × Z × tan(α / 2)</strong></p>
<p>W is groove width, d is the tip diameter, Z is a positive depth and α is the included V angle. The nominal gap equals spacing minus W. Lock spacing to limit the cutting depth, or lock depth to allow wider spacing. Read the effective values below the preview. A fixed depth that exceeds the tool or stock limit must be reduced.</p>
<p>The initial target is 0.10 mm. For P1 at 0.90 mm spacing and 0.545 mm depth, a 60° bit with a 0.10 mm tip cuts a nominal width of about 0.729 mm. Allowing +0.04 mm in Z, +0.02 mm on the tip diameter and a fixed 0.002 mm rounding margin leaves an estimated <strong>0.103 mm</strong>. Enter realistic Z and diameter errors for your setup.</p>

<h2 id="photo-previa">Preview, calculate and edit</h2>
<p>Compare <strong>Original image</strong> and <strong>Tone grid</strong> with <strong>Wood</strong> or <strong>Coverage</strong>. White areas may still be touched by the side of a groove. Keep <strong>Protect transparent areas</strong> enabled in P1 or P2 to limit cuts near transparent cells. In Classic, transparency interrupts the centerline only. If the preview reports more than 5,000 lines or 200,000 points, crop a smaller area or increase spacing.</p>

{{screenshot:photo}}
<p><strong>Create operation</strong> creates the flat stock and calculates the operation. Check the <a href="#simulacao">simulation</a> and test on scrap of the same material. Save as .ofcam. Click Photo V-Carve in the tree to reopen the saved image and settings. The edited area must fit the existing stock. Confirm with <strong>Update operation</strong>.</p>
`
}
];
