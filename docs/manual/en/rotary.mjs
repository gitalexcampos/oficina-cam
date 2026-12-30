// Stable anchors are shared by all six editions.
export const rotaryChapters=[
{
 id:'quatro-eixos',title:'Choose a mode and set up the stock',
 summary:'One part, one rotary axis (A ∥ X or B ∥ Y). Choose whether the part turns between cuts or while the cutter is engaged.',
 html:`
<p>In an empty project, open the machining selector at the upper left, beside <strong>Open project</strong>. Select a mode <strong>before importing</strong>. Try the sample handle first. Importing your own part replaces the example. Once you have imported geometry, use a new project tab to change modes.</p>
<table><thead><tr><th>Mode</th><th>What moves</th><th>Typical job</th></tr></thead><tbody>
<tr><td><a href="#indexado">4-axis indexed</a> · 3+1</td><td>A turns between positions. XYZ cuts with A stationary.</td><td>Machine flats or drill holes on several sides of one 3D model.</td></tr>
<tr><td><a href="#rotativo">4-axis rotary</a></td><td>X and A, with Z following the surface when required. Y stays on the centreline during cutting.</td><td>Wrap lettering, carve a height map or rough and finish a handle.</td></tr>
</tbody></table>
<p>The ribbon follows the input. A vector drawing in rotary mode shows Cylindrical Trace. A height map opens Cylindrical relief. A 3D model offers roughing and finishing. Use three axes for a layout with several models.</p>
<p>The new <a href="#furacao-fresamento">Bore milling</a>, Screw seats, Thread milling, Tapping and <a href="#contorno-externo-chanfro">2D Chamfer</a> commands require an XYZ setup. Indexed machining still offers Drilling. Choosing a controller with four-axis support does not add XYZ-only operations to the rotary ribbon.</p>
<p>For <a href="#gcode-masso">MASSO G3</a>, use G54 and a single tool from T1 to T100 per rotary file. Check the safe retract before each indexed move. Simultaneous cuts require G93 and a feed on every interpolated block. The controller tool change and G81/G82 options apply only to XYZ.</p>
<h2 id="quatro-maquina">Check the machine and workholding</h2>
<ol><li>In <a href="#maquinas">Machines</a>, choose A parallel to X for this example. The supplied machine uses example dimensions. Check the angular travel, maximum feed and acceleration. Enable continuous turns only on a machine that supports them.</li>
<li>Match the chuck side, diameter and length to the setup. Measure the jaw opening, count, width, radial height, axial overlap and first jaw angle at A0. Check the tailstock body and cone. Choosing the chuck side does not reverse X.</li>
<li>Enter the holder diameter and length, tool stickout and shank diameter. Check the safety margin and <strong>Limit machining near workholding</strong>. Inspect any orange exclusions and omitted holes. Missing components cannot be checked. Apply the machine to the project.</li></ol>
<h2 id="quatro-bloco">Orient the part and define the blank</h2>
<p>Align the length with X in <strong>Setup → Orientation</strong>. Check the face pointing up at A0 and apply the orientation. Orbiting the view only changes the camera.</p>
{{screenshot:rotary-setup}}
<p>For indexing, open <strong>Stock</strong>. Enter the full X length and either the cylinder diameter or rectangular Y width and Z height. <strong>Y centre</strong> and <strong>Z centre</strong> locate the pivot relative to the centre of the oriented model’s bounding box. Leave both at zero for a centred part. Check the fixture radius, radial clearance and A feed in degrees per minute, then apply the stock before adding operations.</p>
<p>For continuous rotation use a cylinder. Check the dimensions in <strong>Passes</strong> for Trace or <strong>Geometry → Setup and stock</strong> for surfaces. X centre and angular phase position the design. Axis ΔY and ΔZ locate the rotation axis in a 3D model. These settings leave the machine’s work zero unchanged.</p>
<aside class="warning">Four-axis machining is experimental. Measure the real setup. A square 36 × 36 mm blank sweeps a radius of about 25.46 mm as it turns, even though its top at A0 is only 18 mm above the axis. Include protruding jaws, clearance and the available Z travel.</aside>
<p>Next, <a href="#zeramento-a">set G54 and establish A0</a> before checking the program.</p>`
},
{
 id:'zeramento-a',title:'Set G54 and A0',
 summary:'Both four-axis modes use the midpoint of the blank on the rotation axis. Set the work offset on the controller. Oficina CAM calculates coordinates. The controller stores the work zero.',
 html:`
<h2 id="zero-referencia">Locate the origin without cutting</h2>
<p>Use the full stock length, including both end allowances. The sample handle is 80 mm long inside a 124 mm blank. The stock ends are at X−62 and X+62. The model ends are at X−40 and X+40. Y0 and Z0 pass through the physical axis of rotation.</p>
{{rotary-zero}}
<h2 id="zero-procedimento">Worked example with a Ø36 × 124 mm cylinder</h2>
<ol>
<li><strong>Prepare.</strong> Follow the machine maker’s homing procedure. Select the intended G54 work offset and verify millimetres. Secure the stock, stop the spindle and keep the cutter clear. Confirm the measured diameter and runout on a true, concentric surface. Use a calibrated reference bar if the blank is irregular.</li>
<li><strong>X0 · midway between the end faces.</strong> Locate the two faces using a suitable probe or a known fixture reference. Correct for probe radius. Their midpoint is X0. At the right end the work coordinate is +62 mm, even if part of the opposite end is inside the chuck.</li>
<li><strong>Y0 · over the axis.</strong> Locate opposite sides of a concentric cylinder at the same height. Use the midpoint of the corrected readings. Check at a second X position to catch misalignment. Correct the mounting if the centreline drifts.</li>
<li><strong>Z0 · at axis height.</strong> At Y0, the top is one radius above the axis. With the actual tool tip as the reference, the top contact must read <strong>Z+18 mm</strong> in G54. On a 2 mm gauge resting on top it must read <strong>Z+20 mm</strong>. Account for gauge or probe compensation only once. These are target readings, not raw offset values to type into every controller.</li>
<li><strong>A0 · angular reference.</strong> Align a marked line or reference face with the top shown at A0 in CAM. Establish that position as work A0 following the controller manual. Retract clear of the entire swept envelope before any rotation. With the standard direction, +90° brings the +Y side to the top. Compare the actual direction with the preview. If they differ, check <strong>Reverse physical A direction</strong> and recalculate.</li>
</ol>
<aside class="warning">Never jog the tool to Z0 to check the centre. It is inside the stock. Setting Z0 on top of this cylinder would shift the program by 18 mm. For rectangular or eccentric stock, measure the actual axis from a known reference instead of using half the stock height.</aside>
<h2 id="zero-conferir">Verify the readings and the first moves</h2>
<p>A 0.5 mm deep cylindrical Trace on this blank should cut at <strong>Z+17.5 mm</strong> with Y0. This check applies to a fixed-depth line. A compensated finishing path varies with the surface and cutter. The contact heights above are not safe retract heights.</p>
<p>Remove the gauge and probe. Inspect the first retract, X/Y positioning, A direction and travel limits in the NC preview. Confirm clearance using the controller’s safe dry-run procedure. Keep the same G54 and A0 for every face. After a tool change verify the new tip against the same axis reference and follow the <a href="#gcode">post’s tool-change procedure</a>.</p>`
},
{
 id:'indexado',title:'Indexed machining · 3+1',
 summary:'Machine the sample handle at 0°, 90°, 180° and 270°. Each angle creates an operation you can edit separately.',
 html:`
<h2 id="indexado-escolher">Choose a fixed-angle operation</h2>
<p>Start in <a href="#quatro-eixos">4-axis indexed</a> and check <a href="#zeramento-a">G54 and A0</a>. Use <a href="#faceamento">Face Milling</a>, <a href="#desbaste-2d">2D Roughing</a>, <a href="#contorno-externo">2D Contour</a>, <a href="#adaptativo-3d">3D Roughing</a>, <a href="#paralelo-3d">3D Parallel</a>, <a href="#contorno-3d-z">Z-Level 3D Contour</a>, <a href="#crista-constante">Scallop</a> or <a href="#furacao">Drilling</a>. A single 3D Parallel operation at A0 machines only the exposed side.</p>
<h2 id="indexado-lote">Calculate four positions together</h2>
<ol><li>Choose A0, open <strong>3D Roughing</strong> and check the cutter and passes. In <strong>Geometry</strong> use the stock or the silhouette. Select the angle before picking geometry.</li>
<li>Enable <strong>Calculate multiple A positions</strong>. The current angle comes first. Pick 90°, 180° and 270° in cutting order. Confirm a typed angle with <strong>+ Add</strong>.</li>
<li>In <strong>Heights</strong> check safe height and both end allowances measured inward from the stock ends. The 124 mm example leaves at least 22 mm per end around the 80 mm model. The cutter edge must stay within those limits. Increase the reserves where the setup needs more support.</li>
<li>Calculate, inspect the results and choose <strong>+ Add 4 operations</strong>. To finish, repeat with 3D Parallel and the appropriate cutter. Check the eight entries in the tree before simulating.</li></ol>
{{screenshot:rotary-index}}
<p>For an existing operation, check only that entry and use <strong>Repeat on A</strong>. Four positions with a 90° increment include the original. Recalculate the copies. The program holds up to 20 operations. For batches use stock, silhouettes without tabs or manual holes. Select individual faces, pockets and other local regions separately at each angle.</p>
<h2 id="indexado-limites">Inspect support and indexing</h2>
<p>In simultaneous rotary machining, a missing full turn can trigger longitudinal bands in a local calculation. Rotation takes place only at safe Z between these passes. Use a single operation with a full angular window and inspect unreachable stock. Rest machining is unavailable. For finishing, confirm that roughing preserved the supports. The check starts from nominal round stock and requires flute length down to the deepest point.</p>
<p>Cutting stops at G54 Z0 by default. Only new 3+1 operations accept a negative custom bottom limit. Define the actual chuck, jaws, shank and holder and check the flute length. Connected stock in the simulation does not prove mechanical strength. Spoilboard penetration is unavailable. Program the opposite side to reach it. Previous-operation height and rest machining are unavailable in 3+1. The simulation accumulates removal across the selected positions even though the individual toolpaths are calculated for fixed views.</p>
<p>Run <strong>Simulate selected</strong>. Use the cutting group to review the retract, rotation and next entry. Consecutive operations at the same angle share that position. Check the absolute angles in tree order and the common safe Z. Inspect stock left near the jaws, tailstock and centre. Resolve every collision alert before export.</p>
<h2 id="indexado-ddcs">DDCS 4.1 and Expert · preparing for indexed rotation</h2>
<p>In <strong>Machine → Rotary fourth axis · A / B → DDCS 4.1 / Expert · 3+1</strong>, select the controller’s A or B letter. This changes only the address in the file. Choose the physical mounting separately. These two posts index between cuts and hold the rotary axis still during XYZ cutting. XYZ cuts between index moves can use <a href="#gcode-ddcs-r">XY arcs with R</a>. Simultaneous G93 cutting is unavailable with these profiles.</p>
<p>Before confirming the settings for preview or export, check the actual machine and firmware version.</p>
<ul><li>Verify that the rotary axis is independent, configured in degrees and assigned to neither a slave drive nor the spindle. Check the physical 0° work reference and compare the direction with the preview. Use cumulative absolute angles with rollover disabled.</li>
<li>Check that an isolated G1 rotation obeys the programmed F in °/min. Verify speed limits, interpolated G0 moves and no automatic return at M30.</li></ul>
<table><thead><tr><th>DDCS</th><th>Check on the controller</th></tr></thead><tbody>
<tr><td>4.1</td><td>Check axis mapping #033–035, cyclic encoding #036 off and axis letter #039. Check the servo spindle channel in #188–189. Verify #101 uses G-code, speed protection #117 and interpolation in #120.</td></tr>
<tr><td>Expert</td><td>Check fourth-axis letter #443, rotary type #449, calibration #9 and mapping #488–492 where available. Check spindle settings #79–80, #60 set to G Code, Ignore F off, interpolation in #72, speed limit #222 and No Action in #230.</td></tr>
</tbody></table>
<aside class="warning">The extra delay after M5 and before indexing defaults to 0 ms. Settling after indexing defaults to 1 ms. Set each delay up to 60,000 ms to suit the hardware. Timers cannot detect spindle standstill or axis locking. Verify the stop, clamping and actual clearance before machining.</aside>`
},
{
 id:'rotativo',title:'Continuous rotary operations',
 summary:'Choose the operation from the type of input. The controller must support coordinated motion with A or B in degrees and inverse-time feed G93.',
 html:`
<h2 id="rotativo-trace">Cylindrical Trace · drawings and text</h2>
<p>In <strong>4-axis rotary</strong>, open a DXF or SVG or use single-line lettering in <strong>Cylindrical Trace</strong>. Convert other fonts to paths before import. Check the cylinder in Passes and select strokes in Geometry. X runs along the shaft. Drawing Y wraps at its original scale. A drawing spanning a quarter of the circumference covers 90°.</p>
<p>Use X centre and A centre to position the drawing. Keep the selected height within one turn (π × diameter). Check the depth, actual groove width and end allowances. Preview the wrap, including moves between independent strokes. Use a separate project for this operation.</p>
<h2 id="rotativo-relevo">Cylindrical relief · PNG or JPG</h2>
<p>Open a height map in <strong>3D Relief</strong>. Check crop and scale, create the relief and choose <strong>Cylindrical relief</strong>. Keep the map flat, without tilt. The width runs along X and the height wraps one full turn. The highest point stays at the outer radius. Radial height sets how far the lowest point recedes. The flat base is ignored.</p>
<p>Set angular phase to place the middle of the image. Its top and bottom edges meet on the opposite side. Inspect the join if the app adjusts unequal edges. A repeating image with matching edges gives a cleaner seam.</p>
<h2 id="rotativo-desbaste">3D rotary roughing and remaining stock</h2>
<ol><li>Import one 3D model, align its length with X and verify the cylinder and axis. In <strong>3D rotary roughing</strong>, select a flat or ball end mill. Set radial stepdown, maximum step and stock to leave. Calculate and add the operation.</li>
<li>For a smaller cutter, add another roughing operation and select <strong>Use accumulated remaining stock</strong>. Only verified air cuts are skipped. Keep all earlier roughing operations selected in their original order. After editing an earlier cut, recalculate the dependent entries.</li>
<li>Open <strong>Continuous rotary finishing</strong>. Check maximum stock before finishing. If the estimate is too high, rough again or use <strong>Remove excess before finishing</strong> for preliminary passes with that same finishing tool. Verify its entry capacity. Finishing still runs all its passes.</li></ol>
<h2 id="rotativo-acabamento">Finish the handle or relief</h2>
<p>Use a ball or tapered ball end mill such as T3. Verify the tip diameter, taper per side, cutting length and holder clearance. Without roughing history, confirm <strong>Stock prepared for finishing</strong> only after verifying the real allowance. The single finishing layer assumes prepared stock, while the simulation starts from a full cylinder.</p>
<table><thead><tr><th>Strategy</th><th>Tool motion</th></tr></thead><tbody>
<tr><td>Longitudinal</td><td>Follow X, then advance in A for the next pass.</td></tr>
<tr><td>Circular</td><td>Follow the circumference or selected arc, then step along X.</td></tr>
<tr><td>Continuous spiral</td><td>Advance X while rotating A. Requires 360° bands and accumulated turns without angular rollover.</td></tr></tbody></table>
<p>Check maximum step, target cusp and tolerance. The cusp sets a nominal spacing at the ball tip. Slope and accessibility affect the finish. If a radial surface is missing, check the mesh and axis. Review omitted ends. Undercuts may retain stock.</p>
{{screenshot:rotary-cut}}
<h2 id="rotativo-regioes">Restrict the cutting area</h2>
<p>In <strong>Geometry → Rotary regions</strong>, choose a 360° band or an angular sector. Enter the X limits, start A and angular span or pick two points on the part. The shorter arc is selected first. Use <strong>Other arc</strong> to switch sides. Check the unwrapped map. Keep regions separate and wider than the cutter. The full tool width stays inside, so material may remain at the edges. For a sector, choose circular or longitudinal passes.</p>
<h2 id="rotativo-saida">Simulate and post</h2>
<p>Review <a href="#zeramento-a">G54 and A0</a>, clearance, end allowances and the path with the holder visible. Verify multi-turn travel and cable clearance. Check retracts, the seam, remaining stock and any pauses. Choose a <a href="#gcode">post that supports G93</a>. In inverse-time cutting blocks, F describes the reciprocal of move time in minutes. Treating it as mm/min changes the motion.</p>`
}
];
