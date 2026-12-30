import {fixtureChapter} from '../shared/fixtures.mjs';
export const toolChapters = [
fixtureChapter('en'),
{
 id:'maquinas',title:'Machines and machining time',group:'Tools and materials',
 summary:'Register machines, apply their limits to the project and estimate time including acceleration, corners and pauses.',
 html:`<p>Open <strong>Setup → Machine</strong>. New projects use <strong>CNC XYZ + A</strong>, with maximum and rapid speeds of 3,000 mm/min and acceleration of 150 mm/s². Existing projects keep their saved machine. Replace the example dimensions and limits with measurements from your setup.</p><p>For <a href="#quatro-eixos">four axes</a>, check the A drive, angular travel, speed in degrees/min, acceleration in degrees/s² and whether continuous rotation is possible. Set the chuck side, jaw opening and phase, tailstock, holder and safety margin. The example jaw opening follows stock size. It cannot verify your grip.</p>
<h2 id="maquinas-cadastro">Library and project machine</h2>
<ol><li>Choose a machine from the library or click <strong>+ New machine</strong>.</li><li>Enter its name and limits. Use <strong>Save to library</strong> to store the record in this browser or installation.</li><li>Click <strong>Apply to project</strong> to update the current job's estimate and simulation.</li></ol>
<p>Selecting or saving a record does not apply it automatically. The project keeps its own copy: editing or deleting library records does not modify existing projects. <strong>Project data</strong> restores the fields from that copy. Use <strong>Export library</strong> and <strong>Import library</strong> to transfer all records as JSON to another computer. The <code>.ofcam</code> file already contains the applied machine, even if the destination library has no matching record.</p>
<p>For <a href="#furacao-macho">rigid tapping</a>, the machine profile includes a LinuxCNC G33.1 setting that is off by default. Check the RPM range and measured reversal overrun before enabling it. The profile alone cannot verify spindle synchronization.</p>
<h2 id="maquinas-campos">Machine fields</h2>
<table><thead><tr><th>Field</th><th>Use</th></tr></thead><tbody>
<tr><td>Maximum speed · mm/min</td><td>Caps estimated speed. Movement still respects the feed requested by the operation.</td></tr>
<tr><td>Acceleration · mm/s²</td><td>Limits increases and decreases in speed. Short moves may finish before reaching nominal feed.</td></tr>
<tr><td>Rapid feed · mm/min</td><td>Reference G0 speed, subject to machine and axis limits.</td></tr>
<tr><td>Corner deviation · mm</td><td>A speed-model parameter for direction changes, initially 0.02 mm. A smaller value predicts more braking; zero predicts stops at corners. It does not change geometry or configure Mach3 G64/CV.</td></tr>
<tr><td>Estimated manual tool change · s</td><td>Time added when the sequence requires a cutter change. Zero does not estimate human waiting time. It creates no new pause in G-code.</td></tr>
<tr><td>X/Y/Z axis limits</td><td>Individual speeds and accelerations. Blank fields inherit global values. Calculation considers movement components along the G54 axes.</td></tr>
<tr><td>Holder diameter / Holder length · mm</td><td>Cylindrical envelope of the machine holder. Used for reach, wall and fixture checks. Blank means unknown geometry.</td></tr>
</tbody></table>
<h2 id="maquinas-modelo">Acceleration and playback</h2>
<p>The planner considers movement length, feed and direction and looks ahead to the braking needed in subsequent segments. Collinear segments maintain continuity. Reversals, corners, arcs and axis limits reduce available speed. Playback tool position follows acceleration, constant speed and deceleration instead of distributing time proportionally to distance.</p>
<p>Allow three seconds per operation for spindle startup (<code>G4 P3</code>, or G4 P3000 on DDCS and MASSO G3). On Mach3, selecting milliseconds for <a href="#furacao-ciclos">drilling dwell</a> also sets the startup delay to <code>G4 P3000</code>. Check the unit on the controller. In Estlcam the delay depends on the controller settings. Enter the manual change time separately. Mount the first tool before starting. The tree totals all calculated operations, while simulation times the selected sequence.</p><p>Changing XYZ timing limits updates estimates. Rotary travel limits can also affect indexing and inverse-time feeds. After changing workholding or holder dimensions, recalculate and check the new clearance and program.</p>
<h2 id="maquinas-limites">Interpreting the estimate</h2>
<p>This is an approximate kinematic model, not a Mach3 emulator. Model deviation does not correspond directly to CV Distance Tolerance. It does not calculate jerk, controller delays, overrides, deflection, speed loss under load or unspecified human time. Travel from the CNC's unknown starting position to the program start is also not estimated. Set fields to the machine's actual values and compare with timed jobs.</p>
<p>To compare roughing strategies, keep the same machine, tool, stock and limits. Compare cutting time and links for the same selection. Exact stops and short segments can increase time even when the path is shorter.</p>`
},
{
 id:'ferramentas',title:'Tools and cutting parameters',group:'Tools and materials',
 summary:'Register cutters, distinguish cutting length from free length, and understand feed, chip load, plunge, RPM and Vc.',
 html:`<p>The library stores reusable tools. Each operation receives a <strong>copy of the parameters</strong>: editing or deleting the record does not modify an already saved operation. This lets you open a project on another computer without depending on that browser's library.</p>
{{diagram:ferramentas}}
<h2 id="ferramentas-cadastrar">Registering and applying</h2>
<ol><li>Open <strong>Tools</strong> in the top toolbar and click <strong>+ New tool</strong>. <strong>Copy from operation</strong> populates a record from the current cutter.</li><li>Enter a name, T number, geometry, actual dimensions and cutting parameters. Use <strong>Save tool</strong>.</li><li>In the operation, open <strong>Passes → Choose from library</strong>, select the cutter and click <strong>Apply tool</strong>. The library record also offers <strong>Use in operation</strong>.</li><li>Check data in the <strong>Tool</strong> tab, recalculate and update the operation. <strong>← Back to operation</strong> returns from the library to editing.</li></ol>
<p>The selector retains the associated tool while it still matches the record. If a project's cutter does not exist in the local library, operation fields remain populated with project data. Choosing another tool replaces only those data.</p>
<p>In <strong>Drilling</strong>, choose the flat end mill for the operation. In <strong>2D Contour</strong>, select <strong>Vertical plunge per layer</strong> with that cutter. Calculations, recalculations, previews and exports need no further confirmation of that choice during the session. It applies only to that operation and cutter, even if another operation uses the same T number.</p>
<p>After reopening a file, copying an operation or receiving a new AI or plugin proposal, check the cutter under <strong>Passes → Choose from library</strong> and click <strong>Apply tool</strong>. Check the axial feed. Before releasing the program, the operator must verify center cutting, plunge capability and secure workholding.</p>
<p>The starter library includes single- and multi-profile <a href="#furacao-rosca">thread mills</a> T19 and T20, plus <a href="#furacao-macho">cutting and forming taps</a> T21 and T22. Check the installed tool’s geometry and pitch before applying a preset. An existing library may use different T numbers.</p>
<h2 id="ferramentas-campos">Tool fields</h2>
<table><thead><tr><th>Field</th><th>Unit and use</th></tr></thead><tbody>
<tr><td>Name / T number</td><td>A descriptive name and integer identifier from 1 to 999. The library requires unique T numbers.</td></tr>
<tr><td>Type / Geometry</td><td>Choose the cutter for the operation. For drilling, use the cycle’s tool or a compatible flat end mill. Use a flat end mill for bore milling and a thread mill or tap for the corresponding threading operation. Check the specialty cutters below for other profiles.</td></tr>
<tr><td>Diameter</td><td>For a tapered ball mill, enter the <strong>ball diameter</strong> in mm. R0.5 means Ø1 mm. For a tapered flat mill, enter the flat tip diameter. For a V-bit, enter the maximum cutting diameter and tip diameter separately.</td></tr>
<tr><td>Angle per side</td><td>Degrees between the cone side and cutter axis. An 8.36° included angle corresponds to 4.18° per side.</td></tr>
<tr><td>V-bit</td><td>Enter the full included angle, maximum cutting diameter and usable cutting length. Set tip diameter to zero for a sharp point. A flat tip leaves a groove at least as wide as that tip.</td></tr><tr><td>Drill</td><td>Enter the full point angle and flute length. The point extends below the full-diameter part of a blind hole. Check tip Z and the clearance below the stock.</td></tr>
<tr><td>Cutting length</td><td>Length of the cutting edges in mm. Limits stepdown in roughing strategies.</td></tr>
<tr><td>Free length below collet</td><td>Actual distance from the tip to the clamping point in mm. Limits total Z reach. When blank, calculation conservatively uses cutting length as the limit. It does not describe shank or holder shape.</td></tr>
<tr><td>Number of flutes</td><td>Number of cutting edges, from 1 to 12. Used in chip-load calculation.</td></tr>
<tr><td>Feed</td><td>Programmed cutting speed in <strong>mm/min</strong>.</td></tr>
<tr><td>Plunge</td><td>Entry feed in mm/min. Supplies plunges and ramp/helix entries according to the strategy; there are not three separate speed fields.</td></tr>
<tr><td>Spindle speed</td><td>Spindle RPM requested in G-code.</td></tr>
<tr><td>Feed per tooth / Vc</td><td>Synchronized references explained below.</td></tr>
<tr><td>Material / notes</td><td>Free text for manufacturer, reference and record information. Does not automatically select a preset.</td></tr>
<tr><td>Operation safe Z</td><td>Set retract height under <a href="#alturas">Heights</a>. For four axes, check the clearance above the full swept envelope.</td></tr>
</tbody></table>
<h2 id="ferramentas-especiais">Specialty cutters and custom profiles</h2>
<p>For a bull nose, check the corner radius and flat base. On a tapered flat mill check the tip and taper per side. Use an insert face mill for Face Milling only. Choose an edge rounding cutter for suitable lines in 2D Contour or Trace.</p>
<p>For a barrel mill, enter the maximum and tip diameters, corner radius R1, flank radius R2 and flute length. Check the shank, reach and prior roughing before using single-layer 3D Parallel or Z-Level 3D Contour.</p>
<p>For a custom form cutter, check the half-section from tip to shank. Define the straight and circular segments and enter any neck and bearing separately. 3D finishing accepts compatible convex profiles without undercuts, a neck or a bearing. Check lateral entry and exit for undercut profiles. <a href="#gravacao-linha-canais">Three-axis slots and joints</a>.</p>
<p>For a compatible custom form cutter, see <a href="#paralelo-3d-pre-desbaste">automatic pre-roughing with a separate flat end mill</a>.</p>
<h2 id="ferramentas-alcance">Analyze tool reach</h2>
<p>The reach map accepts flat, ball and tapered ball cutters. Check drills and V-bits in their own operations.</p>
<p>Open the arrow beside <strong>Simulate</strong> and choose <strong>Analyze reach</strong>, or use the model panel. Select a cutter, set the spatial resolution and click <strong>Analyze</strong>. The map uses the current setup orientation. Repeat with another tool to compare. <strong>Hide map</strong> restores the normal view.</p>
<p>Analysis searches for cutting-body contact positions without invading the model during approach from above, including lateral contact on inclined surfaces. It uses the tip sphere diameter, angle per side and tapered cutting length. An R0.5 tip fitting through the opening does not guarantee access to the bottom: the cone may hit the walls first.</p>
<table><thead><tr><th>Color</th><th>Interpretation</th></tr></thead><tbody><tr><td>Green</td><td>Contact and vertical approach found at the analyzed points with the components considered.</td></tr><tr><td>Red</td><td>Geometry prevents the considered contact in the three-axis orientation.</td></tr><tr><td>Amber</td><td>Inconclusive: data are missing, resolution is insufficient or the analysis budget was reached.</td></tr></tbody></table>
<p>The cutter record contains <strong>Shank diameter</strong> and stickout. <strong>Holder diameter / length</strong> belongs to <strong>Setup → Machine</strong> and applies to cutters used with that machine. These are cylindrical envelopes: the shank occupies the section between cutting length and free length, and the holder begins at the clamping face, one free length from the tip. The panel identifies included components and missing data; it does not invent dimensions for older records.</p>
<p>Large triangles are subdivided and receive multiple samples to examine smaller portions. Color summarizes analyzed points, not a continuous proof for every point between them. Resolution defines the visual analysis scale, not toolpath tolerance; smaller details may need finer resolution. Mixed or inconclusive results use amber. The map does not represent workholding, machine travel or tool deflection and does not replace machining-program verification. Analysis uses the holder of the machine applied to the project, including when selecting a library cutter. Changing holder geometry requires a new analysis and toolpath recalculation.</p>
<p><strong>Reach is not remaining stock.</strong> A green region may still be full because no toolpath traversed it. Rest machining uses predicted removal from previous movements; the reach map examines model and tool geometry without assuming material has already been removed. A new orientation or different STL requires another analysis.</p>
<h2 id="ferramentas-sincronizacao">Feed per tooth and cutting speed</h2>
{{diagram:parametros-corte}}
<p><code>F = fz × n × z</code>, where F is feed in mm/min, fz is mm/tooth, n is RPM and z is the number of flutes. <code>Vc = π × D × n ÷ 1000</code>, with D in mm and Vc in m/min.</p>
<table><thead><tr><th>When you change</th><th>What the app recalculates</th></tr></thead><tbody>
<tr><td>Feed</td><td>Feed per tooth; retains RPM and flute count.</td></tr>
<tr><td>Feed per tooth</td><td>Feed in mm/min.</td></tr>
<tr><td>RPM or flute count</td><td>Feed while retaining feed per tooth. RPM also updates Vc.</td></tr>
<tr><td>Vc</td><td>RPM and feed while retaining feed per tooth.</td></tr>
<tr><td>Diameter</td><td>Vc; retains RPM and feed.</td></tr>
</tbody></table>
<p><strong>Mathematical example:</strong> Ø4 mm, 2 flutes, 15,000 RPM and 1,800 mm/min give fz = 0.06 mm/tooth and Vc ≈ 188.50 m/min. These are reference calculations, not machining recommendations. Effective contact diameter may vary for tapered and ball tools; Vc uses the diameter entered in the record.</p>
<h2 id="ferramentas-iniciais">Initial library and reused T numbers in operations</h2>
<table><thead><tr><th>Initial record</th><th>Geometry</th><th>Cutting / free length</th><th>Feed / plunge / RPM</th></tr></thead><tbody>
<tr><td>T1</td><td>Ø4 mm flat end mill</td><td>15 / 40 mm</td><td>1,800 / 300 mm/min / 15,000 RPM</td></tr>
<tr><td>T2</td><td>Ø4 mm ball end mill</td><td>12 / 40 mm</td><td>1,800 / 300 mm/min / 15,000 RPM</td></tr>
<tr><td>T3</td><td>R0.5 tapered ball; 4.18° per side</td><td>20 / 40 mm</td><td>1,800 / 300 mm/min / 18,000 RPM</td></tr>
</tbody></table>
<p>T1–T3 have two flutes. A fresh library also contains HSS drills at T4–T7 (Ø5, 3, 6 and 8 mm, 118°) and V-bits at T8–T10 (60°, 30° and 90°, Ø3.175 mm with a 0.1 mm tip). Existing libraries can use other T numbers. Check the cutter mounted on the machine.</p>
<p>The starter library also includes the following examples. When adding new defaults, Oficina CAM preserves existing T numbers and assigns an available number if a reference is already in use. Identify the tool by geometry before using a preset or exporting.</p>
<ul><li>T11 dovetail, T12 T-slot and T13 keyhole. Check the neck, entry and lateral exit before any Z retract.</li>
<li>T14 bull nose, T15 tapered flat and T16 insert face mill. Check the corner radius, taper per side or insert head dimensions.</li>
<li>T17 edge rounding. Select compatible <a href="#contorno-externo-linhas">2D Contour lines</a> or Trace segments. T18 barrel. Check prior roughing and holder clearance.</li></ul>
<p>For <a href="#rotativo">continuous rotary finishing and cylindrical relief</a>, use a ball or tapered ball end mill. For T3 enter the ball diameter Ø1 mm and the angle per side, 4.18°. Check the wider cone, shank and holder against the workpiece.</p><p>A project may store different geometries under the same T. Assign a distinct number to each cutter before export. Mach4 and manual M0 programs reject ambiguous numbers.</p>
<h2 id="ferramentas-backup">Searching, deleting and transferring</h2>
<p><strong>Fusion 360</strong> · Use <strong>Import library .json</strong> with a Fusion JSON export (up to 10 MB). The .tools ZIP is unsupported. Each tool has its own units. Inch dimensions and feeds convert to mm and mm/min. Check the reassigned T number when a number was taken. Conflicting identities preserve the local record. Position 4.2 in the report means preset 2 of tool 4. Incomplete geometry, left-hand cutters, ambiguous profiles and missing cutting data are reported. Valid presets become custom materials. The 2,500 limit includes factory presets. Check the holder and segmented shaft separately.</p>
<p>Use <strong>Search tools</strong> by name or number. <strong>Delete</strong> asks for confirmation and removes only the record, preserving saved operations. <strong>Export library .json</strong> creates a backup. Import adds records and ignores identical copies; an existing T number with different data cancels the entire import without overwriting tools. The library supports up to 500 tools, and imported backups must be no larger than 1 MB.</p>
<p>Storage belongs to the browser, profile and address used. For another computer, take the <a href="#projetos">.ofcam project</a> and, if you want reusable records, tool and <a href="#presets">preset</a> JSON files.</p>`
},
{
 id:'presets',title:'Presets by tool, material and operation',group:'Tools and materials',
 summary:'Edit operation-specific recipes, understand diameter percentages and apply values only to the current setup.',
 html:`<p>A preset is a set of parameters associated with a <strong>registered cutter</strong>, a <strong>material</strong> and an <strong>operation</strong>. The same material can have different values for Face Milling, Layer Roughing, 3D Roughing, 2D Roughing, 2D Contour and 3D Parallel.</p>
<h2 id="presets-aplicar">Applying to an operation</h2>
<ol><li>In <strong>Passes</strong>, apply the desired tool in <strong>Choose from library</strong>.</li><li>In <strong>Presets for this operation</strong>, select the <strong>Material</strong>.</li><li>Click <strong>Apply to this operation</strong>. The program uses the profile corresponding to the current strategy.</li><li>Check the replaced fields, recalculate and update the operation in the tree.</li></ol>
<p>Selecting a material does not apply values by itself. Editing or saving a preset also does not automatically change existing operations. A preset does not change the cutter, geometry selections, stock, zero, stock to leave or safe Z.</p>
<p>For drilling, check feed, RPM and peck depth against the tool’s usable flute length. Drills and taps also have a low-carbon steel material entry. Only apply data verified for the tool and workpiece. The material displayed in simulation never sets cutting parameters.</p>
<p>V-bits use the chamfer preset for 2D Chamfer and conical screw seats. A flat end mill uses 2D Roughing rates for bore milling and cylindrical counterbores. These operations copy feed, plunge and spindle speed only. Set geometry and depths separately. Trace and V-Carve do not use this selector.</p>
<p>Check which fields a preset changes for <a href="#furacao">drilling and threading</a> and <a href="#contorno-externo-chanfro">chamfering</a>.</p>
<h2 id="presets-cadastro">Editing or creating a material</h2>
<ol><li>Open the arrow next to <strong>Tools</strong> and choose <strong>Presets</strong>, or open <strong>Preset library</strong> inside an operation.</li><li>Choose <strong>Registered tool</strong> and <strong>Material</strong>. To add another material, use <strong>New material</strong> and enter its name.</li><li>Under <strong>Operation</strong>, choose which recipe to edit. Switching this selector retains edits in the same material's other profiles.</li><li>Enter values and click <strong>Save preset</strong>. Use <strong>Discard changes</strong> to return to the saved data.</li><li>While programming, <strong>← Back to operation</strong> returns to the machining panel.</li></ol>
<p>When creating a material, the first completed profile becomes the basis for the others. You can then select another operation and adjust its recipe separately. <strong>Restore feeds and RPM</strong> restores the selected profile's initial feed, plunge and spindle values when a default reference exists; it retains stepover and stepdown percentages. Save to confirm.</p>
<h2 id="presets-campos">Fields and stepover conversion</h2>
<table><thead><tr><th>Field</th><th>Meaning and application</th></tr></thead><tbody>
<tr><td>Stepover · % of diameter</td><td>Converts to mm using the registered diameter. In 3D Roughing it populates contour stepover; in other strategies it populates the common stepover.</td></tr>
<tr><td>Maximum stepdown · % of diameter</td><td>Converts to mm and caps the result at cutting length and the entered free length. Applies only to strategies using stepdowns.</td></tr>
<tr><td>Feed · mm/min</td><td>Replaces the operation feed.</td></tr>
<tr><td>Plunge · mm/min</td><td>Replaces entry feed.</td></tr>
<tr><td>Spindle speed · rpm</td><td>Replaces requested spindle speed.</td></tr>
<tr><td>Feed per tooth / Vc</td><td>Fields synchronized with feed and RPM using the same rules as the <a href="#ferramentas-sincronizacao">tool</a>. Applying makes the operation's derived values match the recipe.</td></tr>
</tbody></table>
<p><strong>Geometry example:</strong> for a Ø4 cutter, 25% equals 1 mm laterally and 150% equals 6 mm stepdown. If the entered cutting length is 4 mm, applied stepdown is capped at 4 mm. This conversion does not mean those steps suit every machine, cutter and material.</p>
<table><thead><tr><th>Strategy</th><th>What happens to preset stepdown</th></tr></thead><tbody>
<tr><td>Layer Roughing / 3D Roughing / 2D Contour</td><td>Receives the mm value. In 2D Contour it only takes effect in multiple-pass mode.</td></tr>
<tr><td>Face Milling</td><td>Receives stepdown only when <strong>Multiple passes</strong> is checked. The preset neither enables that option nor changes the extra count.</td></tr>
<tr><td>3D Parallel / 2D Roughing</td><td>Does not receive layered stepdown; receives speeds and stepover.</td></tr>
</tbody></table>
<p>In 3D Roughing, applying a preset can reduce the wall step-up to fit the main stepdown. Review both values after applying.</p>
<h2 id="presets-padroes">Initial materials and review</h2>
<p>Initial records include <strong>MDF / Pine / Softwood</strong>, <strong>Plywood / Medium hardwood</strong>, <strong>Hardwood</strong>, <strong>Aluminum</strong> and <strong>Graphite</strong>. Initial percentages are 25% lateral and 150% axial; speeds depend on geometry, diameter, flute count and material. Initial T3 records use feed 1,800, plunge 333 mm/min and 18,000 RPM across all materials and operations. This differs from the tool library's 300 mm/min plunge.</p>
<p>Presets are editable starting points. The program does not know each job's actual spindle power, rigidity, coating, workholding or material. Combinations without an automatic reference may require manual entry. Changing linked cutter geometry may flag its presets for review; check and save them before applying. A “55 HRC” label alone does not identify a tool's coating.</p>
<h2 id="presets-backup">Backup and editor limits</h2>
<p><strong>Export presets .json</strong> saves the library; <strong>Import presets .json</strong> adds recipes and ignores identical copies. When conflicts occur, the panel asks whether to replace presets with the backup values. Tools and presets use separate files: import tools first, then presets.</p>
<p>The link uses the tool's internal identifier, not just its T number or name. Manually recreating an identical cutter in another browser does not restore that link. If an identical record already has a different identifier, tool import retains it and does not automatically relink imported presets. Preserve original backups and check the linked tool when a recipe is missing.</p>
<p>The editor accepts lateral percentages up to 80%, stepdown up to 1,000%, feed and plunge up to 3,000 mm/min, and RPM up to 24,000. These are editor limits, not approval to machine at those values. Preset import accepts files up to 20 MB. See <a href="#solucao-problemas">Troubleshooting</a> if Apply is unavailable.</p>`
},
{
 id:'simulacao',title:'Simulation and finish inspection',group:'Verification and output',
 summary:'Play selected operations, follow material removal, and use quality, lighting and appearance controls.',
 html:`<p>Simulation removes material along the calculated paths in tree order. Pause at an entry, examine a link, then compare the final surface with the model.</p>
{{screenshot:simulation}}
<h2 id="simulacao-iniciar">Preparing and playing</h2>
<ol><li>Calculate the operations you want to inspect. Check the boxes of operations to include in simulation.</li><li>Open <strong>Simulate</strong> in the top toolbar. Check the sequence and tool shown in the right panel.</li><li>Use <strong>Simulate selected</strong> or the play button on the floating panel.</li><li>Pause, rotate the view and zoom into important regions. Drag the progress bar to inspect a stage.</li><li>To inspect only the cumulative result, use <strong>View final result</strong>.</li></ol>
<p>When the tree has no sequence, the current calculated operation can be simulated. Selecting a different combination rebuilds simulation for that set. Unchecked operations do not remove material in this preview.</p>
<p><strong>XYZ</strong> · The selected sequence normally starts from full stock. If its first operation enables <strong>Use stock from previous operations</strong>, it starts with the stock predicted by those operations, assuming they have already run. That initial state is not reapplied midway through the sequence. A partial selection omitting a predecessor required by a later REST operation is rejected: include the predecessors or start the selection with REST itself. Check the <strong>Predicted stock from previous operations</strong> indication in the panel.</p>
<p>The isolated preview of a non-REST operation may assume excess above its upper line has already been removed according to the programmed range, preserving protected peaks where that calculation exists. Check the <strong>Initial top</strong> text: this assumption does not perform previous roughing.</p>
<h2 id="simulacao-controles">Floating panel</h2>
<table><thead><tr><th>Control</th><th>Function</th></tr></thead><tbody>
<tr><td>Play / Pause</td><td>Starts or pauses tool movement. Playing after the end starts again.</td></tr>
<tr><td>Restart</td><td>Returns to the beginning with stock before this simulation's removal.</td></tr>
<tr><td>Speed</td><td>1×, 10×, 50× or 200×; default 50×. Accelerates playback without changing G-code feeds or estimated machining time.</td></tr>
<tr><td>Progress</td><td>Seeks through program time and pauses playback. Moving backward reconstructs the corresponding material.</td></tr>
<tr><td>Time, position and volume</td><td>Show current/total time, XYZ and approximate removed volume.</td></tr>
<tr><td>“Simulation” handle</td><td>Drag to move the panel within the view. With the handle focused, use arrow keys; Shift increases movement. Home or the reposition button returns it to the bottom.</td></tr>
</tbody></table>
<p>The panel position is remembered in this browser. Moving the panel does not move the part or change progress.</p>
<h2 id="simulacao-acabamento">Inspection and appearance</h2>
{{diagram:simulacao}}
<table><thead><tr><th>Option</th><th>How to use it</th></tr></thead><tbody>
<tr><td>View</td><td><strong>Simulated stock</strong> displays the machined stock; <strong>STL model</strong> displays the geometric reference.</td></tr>
<tr><td>Stock material</td><td>Default, walnut, oak, pine, ipê, peroba, MDF, plywood, graphite, aluminum or steel. Grain and contact shadows are visual aids. They change neither feeds nor stock dimensions.</td></tr>
<tr><td>Removal quality</td><td>Fast, Detailed (initial) or Finish. More detail increases simulation cost. The panel reports XY spacing and resulting grid dimensions.</td></tr>
<tr><td>Inspect finish</td><td>Jumps to the final result at Finish quality, selects simulated material and grazing light, and hides the tool, toolpaths and Z-limit lines.</td></tr>
<tr><td>Lighting</td><td>Studio or Grazing light. Grazing light highlights height differences and pass marks.</td></tr>
<tr><td>Light direction / Contrast</td><td>Adjust display only. Defaults are 315° and 60%.</td></tr>
<tr><td>Show tool / Show toolpaths</td><td>Let you inspect cutter position and trajectory, or clear the view to evaluate the surface.</td></tr>
</tbody></table>
<p>Simulation starts with toolpaths hidden. When displayed, <strong>red</strong> identifies helix/ramp entries, <strong>green</strong> programmed cutting moves, and <strong>yellow</strong> transfers/outside sections. Green does not prove that chips are being removed at that moment: classification comes from the planned movement.</p>
<h2 id="simulacao-seguranca">Holder, clearance and automatic pause</h2>
<p>Turn on <strong>Show tool</strong>. Check the stickout and shank diameter on the cutter and the holder dimensions on the machine. Select <strong>Translucent holder</strong> to see behind it. A partial check indicates missing data.</p><p>A close approach warns within 1 mm of a limit. A possible collision or safety limit pauses playback. Read the component pair and position. Rotate the view and inspect the shank, holder, remaining stock and fixtures. Check the actual dimensions and recalculate before export. Resuming playback only acknowledges that event in simulation.</p><p>In multi-model XYZ jobs, use <strong>Region detail</strong> to inspect a part at finish quality. Volume covers the selected area and time covers the whole sequence. Cuts from neighboring parts can enter the area. Return to the full stock to check transfers.</p><p>In <a href="#indexado">3+1</a>, follow the cutting groups and rotary angle. Material removal carries over between positions. Check the entire setup at the displayed resolution, including retracts and rotation.</p>
<p>On long blanks the 3D preview distributes samples over the stock area. For small holes choose Finish and compare the diameter with the displayed spacing. In Fast mode a hole may look square or disappear. Collision checks and removed volume still use the reference grid.</p>
<h2 id="simulacao-o-que-confere">What the preview can establish</h2>
<p>With dovetail, T-slot, keyhole or side-cutting form tools, the opening seen from above can be narrower than the internal cut. Rotate the part and look into the slot from the side. The 3D view and estimated removal volume include the sampled undercuts. The cross-section shows nominal dimensions. Increase the simulation quality if the XY grid hides fine details.</p>
<p>Check depth, islands, holding tabs, approaches and remaining stock. Removal accumulates across the selected sequence. When computing rest machining, 3D Roughing uses all preceding calculated operations in the setup, including unchecked ones. Verify that the physical stock matches those assumptions.</p>
<p>For faint ridges, switch to the default material, inspect the finish and rotate the light. If a groove is narrower than the displayed XY grid, use finer quality first. Quality changes the simulation only. To change the cut, edit the operation and recalculate.</p><p>Check fixture and holder warnings during calculation and export. Simulation alone cannot certify clearance, cutting forces, vibration, physical finish or machine travel.</p>
<p>Timing uses the <a href="#maquinas">machine applied to the project</a>: speed and acceleration limits, corner braking, rapids, programmed pauses and manual tool-change duration when provided. Position follows that variable speed. The preview follows exported moves but does not reproduce the CV rounding configured in Mach3; 50× multiplies playback speed without changing estimated time.</p>
<p>Closing simulation restores the original STL and stock, recovers the previous view, and leaves <strong>Show toolpath</strong> checked for selected operations. Simulated removal is not a permanent change to the STL or project.</p>
<p>Inspect a barrel cut from the side in simulation. The widest section can remove material below an intact lip. On ramps the upper and lower limits of the cut can occur at different positions. The shank and holder do not remove material. Increase the simulation resolution to inspect fine detail.</p>
<p>The simulation follows the planned tool motion. It does not run custom .ofpost templates, controller macros or physical tool changes. Check the generated NC preview separately.</p>
<h2 id="simulacao-furos">Pilot holes, threads and helix timing</h2>
<p>To check a pilot hole, simulate drilling and threading in machining order. Without prior stock, the first operation can start with the pilot hole or external clearance you confirmed. Later operations use the remaining stock. The tap animation shows the synchronized stroke and return without modeling the thread flanks. The simulated thread mill profile is approximate and cannot verify thread fit.</p>
<p>For programmed XYZ helices, the estimate accounts for the selected post. Mach3, Mach4, LinuxCNC, GRBL 1.1, FluidNC, Estlcam and MASSO G3 can use G2/G3 with changing Z. DDCS posts use G1 segments. Segmentation can change the estimate. Actual motion also depends on the controller.</p>
<h2 id="simulacao-spacemouse">Mouse and SpaceMouse</h2>
<p>The left button rotates, the right button pans, and the wheel zooms. The 3D, Top, Side and Fit buttons and orientation cube help compare views. In <strong>Application settings → SpaceMouse</strong>, check the status and use <strong>Connect</strong> or <strong>Disconnect</strong>. With 3DxWare running, the app tries to connect automatically by default and respects your preference. If the browser requires input, use Connect. Axes and speed follow the driver. Integration has been implemented and software-tested, but not validated with a physical device. Rotating the camera using a mouse or SpaceMouse does not change <a href="#modelo">setup orientation</a>.</p>`
},
{
 id:'gcode',title:'Export and post-processors',group:'Verification and output',
 summary:'Choose one of the ten built-in post-processors or a profile from the custom library. Check the machining mode, comment language and tool changes.',
 html:`<p><strong>Post process</strong> uses the selected G-code output unit. <strong>Mach3</strong> is the default for new projects and older files without a saved profile. For rotary moves, choose a <a href="#quatro-eixos">four-axis mode</a> before importing the part.</p>
 <p>Learn how to <a href="#pos-processadores">create and test a custom post</a>. Compare the built-in posts in the tables of <a href="#pos-codigos">G-codes generated</a> and <a href="#pos-operacoes">supported operations</a>.</p>
<h2 id="gcode-sequencia">Choosing what to export</h2>
<ol><li>Check the desired operations in the tree and adjust their order using the arrows.</li><li>Recalculate pending operations. After editing parameters, use <strong>Update operation</strong> to store the intended version.</li><li>Simulate exactly the same set and check zero, heights and tool.</li><li>Open <strong>Post process</strong>. Use <strong>View code for selected operations</strong> and <strong>Export selected</strong>. Without a sequence, these appear as <strong>View generated code</strong> and <strong>Export current operation</strong>.</li></ol>
<p>With operations in the tree, export uses checked operations in displayed order. With no added operations, it can use the current calculated operation. The program requires compatible model, stock, orientation and work zero within each setup. A sequence can contain up to 20 operations.</p>
<h2 id="gcode-por-ferramenta">One file per tool</h2>
<p>Select operations from one XYZ setup in machining order. When the post uses one tool per file, Oficina CAM automatically groups consecutive operations with the same T number and tool geometry. A single group exports as one regular NC file.</p>
<p>For Mach3 and Mach4, M6 remains the default. To export separate files, turn off manual changes with M0 if enabled and select <strong>One file per tool</strong>. Native posts that require one tool per file and custom profiles configured for one tool split the sequence automatically. Other custom profiles retain their own tool-change settings.</p>
<p><strong>T1 → T2 → T1</strong> produces three programs even though it uses only two cutters. In this example, 3D Roughing uses T1, 3D Parallel uses T2 and 2D Contour returns to T1. This keeps the contour cut last.</p>
<ol><li>Preview each file. Check the tool, work offset, first approach and final retract.</li><li>Click <strong>Export selected</strong>. On the web and in the portable edition, extract the programs from the ZIP. In the desktop app, choose a destination folder.</li><li>Run the files in numerical order. Wait for the program to end and the spindle to stop before changing tools. Check the new tip Z against the same work offset and preserve X and Y.</li></ol>
<p>On supported posts, <code>M0</code> or <code>M6</code> can keep tool changes in one program. Review the requirements under <a href="#gcode-trocas-opcoes">Choosing a tool-change method</a>.</p>
<h3 id="gcode-ddcs-lote">Try it with DDCS 4.1</h3>
<p>Leave manual tool changes with M0 unchecked for DDCS 4.1. Look for three files before clicking <strong>Export selected</strong>. To keep a single program, choose M0 or controller tool changes only if both the post and the machine support the method. File splitting does not apply to rotary motion or combined setup exports.</p>
<h2 id="gcode-montagens">Exporting multiple setups</h2>
<p>In <strong>Combined export</strong>, select at least two setups using the same post-processor. Preview the checked operations in tree order. A combined file can contain up to 20 operations and 2 million points. Set each work offset on the controller before starting. At every M0, check the setup, tool, Z zero and clear travel before resuming. Export separate files if repositioning is unsafe. Estlcam requires one file per setup.</p>
<h2 id="gcode-pos-processador">Choosing a post-processor</h2>
<p>Open <strong>Post process</strong> and choose the <strong>Controller</strong> before preview or export. The project saves the choice for each setup. Switching posts keeps the calculated toolpaths but can affect motion output, compatibility and the estimated time for helices. Review the new program before use.</p>
<table><thead><tr><th>Profile</th><th>File</th><th>XYZ</th><th>3+1</th><th>Simultaneous</th><th>Tool change</th></tr></thead><tbody>
<tr><td>Mach3</td><td><code>.tap</code></td><td>Yes</td><td>Yes</td><td>Yes</td><td>M6 / M0 / <a href="#gcode-por-ferramenta">One tool (XYZ)</a></td></tr>
<tr><td>Mach4</td><td><code>.tap</code></td><td>Yes</td><td>Yes</td><td>Yes</td><td>M6 + M0 / <a href="#gcode-por-ferramenta">One tool (XYZ)</a></td></tr>
<tr><td>FluidNC</td><td><code>.nc</code></td><td>Yes</td><td>Yes</td><td>Yes</td><td>One tool / M0 / M6</td></tr>
<tr><td>DDCS 3.1</td><td><code>.nc</code></td><td>Yes</td><td>Yes</td><td>Yes</td><td>One tool or M0</td></tr>
<tr><td>DDCS 4.1</td><td><code>.nc</code></td><td>Yes</td><td>Yes</td><td>No</td><td>One tool or M0</td></tr>
<tr><td>DDCS Expert</td><td><code>.nc</code></td><td>Yes</td><td>Yes</td><td>No</td><td>One tool or M0</td></tr>
<tr><td>Estlcam</td><td><code>.nc</code></td><td>Yes</td><td>No</td><td>No</td><td>One tool / M6 + M00</td></tr>
<tr><td>MASSO G3</td><td><code>.nc</code></td><td>Yes</td><td>Yes</td><td>Yes</td><td>One tool / Tn M6 (XYZ, T1–T100)</td></tr>
<tr><td>GRBL 1.1</td><td><code>.nc</code></td><td>Yes</td><td>No</td><td>No</td><td>One tool</td></tr>
<tr><td>LinuxCNC</td><td><code>.ngc</code></td><td>Yes</td><td>Yes</td><td>Yes</td><td>One tool / M0 / M6 (XYZ)</td></tr>
</tbody></table>
<p>These are the capabilities of the app profiles. Check the actual controller and firmware. Simultaneous rotary motion requires G93. DDCS 3.1 requires firmware 2019-05-27-111 or later for G93. DDCS uses G1 segments by default. On FluidNC check that the rotary axis uses degrees without automatic rollover.</p><p>For manual touch-off, verify the first tip against the selected work offset with length compensation off. For controller-managed Tn M6 on LinuxCNC, FluidNC or MASSO G3, verify the corresponding tool length settings. DDCS 3.1, Estlcam and MASSO G3 omit G49. On four axes, keep the <a href="#zeramento-a">same work zero on the rotary axis</a> throughout the job.</p>
<p><a href="#indexado-ddcs">Check the DDCS 4.1 or Expert setup for 3+1 indexing.</a></p>
<h2 id="gcode-idioma">Comment language</h2>
<p>By default, all ten posts use the interface language for generated comments. In a non-English interface select <strong>Comments in English</strong> for the preview and file. The choice is temporary. In Russian, Turkish and Polish, English is automatic and locked. The English interface needs no switch.</p><p>Comments use ASCII. Accents may disappear and long warnings may wrap. Compare the coordinates, feeds and motion commands in both previews. Only the generated text changes.</p>
<h2 id="gcode-trocas-opcoes">Choosing a tool-change method</h2>
<p>With <strong>Manual tool change with M0 (experimental)</strong>, Mach3, LinuxCNC, FluidNC and DDCS retract, stop the spindle with M5 and pause without calling M6. Use only tools preset to the same gauge length. Verify the spindle has stopped and that resuming preserves XYZ, A/B and the active work offset until the programmed restart. Recheck the option after changing profiles or reopening a project.</p><p>With tool changes disabled, LinuxCNC, FluidNC and DDCS require one tool and T number per file. GRBL always requires this. On <a href="#gcode-estlcam">Estlcam</a> this applies while M6 is disabled. Touch off each new tip using the same reference between files.</p><p>On LinuxCNC and FluidNC, <strong>Tn M6</strong> is off by default. Choose it instead of M0 only for XYZ operations already in the tree, in a single setup without a rotary axis. Assign each tool a unique T number and check the tool-change travel.</p><p>Both profiles omit coolant commands by default. With configured outputs, select M7 for mist or M8 for flood. M9 turns coolant off before stopping.</p><p>Mach4 requires a tested M6 macro and a unique T1–T255 for each tool geometry. After M6 the program restores G90 G54 G49 (G54 is the default work offset) and pauses at M0 for confirmation. Verify the new tip reference and return position before resuming.</p>
<h2 id="gcode-interpretacao">What appears in the file</h2>
<table><thead><tr><th>Element</th><th>Post-processor behavior</th></tr></thead><tbody>
<tr><td>Opening comments</td><td>Identify operation, cutter, setup, zero, limits and toolpath assumptions.</td></tr>
<tr><td>G20 / G90 / G94</td><td>Inches and absolute coordinates. Check the linear feed unit (in/min). On DDCS 3.1, F stays in mm/min.</td></tr><tr><td>G21 / G90 / G94</td><td>Metric units and absolute coordinates. In G94, linear feeds use mm/min and pure rotary indexing uses degrees/min.</td></tr><tr><td>G93</td><td>Inverse time for simultaneous rotary cuts. Each block has its own F. F60 means one second for that block.</td></tr>
<tr><td>G54–G59.3</td><td>For XYZ, LinuxCNC and FluidNC also support G59.1, G59.2 and G59.3 in addition to G54 through G59. Set each work zero on the controller before starting. Check FluidNC firmware compatibility. The reference version was 4.1.1. Rotary jobs use G54. Uses the reference selected in the app. Code does not establish this zero using G92 or G10.</td></tr>
<tr><td>G49</td><td>Cancels tool length compensation. Check how the tip was referenced.</td></tr>
<tr><td>Path control</td><td>Mach3 G64 allows blending. G61 stops at block boundaries. Hybrid roughing switches modes for specific moves. Check the exported blocks and the controller’s CV settings. GRBL uses its firmware planner.</td></tr>
<tr><td>G0</td><td>Rapid approaches and retracts. The estimate uses Rapid feed and limits of the machine applied to the project; initially 3,000 mm/min.</td></tr>
<tr><td>G1 and F</td><td>Estlcam requires G1 on every linear feed move. Other profiles can omit G1 and F when the current values still apply.</td></tr>
<tr><td>G2/G3</td><td>Incremental I/J/K centers where supported. DDCS 4.1 and Expert can optionally use radius R for compatible XY arcs. Inspect the active plane.</td></tr>
<tr><td>S… M3 / M5</td><td>Spindle start and stop. Check the dwell units. DDCS and MASSO G3 use milliseconds.</td></tr>
<tr><td>Tn M6 / M30 / M2</td><td>LinuxCNC ends with M2. The Estlcam file ends after the final retract and M5. Other profiles use M30.</td></tr>
</tbody></table>
<p>In <a href="#contorno-externo">2D Contour</a>, a circle selected from a STEP model with tabs turned off can produce <code>G2/G3</code> arcs on the constant-Z pass if the tolerance and post allow it. Ramps and moves across tabs use linear segments. Omitting a repeated <code>G1</code> while it remains active does not change the toolpath.</p>
<h2 id="gcode-troca">Mach3 with Tn M6</h2>
<p>The first tool must be mounted and zeroed before starting, with the current tool checked in Mach3. The initial <strong>Tn</strong> only selects the tool; it does not execute M6 or, by itself, update the record of the mounted tool. Between operations, changing the T number or cutter geometry generates <strong>Tn M6</strong>. Changing only feed or RPM does not require a tool change.</p>
<p>Before a change, the program retracts to shared safe Z and stops the spindle with <strong>M5</strong>. Set Mach3 to <strong>Config → General Config → Tool Change → Stop Spindle, Wait for Cycle Start</strong>. Do not use <strong>Ignore Tool Change</strong>, which would skip the change. In manual mode, M6 calls <strong>M6Start</strong> and waits for Cycle Start before M6End and continuation. See the <a href="https://www.machsupport.com/wp-content/uploads/2013/02/Mach3Mill_1.84.pdf" target="_blank" rel="noopener">official Mach3 manual, sections 10.8.3 and 10.10.3</a>.</p>
<p>During the change, install the indicated cutter, re-zero its tip Z in the same work coordinate system while preserving X and Y, and check clearance before Cycle Start. The program retains <strong>G49</strong>: it does not apply automatic tool-length compensation. The app does not install macros, configure Mach3 or add G53 tool-change positions.</p>
<p>Cutters with different geometry sharing the same T also generate <strong>Tn M6</strong>, without renumbering tools. Check that installed macros do not skip the change when SelectedTool equals CurrentTool. Check <strong>M6Start/M6End</strong> and the controller plugin: permission to jog for Z zeroing and subsequent resuming depends on them. Output has been verified in software tests; physical jogging and resuming have not been validated on a CNC.</p>
<p>The Mach3 file accepts <strong>T1 through T255</strong>. Higher-numbered records may remain in the library, but the operation needs a compatible number before export.</p>
<h2 id="gcode-ddcs-r">DDCS 4.1 and Expert · XY arcs with R</h2>
<p>In <strong>Post process</strong>, select <strong>XY arcs with R (experimental)</strong> for preview and export. This temporary option starts off and preserves the calculated toolpath. It applies to three-axis work and XYZ cuts between index moves. DDCS 3.1 always receives arcs as G1 segments.</p>
<p>Only XY arcs at constant Z spanning less than 180° are eligible for G2/G3 with a positive radius R. The post checks equivalence after rounding. If it cannot confirm equivalence or the arc falls outside those limits, it uses G1 segments. These profiles emit no I/J/K centres. Check the arcs in the controller preview.</p>
<h2 id="gcode-estlcam">Estlcam · three-axis XYZ</h2>
<p>Select <strong>Estlcam</strong> and export one XYZ setup per <code>.nc</code> file. The default is one tool per file. For metric output, set Estlcam to <strong>mm</strong> and <strong>mm/min</strong>. For inch output, use in and in/min. With the tool installed, manually set the tool tip’s XYZ zero to match the preview. Configure the spindle start delay in the controller and verify that the spindle reaches speed before the first cut. The file contains no G4 dwell or G54–G59 work offset selection.</p>
<p>Each move uses an explicit G0, G1, G2 or G3 with absolute coordinates. XY arcs use incremental I/J offsets. For bore milling, thread milling and screw seats, partial XY arcs can include Z motion. The post splits full turns and uses G1 for vertical planes or if the helix would exceed tolerance. Export each setup separately. Rotary moves and ordinary exact-stop paths are unsupported. Check the first approach and final retract in the Estlcam preview. <a href="https://www.estlcam.de/steuerung_cnc_programme_en.php" target="_blank" rel="noopener noreferrer">Estlcam CNC program requirements ↗</a></p>
<p>For a <strong>dovetail cutter</strong>, use a straight line in <strong>Trace</strong> or <strong>2D Contour</strong> with a verified lateral exit. In a blind slot the tool returns along the slot at cutting depth. Estlcam pauses with <code>M00</code> in air before each Z retract. Confirm the entire cutter head is clear of the stock and fixtures, then resume manually. Never lift Z while the head is trapped. Do not jog during this pause. The same safeguard applies to T-slot cutters, side-entry Keyhole cutters and custom profiles with verified lateral exits. Keyhole hanger slots remain blocked.</p>
<p><strong>Estlcam tool change (experimental).</strong> Give each tool a distinct T number. Choose <code>M6 Tn</code> for Estlcam 12 or <code>M6 (Tn)</code> for the legacy format, where T is only a comment. Enable M6 to export a male joint with full or limited roughing in the same file. Start clear of the stock. Even for the first tool, the post sends M5 before the change and M00 afterwards. Check the probe, tip zero and return path before resuming. The post does not apply G43.</p>
<p><strong>Estlcam auxiliary outputs.</strong> Check the wiring before enabling output 1 (M8/M9), output 2 (M10/M11) or both. Both outputs are unmanaged by default. For manual speed adjustment, enable the optional M00 pause before the first spindle start and whenever the RPM changes. This pause is independent of the slot exit check.</p>
<p>The profile excludes indexing, continuous rotary motion and rigid tapping.</p>
<h2 id="gcode-masso">MASSO G3 · XYZ / A / B</h2>
<p>Start with one tool per .nc file. Check the work offset, tool length and clearance before starting. The post supports M7/M8 coolant and switches it off with M9.</p>
<p>To change tools in an XYZ sequence, enable controller tool changes. Assign each tool a unique number from T1 to T100. M5 stops the spindle before Tn M6. Set manual or automatic tool changes in F1 → Tool Changer. Verify Auto Tool Zero or the offsets in F4. Start clear of the work before the first change. Between G54–G59 setups, check the next work offset and transfer during the M0 pause.</p>
<p>Enable XYZ drilling cycles to use G81 for simple drilling and G82 for bottom dwell in milliseconds. G98 returns to safe Z and G80 cancels the cycle after each hole. Peck drilling keeps explicit moves to preserve depths and re-entry.</p>
<p>For either mounting, use one tool and G54. For 3+1 indexing check safe Z and the direction of rotation in degrees. Cylindrical Trace and continuous finishing use G93 with F on every cutting block. Check cumulative angular travel. Run a dry test. Simulation excludes physical changes and machine blending. The post blocks rigid tapping and paths requiring exact stops.</p>
<p>Controller tool changes and G81/G82 cycles are available in XYZ. Switching to rotary clears both options. Check them again when returning to XYZ or changing posts. Enabling controller tool changes disables the manual tool change pause.</p>
<h2 id="gcode-grbl">GRBL 1.1: one file per cutter</h2>
<p>For XYZ operations in a single setup, use <a href="#gcode-por-ferramenta">automatic splitting by tool</a>. Finish each program before changing tools. Zero the new tip Z in the same work offset before starting the next file.</p>
<p>The post uses G17/G18/G19, incremental arc centers with G91.1, G49 and moves already validated by CAM. It emits no M6 tool changes and does not replace G64 with G61. Acceleration and continuity settings belong to the firmware. Comments use ASCII characters and lines are limited for GRBL 1.1. See the <a href="https://github.com/gnea/grbl/blob/master/README.md" target="_blank" rel="noopener">supported commands in the official GRBL project</a>.</p>
<h2 id="gcode-linuxcnc">LinuxCNC: tip reference and continuity</h2>
<p>On LinuxCNC, M0 keeps the controller in Auto mode. For Tn M6, check tool numbers and lengths in the tool table. G43 Hn applies the length offset for tool n after the change. <a href="https://linuxcnc.org/docs/html/gcode/m-code.html" target="_blank" rel="noopener">LinuxCNC pause and tool-change commands</a>.</p>
<p>For 3+1 indexing or simultaneous rotary motion (Trace and surface machining), use a freely rotating angular axis with no locking indexer, <code>WRAPPED_ROTARY = 0</code> and enough travel for all accumulated angles. G61.1 enforces exact stops during indexing and G93 interpolation. Each G93 feed block carries its own F.</p><p>In continuous XYZ mode, the post emits <strong>G64 P… Q0</strong>. P is bounded by the smaller of 0.01 mm and the positive operation tolerance. The limit defaults to 0.01 mm when no valid tolerance is available. P rounds down to six decimal places. Below 0.000001 mm the post uses G61. Q0 disables short-segment simplification. Simulation does not reproduce controller blending. <a href="https://linuxcnc.org/docs/html/gcode/g-code.html#gcode:g64" target="_blank" rel="noopener">path control in the LinuxCNC documentation</a>.</p><p><strong>FluidNC</strong> · Use Tn M6 only with a configured macro or automatic tool changer that preserves or sets the tool length offset and returns to a safe position. G49 would cancel the offset. The controller may continue without a pause if no changer is configured or the tool is already active. The post synchronizes protected stops with G4 P0. Do not rely on G64. Drilling uses explicit G0/G1 moves instead of G81/G83.</p>
<p>The GRBL and LinuxCNC posts have been checked in software tests; that validation does not replace a machine test with your controller, setup and configuration. The application exports files and does not configure or send motion to CNC hardware.</p>
<h2 id="gcode-ligacoes">Retracts, arcs and continuity</h2>
<p>CAM simplifies movements that can be represented with fewer points and uses local links/retracts when it proves clear space in the operation's remaining material. In Face Milling with external margins, that extended area also participates in link verification. If passage cannot be proven, a larger retract remains.</p>
<p>The sequence adopts a shared safe Z sufficient for its operations. Start, end and transitions between operations retain that plane. Contour order may be optimized by proximity, but this does not eliminate every retract or assume material was removed by another operation.</p>
<h2 id="gcode-tempo">Estimates and comparison with the CNC</h2>
<p>Each operation card shows hours, minutes and seconds. The lower-right corner sums project operations, including unchecked ones, and reports pending items when not all calculations are available. Simulation uses the selected set.</p>
<p><strong>Unit example:</strong> 1,800 mm/min equals 30 mm/s. Enter 1800 mm/min even in an inch project. If actual execution takes longer than estimated, acceleration, deceleration, CV configuration, pauses and short segments may contribute. CAM tolerance is not a Mach3 G64 setting.</p>
<p>Before running the program, compare the first approach, minimum Z, the selected work offset, tool numbers, spindle settings and final retract with the actual setup and machine travel. Resolve fixture warnings and save the editable .ofcam separately.</p>`
},
{
 id:'solucao-problemas',title:'Troubleshooting',group:'Reference and help',
 summary:'Find common causes of calculation, selection, tool, saving, display and export problems.',
 html:`<p>Read the message displayed beside calculation or the field. First check <strong>operation, tool, area and heights</strong>. Correcting a real dimension is different from artificially increasing a value just to make calculation succeed.</p>
<h2 id="solucao-problemas-calculo">Calculation and geometry</h2>
<table><thead><tr><th>Symptom or message</th><th>What to check</th></tr></thead><tbody>
<tr><td>No operations to calculate</td><td><strong>Simulate</strong> → <strong>Calculate</strong> works on saved operations. For a draft use <strong>Calculate toolpath</strong> in its panel, then add the operation to the tree.</td></tr>
<tr><td>Pending operations after opening a project</td><td>This is current behavior: .ofcam stores programming and STL, not toolpaths. Use <strong>Recalculate operations</strong>.</td></tr>
<tr><td>Calculation continues after 120 seconds</td><td>The current version reports that calculation is still running and allows waiting or canceling. Do not interpret the progress notice as the old mandatory 120-second termination.</td></tr>
<tr><td>“Grid too large” or complex calculation</td><td>Check the support grid, selected area and STL size. Larger spacing reduces cost but may lose narrow details. Test a smaller region first; do not increase tolerance without evaluating the result.</td></tr>
<tr><td>“No toolpath within the limits”</td><td>Check Z-line references and offsets, stock to leave, tool and region. A valid XY selection can lie outside the vertical range.</td></tr>
<tr><td>“The cutter does not fit in the area”</td><td>Containment accounts for cutter radius. Check region width, islands, actual diameter and height. A smaller cutter may be necessary.</td></tr>
<tr><td>“Select a face, cavity or silhouette” in 2D Roughing</td><td>This strategy requires a bounded area. Choose it in Geometry; Entire stock does not supply the required outline.</td></tr>
<tr><td>2D Roughing requires recalculating the previous operation</td><td>The Previous operation reference needs a calculated toolpath from the immediate predecessor, even if unchecked. Recalculate it or the sequence. Without a predecessor, the app reports using a face, opening or STL top.</td></tr>
<tr><td>Automatic height requires horizontal faces</td><td>For 2D Roughing's surface reference, faces at different heights or inclined faces do not define one plane. Choose compatible horizontal faces, Lower line, or Previous operation with a calculated predecessor.</td></tr>
<tr><td>Cavity not recognized or open outline</td><td>Use the top view, click inside the opening and check the selection plane. Review the STL mesh for gaps or broken chains; the app does not automatically close every defect.</td></tr>
<tr><td>Selected faces project an unexpected area</td><td>On a mesh, check projection and chain angle. For STEP, check the selected loop, floor and islands. Inspect from above, then rotate to check tool access.</td></tr>
<tr><td>“The extra passes… exceed the lower limit”</td><td>In Face Milling, multiply extra count by stepdown. Reduce either value or correct the range only if it matches the intended machining.</td></tr>
<tr><td>Face Milling removes no material</td><td>With Multiple passes unchecked, it skims the nominal top. Enable the option and program extra passes to remove thickness.</td></tr>
<tr><td>External Face Milling margins unavailable</td><td>They apply to Entire stock. Silhouette, faces and cavities retain their selected boundaries.</td></tr>
<tr><td>Bottom limit below the stock bottom</td><td>In 3-axis 2D Contour, choose <a href="#contorno-externo-placa">Spoilboard</a> under Heights. Enter the penetration as a positive value without a minus sign.</td></tr>
<tr><td>Tabs lack support or lie below the part</td><td>Check the channel width and tab support on both sides. With Spoilboard selected, measure the tab height from the stock bottom.</td></tr>
<tr><td>Point-limit error</td><td>Isolate the region and check path tolerance and spacing. For a complex image, preview any proposed resolution reduction. Compare counters, islands and narrow strokes before confirming.</td></tr>
</tbody></table>
<h2 id="solucao-problemas-ferramentas">Tools and presets</h2>
<table><thead><tr><th>Message or situation</th><th>Action</th></tr></thead><tbody>
<tr><td>Insufficient cutting length for the layer</td><td>Reduce stepdown or use a tool with suitable cutting edges. Do not enter smooth shank length as cutting length.</td></tr>
<tr><td>Insufficient free length</td><td>Check total depth and the actual tip-to-clamping distance. A shallow layer does not solve insufficient overall reach.</td></tr>
<tr><td>Free length not entered</td><td>Calculation conservatively uses cutting length as its limit. Measure and enter actual free length if appropriate to the setup.</td></tr>
<tr><td>Applying a tool displays an error</td><td>Read the message beside the selector. Face Milling and roughing contours require a flat end mill. A rejected attempt retains the previous cutter.</td></tr>
<tr><td>“T… is already registered” in the library</td><td>Edit the existing record or choose another T number. This differs from saved operations reusing a number with independent data.</td></tr>
<tr><td>Preset unavailable or requires review</td><td>Apply the matching registered cutter, check whether its geometry changed, enter missing speeds and save the preset. Cutter type must be compatible with the operation.</td></tr>
<tr><td>Feed-per-tooth or Vc values are blank</td><td>Check diameter, RPM, feed and integer flute count. A blank/invalid base field clears the dependent result.</td></tr>
<tr><td>Tool is listed but unavailable for this operation</td><td>Check the setup mode, tool geometry and drilling cycle. A tap and a thread mill require different operations. A boring bar is a library record only. Use a compatible flat end mill for bore milling.</td></tr>
<tr><td>An exported file differs from the latest library profile</td><td>Check the <a href="#pos-processadores">custom post</a> revision saved in the project. To change revisions, explicitly select the intended profile, compare the generated code and save a separate project copy.</td></tr>
</tbody></table>
<h2 id="solucao-problemas-arquivos">Files and libraries</h2>
<table><thead><tr><th>Situation</th><th>Action</th></tr></thead><tbody>
<tr><td>The library “disappeared”</td><td>Check browser, profile, address and private mode. JSON exports are transferable backups; .ofcam preserves tools used in operations, not the complete library.</td></tr>
<tr><td>Update model asks for a file</td><td>If the original file is unavailable or its permission expired, select it again in the same format. The embedded geometry still opens with the project.</td></tr>
<tr><td>JSON import canceled due to conflict</td><td>Check whether it is a tool or preset library. Tools sharing a T number with different data are not overwritten. Conflicting presets offer replacement confirmation.</td></tr>
<tr><td>No save confirmation</td><td>Check status below the tree and in Save project. A permission error does not mean the disk file was updated. Explicitly save a copy before closing.</td></tr>
<tr><td>Invalid/incomplete STL or unexpected dimensions</td><td>Check the triangles and import again with the correct source unit. Verify a known dimension before calculating.</td></tr>
</tbody></table>
<h2 id="solucao-problemas-vista">View, simulation and machine</h2>
<p>If toolpaths disappear, check operation checkboxes and <strong>Show toolpath</strong>; simulation's own option starts unchecked. If detail looks coarse, check quality and reported spacing; increasing visual detail does not correct an inaccurate toolpath. Use <strong>Fit</strong>, Top or 3D to recover the view.</p>
<p>If SpaceMouse will not connect, check that 3DxWare and its service are available and the browser allows the connection. Try Connect again and click the 3D view to focus it. Dialogs and selection modes suspend navigation; speed and axes belong to the driver.</p>
<p>If the CNC is slower than estimated, check the feed unit (mm/min or in/min), code values and limits under <strong>Setup → Machine</strong>. The model includes acceleration but does not exactly reproduce your controller's CV, LookAhead, jerk or delays. There is no universal acceleration percentage derivable from maximum feed.</p>
<h2 id="solucao-problemas-relatar">Reporting a reproducible problem</h2><p>The help and project submission forms open in English in every interface language. Check attachments for private information before sending.</p>
<p>Provide app version, browser, operation, cutter, stepover, stepdown, tolerance, support grid, area and Z limits, together with the full message and steps. An example .ofcam project groups these parameters and the STL. Share only files that may be disclosed; publishing a private part is not necessary to describe an error.</p>`
},
{
 id:"instalacao",title:"Online, offline and source-code use",group:"Reference and help",
 summary:"Use the web app, install the desktop edition or build a portable HTML file with offline manuals.",
 html:`<p>Machining calculations run locally in all editions. The web app loads additional CAD and image files on demand. For offline work, use the installed desktop app or build the portable file below.</p>
<h2 id="instalacao-online">Online access</h2>
<p><a href="https://app.oficinacam.com/">app.oficinacam.com</a> · Help → Documentation</p>
<p>Projects, libraries and file permissions remain local to the environment. Using the same GitHub account does not synchronize cutters, presets or recovery between computers. Transfer them using <a href="#projetos">.ofcam</a> and JSON backups.</p>
<h2 id="instalacao-desktop">Desktop</h2><p><a href="https://github.com/gitalexcampos/oficina-cam/releases/latest" target="_blank" rel="noopener noreferrer">Download the latest stable version</a> · Windows x64 (EXE / MSI), macOS (Intel / Apple Silicon DMG), Linux x64 (AppImage / DEB).</p><p>Choose one installer for your system. Back up projects and settings before updating. Desktop includes the manuals, SolidCraft and the optional MCP connection. To check for updates, use the version button.</p>
<h2 id="instalacao-fonte">Running the modular edition</h2>
<p>Use Git and Node.js 24. Install the locked dependencies from the project directory before starting the local server.</p>
<pre><code>git clone https://github.com/gitalexcampos/oficina-cam.git
cd oficina-cam
npm ci
npm start</code></pre>
<p>Open <a href="http://127.0.0.1:4173">http://127.0.0.1:4173</a>. The server serves the modular edition in <code>src/</code>. Reload the browser after editing modules. Stop the server in the terminal with Ctrl+C. If the port is already occupied, check whether another instance is running.</p>
<p>Do not open <code>src/index.html</code> directly as a substitute for the portable edition: the modules and Worker are arranged to run through the local server.</p>
<h2 id="instalacao-portatil">Building the app for offline use</h2>
<pre><code>npm run build</code></pre>
<p>For web hosting, deploy the whole site/ directory. It includes eight manuals, workers, Open CASCADE and OpenCV. Copying just site/index.html leaves some import functions unavailable.</p>
<p>For a self-contained application and the eight standalone manuals, run both commands in the repository and take the entire output folder with you.</p>
<pre><code>npm run portable
npm run manual</code></pre>
<p>The result is <code>portable-output/Oficina-CAM.html</code>. Generation runs once on the computer with Node.js; the computer opening the completed file does not need it. Features depending on drivers or permissions, such as SpaceMouse and persistent file access, still depend on the environment.</p>
<p>The published version should not be treated as an automatically installed offline app. For predictable offline work, keep the generated portable edition. With local-file URLs, library persistence may vary by browser and path; retain JSON backups and the .ofcam project.</p>
<h2 id="instalacao-organizacao">Organization and updates</h2>
<table><thead><tr><th>Location</th><th>Contents</th></tr></thead><tbody>
<tr><td>main branch</td><td>Modular source, tests, documentation, images and scripts.</td></tr>
<tr><td>src/</td><td>Editable interface, geometry, strategy, simulation and persistence modules.</td></tr>
<tr><td>site/</td><td>Generated build output; not where application source is edited.</td></tr>
<tr><td>gh-pages branch</td><td>Files published by GitHub Pages.</td></tr>
</tbody></table>
<p>To verify a change:</p>
<pre><code>npm test
npm run build</code></pre>
<p>Then inspect the generated HTML in the browser. This project is published by copying validated output to the <code>gh-pages</code> branch; changing <code>main</code> does not automatically update the public app. Keep the manual beside the application page.</p>
<p>Source code and contribution information are in the <a href="https://github.com/gitalexcampos/oficina-cam">Oficina CAM repository</a>. When contributing, describe behavior, reproduction steps and verification performed; update the manual when a feature changes.</p>`
},
{
 id:'glossario',title:'Glossary and units',group:'Reference and help',
 summary:'A quick reference to terms used in fields, operations and the exported program.',
 html:`<h2 id="glossario-termos">Application terms</h2>
<table><thead><tr><th>Term</th><th>Meaning in Oficina CAM</th></tr></thead><tbody>
<tr><td>STL</td><td>A triangle mesh used as the part reference. STL files do not declare a source unit.</td></tr>
<tr><td>Stock</td><td>Starting material. Check XYZ margins or the dimensions of the rotary blank.</td></tr>
<tr><td>Setup</td><td>Part orientation, stock, zero point and axis directions shared by operations.</td></tr>
<tr><td>Work offset</td><td>In XYZ, use the work offset assigned to the setup. G54 is the default. Rotary jobs require G54. Estlcam uses a manually set zero.</td></tr><tr><td>A</td><td>Rotation in absolute degrees about X. The center of the stock defines the <a href="#zeramento-a">four-axis zero</a>.</td></tr>
<tr><td>Stock margin</td><td>Material added to the nominal box in X, Y, at the top or bottom.</td></tr>
<tr><td>External face-milling margin</td><td>Additional toolpath coverage beyond stock; does not change the setup.</td></tr>
<tr><td>Stock to leave</td><td>Material left by a strategy for subsequent machining. Not the margin defining the stock.</td></tr>
<tr><td>Stepover</td><td>XY distance between neighboring passes, in mm in an operation or as a diameter percentage in a preset.</td></tr>
<tr><td>Maximum stepdown</td><td>Limit on Z descent between main layers, distinct from total depth.</td></tr>
<tr><td>Wall step-up</td><td>Increment between extra 3D Roughing levels that follow the wall from bottom to top.</td></tr>
<tr><td>Tolerance</td><td>CAM geometric approximation target; does not configure Mach3 CV or represent total machine accuracy.</td></tr>
<tr><td>Support grid</td><td>Auxiliary spacing used to locate regions and support geometric calculation.</td></tr>
<tr><td>Silhouette</td><td>Projection of the part or region outline onto XY.</td></tr>
<tr><td>Tab</td><td>Material bridge retained between part and stock in 2D Contour.</td></tr>
<tr><td>Cutting length / free length</td><td>Cutting-edge length / distance from tip to clamping point. They check different requirements.</td></tr>
<tr><td>Feed F</td><td>Programmed linear speed in mm/min.</td></tr>
<tr><td>Plunge</td><td>Feed used for entries, in mm/min, according to the strategy.</td></tr>
<tr><td>fz / feed per tooth</td><td>Feed divided by RPM and flute count, in mm/tooth.</td></tr>
<tr><td>Vc</td><td>Reference cutting speed in m/min, calculated from the entered nominal diameter.</td></tr>
<tr><td>Retract / safe Z</td><td>Withdrawal movement / programmed height for approaches and transfers.</td></tr>
<tr><td>Preset</td><td>An editable recipe per cutter, material and operation, applied explicitly.</td></tr>
<tr><td>Toolpath</td><td>Sequence of calculated positions for the tool tip.</td></tr>
<tr><td>.ofcam / .json</td><td>Editable job / library or settings backup.</td></tr><tr><td>.ofpost</td><td>File for a <a href="#pos-processadores">custom post processor</a>. It contains rules for generating a program. To machine a part, export the project’s NC code.</td></tr>
<tr><td>.tap / .nc / .ngc</td><td>Mach3, Mach4 / GRBL 1.1, FluidNC, DDCS, Estlcam, MASSO G3 / LinuxCNC</td></tr><tr><td>Radial load</td><td>Target width of engagement in the XY plane. A calculated value in millimeters does not measure cutting force.</td></tr>
</tbody></table>
<h2 id="glossario-unidades">Useful conversions</h2>
<p><code>mm/s = mm/min ÷ 60</code>. <code>Diameter = 2 × radius</code>. <code>Included cone angle = 2 × angle per side</code>. In presets, <code>step in mm = diameter × percentage ÷ 100</code>. RPM means revolutions per minute.</p>
<p>For examples and synchronization rules, see <a href="#ferramentas">Tools</a>. To distinguish zero, cutting range and safe Z, see <a href="#alturas">Heights</a>.</p>`
}
];
