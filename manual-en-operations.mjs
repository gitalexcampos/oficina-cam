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
<ol><li>Open <strong>Face Milling</strong> in the top toolbar. New operations receive T1 from the library; check that its data match the installed flat end mill.</li><li>Under <strong>Geometry</strong>, keep <strong>Entire stock</strong> to cover all the material. Selecting a silhouette, faces or cavities disables the external margins and confines the toolpath to the selection.</li><li>Under <strong>Passes</strong>, adjust direction, stepover, margins, extension and pattern.</li><li>To remove thickness, check <strong>Multiple passes</strong>, enter the extra count and stepdown, and read the summary of count, total removal and final G54 plane.</li><li>Check <strong>Heights</strong> and the tool's safe Z. Calculate, inspect and add the operation to the project.</li></ol>
<h2 id="faceamento-exemplo">Geometry example</h2>
<p>Consider nominal 80 × 50 mm stock. External margins X = 2 mm and Y = 1 mm extend the covered region to 84 × 52 mm, before additional cutter entry and exit space. With the top at G54 Z0, <strong>3 extra passes of 0.5 mm</strong> produce levels Z0, Z−0.5, Z−1.0 and Z−1.5: four heights and 1.5 mm removed. The example demonstrates counting; it does not prescribe a suitable depth for every material or tool.</p>
<h2 id="faceamento-conferir">What to check and how to resolve problems</h2>
<p>The top and all extra passes must fit inside the <a href="#alturas">Heights</a> range. If the final plane exceeds the lower line, calculation rejects the operation; it does not silently cut fewer layers. Reduce the count or stepdown, or intentionally adjust the range. Total reach is checked using free length, separately from the cutting length needed per layer.</p>
<p>Within a selected area, entry may be vertical. Check the material's condition and the tool's entry capability. External margins do not check workholding or CNC travel. To understand predicted removal, see <a href="#simulacao">Simulation</a>; to store and combine the result, see the <a href="#operacoes">Operation tree</a> and <a href="#gcode">Mach3 export</a>.</p>`
},
{
 id:'desbaste-camadas',title:'Layer Roughing',group:'Operations',
 summary:'Remove material using parallel lines at successive levels while respecting the STL relief.',
 html:`
<p class="lead">Layer Roughing removes material with parallel strips along X or Y and successive Z stepdowns. This is raster roughing: lines traverse the region instead of following its contours.</p>
{{diagram:desbaste-camadas}}
<h2 id="desbaste-camadas-comportamento">When to use it and how it works</h2>
<p>Use this strategy when a line-based toolpath suits the part and you want to divide vertical removal into layers. Each layer has a nominal level, but the tip rises wherever cutter contact with the STL requires a higher position. Thus, a line can follow the relief above that level, preserving model protrusions with the defined stock to leave.</p>
<p>Calculation queries the surface accessible from above. It cannot reach undercuts hidden beneath a protrusion or create fourth-axis motion. Face selection bounds the XY region but does not remove protection of other parts of the model. Interpret the result as geometric three-axis roughing, without constant-engagement control.</p>
<h2 id="desbaste-camadas-campos">Fields controlling roughing</h2>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>How to use it</th></tr></thead><tbody>
<tr><td>Direction</td><td>Chooses the G54 axis along which the lines run. Rotating only the camera does not change this direction.</td></tr>
<tr><td>Stepover · mm</td><td>XY distance between neighboring lines. Reducing it increases line count and predicted time; it does not change each layer's stepdown.</td></tr>
<tr><td>Maximum stepdown · mm</td><td>Limits vertical spacing between main levels. The final layer may be smaller to finish at the lower line. It cannot exceed the entered cutting length.</td></tr>
<tr><td>Stock to leave · mm</td><td>Adds material over the calculated surface for a later operation. New operations start at 0.4 mm; saved operation values are retained.</td></tr>
<tr><td>Toolpath tolerance · mm</td><td>Controls how closely lines approximate contact with the STL. Curves and changes in relief may receive more points than simple sections.</td></tr>
<tr><td>Support grid · mm</td><td>Participates in area and boundary preparation. A widely spaced grid may fail to represent a narrow selection even when toolpath tolerance is small.</td></tr>
<tr><td>Geometry and Heights</td><td>The XY area defines where lines may pass; upper and lower lines define the tool tip's cutting range. A bottom stock margin does not automatically extend that range.</td></tr>
</tbody></table></div>
<h2 id="desbaste-camadas-programar">How to program it</h2>
<ol><li>Check stock, orientation and origin before creating <strong>Layer Roughing</strong>.</li><li>Check the applied tool. A new operation receives the T1 flat end mill. The registered cutter geometry participates in calculation; the engine also accepts ball and tapered ball geometries for this strategy.</li><li>Under <strong>Geometry</strong>, select the entire stock or bound it by a silhouette, face or cavity projection. Use <strong>Clear all selections</strong> to remove old boundaries from this draft.</li><li>Under <strong>Passes</strong>, choose direction, stepover, stepdown and stock to leave. If applying a preset, review the values copied to the operation.</li><li>Under <strong>Heights</strong>, check where material starts and how far the tip may descend. Calculate, inspect the lines and simulate before adding the operation to the sequence.</li></ol>
<h2 id="desbaste-camadas-exemplo">Level example</h2>
<p>A range starting at Z0 and ending at Z−5 with a maximum 2 mm stepdown has nominal levels at Z−2, Z−4 and Z−5. If the protected model is at Z−1 at a particular point, the tool is not forced to the lower level: the line rises according to cutter contact with the surface and stock to leave. This explains why a toolpath layer is not necessarily entirely flat.</p>
<p>Across a 30 mm wide region, reducing stepover from 1 mm to 0.5 mm approximately doubles the line count per level. Tolerance controls each line's shape; stepover controls the distance between lines. Changing tolerance alone does not replace a stepover appropriate to the goal.</p>
<h2 id="desbaste-camadas-limites">Limits and troubleshooting</h2>
<p>This strategy does not use material removed by other operations as remaining stock. Cumulative simulation displays the sequence, but does not turn this roughing strategy into automatic rest machining. Moves over already open regions and vertical entries may occur. Local links are shortened only when the app can prove a clear passage.</p>
<p>If there are too many points, check stepover, layer count and the selected area before simply increasing tolerance. If a narrow region disappears, check the cutter diameter and support grid. An insufficient-reach message refers to the assembly's free length; artificially increasing cutting length does not solve it. See <a href="#ferramentas">Tools</a>, <a href="#geometria">Selections</a> and <a href="#simulacao">Simulation inspection</a>.</p>`
},
{
 id:'adaptativo-3d',title:'3D Adaptive Clearing',group:'Operations',
 summary:'Rough with layered contours, helical cavity entry and smaller step-ups along walls.',
 html:`
<p class="lead">This strategy descends through main layers, removes material using XY contours, and can step upward along walls in smaller increments to reduce the steps left by roughing.</p>
{{diagram:adaptativo-3d}}
<h2 id="adaptativo-3d-comportamento">The strategy implemented in Oficina CAM</h2>
<p>The operation is named <strong>3D Adaptive Clearing</strong>, but its algorithm is layered offset-contour roughing. It <strong>does not implement industrial constant-engagement control</strong>. Cutter engagement may increase at corners and links; the programmed stepover does not certify constant radial load throughout the toolpath.</p>
<p>In open regions, entry seeks the stock boundary. In closed cavities it uses helical entry when space permits, followed by contours progressing from the center toward the walls. The model, chosen area, cutter radius and stock to leave bound the material that may be removed. A <strong>flat end mill</strong> is required; a new operation receives T1 from the library.</p>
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
<p>With <strong>Use stock from previous operations</strong> disabled, calculation retains its previous behavior and starts from this operation's stock. If entry does not fit or cannot be verified, review the cutter, orbit, area and support grid. This strategy no longer has the old fixed limit of 150 heights or 350,000 points, but time, memory and geometric checks still impose practical limits.</p>
<h2 id="adaptativo-estoque-restante">Rest machining</h2>
<p>Under <strong>Passes</strong>, enable <strong>Use stock from previous operations</strong>. The operation uses all predecessors in the tree, including unchecked ones, starting from the initial stock. It considers the volume removed by each cutter's cutting portion along the final programmed movements, including entries and arcs. An area that the previous tool could reach but never traversed still contains material.</p>
<p>Stock is represented by conservative heights: an entire cell is considered removed only when the trajectory proves its removal. This can retain small fringes of material at grid edges. Calculation looks for remaining material accessible to the current tool at each layer while preserving stock to leave and limits. Entries, links and rapids are checked against this material state, which is updated during the operation itself.</p>
<p>Predecessors must have valid toolpaths in the same setup. An error message identifies the first operation requiring recalculation. Changing a tool, limits, toolpath or order invalidates dependent roughing operations. <strong>Recalculate operations</strong> processes the sequence from top to bottom; the project stores the option and reconstructs stock on recalculation, without embedding recursive copies of toolpaths.</p>
<p>A simulation starting with rest machining begins with the predicted stock from its predecessors. If it starts earlier, include the necessary operations in the selection: the program does not invent omitted intermediate removal. Exporting only the rest operation assumes its predecessors have already run on the real part. The stock map does not prove CNC execution or model lower cavities and undercuts.</p>
<p>G-code, simulation and time estimates include micro-lifts, returns and local feeds. A micro-lift adds Z moves and does not guarantee a faster operation. The estimate uses programmed feeds; acceleration, G64 smoothing, pauses and actual CNC limits can change execution time.</p>
<p>See <a href="#geometria">Face and cavity selection</a>, <a href="#alturas">Heights</a>, <a href="#ferramentas">Tool lengths</a> and <a href="#gcode">Exported moves</a>.</p>`
},
{
 id:'desbaste-2d',title:'Flat Finishing',group:'Operations',
 summary:'Cover the accessible XY area, use the previous operation height and link contours where passage is clear.',
 html:`
<p class="lead">Flat Finishing fills the accessible area with XY contours at the chosen height. Stepover defines spacing, and calculation creates as many passes as needed to cover the region; there is no pass-count limit field. Use a flat end mill on previously roughed material.</p>
{{diagram:desbaste-2d}}
<h2 id="desbaste-2d-comportamento">Choosing the silhouette side</h2>
<p>Under <strong>Geometry</strong>, click <strong>Use entire STL silhouette</strong>. Under <strong>Silhouette side</strong>, choose <strong>Inside · within the silhouette</strong> to finish the area inside the entire outline, or <strong>Outside · beyond the silhouette</strong> to make passes around it. The default is <strong>Inside</strong>. This choice changes neither zero nor the height reference.</p>
<p>Inside means the space within the entire boundary, not just holes. In Flat Finishing, holes in the projected area remain protected. Outside uses the space between the outer outline and stock bounds; sufficient margin is required for the cutter. Filling respects boundaries, islands and the protected STL volume. A region too narrow for the tool remains inaccessible.</p>
<p>Faces and cavities remain available for bounding other regions. The side field applies only to the entire silhouette. To cut a channel with ramp entry and one or several depths, use <a href="#contorno-externo">2D Contour</a>.</p>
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
<p>This reference chooses a plane. It <strong>does not calculate remaining material</strong> from the previous operation and is not <em>rest machining</em>. The lowest height reached at one point does not mean the entire area is already clear at that depth. Filling and links still respect STL geometry and limits; check material preparation in combined simulation.</p>
<h2 id="desbaste-2d-programar">How to program it</h2>
<ol><li>Calculate the roughing or other operation that should supply the height. Open <strong>Flat Finishing</strong> and check the T1 flat end mill.</li><li>Under <strong>Geometry</strong>, use the entire silhouette and choose Inside or Outside. To use a specific region instead, select its faces or cavities.</li><li>Under <strong>Passes</strong>, retain Previous operation or choose the surface or Lower line. Check the predecessor in the tree and the current operation's limits.</li><li>Adjust stepover, stock to leave and tolerance. Calculation determines the contour count needed to cover the accessible area.</li><li>Calculate and inspect green cuts, the resulting height and links between contours. Simulate together with the preceding roughing, then add or update the operation.</li></ol>
<h2 id="desbaste-2d-exemplo">Coverage and height example</h2>
<p>In an oval region, a 0.8 mm stepover makes calculation add contours at that spacing until the accessible area is filled. The first path already accounts for cutter radius and calculation clearances. With Outside, coverage lies between the silhouette and stock bounds; switching sides does not create a margin or change the Z reference.</p>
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
 summary:'Cut inside or outside the entire silhouette, always with ramp entry, configurable depths and tabs.',
 html:`
<p class="lead">2D Contour opens a channel following the entire STL silhouette. Choose whether the cutter passes inside or outside this boundary. Entry is always a ramp; the operation can use one or several depths and leave tabs spanning the channel.</p>
{{diagram:contorno-externo}}
<h2 id="contorno-externo-comportamento">Silhouette and entry</h2>
<p>Under <strong>Geometry → Use entire STL silhouette</strong>, the program obtains the complete part outline seen from above. <strong>Outside · beyond the silhouette</strong> is the default and places the cut outside that outline. <strong>Inside · within the silhouette</strong> places it inside the same outline. Inside does not mean selecting only holes; holes do not become independent channels in this strategy.</p>
<p>The cutter center is offset by its radius and stock to leave toward the chosen side. Inside therefore removes a strip within the part boundary, while Outside removes one beyond it. This choice determines which side receives the channel and should match the result you intend to keep. The operation requires a flat end mill and starts with T1 and zero stock to leave.</p>
<p>Material entry uses a <strong>ramp along the contour</strong> in both single-pass and multiple-pass modes. A long ramp may complete several revolutions before reaching depth. After descending, the tool completes the contour at that height. The angle controls entry; it does not necessarily limit short up/down transitions over rectangular tabs.</p>
<h2 id="contorno-externo-passadas">Passes and lateral compensation</h2>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>How it works</th></tr></thead><tbody>
<tr><td>Silhouette side</td><td>Inside cuts within the complete outline; Outside cuts beyond it. Located in Geometry and initially set to Outside.</td></tr>
<tr><td>Depth passes</td><td><strong>Single pass</strong> reaches the lower line with one ramp entry. <strong>Multiple passes</strong> divides the height using maximum stepdown.</td></tr>
<tr><td>Maximum stepdown · mm</td><td>Applies in multiple-pass mode. The final descent may be smaller. In single-pass mode, the full traversed thickness must fit within cutting length.</td></tr>
<tr><td>Additional width · mm</td><td>Zero opens a channel the width of the cutter itself. A larger value adds passes inward for Inside or outward for Outside. It does not alter stock or switch the chosen side.</td></tr>
<tr><td>Stepover · mm</td><td>Spacing between passes that widen the channel. Relevant when additional width is greater than zero.</td></tr>
<tr><td>Ramp angle · °</td><td>Maximum programmed entry inclination, from 0.1° to 10°. The ramp uses the tool's Plunge feed.</td></tr>
<tr><td>Stock to leave · mm</td><td>Offsets cutting from the silhouette to preserve wall material. Defaults to zero. This is not the channel's additional width.</td></tr>
<tr><td>Tolerance / Support grid · mm</td><td>Help approximate and verify cutter offset on the chosen side. The toolpath retains geometric clearances; it is not simply a copy of the pink line.</td></tr>
</tbody></table></div>
<h2 id="contorno-externo-guias">Tabs in the Geometry tab</h2>
<p>Enable <strong>Holding tabs</strong> to preserve small bridges of material. They span the channel toward the chosen side: inward for Inside and outward for Outside. They are retained at the cutting heights, on ramps and across all lateral passes. To hold the material, they must reach material on both sides of the channel.</p>
<div class="table-scroll"><table><thead><tr><th>Field</th><th>Meaning</th></tr></thead><tbody>
<tr><td>Tab shape</td><td>Rectangular: a section at constant height. Triangular: height increases toward the center and decreases on either side.</td></tr>
<tr><td>Tab width · mm</td><td>Width of preserved material along the silhouette. The raised tool-center section is longer because it includes radius compensation.</td></tr>
<tr><td>Tab height · mm</td><td>Measured above the operation's lower line. Must be less than the machined thickness and reach the part to create a connection.</td></tr>
<tr><td>Tab positioning</td><td>By distance along each contour, by count on each contour, or by manual clicks in the top view.</td></tr>
<tr><td>Select tabs in 3D view / Clear tabs</td><td>In manual mode, click near the silhouette to position a tab. Clicking the same position again lets you remove it. Clear removes this operation's manual positions.</td></tr>
</tbody></table></div>
<h2 id="contorno-externo-programar">How to program and check it</h2>
<ol><li>Check stock, the G54 reference and the space needed for the channel.</li><li>Create <strong>2D Contour</strong>, check T1, and select the entire silhouette under Geometry. Choose Inside or Outside according to the side you want to cut.</li><li>Define the lower line. This operation can use the bottom stock margin while respecting the stock bottom; adding a margin does not automatically deepen the toolpath.</li><li>Choose single or multiple passes, ramp angle and additional width. Configure tabs and check their markers in the view.</li><li>Calculate and simulate. Check the cut side and whether tabs connect both sides of the channel. Then add and order the operation in the tree.</li></ol>
<h2 id="contorno-externo-exemplo">Depth and tab example</h2>
<p>With a top at Z0, lower line at Z−6 and maximum stepdown of 2 mm, multiple-pass mode programs three nominal levels: Z−2, Z−4 and Z−6, with ramp entries. A 1 mm tab measured from Z−6 preserves material up to approximately Z−5, plus calculation clearances. If the actual part bottom lies above that, the tab may not reach the part.</p>
<p>With a Ø4 cutter and 2 mm additional width, the nominal channel is about 6 mm wide, plus calculation clearances. Inside extends this widening into the silhouette; Outside extends it outward. Stepover determines the number of required toolpaths. Check that material remains for tabs after widening the channel.</p>
<h2 id="contorno-externo-limites">Warnings and limits</h2>
<p>If the inside outline is too narrow for the cutter or requested width, calculation may reject that geometry. The app also warns when tabs lack support or lie below the model bottom. These warnings do not evaluate the mechanical strength of workholding. When updating the STL, recognizable manual positions can be preserved; lost positions require review. In-plane rotations may carry positions along, but tilting requires another check.</p>
<p>An open chain prevents finding the outside silhouette: review STL integrity. If compensation cannot be verified, check the support grid and geometry. See <a href="#ferramentas">Tool and reach</a>, <a href="#alturas">Heights</a>, <a href="#simulacao">Simulation</a> and <a href="#gcode">G-code</a>.</p>`
},
{
 id:'paralelo-3d',title:'3D Parallel',group:'Operations',
 summary:'Finish reliefs and 3D surfaces with parallel lines whose Z follows cutter contact with the STL.',
 html:`
<p class="lead">3D Parallel is a finishing operation. Lines advance at the selected angle relative to G54 X and vary in height to follow the part surface, accounting for cutter geometry.</p>
{{diagram:paralelo-3d}}
<h2 id="paralelo-3d-comportamento">How finishing is calculated</h2>
<p>The app calculates tool contact with STL triangles and refines the toolpath according to tolerance. Curved sections or changes in relief may receive more points; simple sections retain longer segments. This adaptation happens along the trajectory. Lateral distance between lines remains an independent parameter.</p>
<p>A new operation receives the library's <strong>T2 Ø4 ball end mill</strong> and starts with <strong>zero stock to leave</strong>. You can use a flat, ball or tapered ball cutter, provided its record matches the real tool. Geometry changes the tip position needed to touch the part; changing only the name or T number does not change the calculated shape.</p>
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
<ol><li>Prepare the material with suitable roughing before finishing. Viewing a valid toolpath does not guarantee the cutter can remove an entire uncut block in one pass.</li><li>Create <strong>3D Parallel</strong>. Check T2 or apply another cutter; for a tapered tool, enter spherical-tip diameter and angle per side.</li><li>Under <strong>Geometry</strong>, use the entire stock or limit by silhouette, faces or cavities. You may select multiple faces or multiple cavities; calculation uses only the active area mode.</li><li>Choose pass angle, stepover, stock to leave and tolerance. Check feeds and RPM in the Tool tab or through presets.</li><li>Under <strong>Heights</strong>, bound the desired range. Calculate, examine sections excluded by the limits, and simulate finishing together with preceding operations.</li></ol>
<h2 id="paralelo-3d-exemplo">Stepover and tolerance are different</h2>
<p>Consider a region measuring 20 mm across the pass direction. A 0.2 mm step produces approximately one hundred intervals between lines; a 0.1 mm step produces approximately two hundred. The exact count depends on the area, its subdivisions and boundaries.</p>
<p>Now keep stepover at 0.1 mm and change tolerance from 0.05 to 0.01 mm. Lines remain 0.1 mm apart, but each can receive more points to follow curves. This example explains the fields' effects; it does not establish an ideal value for every part. Physical quality also depends on the cutter, material, machine and process.</p>
<h2 id="paralelo-3d-suavizacao">Smooth toolpath</h2>
<p>Under <strong>Passes</strong>, check <strong>Smooth toolpath</strong> and enter filter tolerance, initially <strong>0.01 mm</strong>. The option is off in older operations and new drafts. The filter acts on compatible cutting lines, preserving pass endpoints and separation at entries, exits, retracts and feed changes.</p>
<p>Each shortcut must meet tolerance and pass continuous cutting-body verification against STL triangles. A ridge between two points cannot be ignored merely because the endpoints are clear. Without proof, the original moves remain. Filter tolerance does not authorize exceeding the operation's tolerance.</p>
<p>The filtered result is the same one used by preview, simulation and predicted stock for subsequent operations. Arcs remain subject to the Mach3 post's planes and certificates; an XY curve with incompatible Z variation retains linear segments. Smoothing the file does not configure G64 or predict the controller's actual acceleration.</p>
<h2 id="paralelo-3d-ferramentas">Tapered cutter specifics</h2>
<p>For an R0.5 tapered cutter, the entered tip diameter must be 1 mm. The angle is per side, and cutting length defines how far the cone participates in the tool model. Geometric protection uses the cutting body, not just the small spherical tip. A cavity may fit the tip but still not fit the cone at the requested depth.</p>
<p>Free length is checked separately for vertical reach. Toolpath generation does not check complete shank, collet, holder or workholding geometry. The separate <a href="#ferramentas-alcance">tool reach analysis</a> can consider registered cylindrical envelopes. Selecting a curved wall also does not provide access to a region hidden from above: the operation remains limited to three axes.</p>
<h2 id="paralelo-3d-conferir">Result, performance and inspection</h2>
<p>Parallel no longer has the old general limit of 350,000 points for tolerance-based toolpaths. Practical memory, time and complexity limits remain; a very small step over a large area can generate many moves. Before relaxing a parameter, check whether the programmed region really is the area requiring finishing.</p>
<p>Between neighboring zigzag strips, the app attempts a <strong>smooth tangent semicircular turn in the XY plane</strong> without shortening the passes. The curve is accepted only when the complete cutter sweep preserves the STL and respects selection and Z limits. With <strong>Entire stock</strong>, it may briefly extend beyond stock by up to one stepover. With an explicit selection, the entire sweep must remain within the chosen area.</p>
<p>At constant Z, this turn uses <strong>G2/G3 in G17</strong>. When Z varies, it uses certified G1 segments. If the curve does not fit, a short lateral link may still be made in <strong>G1 at cutting feed</strong>, following the height difference between endpoints. These links can remove small ridges between strips; the operation assumes prior roughing without proving empty stock or constant engagement.</p>
<p>For passes aligned with X or Y (0°/90° and opposite directions), vertical curves may be fitted in <strong>G18/G19</strong>. Oblique passes use <strong>XYZ G1 segments</strong>: Mach3 cannot interpolate arcs in an oblique vertical plane. The calculation summary shows the angle, smooth turns and how many use XY arcs.</p>
<p>If a wall, island or break in the selection exists, or no cutting link can be verified, a retract remains. Not every transition becomes an arc or eliminates a retract. Separate regions and Z-limited cuts may still produce multiple sections. Accepted links appear in simulation and are exported in G-code; initial access, final exit and operation changes retain safe Z.</p>
<p>For tapered tools, protection uses the tip and side profile up to the specified <strong>Cutting length</strong> against the entire STL, including walls above the selected Z range. The lower limit restricts the tip; it does not authorize passing through a wall with the side. If the cone requires a position higher than the range allows, that section remains unmachined. This toolpath protection does not use optional shank and holder envelopes; those belong to the separate reach analysis.</p>
<p>Use <a href="#simulacao">Inspect finish</a> and compare the model with simulated material; the preview does not represent actual roughness or G64 smoothing. Also see <a href="#geometria">Selections</a>, <a href="#alturas">Heights</a> and <a href="#gcode">Mach3 export</a>.</p>`
}
];
