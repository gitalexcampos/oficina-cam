// Complete English edition; stable Portuguese anchors keep existing links valid.
export const workflowChapters = [
{
 id:"inicio",title:"Getting started",group:"Start here",
 summary:"From a part, drawing or image to a checked toolpath and a saved project.",
 html:`
<p>Oficina CAM calculates toolpaths locally from STL, STEP, IGES and OBJ models, DXF and SVG drawings, and PNG and JPEG images. Check the stock, tools and simulated removal. In Post process, choose one of the <a href="#gcode-pos-processador">ten built-in post-processors</a> or a <a href="#pos-processadores">custom post-processor</a>. A <code>.ofpost</code> file stores a controller profile. Export the NC program separately for the machine.</p>
<p><strong>Before importing</strong>, use the selector at the upper left. Choose <strong>3 axes</strong> for XYZ machining, including <a href="#bloco-multimodelo">several parts on one stock</a>. For a single part on a rotary axis (A ∥ X or B ∥ Y), see <a href="#quatro-eixos">Four axes</a> and <a href="#zeramento-a">Setting the work zero</a>. Use <a href="#indexado">indexed 3+1</a> to cut at fixed angles or <a href="#rotativo">continuous rotation</a> to turn the stock during a cut. Both modes are experimental. Once you import a part, start a new project to change modes.</p>
<p>The interface offers English, Portuguese, Spanish, German, Italian, French, Russian, Turkish and Polish. On first opening, the application uses the language of your browser or system. If that language is not available, it uses English. Choose a language at startup, beside <strong>Help</strong> or in <strong>Application settings</strong>. Eight manuals are available. Russian opens the English manual. To skip the dialog, select “Do not show this window next time”. To restore the startup dialog, use the gear icon and enable <strong>Show startup window on opening</strong>.</p>
{{screenshot:workspace}}
<h2 id="inicio-roseta">Try the rosette in the screenshot</h2><p><a download="Rosette.dxf" href="{{example:rosette}}">Download the example · Rosette.dxf</a></p><ol>
<li>Open the downloaded file with Import model. Confirm millimeters, an 88 × 88 mm drawing and 12 mm thickness. Set X and Y margins to 5 mm to obtain 98 × 98 mm stock.</li>
<li>Place G54 at the center of the stock top. Choose V-Carve and select the band between the outlines. The center must remain outside the cut.</li>
<li>For this simulation, use a 60° V-bit, 0.2 mm tip, 10 mm maximum diameter, 10 mm cutting length and 5.5 mm depth limit. Check the orange residual areas before adding the operation.</li>
<li>Simulate to the end. Compare the lobes and the central opening with the oak preview. Use this exercise for inspection only.</li>
</ol>
<p><a href="#entalhe-v">V-Carve</a> · <a href="#simulacao">Simulation and finish inspection</a></p>

<h2 id="inicio-primeiro-trabalho">Your first three-axis job</h2>
<ol>
<li><strong>Choose how to begin.</strong> In the startup dialog, <strong>Start without saving</strong> opens an example part. To work in a file from the beginning, use <strong>Create and save a project</strong>, enter a name, and choose the destination for the <code>.ofcam</code> file.</li>
<li>Select <strong>Import model</strong>. The browser opens the file picker. In an empty desktop project choose <strong>From computer</strong> or <strong>From SolidCraft</strong>. Check X × Y × Z in the view. To open <strong>Configure model</strong>, click the model in the project tree.</li>
<li><strong>Orient the part.</strong> The face the tool will access must point upward. Enter rotations or use the 90° buttons and apply the orientation. Rotating the camera with the mouse does not change the setup.</li>
<li><strong>Define stock and origin.</strong> Under <strong>Setup</strong>, adjust the margins and choose the G54 zero. You can select a point on the top or bottom of the stock. See <a href="#bloco-origem">Stock and origin</a> to distinguish the STL reference from the machine reference.</li>
<li><strong>Create an operation.</strong> Click a strategy icon in the top toolbar. Use <strong>Passes</strong> to choose the cutter, preset and parameters. Also review <strong>Tool</strong>, <strong>Geometry</strong> and <strong>Heights</strong>.</li>
<li><strong>Calculate and add.</strong> Click <strong>Calculate toolpath</strong> inside the panel. Inspect the result and use <strong>Add operation</strong> to store this step in the tree. Calculating alone does not save the project.</li>
<li><strong>Build the sequence.</strong> Repeat for the other steps. A job can combine face milling, roughing, finishing and outside profiling. The choice and order depend on the part and workholding.</li>
<li><strong>Check and export.</strong> Check the desired operations, run the <a href="#simulacao">simulation</a>, and open <strong>Post process</strong> to choose a post-processor and generate the G-code file. Also save the <code>.ofcam</code> file to continue programming later.</li>
</ol>
<h2 id="inicio-escolher-estrategia">Which strategy should you open?</h2>
<table><thead><tr><th>Goal</th><th>Chapter</th></tr></thead><tbody>
<tr><td>Skim the stock top or lower a flat face</td><td><a href="#faceamento">Face Milling</a></td></tr>
<tr><td>Rough using contours at several heights and reduce steps on walls</td><td><a href="#adaptativo-3d">3D Roughing</a></td></tr>
<tr><td>Clear an accessible region at one height or at multiple depths</td><td><a href="#desbaste-2d">2D Roughing</a></td></tr>
<tr><td>Cut inside or outside silhouettes and selected profiles, with optional tabs</td><td><a href="#contorno-externo">2D Contour</a></td></tr>
<tr><td>Finish a surface or remove stock in multiple layers</td><td><a href="#paralelo-3d">3D Parallel</a></td></tr>
<tr><td>Compare adaptive and trochoidal passes in a pocket</td><td><a href="#adaptativo-2d">Experimental 2D roughing strategies</a></td></tr>
<tr><td>Finish steep walls at successive Z levels</td><td><a href="#contorno-3d-z">Z-Level 3D Contour (experimental)</a></td></tr>
<tr><td>Control the cusp height on curved surfaces</td><td><a href="#crista-constante">Scallop (experimental)</a></td></tr>
<tr><td>Trace open or closed strokes at a set depth</td><td><a href="#gravacao-linha">Trace</a></td></tr>
<tr><td>Carve closed letters and logos at variable depth</td><td><a href="#entalhe-v">V-Carve</a></td></tr>
<tr><td>Engrave a photograph with parallel grooves</td><td><a href="#photo-vcarve">Photo V-Carve</a></td></tr>
<tr><td>Create a relief from a height map or extract vectors</td><td><a href="#preparacao-imagens">Image import and preparation</a></td></tr>
<tr><td>Drill several centers to the same depth or choose a drilling cycle</td><td><a href="#furacao">Drilling</a></td></tr>
<tr><td>Open or enlarge a circular hole with an end mill</td><td><a href="#furacao-fresamento">Bore milling</a></td></tr>
<tr><td>Cut a countersink or counterbore for a screw head</td><td><a href="#furacao-alojamentos">Screw seats</a></td></tr>
<tr><td>Mill an internal or external thread (experimental)</td><td><a href="#furacao-rosca">Thread milling</a></td></tr>
<tr><td>Tap a prepared hole with a synchronized spindle (LinuxCNC G33.1)</td><td><a href="#furacao-macho">Tapping</a></td></tr>
<tr><td>Bevel a horizontal edge to a specified width</td><td><a href="#contorno-externo-chanfro">2D Chamfer</a></td></tr>
</tbody></table>
<h2 id="inicio-tres-arquivos">Three files, three purposes</h2>
<p><strong>A model or drawing</strong> supplies the part geometry. <strong>OFCAM</strong> is the editable project, containing the embedded geometry and machining setup. <strong>G-code (.tap, .nc or .ngc)</strong> is the movement program for the CNC; it does not replace the project. Your personal <a href="#ferramentas">tool</a> and <a href="#presets">preset</a> libraries have their own JSON backups.</p>
<p>Verify stock, G54 and the mounted tool. Enter the fixtures and holder dimensions before calculating. Check the simulation and export warnings. The model cannot account for unregistered clamps, incorrect tool measurements or machine travel.</p>`
},
{
 id:'interface',title:'Understanding the interface',group:'Start here',
 summary:'Top toolbar, tree, parameter panel, 3D view, help and shortcuts.',
 html:`
<p>The screen has four areas: commands in the top toolbar, the project in the left tree, the central 3D view, and options in the right panel. Each command opens the corresponding context. The same button may close an already open panel; pending operation changes trigger a confirmation to add, update or discard them.</p>
<h2 id="interface-barra">Top toolbar commands</h2>
<table><thead><tr><th>Command</th><th>What it does</th></tr></thead><tbody>
<tr><td>+ · New project</td><td>Use the + beside the project tabs. It creates a tab when the active project contains work and reuses an empty tab.</td></tr>
<tr><td>Open project</td><td>Open an .ofcam project with its geometry and settings. Existing work stays in its tab.</td></tr>
<tr><td>Save project</td><td>Saves the project directly. The first save asks for a destination; later saves update the linked file when supported. The project name is stored inside the OFCAM and may differ from the filename.</td></tr>
<tr><td>Import model</td><td>Opens the file picker or, in an empty desktop project, the choice of a file or SolidCraft. In a <a href="#bloco-multimodelo">fixed stock layout</a>, imports add parts to the same stock. To start a separate job, use <strong>+</strong>.</td></tr>
<tr><td>Setup</td><td>Orientation, G54 origin, stock, fixtures and machine for the project.</td></tr>
<tr><td><a href="#ferramentas">Tools and cutting parameters</a> · <a href="#presets">Presets by tool, material and operation</a> · <a href="#maquinas">Machines and machining time</a></td><td>Use the library menu to edit reusable records. Apply the machine to the project to use its motion limits.</td></tr>
<tr><td>Operation icons</td><td>Open the arrow next to V-Carve for Trace. For a photo, relief or vectorization, start with Import model. Select the roughing strategy in Passes inside 2D or 3D Roughing.</td></tr>
<tr><td>Drilling ▾</td><td>In XYZ, open the arrow next to <strong>Drilling</strong> to choose <a href="#furacao-fresamento">Bore milling</a>, <a href="#furacao-alojamentos">Screw seats</a>, <a href="#furacao-rosca">Thread milling</a> or <a href="#furacao-macho">Tapping</a>.</td></tr>
<tr><td>2D Contour ▾</td><td>In XYZ, open the arrow next to <strong>2D Contour</strong> and choose <a href="#contorno-externo-chanfro">2D Chamfer</a>.</td></tr>
<tr><td><a href="https://www.oficinacam.com/ebook.html" target="_blank" rel="noopener noreferrer">E-book</a></td><td>The link next to the version button opens the beginner’s guide to CNC and CAM in your browser. It requires an internet connection.</td></tr>
<tr><td>Simulate → Calculate</td><td>Open the arrow next to <strong>Simulate</strong> and choose <strong>Calculate</strong> to recalculate operations in the tree. For a draft use <strong>Calculate toolpath</strong> in the operation panel. The same menu offers <strong>Analyze reach</strong>.</td></tr>
<tr><td>Simulate / Post process</td><td>Opens material-removal inspection and G-code export with the selected post-processor.</td></tr>
</tbody></table>
<p><strong>Help → Documentation</strong> opens the manual for the selected language, with English for Russian. The GitHub icon opens the repository. The gear beside it opens <strong>Application settings</strong> for library transfer, language, startup preferences, model updates and local recovery. The toolbar wraps on narrow screens.</p>
<p>Under <strong>Help</strong>, choose <strong>Report a problem</strong> or <strong>Submit a finished project</strong>. Both Tally forms are in English and require internet access. Only version and platform are filled in automatically. Choose any attachments yourself. If the form does not load inside the app, use <strong>Open in browser</strong>.</p>
<p>On desktop, the gear also provides <strong>MCP · AI assistants</strong>. See the <a href="#mcp-desktop">MCP and AI assistants</a> chapter to enable the local connection, choose permissions and configure the client.</p>
<h2 id="interface-atualizacoes">Updating the desktop application</h2>
<p>At startup the desktop app checks GitHub for a newer stable release. The version button shows the installed version. A notification lets you start a verified update.</p>
<ol><li>Finish calculations and save or discard pending operation and library edits.</li><li>Click the version button. If an update is available, the app checks the release again and attempts to save the project and settings before proceeding. Canceled or failed saving prevents installation.</li><li>Follow download, signature verification and installation progress. The package matches your operating system, architecture and installation type.</li><li>The app restarts after installation. If automatic restart fails, use <strong>Restart application</strong>. The operating system may request permission or an administrator password to install, particularly for DEB packages.</li></ol>
<p>A successful check with no newer version reports that you are using the latest available version. A connection or server error appears as a failed check, never as confirmation that you are current. This feature is available in Windows NSIS/MSI, Linux AppImage/DEB and macOS Apple Silicon/Intel desktop installations; it is absent from the browser app. Update signatures are verified before installation and are separate from operating-system signing/notarization.</p>
<p><a href="#instalacao">Online, offline and source-code use</a></p>
<h2 id="interface-arvore">Project tree</h2>
<p>Click the model in the tree to review its source. Click an operation to edit it, use the arrows to reorder it or × to remove it. The card shows the tool and estimated time after calculation.</p>
<p>The checkboxes select toolpaths for display, simulation and export. Clicking an operation name edits it without changing its selection. Right-click an item or press <strong>Shift+F10</strong>. Use <strong>Update toolpath</strong> for an operation. Depending on the model source, the menu can offer <strong>Update model</strong>, <strong>Edit relief</strong> or <strong>Edit vectorization</strong>.</p>
<h2 id="interface-painel">Operation tabs</h2>
<table><thead><tr><th>Tab</th><th>Contents</th></tr></thead><tbody>
<tr><td>Passes</td><td>Strategy, library selection, preset, tolerance, spacing and operation-specific adjustments.</td></tr>
<tr><td>Tool</td><td>Cutter geometry and dimensions, feeds, spindle speed and cutting data.</td></tr>
<tr><td>Geometry</td><td>XY area, faces, cavities or, for outside profiling, silhouette and tabs.</td></tr>
<tr><td>Heights</td><td>Upper and lower cutting limits, safe height for travel and end reserves where applicable.</td></tr>
</tbody></table>
<p>The panel footer groups the name, T number, calculation and operation-saving controls. A saved operation shows only its strategy name instead of the full selector. <strong>Manage library</strong> and <strong>Preset library</strong> offer <strong>Back to operation</strong> when opened from an operation.</p>
<h2 id="interface-vista">3D view and help</h2>
<p>Drag with the <strong>left mouse button</strong> to rotate the camera and with the <strong>right button</strong> to pan; the wheel controls zoom. <strong>3D</strong>, <strong>Top</strong>, <strong>Side</strong>, <strong>Fit</strong> and the orientation cube help frame the view. These controls do not change the part, zero or program. Displayed dimensions are X × Y × Z in the project unit.</p>
<p>On touchscreens, drag one finger to orbit, two to pan and pinch to zoom. A second finger cancels an unfinished drag or brush stroke. Lift both fingers before selecting.</p><p>In Application settings, choose Interface mode. Automatic uses tablet mode for primary touch input or windows narrower than 950 px or shorter than 560 px. Classic mode and Tablet mode override this on the device. Touch gestures work in both. In tablet mode, project tabs stay at the top, Project folds to the left and AI chat is hidden. 2D Roughing and 3D Parallel start to the left of + Operations. Tap the pencil or choose Edit operation shortcuts in app settings. Drag an icon to the toolbar or Shortcuts, or back to + Operations to remove it. You can also tap an item. Tap Finish. The device remembers your choices and shows compatible operations only. Swipe the row for more shortcuts. On tablets open … → Machines or the Machine tab beside Tools and Presets. In classic mode the tab stays under Setup.</p><p><strong>Web on tablets</strong> · Project opens the tree and files. Use + Operation, tap a region and finish selection in the view. Collapse the panel with its arrow and reopen it with the side tab without losing edits or pausing simulation. Tap ••• for actions or hold a control for help.</p><p>In Android Chrome or iPad Safari open the HTTPS site and add it to the Home Screen from the browser menu or Share. Open the app online. If prompted, save your project and reopen the app. Look for “Available offline” under •••. Reconnect and reopen if a file is missing. Once the download is complete, the version at the top turns green. Save and close your projects, wait for calculations to finish and close other Oficina CAM windows. Tap <strong>Update now</strong> by the version, even if offline. If the tablet clears site data, open the app online again. On iPad, Safari and the installed app may use separate storage. First save .ofcam files and export a settings backup with the libraries. Open the files and import that backup in the new app.</p>
<p>Keep the pointer still over a field or icon for about 1.5 seconds to open its explanation. Keyboard focus can also display help. <strong>Esc</strong> closes the popup. Tabs support the arrow keys, Home and End. The legend uses red for helix/ramp, green for cutting and yellow for transfers. See <a href="#simulacao">Simulation and navigation</a> for SpaceMouse and inspection controls.</p>`
},
{
 id:'projetos',title:'Projects, saving and recovery',group:'Project and setup',
 summary:'What OFCAM stores, how to move your work to another PC, and how automatic protection works.',
 html:`
<p>The <code>.ofcam</code> file contains the job's editable data and the embedded geometry. To continue on another computer, take that file with you; the source file is only needed again when you want to check for an external model update.</p>
<p>If your operating system associates <code>.ofcam</code> with the installed desktop app, double-click the file to open it. Otherwise, choose Open project in Oficina CAM. Only open projects from trusted sources and review the selected post before exporting.</p>
<h2 id="projetos-abas">Multiple projects in tabs</h2>
<p>Click <strong>+ · New project</strong> beside the tabs or <strong>Open project</strong> on the toolbar. Work in the current tab stays open. Click a tab title to return to its model, setup, operations, draft, toolpaths, file destination and autosave state. Switching tabs preserves valid toolpaths. The tool, preset and machine libraries are shared.</p>
<p>A tab's <strong>×</strong> closes only that project. If it has unsaved changes, choose <strong>Save</strong>, <strong>Discard</strong> or <strong>Cancel</strong>. Canceling or failing to save keeps the tab open. Finish or cancel a calculation or file operation before switching projects.</p>
<p>Each project has its own recovery copy. Under <strong>Application settings → Project and recovery</strong>, use the local-copy selector to choose the job to recover. Recovering another copy preserves the current project in its tab. Switching tabs keeps results in memory; reopening a saved OFCAM still requires the recalculation described below.</p>
<h2 id="projetos-montagens">Independent setups in one file</h2>
<p>In the tree, choose <strong>Setups → New setup</strong>. Each setup has its own models, stock, origin, fixtures and operations. Activate a setup to edit it. Save and autosave keep all setups in one <code>.ofcam</code> file, up to 32 per project. A new tab starts a separate project.</p>
<p>Duplicate with or without operations. With <strong>Duplicate with shared CAD</strong>, CAD changes update linked models. Placement, stock and operation settings stay independent. Review selections and recalculate affected paths. Choose <strong>Make independent</strong> to stop sharing updates.</p>
<p>A regular duplicate keeps the embedded model and starts with automatic SolidCraft updates paused. Use shared CAD when one design change should affect several setups. Check each copy’s work offset and starting stock before machining it.</p>
<p>When importing from another project, select linked setups together to keep their shared CAD links. Automatic SolidCraft updates start paused on imported copies.</p>
<p>In the origin section, choose <strong>Work offset</strong> and <strong>Starting stock</strong>. To reuse stock, keep the same model, placement, stock dimensions, fixtures and holder. Calculate and run all operations in the source setup first. Stock transfer cannot account for flipping the part, changing fixtures or rotary machining. Simulation starts with the transferred stock. To restrict 3D Roughing to what remains, also enable stock from previous operations.</p>
<h2 id="projetos-inicio">Startup options</h2>
<table><thead><tr><th>Option</th><th>Result</th></tr></thead><tbody>
<tr><td>Start without saving</td><td>Opens the example model and leaves automatic protection disabled until the first save. Esc has the same effect when no settings import is being reviewed.</td></tr>
<tr><td>Import model</td><td>Choose a local 3D file, drawing or image. To link a SolidCraft body, close the startup window and use Import model on the desktop toolbar.</td></tr>
<tr><td>Open existing project</td><td>Selects an existing OFCAM file. Canceling the picker or encountering an invalid file keeps the startup dialog open with the corresponding message.</td></tr>
<tr><td>Create and save a project</td><td>Accepts a name and immediately asks for the file destination. If saving is canceled, the entered name is retained.</td></tr>
<tr><td>Recover local copy</td><td>Restores the copy available in this browser. The option is unavailable when no accessible recovery copy exists.</td></tr>
<tr><td>Import settings</td><td>Opens a settings JSON exported from another computer, previews tools, machines and presets, and replaces settings only after Apply import. The startup dialog remains open.</td></tr>
</tbody></table>
<h2 id="projetos-conteudo">What travels with the project</h2>
<table><thead><tr><th>Stored in OFCAM</th><th>Separate or recalculated</th></tr></thead><tbody>
<tr><td>Geometry, source and orientation</td><td>Includes the geometry used by the job. A retained STEP source, imported vectors or an editable image can accompany the model. File permissions stay local.</td></tr>
<tr><td>Stock margins, origin and axis directions</td><td>Does not physically set or measure the CNC zero.</td></tr>
<tr><td>Fixtures, machine profile and post-processor</td><td>Check the setup in each tab. Changing the target machine may require a new holder clearance check.</td></tr>
<tr><td>Operations, order, selection, parameters and data for the tools used</td><td>The complete tool library is not transferred.</td></tr>
<tr><td>Faces, cavities, manual tabs and the current draft</td><td>Check selections after a geometry change. Reopen an editable image from the project before replacing its source.</td></tr>
<tr><td>Supported view preferences, including simulated material</td><td>Calculated toolpaths and simulated removal are not stored.</td></tr>
</tbody></table>
<p>Therefore, <strong>reopening a project leaves its operations pending</strong>. Use <strong>Recalculate operations</strong> before simulating or exporting. Recalculation does not start automatically. The parameters remain populated; you do not need to program everything again. <strong>Opening a project already enables autosave</strong>, without requiring an initial Save project click. The message below the tree indicates whether changes will update the file or only the local recovery copy.</p>
<h2 id="projetos-gravar">Save, Save as and local copy</h2>
<ol>
<li>Set the <strong>Project name</strong> in the creation dialog or under <strong>Application settings → Project and recovery</strong>. This title is stored inside the OFCAM and appears in the tree; the file may have a different name.</li>
<li>Click <strong>Save project</strong> in the top toolbar. On the first save, the destination picker suggests the title as the <code>.ofcam</code> filename. Choosing another filename does not change the project title.</li>
<li>Later clicks save to the same authorized file. Without persistent file access, the first save asks for <strong>Project name</strong> and downloads a file with that name. Later clicks do not repeat the question.</li>
<li>Check the result message below the tree. It distinguishes an updated file from recovery data saved only in the browser.</li>
<li>Open the gear and use <strong>Save project as…</strong> to choose another destination. The picker preserves the title. In download mode, the <strong>Project name</strong> question lets you change it before downloading the copy.</li>
</ol>
<p>Opening or recovering a project preserves the title stored inside it, even if the file was renamed on the computer. Characters unsuitable for filenames are adapted only in the suggested filename.</p>
<p>After opening a project or completing the first save, changes are grouped to avoid saving the whole STL on every keystroke: normally there is a four-second delay after the last change, with a save attempt within thirty seconds while you continue editing. This is a schedule, not a guarantee of completion within a fixed time. Calculations, permissions and browser storage can affect the result.</p>
<p>When persistent write permission is available, the app attempts to update the linked file and keep a local copy. Authorization is requested only when needed; if it is unavailable, the status explains how to use <strong>Save project</strong> to authorize access. Without persistent file access, protection maintains the recovery copy; <strong>an already downloaded file is not automatically replaced</strong>. Click Save project to download an up-to-date version before transferring your work.</p>
<h2 id="projetos-recuperar">Recovering and moving to another computer</h2>
<p>Recovery belongs to the same browser, profile and app address. Access it in the startup dialog or under <strong>Application settings → Recover local copy</strong>. It is neither a version history nor a copy in your GitHub account. Clearing site data, using private browsing or changing browsers can make it unavailable.</p>
<p>To transfer a complete job, save the OFCAM file and open it on the other computer. A tool missing from the destination library still populates the operation with its project data. To transfer reusable records as well, use the combined backup below.</p>
<h2 id="projetos-configuracoes">Transferring application settings</h2>
<ol>
<li>Open the <strong>gear to the right of GitHub</strong> and click <strong>Export settings</strong>.</li>
<li>The JSON file includes the tool, machine and preset libraries, language and startup window preference. It also includes your <a href="#pos-processadores">custom post-processor</a> library if you have one saved.</li>
<li>On the destination computer, choose <strong>Import settings</strong> in the startup window or the gear menu. Open the JSON file and review the tool, machine and preset counts. The preview omits the post-processor count.</li>
<li>Back up the destination settings before you click <strong>Apply import</strong>. Each library in the file replaces its local counterpart. Older backups without a <code>posts</code> section leave the local post-processors intact.</li>
</ol>
<p>Importing settings at startup does not create, open or recover a project. The typed name is preserved. Other actions wait while the file is read or applied. During the preview, <strong>Cancel</strong> or <strong>Esc</strong> abandons only the import and keeps the startup dialog open. Applying updates the language and startup preference; then choose how to start your job.</p>
<p>The open project retains its operations, tool parameters and applied machine. The settings backup does not contain your STL, projects, recovery copy or file-access permissions. Transfer the <code>.ofcam</code> as well to move a machining job. Presets without a matching tool are flagged in the preview and retained for when that tool becomes available.</p>
<p>The same panel lets you change language, enable <strong>Show startup window on opening</strong>, <strong>Update current model</strong> and <strong>Recover local copy</strong>. Model refresh follows the model panel's rules: unchanged geometry keeps paths; changed geometry requires recalculation.</p>
<p>The 64 MB limit applies to the entire <code>.ofcam</code> file, including all setups and embedded geometry. If saving fails, keep the session open, fix the reported issue and try Save as. Adding an operation to the tree does not mean the project was saved to disk.</p>`
},
{
 id:"modelo",title:"Importing and orienting models",group:"Project and setup",
 summary:"Choose a file type, check dimensions and select the correct face before setting the work origin.",
 html:`<p>Use <strong>Import model</strong> for a 3D part, drawing or image. The browser opens the file picker. In an empty desktop project choose <strong>From computer</strong> for a file or <a href="#solidcraft-desktop">From SolidCraft</a> for a linked CAD body.</p>

<h2 id="modelo-importar">3D files and scale</h2>
<p>Check the source unit and scale of binary or ASCII STL files before continuing. For OBJ, select the source unit and compare a known dimension. Import a single part from STEP (.step, .stp, .ste) or IGES (.igs, .iges). Conversion to a mesh runs locally. Check X × Y × Z, orient the part, then set the stock margins and G54.</p>
<p>Local STL imports allow up to 128 MiB and 500,000 triangles. If the file is too large, export as binary STL. If it has too many triangles, increase the export tolerance or use STEP. STEP, IGES and OBJ allow up to 25 MiB and 250,000 triangles. STL supports 0.001 to 3,000 mm per axis at its original scale, including a 2,440 × 1,220 × 18 mm sheet. STEP, IGES and OBJ support dimensions up to 2,000 mm per axis. The mesh is positioned with its minimum X and Y coordinates at zero and its top at Z0. Set the G54 zero separately.</p><p>The 64 MiB project limit covers all parts and setups. Older versions cannot open projects if a source STL exceeds 25 MiB or contains more than 250,000 triangles.</p>

<h2 id="modelo-cad">Selecting STEP geometry</h2>
<p>When available, the .ofcam project keeps the original STEP aligned with the mesh. In <strong>Geometry</strong>, click a visible face and inspect the highlighted loops before calculating. With STL you select mesh geometry.</p>
<table><thead><tr><th>Operation</th><th>How it uses STEP</th></tr></thead><tbody>
<tr><td><a href="#contorno-externo">2D Contour</a></td><td>Shows the face's closed CAD profiles parallel to XY. Click the loop you want to cut, including an inner hole. Offset is applied before cutter compensation. Compatible circles generate G2/G3 arcs.</td></tr>
<tr><td><a href="#desbaste-2d">2D Roughing</a></td><td>Click a planar pocket floor parallel to XY to use its Z, original outer boundary and island loops. Heights and stock to leave limit the cut depth.</td></tr>
<tr><td><a href="#adaptativo-2d">Adaptive strategy in 2D Roughing</a></td><td>Select a pocket floor with its islands or a supported projection. Check the boundary before setting radial engagement.</td></tr>
<tr><td><a href="#paralelo-3d">3D Parallel</a></td><td>Uses CAD edges for the selected face boundaries and checks cutter contact on supported surfaces, with mesh protection. Freeform surfaces and other cases without analytic contact still use the mesh.</td></tr>
<tr><td><a href="#furacao">Drilling</a></td><td>Recognizes cylindrical walls aligned with Z to suggest a center, diameter and entry height. When a floor or exit is identified, you can review the depth before confirming the drill tip Z.</td></tr>
</tbody></table>

<p>For bore milling, screw seats and threading, check the marked centers and set the required dimensions in the operation. A circle locates the tool axis. Its diameter alone cannot establish the pilot depth, thread pitch or screw head size. For <a href="#contorno-externo-chanfro">2D Chamfer</a>, select the horizontal edge to bevel.</p>
<h2 id="modelo-vetores">DXF, SVG and images</h2>
<ul>
<li><strong>DXF</strong> accepts ASCII model-space geometry on one Z plane. Check the declared unit or choose one if missing. Use LINE, ARC, CIRCLE, POLYLINE, LWPOLYLINE, ELLIPSE or SPLINE in 2D. Blocks (INSERT) are expanded. Ellipses and splines become straight segments within 0.002 mm. Inspect skipped entities and convert unsupported curves or text in the drawing program.</li>
<li><strong>SVG</strong> reads lines, polylines, polygons, circles, ellipses and paths with curves and arcs. Convert lettering to paths. Embedded images are skipped. Use a self-contained drawing without scripts or external resources. When the scale is uncertain, enter <strong>Longest drawing dimension · mm</strong> and confirm the size. Check the drawing extent, including geometry outside the page. Native SVG circles retain their centers and radii after rotation or reflection. If uneven scaling or shearing turns a circle into an ellipse, the importer approximates it with line segments. In <a href="#furacao">Drilling</a>, enter the center as XY coordinates in this case.</li>
<li>For <strong>PNG, JPG or JPEG</strong>, choose the result in <a href="#preparacao-imagens">Image import and preparation</a>. The crop and physical size carry over between tabs.</li>
</ul>
<p>DXF and SVG files can be up to 8 MB. Set stock thickness, check the drawing dimensions and adjust stock margins. Use the stock bottom in <strong>Heights</strong> to include a bottom margin in a through-cut. For open strokes choose <a href="#gravacao-linha">Trace</a>. For filled lettering choose <a href="#entalhe-v">V-Carve</a>. The project keeps the vectors.</p>
<p>Once you import a model, click its name in the tree to open <strong>Configure model</strong>. For a 3D part, <strong>Orient part</strong> and <strong>Export STL</strong> are in this same panel. A vector drawing offers stock settings. With <a href="#bloco-multimodelo">fixed stock</a>, Import model adds parts to the current stock. For a separate job, use + to create a project tab first.</p>
<h2 id="modelo-orientacao">Orientation controls</h2>
<table><thead><tr><th>Field or command</th><th>Unit / initial value</th><th>Use</th></tr></thead><tbody>
<tr><td>X, Y and Z rotation</td><td>Degrees, 0° for the imported STL</td><td>Defines absolute angles relative to the original mesh. They are applied in X → Y → Z order.</td></tr>
<tr><td>−90° / +90°</td><td>Increment per axis</td><td>Performs a quarter turn and applies the setup.</td></tr>
<tr><td>Apply orientation</td><td>After entering angles</td><td>Transforms the mesh used for calculation and adjusts the stock while retaining its margins.</td></tr>
<tr><td>Restore original orientation</td><td>Returns to 0°, 0°, 0°</td><td>Returns to the input orientation without accumulating successive rotations.</td></tr>
</tbody></table>
<p>In a three-axis job, rotate the model 180° about X to bring the opposite face up. Check Z+, dimensions and work zero again. Mount the part in that orientation. A model rotation alone does not program an A move. For several angles in one setup, see <a href="#indexado">indexed machining</a>.</p>
<p>Entering an angle leaves a pending orientation and prevents calculation until it is applied. Changing the setup marks existing toolpaths for recalculation. Recognizable selections are retained, but tilting can invalidate cavities and tabs defined in the XY plane. The camera remains independent. Dragging the image only changes the view.</p>
<h2 id="modelo-atualizar">Updating the linked file</h2>
<p>For a locally imported mesh or CAD file, click the model in the tree and choose <strong>Update model</strong>. You can also right-click the model. The app tries to read the linked file again. With unchanged geometry it preserves toolpaths. If geometry changed, check which selections were matched and recalculate pending operations.</p>
<p>When no link is available, the file no longer exists, or the browser cannot reopen it, you will need to locate a file of the same format. Denied permission may require authorizing the file again. This access depends on the browser and does not transfer freely to another PC in the OFCAM file. Canceling the picker or a read failure preserves the current work.</p>
<p>The desktop CAD connection has its own chapter: <a href="#solidcraft-desktop">SolidCraft integration</a>, covering body selection, synchronization, reconnection and limitations.</p>
<h2 id="modelo-exportar">Exporting the embedded STL</h2>
<p><strong>Export STL</strong> in the model panel downloads the embedded mesh as binary STL. It exports the input geometry repositioned by the importer, <strong>before the CAM rotation</strong>. It excludes stock margins, G54 zero, toolpaths, machining tabs and the shape produced by simulated removal. Use it to recover geometry contained in a project. OFCAM remains the format for preserving the machining setup.</p>
<p>If the project contains the source STEP, <strong>Export original STEP</strong> saves the original file bytes, including its original coordinates. Use this to recover the CAD file. Use <strong>Export STL</strong> for the embedded mesh.</p>
`
},
{
 id:'solidcraft-desktop',title:'SolidCraft integration',group:'Integration',
 summary:'Import a CAD body, retain an independent link per project and review machining after part changes.',
 html:`<h2 id="modelo-solidcraft">How the connection works</h2>
<p>Use <strong>Import model → From SolidCraft</strong> on a computer running both desktop applications. The connection reads a body from the active document without changing the design. The web version has no connector and opens the local file picker directly.</p>
<figure><svg viewBox="0 0 760 150" role="img" aria-labelledby="modelo-solidcraft-fluxo-title"><title id="modelo-solidcraft-fluxo-title">From CAD body to CAM project</title><desc>The body in the active SolidCraft document updates the mesh and available STEP in the active CAM tab; changes require reviewing and recalculating operations.</desc><g fill="#e9f2fa" stroke="#66869e" stroke-width="2"><rect x="10" y="20" width="218" height="90" rx="10"/><rect x="270" y="20" width="218" height="90" rx="10"/><rect x="530" y="20" width="218" height="90" rx="10"/></g><path d="M234 65h28m-8-7 8 7-8 7M494 65h28m-8-7 8 7-8 7" fill="none" stroke="#367bb0" stroke-width="3"/><g fill="#183347" text-anchor="middle" font-family="sans-serif" font-size="17"><text x="119" y="54">SolidCraft</text><text x="119" y="82">Active document + body</text><text x="379" y="54">Mesh + STEP if available</text><text x="379" y="82">Active CAM tab</text><text x="639" y="54">Operations</text><text x="639" y="82">Review and recalculate</text></g></svg><figcaption>The link updates geometry; machining is programmed in the CAM project.</figcaption></figure>
<h2 id="modelo-solidcraft-conectar">Choosing the body and controlling the link</h2>
<ol>
<li>Open the part in SolidCraft and keep its tab active. If the connection is unavailable, enable <strong>Preferences → Assistant → Agents through MCP → Let AI agents connect</strong>, as described in the <a href="https://github.com/tangency-labs/solidcraft/blob/main/docs/control-protocol.md" target="_blank" rel="noopener">official SolidCraft protocol</a>.</li>
<li>If a model is already loaded, click <strong>+ · New project</strong> first. In the empty desktop project, open <strong>Import model → From SolidCraft</strong>, click <strong>Find documents</strong> and choose a body. To use another document, activate its tab in SolidCraft first.</li>
<li>Click <strong>Import and link</strong>. Check dimensions, orientation, stock and G54 zero. To manage the link later, click the model in the tree to open <strong>Configure model</strong>.</li>
<li>Edit the part in SolidCraft. When a completed change modifies the mesh, CAM replaces the model and preserves operation parameters. Toolpaths become pending; review flagged regions and use <strong>Recalculate operations</strong> before simulating or exporting.</li>
<li>Use <strong>Unlink</strong> to stop synchronization and continue with the current mesh.</li>
</ol>
<p>There is no separate SolidCraft header button. All linked model controls are in its panel:</p>
<table><thead><tr><th>Control</th><th>Result</th></tr></thead><tbody>
<tr><td>Find documents / Body / Import and link</td><td>Selects the body in the active SolidCraft document and embeds its mesh in the CAM project.</td></tr>
<tr><td>Update automatically</td><td>Starts enabled. Receives completed changes without requesting each read.</td></tr>
<tr><td>Update now</td><td>Checks the link manually, including when automatic updates are disabled.</td></tr>
<tr><td>Unlink</td><td>Stops the connection and keeps the current mesh and machining setup.</td></tr>
<tr><td>Export STL / Orient part</td><td>Exports the embedded mesh or opens its CAM orientation, as with a model imported from a file.</td></tr>
</tbody></table>
<h2 id="modelo-solidcraft-sincronizar">Synchronization, tabs and recalculation</h2>
<p>Only the active CAM project tab synchronizes. Activate the linked SolidCraft document and finish any calculation, simulation or pending edit. An unchanged mesh retains its toolpaths. If a body was deleted or recreated, verify the link even when the name matches.</p>
<p>For <a href="#bloco-multimodelo">several parts on one stock</a>, open <strong>Add models → From SolidCraft</strong> on desktop. Choose one or more bodies in the active document and select <strong>Add and link</strong>. Updating or unlinking a source affects all copies of that body.</p>
<p>When geometry changes, machining parameters are retained. The app attempts to preserve recognizable face and cavity selections and flags the others for review. Also check orientation, stock, origin and limits before recalculating; the link does not automatically recalculate or run machining.</p>
<h2 id="modelo-solidcraft-reconectar">Reopening, transferring and connection limits</h2>
<p>The <code>.ofcam</code> retains the embedded mesh: you can close SolidCraft and continue working in CAM. For a saved CAD document, the link also stores an opaque identifier for that file. With automatic updates enabled, reopening SolidCraft or restoring the CAM project reconnects the same file and body when the match is unique, even if the session ID has changed. With automatic updates disabled, use Update now to reconnect that link manually. Matching names are insufficient. Unsaved documents, moved files, older links without this identifier or ambiguous matches require selecting and linking the body again. Credentials and full local paths are not saved in the project.</p>
<p>When SolidCraft can export the selected body as <strong>STEP</strong>, the project retains the file and its matching mesh. See <a href="#modelo-cad">how each operation uses the original STEP</a> to choose contours, calculate roughing and finishing, or locate holes. If STEP transfer fails or the body is a mesh, the link uses STL. The embedded geometry lets you reopen the project with SolidCraft closed.</p>
<p>As with STL import, the mesh is repositioned to minimum X/Y at zero and its top at Z0, before CAM orientation. A global body translation in CAD does not move the machine zero. Changed part bounds can change this repositioning; check stock, heights and selections after updating.</p>
<h2 id="solidcraft-desktop-problemas">Troubleshooting synchronization</h2>
<table><thead><tr><th>Situation</th><th>What to check</th></tr></thead><tbody>
<tr><td>The SolidCraft option is missing</td><td>Open Oficina CAM desktop. In the browser, import a STEP file or mesh exported from CAD.</td></tr>
<tr><td>No bodies available</td><td>Open SolidCraft, activate the required document, check connection permission in preferences and use Find documents. Select the body before Import and link.</td></tr>
<tr><td>Update waiting</td><td>Complete or discard the edit, finish calculation or close simulation. Activate the linked CAM tab and the correct CAD document. Use Update now to check an individual change.</td></tr>
<tr><td>SolidCraft was closed and reopened</td><td>Open and activate the original saved CAD file. Wait for automatic reconnection or use Update now. Without a unique match, select the original body and link it again.</td></tr>
<tr><td>Selections to review</td><td>Open geometry in each flagged operation, check faces, cavities and tabs, confirm or reselect the region and recalculate toolpaths.</td></tr>
<tr><td>Continue without following CAD changes</td><td>Choose <strong>Unlink</strong>. The embedded mesh remains available for STL export. To reconnect, click the model in the tree and use the SolidCraft controls in <strong>Configure model</strong>.</td></tr>
</tbody></table>
<p>The SolidCraft connection imports geometry. The <a href="#mcp-desktop">Oficina CAM MCP server</a> is a separate feature that exposes CAM commands to AI assistants; it does not need to be enabled to import a body.</p>`
},
{
 id:'bloco-origem',title:'Stock and G54 zero',group:'Project and setup',
 summary:'Independent margins, points on the top and bottom, and the directions of the exported axes.',
 html:`
<p>Stock represents the starting material. The G54 origin determines the coordinates shared by the operations. Recalculate after a setup change. The example below uses three axes. For stock mounted on A, follow <a href="#zeramento-a">Setting the work zero</a>.</p>
{{diagram:bloco-origem}}
<h2 id="bloco-origem-margens">Dimensions and margins</h2>
<table><thead><tr><th>Field</th><th>Default</th><th>What it adds</th></tr></thead><tbody>
<tr><td>X margin · mm</td><td>0</td><td>Material on each X side; 2 mm increases the overall dimension by 4 mm.</td></tr>
<tr><td>Y margin · mm</td><td>0</td><td>Material on each Y side, independently of X.</td></tr>
<tr><td>Top margin · mm</td><td>0</td><td>Material above the highest STL point.</td></tr>
<tr><td>Bottom margin · mm</td><td>0</td><td>Material below the STL base; does not move the part.</td></tr>
</tbody></table>
<p>For a 60 × 40 × 12 mm STL, margins X = 2, Y = 3, top = 1 and bottom = 2 produce <strong>64 × 46 × 15 mm</strong> stock. In the repositioned model coordinate system, that stock spans X−2 to X62, Y−3 to Y43, and Z−14 to Z+1. The dimensions remain visible in the 3D view.</p>
<p>The bottom margin adds material below the model. In 3-axis <a href="#contorno-externo">2D Contour</a>, choose <a href="#contorno-externo-placa">Spoilboard</a> to cut below the stock without changing this margin. The <strong>external Face Milling margin</strong> extends only the area covered by that operation.</p>
<h2 id="bloco-multimodelo">Several models on one stock in three axes</h2>
<ol>
<li>Import a 3D model. In <strong>Setup → Stock → Stock type</strong>, choose <strong>Fixed dimensions</strong> and enter the measured X, Y and Z sizes. For example, try two 40 × 30 × 10 mm parts on 120 × 60 × 12 mm stock in simulation.</li>
<li>Use <strong>Add models</strong> in the tree for a different part, <strong>Duplicate</strong> for another copy or <strong>Rectangular pattern</strong> for rows and columns. Select a part and drag the arrows or enter its distances from the stock faces. Check its height from the side.</li>
<li><strong>Fill stock</strong> repositions the selected part and adds copies around the others. <strong>Smart nesting</strong> rearranges all parts by their outlines. Set the part spacing, edge margin and allowed Z rotation.</li>
<li>Choose <strong>Preview layout</strong>. Check overlaps, edges, clamps and room for the cutter and holder. Spacing alone does not guarantee clearance. Choose <strong>Apply to stock</strong> only when the layout is satisfactory.</li>
<li>In each operation, check <strong>Geometry → Parts to machine</strong>. Select individual parts, <strong>All copies</strong> of a source or <strong>All parts</strong>. <strong>Pick in 3D view</strong> toggles parts by clicking. Face Milling covers the whole stock. After moving parts, review face and cavity selections and recalculate.</li>
<li>Simulate the job. Use <strong>Region detail</strong> to inspect one part at finishing resolution. Volume refers to that region, while time covers the whole program. Return to <strong>Entire stock</strong> to check transfers between parts.</li>
</ol>
<p>Save the .ofcam project to keep the models together. To return to margin-based stock, save a copy first, remove the layout operations and keep one part. The app recenters it.</p>
<p>In an assembly, check the centers on each part before calculating holes, screw seats or threads. The part selection limits where the operation may run. Check the markers on each copy, including manual XY points. For chamfering, check the selected edges and clearance from adjacent parts.</p>
<p>Each part has its own X, Y and Z rotation. Its distances to the six stock faces use the bounds after rotation. Center it on an axis or align it with the top or bottom, then check all clearances. A layout accepts up to 256 parts, subject to model and project limits.</p>
<h2 id="bloco-origem-campos">Origin settings</h2>
<table><thead><tr><th>Field</th><th>Default / options</th><th>Meaning</th></tr></thead><tbody>
<tr><td>XY reference</td><td>Stock bounds</td><td>Uses the stock box, STL box or a custom position to choose X0 and Y0.</td></tr>
<tr><td>Nine-point grid</td><td>Minimum-X / minimum-Y corner</td><td>Four corners, four edge midpoints or the center of the XY reference.</td></tr>
<tr><td>Zero X / Zero Y in model</td><td>mm; shown in custom mode</td><td>Zero coordinates in the repositioned STL, whose XY minima are zero.</td></tr>
<tr><td>Z reference</td><td>STL model top</td><td>Model top or bottom, stock top or bottom, or a custom height.</td></tr>
<tr><td>Zero Z in model</td><td>mm; custom mode</td><td>Zero height relative to the STL top: positive above and negative below.</td></tr>
<tr><td>Positive X direction</td><td>Part X+</td><td>Can point toward part X+, Y+, X− or Y−; Y follows the rotation and Z remains upward.</td></tr>
<tr><td>Reverse X and Y · 180°</td><td>Command</td><td>Rotates both axes in the plane; does not mirror the geometry.</td></tr>
</tbody></table>
<h2 id="bloco-origem-clique">Choosing directly in the view</h2>
<ol>
<li>Use <strong>Pick directly in the 3D view</strong> in the panel or <strong>Set zero</strong> over the view.</li>
<li>Observe the nine points on the stock top and nine on its bottom. Rotate the camera if necessary to separate overlapping points.</li>
<li>Click the desired corner, midpoint or center. XY reference becomes the stock, and Z reference automatically changes to the chosen top or bottom.</li>
<li>Check the arrows and G54 summary before recalculating.</li>
</ol>
<p><strong>XY zero on geometry.</strong> In three-axis mode, choose Set zero. In an assembly, activate the intended copy first. Point to a STEP vertex, an endpoint, an edge midpoint, an arc or circle center, or the highlighted rim of a top hole. Check the marker, point type, XY in project units and axis arrows. Click to confirm. On a touchscreen, tap the same point twice. Esc cancels. Zoom in or rotate the view to separate competing points.</p><p>DXF and SVG support exact segments and arcs. Explicit DXF POINT entities are also available. Mesh vertices and chords approximating curves are excluded. For older DXF projects, reimport the drawing to identify original lines or use Custom position. If the STEP data cannot be matched to a single solid in the part, enter XY manually.</p><p>Only XY in the active setup changes. Z, axis directions, G54 through G59 and tool entry stay unchanged. The project stores XY in millimeters. If the point moves or cannot be verified after rotation, placement, replacement or a linked update, XY stays fixed. Pick zero again or edit XY and recalculate before exporting, including combined programs.</p>
<p>In the preceding stock example, selecting the minimum top corner places zero in the model at X−2, Y−3, Z+1. The STL top is then at G54 Z−1. Selecting the stock bottom puts Z0 at −14 in model coordinates, making the STL top G54 Z+14. The part does not move: the reference changes.</p>
<p>Set the same reference on the machine. The app calculates and exports coordinates, but does not measure or automatically configure G54 in the controller. See <a href="#alturas">Heights and limits</a> to distinguish zero, the cutting plane and safe Z.</p>`
},
{
 id:'operacoes',title:'Creating and organizing operations',group:'Programming',
 summary:'Drafts, editing, selection, recalculation and the order used by simulation and G-code.',
 html:`
<p>An operation stores a strategy, a copy of the tool data, cutting parameters, limits and its own selections. The tree groups these steps in execution order. A setup can hold up to 20 operations. A <a href="#gcode-montagens">combined program</a> can include at most 20 selected operations in total across all included setups.</p>
<h2 id="operacoes-criar">From programming to the tree card</h2><p>Open another operation without a prompt if nothing changed. Parameter, tool or region edits and new calculations are protected.</p>
<ol>
<li>Click the desired strategy in the top toolbar to open a draft.</li>
<li>Check the proposed tool. Milling usually starts with T1 and 3D Parallel with T2. Drilling defaults to a drill. Trace and V-Carve look for a V-bit. Verify dimensions and feeds in the operation.</li>
<li>Configure Passes, Tool, Geometry and Heights. Give the step an identifying name and check its T number.</li>
<li>Use <strong>Calculate toolpath</strong> inside the panel. Calculation displays progress and can be canceled; an incomplete result is not available for export.</li>
<li>Inspect the toolpath and click <strong>Add operation</strong>. It appears checked in the tree.</li>
</ol>
<p>You can leave a draft before calculating it. The confirmation lets you <strong>Add</strong> it with a pending toolpath, <strong>Do not add</strong>, or <strong>Continue editing</strong>. This prevents losing parameters you already entered, but a pending operation still needs calculation.</p>
<h2 id="operacoes-editar">Edit a saved operation</h2>
<p>Open a card to edit it. Its operation type stays fixed. Within 2D or 3D Roughing you can change the strategy in Passes. Recalculate, inspect and update the operation. To switch from roughing to finishing, create a separate operation.</p>
<p>Changing parameters invalidates the editing result. Calculate and use <strong>Update operation</strong> to replace the stored version. <strong>Discard edits</strong> abandons the panel changes and retains the saved operation. When switching or closing panels, confirmation offers update, discard or continue. The project tool remains populated even if it is absent from the local library.</p>
<h2 id="operacoes-controles">Sequence controls</h2><p>In Geometry, pick a region from the button row. In Z-Level and Scallop, an XY region can also limit faces or a cavity.</p>{{screenshot:region-picker}}
<table><thead><tr><th>Control</th><th>Effect</th></tr></thead><tbody>
<tr><td>Checkbox</td><td>Includes the step in toolpath display, simulation and export; does not remove it from the project.</td></tr>
<tr><td>Move up / Move down</td><td>Changes its position in the sequence. The program and simulation follow that order.</td></tr>
<tr><td>Edit</td><td>Loads parameters into the panel without changing the checked boxes.</td></tr>
<tr><td>Remove</td><td>Removes the operation. A previously saved project file is not an automatic undo for the session.</td></tr>
<tr><td>Right-click → Update toolpath</td><td>Recalculates only that operation with its saved parameters.</td></tr>
<tr><td>Recalculate operations</td><td>Appears when a result is pending and recalculates the entire sequence, including unchecked operations.</td></tr>
</tbody></table>
<h2 id="operacoes-recalculo">When to recalculate</h2>
<p>Editing origin, margins or orientation updates the shared setup and highlights cards whose toolpaths are no longer valid. Changing the STL also requires recalculation and may require reviewing Geometry. Opening an .ofcam file restores the parameters and leaves the toolpaths pending.</p>
<p>Open the arrow beside <strong>Simulate</strong> and choose <strong>Calculate</strong>. This and <strong>Recalculate operations</strong> process <strong>all saved operations</strong> in tree order, including unchecked ones. The dialog reports progress. A failed operation stays pending. To recalculate one entry, right-click its card and choose <strong>Update toolpath</strong>.</p>
<p>Recalculation is unavailable while the app calculates a draft toolpath or searches for a cavity. Wait for the task to finish or cancel it. During longer calculations, follow the progress bar at the lower left. The active step appears below Cancel. After canceling, check which operations remain pending before exporting.</p>
<p>Before calculating 2D Roughing, recalculate any pending operations it depends on in tree order. With <strong>Previous operation</strong>, the height comes from the immediately preceding operation, even if unchecked. If you change that operation or the tree order, recalculate any finishing passes that use its height.</p>
<p>Resolve pending edits and apply entered orientation angles before starting a general recalculation. Then check the operation selection and <a href="#simulacao">cumulative removal</a>. Checkboxes control simulation and export. In 3D Roughing, <strong>Use stock from previous operations</strong> calculates against material predicted after all predecessors, including unchecked ones. Recalculate pending operations in tree order. Changing, removing or reordering a predecessor marks dependent REST operations for recalculation. With the option unchecked, each operation retains its strategy's own stock assumptions.</p>
<h2 id="operacoes-tempo">Estimated time and final file</h2>
<p>When a toolpath has been calculated, the card shows hours, minutes and seconds. The lower-right total sums all project operations, including unchecked ones; a current operation not yet added is shown separately. Timing accounts for the limits and acceleration of the <a href="#maquinas">applied machine</a>, direction changes, rapids and programmed pauses. Set the manual tool-change duration to include it. The <a href="#gcode">final file</a>, however, contains only checked operations.</p>`
},
{
 id:'geometria',title:'Silhouette, face and cavity boundaries',group:'Programming',
 summary:'Select connected areas, combine several regions, and understand the XY projection used in calculation.',
 html:`
<p>The <strong>Geometry</strong> tab bounds where the operation may work in X and Y. Depth is defined separately under <a href="#alturas">Heights</a>. Each operation owns its faces, cavities or tabs; there is no global selection that necessarily applies to later steps.</p>
{{diagram:geometria}}
<h2 id="geometria-modos">Area modes</h2>
<p>Calculation uses only the active area mode. You can select multiple faces or multiple cavities, but the two sets are not combined. When switching modes, inactive selections remain stored for editing.</p>
<table><thead><tr><th>Mode</th><th>Region used</th><th>When to consider it</th></tr></thead><tbody>
<tr><td>Entire stock</td><td>The setup stock's XY area.</td><td>When the strategy should cover all available area. Face Milling accepts its operation-specific external margins.</td></tr>
<tr><td>Entire part silhouette</td><td>Top projection of the STL.</td><td>Bound the operation by the shape seen from above without selecting individual faces.</td></tr>
<tr><td>Flat or curved faces</td><td>Union of the selected surfaces' projections.</td><td>Machine one or several parts of the model while preserving gaps between them.</td></tr>
<tr><td>Cavities</td><td>Connected openings detected with their internal islands.</td><td>Work inside one or several cavities using the same parameters.</td></tr>
</tbody></table>
<p>In <a href="#desbaste-2d">2D Roughing</a> and <a href="#contorno-externo">2D Contour</a>, <strong>Use entire silhouette</strong> displays the <strong>Silhouette side</strong> option. <strong>Inside</strong> works within the entire boundary; <strong>Outside</strong> works outside it. The choice is saved per operation and does not change zero or height. Inside does not mean selecting only holes.</p>
<p>2D Roughing starts inside the silhouette. Outside is bounded by the stock. 2D Contour starts outside. For an individual loop, select a supported face or a closed profile. Changing the side of the whole silhouette alone will not select its holes.</p>
<p>First decide which region to remove. On STEP, click the visible floor around an island to select the pocket. For a contour, click a face and choose the highlighted loop you need. If a face cannot be identified, review the boundary before proceeding. See <a href="#modelo-cad">STEP selection by operation</a>.</p>
<h2 id="geometria-faces">Selecting flat or curved faces</h2>
<ol>
<li>Open Geometry in the operation and click <strong>Select by Face</strong>.</li>
<li>On a mesh, click a surface to group connected triangles. For STEP, check the highlighted CAD face or loop. For a vector drawing, select the intended profiles or strokes.</li>
<li>Click other surfaces to add regions. Clicking an already selected region again lets you remove it.</li>
<li>Check the highlight and pink outline. Use <strong>Finish face selection</strong> or Esc to end selection.</li>
</ol>
<p><strong>Angle between triangles</strong> is measured in degrees, accepts 1° to 60°, and starts at 20°. Decrease it if the selection crosses a sharp edge into a neighboring face; increase it if selection stops halfway across a faceted curve. Changing this field affects subsequent clicks and preserves existing selections. STL has none of CAD's parametric face names or boundaries: selection is reconstructed from its triangles.</p>
<p>For a single part in XYZ, choose <strong>Standard roughing</strong> in 2D or 3D and use face selection to pick a recessed flat floor. A flat end mill can descend outside the stock and enter from the side if the floor reaches the stock edge without a margin and the planner verifies the opening and tool clearance. The original entry is kept on levels without verified clearance, with custom leads, in rest machining or with 3D engagement control. Simulate every level, including any helices, and check fixtures and machine travel beyond the part.</p>
<p>To drill a flat face later, add <strong>Simple drilling</strong> or <strong>Deep drilling</strong> with a twist drill after roughing in the same setup. Recalculate the sequence. Roughing can pass over a hole center only if the model confirms a complete cylindrical hole with matching center, diameter and Z limits. The cutter leaves the programmed allowance above the floor and keeps the roughing feed. Editing, removing or reordering the drilling operation may require recalculating roughing. Unchecking it for export does not change the physical sequence.</p>
<h2 id="geometria-cavidades">Selecting multiple cavities</h2>
<ol>
<li>Click <strong>Limit by cavity</strong>. The view changes to Top.</li>
<li>Click inside an opening. The app traces its connected outline while retaining internal islands.</li>
<li>Click other openings to include them. Clicking the same chain and height again removes that selection.</li>
<li>Check the cavity list and finish selection. All regions receive the operation's same tool and parameters.</li>
</ol>
<table><thead><tr><th>Cavity control</th><th>Behavior</th></tr></thead><tbody>
<tr><td>Next selection height: Automatic</td><td>Searches for the opening above the surface hit by the click.</td></tr>
<tr><td>Next selection height: Manual</td><td>Uses the specified Z plane to detect the next chain.</td></tr>
<tr><td>Silhouette Z above STL top · mm</td><td>0 is the STL top; negative values move down. This is the selection plane, not the lower machining limit.</td></tr>
<tr><td>Cavity list</td><td>Identifies selected regions and lets you remove one.</td></tr>
<tr><td>Clear all selections</td><td>Deletes this draft's faces and cavities, including those stored in the other mode; does not change other operations.</td></tr>
</tbody></table>
<h2 id="geometria-interpretar">Interpreting the drawing</h2>
<p>The pink outline is displayed on the stock top to make inspection easier. Its drawing height does not determine where the cutter cuts. Calculation uses the region's XY projection and offsets the tool center so its cutting volume fits inside the area. Regions smaller than the cutter or very narrow regions may produce no toolpath.</p>
<p>Selecting an inclined face does not turn the machine into a five-axis machine: hidden walls and undercuts still depend on access from above. A wall with no area in XY projection cannot, on its own, define a usable machining strip. Through holes and blind cavities may have different silhouettes; choose cavity mode when the opening is what matters.</p>
<p>After adding or discarding an operation, the next operation starts without selections. Editing a saved operation restores its regions. If the STL changes, the app attempts to recognize triangles and outlines that still exist; changes in shape, position or triangulation may require a new selection. Review flagged cards before recalculating.</p>`
},
{
 id:'alturas',title:'Heights, stock to leave and tolerance',group:'Programming',
 summary:'Distinguish G54 zero, cutting limits, safe Z, stepdown and geometric approximation.',
 html:`
<p>The <strong>origin</strong> specifies where zero coordinates are; the <strong>upper and lower lines</strong> define the permitted range for the tool tip while cutting. <strong>Safe Z</strong> is used for approaches and retracts. <strong>Stepdown</strong> divides an operation into intermediate levels. Changing one of these concepts does not replace configuring the others.</p>
{{diagram:alturas}}
<h2 id="alturas-campos">Upper and lower lines</h2>
<table><thead><tr><th>Field</th><th>Default</th><th>Interpretation</th></tr></thead><tbody>
<tr><td>Upper limit reference</td><td>Stock top</td><td>Can also use the STL top or bottom, or a custom G54 Z.</td></tr>
<tr><td>Upper offset · mm</td><td>0</td><td>Added to the reference. Positive raises the line; negative lowers it.</td></tr>
<tr><td>Bottom limit reference</td><td>STL model bottom</td><td>Sets the maximum tool tip depth. To cut below the stock in 3-axis 2D Contour, choose <a href="#contorno-externo-placa">Spoilboard</a>.</td></tr>
<tr><td>Lower offset · mm</td><td>0</td><td>Positive raises the bottom; negative cuts deeper, within permitted limits.</td></tr>
<tr><td>Penetration · mm</td><td>Blank</td><td>Enter a positive distance below the stock bottom. The minimum is 0.001 mm.</td></tr>
<tr><td>Custom Z (G54)</td><td>An alternative for either reference</td><td>The entered value is the desired Z coordinate relative to work zero, not the distance from the STL top.</td></tr>
<tr><td>View lines from the side</td><td>Command</td><td>Helps compare the range, part and stock without changing parameters.</td></tr>
<tr><td>Show Z limits</td><td>Initially checked</td><td>Shows or hides the cutting limits and safety plane without changing the toolpath.</td></tr>
</tbody></table>
<h2 id="alturas-exemplo">Reference example</h2>
<p>Consider a 10 mm tall STL with a 2 mm top margin and G54 zero at the stock top. The STL top is G54 Z−2 and its bottom is Z−12. To stop 1 mm above the bottom, choose <strong>STL model bottom + 1 mm</strong>: the lower line becomes G54 Z−11. <strong>Custom Z = −11</strong> defines the same height in this setup.</p>
<p>In <strong>Heights</strong>, set <strong>Safe height · mm</strong> to 10 in this three-axis example. The reference is the STL top, so the plane is G54 Z+8. Drilling uses <strong>Safe travel Z · mm</strong>. Verify that the retract clears the stock, upper limit and workholding. Changing G54 can change the displayed coordinate without changing the physical distance.</p>
<h2 id="alturas-camadas">Depth, steps and stock to leave</h2>
<table><thead><tr><th>Parameter</th><th>What it controls</th><th>Do not confuse with</th></tr></thead><tbody>
<tr><td>Maximum stepdown</td><td>Face Milling uses this limit for multiple passes. 2D Contour uses it for multiple passes and for vertical plunges per layer.</td><td>Total depth, checked against the tool's free length.</td></tr>
<tr><td>Wall step-up</td><td>Intermediate 3D Roughing passes after a main layer.</td><td>Main stepdown; zero disables step-ups.</td></tr>
<tr><td>Stock to leave</td><td>Material left for finishing. It adds height over surfaces; for contours it also offsets cutting away from edges.</td><td>Stock margins, which represent the starting material.</td></tr>
<tr><td>Stepover</td><td>XY distance between adjacent passes. If the stepover is too small to generate passes in 2D or 3D Roughing, calculation stops. The app leaves the value unchanged.</td><td>Tolerance or support-grid size.</td></tr>
</tbody></table>
<p>New 3D Parallel, 2D Roughing and 2D Contour operations start with zero stock to leave; 3D Roughing starts with 0.4 mm. Face Milling does not add stock to leave. Saved operations retain their programmed values.</p>
<p>In 2D Roughing, <strong>Finishing height → Previous operation</strong> uses the immediate predecessor's lowest actual cutting Z, adds the current stock to leave, and constrains the plane to the current range. Without a predecessor, it reports using the face, opening or STL top; if the predecessor is pending, it requires recalculation. This reference does not measure remaining material or remove model protection.</p>
<p>In 3D Roughing, the <a href="#adaptativo-3d-ligacoes">0.3 mm micro-lift</a> provides clearance for rapid links proven clear. It is a transfer movement, not another cutting layer or Wall step-up. It does not replace safe Z. Returning to cutting height uses the Plunge feed.</p>
<h2 id="alturas-faixa">Rules that affect the result</h2>
<p>The app rounds heights conservatively to the 0.001 mm resolution used in the G-code. In 2D Contour, a negative offset can extend into the bottom margin as far as the stock bottom. Select Spoilboard to go deeper. All extra Face Milling passes must fit within the programmed range.</p>
<p>Lowering the top limit can assume stock has already been cleared above it. An isolated preview does not generate the missing cut. A sequence normally starts with full stock. If its first operation uses rest machining, check the predicted starting stock. Face milling starts at the original stock top. Use its extra passes to remove more material. <a href="#simulacao">Simulation and finish inspection</a></p>
<h2 id="alturas-tolerancia">Tolerance and support grid</h2>
<p><strong>Toolpath tolerance</strong>, in the project unit, controls the target approximation of curves and the surface. Smaller values can generate more points and calculation work. The <strong>Support grid</strong> controls detection of regions, narrow details and some selection boundaries; reduce its spacing when a detail is not being found. Straight sections, such as those in Face Milling, do not need additional points merely because tolerance is reduced.</p>
<p>Tolerance is not stepover, does not change the STL triangles' size, and does not configure Mach3 G64. Consult the strategy chapter for its specific use and <a href="#solucao-problemas">Troubleshooting</a> when the range, tool or region produces no toolpath.</p>`
},
  {
    id: 'mcp-desktop', title: "MCP and AI assistants on desktop", group: 'Consulta',
    summary: "Connect a local AI client, control permissions and follow commands in identified projects.",
    html: `
<p>MCP lets a compatible AI assistant inspect Oficina CAM desktop and, when you allow it, program a project through structured commands. The assistant uses the tools published by the application; it does not need to click every field in the interface. The server runs on the same computer while Oficina CAM is open. The web version does not include this server.</p>
<figure><svg viewBox="0 0 760 155" role="img" aria-labelledby="mcp-desktop-fluxo-title mcp-desktop-fluxo-desc" xmlns="http://www.w3.org/2000/svg"><title id="mcp-desktop-fluxo-title">From assistant to CAM project</title><desc id="mcp-desktop-fluxo-desc">The AI client sends authenticated commands to the local server. Project commands identify the work, and the application validates changes before calculating CAM.</desc><g fill="#eaf3fb" stroke="#6a879a" stroke-width="2"><rect x="8" y="30" width="165" height="80" rx="8"/><rect x="200" y="30" width="165" height="80" rx="8"/><rect x="392" y="30" width="165" height="80" rx="8"/><rect x="584" y="30" width="165" height="80" rx="8"/></g><g fill="#18384c" font-family="system-ui,sans-serif" font-size="14" text-anchor="middle"><text x="90" y="62">AI client</text><text x="90" y="89">MCP commands</text><text x="282" y="62">Local server</text><text x="282" y="89">Key + permission</text><text x="474" y="62">Identified project</text><text x="474" y="89">Revision checked</text><text x="666" y="62">Oficina CAM</text><text x="666" y="89">Data and toolpaths</text></g><g stroke="#4381a6" stroke-width="3" fill="none"><path d="M177 70h17m-7-6 7 6-7 6 M369 70h17m-7-6 7 6-7 6 M561 70h17m-7-6 7 6-7 6"/></g></svg><figcaption>The AI client interprets your request; Oficina CAM validates and executes the available commands.</figcaption></figure>
<h2 id="mcp-desktop-chat">AI chat</h2>
<p>Open <strong>AI chat</strong> on the desktop toolbar. The external MCP server can stay off. Choose an installed assistant
marked ready before sending your first message. To switch later, choose <strong>New conversation</strong>.</p>
<p>This desktop-only panel looks for Codex and Claude Code. It also lists Antigravity, OpenCode, Mistral Vibe,
Grok, GitHub Copilot, Qwen Code and Goose with a warning that their tools may operate independently.</p>
<p>Use <strong>Add or edit model…</strong> for Ollama or LM Studio running on this computer, or for a service such as OpenAI
with your API key. Pick or type the model name and save. The operating system stores the key in its credential vault. Removing
the model leaves the key in place. Use <strong>Delete key</strong> to delete it.</p>
<p>For a compatible custom program, choose <strong>Add or edit assistant…</strong>. Enter the program and one argument per
line. Leave out passwords. Use only trusted programs. Assistants with a warning can use their own tools outside Oficina CAM’s
control.</p>
<p>Your message includes the project name, ID, revision and checked operations. The online assistant’s provider receives the
conversation and the project data it reads, including requested views. Local programs can also forward data.</p>
<ul>
<li>Every conversation starts in <strong>Read only</strong>. The assistant can inspect the project.</li>
<li>With <strong>Ask before each change</strong>, check the action, operation and values such as diameter and feed on the
card. Choose <strong>Allow</strong> or <strong>Deny</strong> before time runs out. Deny if a critical value is missing.</li>
<li><strong>Change without asking, with undo</strong> applies to this conversation only. The assistant can edit the project
and calculate toolpaths. Drafts, tab changes and simulation still require approval.</li>
</ul>
<p>During calculation, use <strong>Stop</strong> to interrupt the reply and its running calculation. If the reply has ended,
cancel in the progress window.</p>
<p>In the original tab, choose <strong>Undo changes</strong> beside the message, newest first. You can undo up to the last 8
messages with changes across conversations. A later project change blocks undo. Files already saved stay as written.
Recalculate toolpaths. Autosave pauses until you save manually.</p>
<p>The assistant can never export G-code or run the machine through Oficina CAM. Check the parameters and simulation before
releasing the program.</p>
<h2 id="mcp-desktop-ativar">Enable and connect</h2>
<ol>
<li>In the desktop app, click the gear and open <strong>MCP · AI assistants</strong>.</li>
<li>Select <strong>Enable MCP server</strong> and click <strong>Apply</strong>.
Oficina CAM connects to the supported assistants it finds.</li>
<li>If an app is missing, install and open it, then click <strong>Refresh status</strong>. Choose <strong>Connect</strong>
beside its name. This can also start the server with its saved permissions.</li>
<li><strong>Configured</strong> means the assistant has saved the settings. It does not indicate an active conversation.</li>
<li>Keep Oficina CAM open. Start a new conversation in the assistant and ask it to list your projects.</li>
</ol>
<p>Supported apps include Codex, Claude Code, Claude Desktop, Cursor, VS Code, Windsurf,
Zed, OpenCode, Gemini CLI, GitHub Copilot CLI, Muse Code and AtomCode.
Some assistants need a restart.</p>
<p><strong>Last call</strong> shows the last command the server received.</p>
<p>Click <strong>Disconnect</strong> to remove the settings from that assistant. This leaves the server in its current state.</p>
<p>To stop all external access, clear <strong>Enable MCP server</strong> and click <strong>Apply</strong>. The settings stay
saved. Enabling it again tries to connect detected apps again, including those you disconnected.</p>
<p>To use another local client, select <strong>Enable MCP server</strong> and click <strong>Apply</strong>.
Open <strong>Manual configuration</strong> and click <strong>Copy HTTP configuration</strong>.
Paste the settings into the client. Use the default port <code>49731</code> or the port you applied.</p>
<p>The key is required even in read-only mode. The server listens only on <code>127.0.0.1</code>; a client on the same computer can reach it. An AI service that runs its MCP connection on another server cannot reach this local address. Returned data is handled by your chosen client and AI provider.</p>
<h2 id="mcp-desktop-controles">Connection controls</h2>
<table><thead><tr><th>Control</th><th>Use</th></tr></thead><tbody>
<tr><td>Enable MCP server</td><td>Initially unchecked. Apply starts or stops local service.</td></tr>
<tr><td>Allow project changes</td><td>Initially unchecked. Enables commands that change projects, operations, selection or calculated results. It does not grant unrestricted file-system access.</td></tr>
<tr><td>Port</td><td>Local TCP port from 1024 to 65535. Only manual connections need the new address.</td></tr>
<tr><td>Refresh status</td><td>Checks the server and searches this computer for assistants again.</td></tr>
<tr><td>Local address</td><td>URL the client must use, including <code>/mcp</code>.</td></tr>
<tr><td>Show key / Hide key / Copy key</td><td>The key is initially hidden. Copy it only to the client that may access the application.</td></tr>
<tr><td>Generate new key</td><td>The new key replaces the old one. Update only manual connections. Connections made with the button still work.</td></tr>
<tr><td>Copy HTTP configuration</td><td>Copies the address and authentication to help register the server. It does not automatically install or configure another application.</td></tr>
</tbody></table>
<p>Settings and the key belong to this desktop installation. The key is not included in an OFCAM project or in <strong>Export settings</strong>. On another computer, configure the connection using that installation's key. The last-command indication helps you follow activity without showing its arguments.</p>
<h2 id="mcp-desktop-configuracao">Client configuration example</h2>
<pre><code>{
  "mcpServers": {
    "oficina-cam": {
      "type": "http",
      "url": "http://127.0.0.1:49731/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_KEY"
      }
    }
  }
}</code></pre>
<p>This is a generic example. Replace <code>YOUR_KEY</code> with the key shown in the application and use the configured port. Some clients use a different structure to register the URL and headers. The connection uses <a href="https://modelcontextprotocol.io/specification/2025-11-25/basic/transports" target="_blank" rel="noopener">MCP Streamable HTTP</a> with JSON responses. Opening the URL in a browser is not equivalent to connecting an MCP client.</p>
<h2 id="mcp-desktop-projetos">Projects, revisions and calculations</h2>
<p>Start with <code>get_status</code> and <code>list_projects</code>, then use the returned <code>projectId</code> in <code>get_project</code>. Names may repeat; the identifier distinguishes tabs. Reading an inactive project's snapshot is allowed. Project changes target the active tab only: use <code>activate_project</code> explicitly when needed. An addressed request is never redirected to whichever project happens to be open. <code>capture_view</code> also requires the identified project to be active.</p>
<p>Before changing a project, read its current <code>revision</code> and send that value as <code>expectedRevision</code>. Read it again after changes. If the user or another command has already modified the work, a stale revision is rejected: query the project and review the action. Do not repeat an edit with invented numbers. Pending interface edits, calculations and other activities can block incompatible commands until they finish or are canceled.</p>
<p><code>calculate_operations</code> starts work and returns <code>jobId</code>; poll <code>get_job</code> until its state changes from <code>running</code> to <code>completed</code>, <code>failed</code> or <code>cancelled</code>. All requested toolpaths are applied together. If a calculation fails, the project changes or you use <code>cancel_job</code>, the job publishes nothing.</p>
<h2 id="mcp-desktop-recursos">Available commands</h2>
<table><thead><tr><th>MCP command</th><th>Use and permission</th></tr></thead><tbody>
<tr><td><code>get_status</code> / <code>list_projects</code></td><td>Read readiness, activity and open projects with their identifiers and revisions.</td></tr>
<tr><td><code>get_project</code></td><td>Reads the identified project's model, setup, operations and results, including an inactive tab. It does not return the mesh or private computer paths.</td></tr>
<tr><td><code>get_libraries</code> / <code>get_operation_schema</code></td><td>Read libraries and the strategy's parameters, units and defaults. Shared libraries are not edited through MCP. Library queries accept <code>kind</code>, <code>offset</code> and <code>limit</code> for pagination, with at most 100 records per group per page.</td></tr>
<tr><td><code>create_project</code></td><td>Creates an independent tab without a saved file, preserving existing work. Requires changes to be allowed.</td></tr>
<tr><td><code>activate_project</code></td><td>Explicitly activates the identified tab after checking its revision. Requires changes to be allowed; incompatible activities prevent switching.</td></tr>
<tr><td><code>import_stl</code></td><td>Accepts a name and base64 STL content. Requires changes to be allowed. Replacing the existing model requires <code>replaceExisting: true</code>; it preserves programming and invalidates toolpaths when geometry changes.</td></tr>
<tr><td><code>update_setup</code></td><td>Changes stock, G54 origin, absolute XYZ rotation, name or applied machine. Requires changes to be allowed. Geometry changes leave dependent toolpaths pending.</td></tr>
<tr><td><code>add_operation</code> / <code>update_operation</code></td><td>Add or edit validated parameters, with tool and preset selection. Require changes to be allowed. Adding does not calculate the toolpath; editing does not change an existing strategy type.</td></tr>
<tr><td><code>remove_operation</code></td><td>Removes exactly the identified operation and invalidates affected dependencies. Requires changes to be allowed.</td></tr>
<tr><td><code>reorder_operations</code> / <code>select_operations</code></td><td>Reorder the sequence or select the operations shown, simulated and exported. Require changes to be allowed. Reordering receives every ID once, in the intended order.</td></tr>
<tr><td><code>calculate_operations</code></td><td>Starts a calculation task and returns <code>jobId</code>. Without <code>operationId</code>, recalculates the sequence; with it, requests one operation. Requires changes to be allowed.</td></tr>
<tr><td><code>get_job</code> / <code>cancel_job</code></td><td>Use <code>jobId</code> in the session that started the job. Cancelling requires write permission and preserves the previous toolpaths.</td></tr>
<tr><td><code>export_gcode</code></td><td>Returns <code>NC_ACCESS_DENIED</code>.</td></tr><tr><td><code>export_project</code></td><td>Creates an OFCAM copy. Export projects with custom posts in the application.</td></tr>
<tr><td><code>read_artifact</code></td><td>Reads text chunks of an immutable export using its <code>artifactId</code>.</td></tr>
<tr><td><code>capture_view</code></td><td>Returns a PNG of the active project's 3D view. It is an application preview, not a measurement of the machined part.</td></tr>
<tr><td><code>set_view</code></td><td>Selects isometric, top, side or fit camera view. Requires changes to be allowed; it does not rotate the machining setup.</td></tr>
<tr><td><code>show_simulation</code> / <code>close_simulation</code></td><td>Open simulation of selected calculated operations or restore the original view. Require changes to be allowed. <code>play: true</code> starts playback; opening simulation is not a completed program verification.</td></tr>
</tbody></table>
<p>The <code>tools/list</code> catalog provides exact schemas. Internal names remain English in every interface language. For <code>operation</code>, use <code>face</code> (Face Milling), <code>rough</code> (Layer Roughing), <code>adaptive3d</code> (3D Roughing), <code>contours2d</code> (2D Roughing), <code>profile2d</code> (2D Contour) or <code>parallel</code> (3D Parallel). Consult the strategy schema before sending specific fields.</p>
<p>Values use CAM units: dimensions and tolerances in millimeters, feeds in mm/min, angles in degrees and spindle speed in rpm. <code>toolId</code> identifies the library record; <code>toolNumber</code> is the operation's T number. A <code>presetMaterial</code> applies the matching tool/strategy preset, and any accompanying <code>parameters</code> fields override the resulting values. An AI request does not turn initial values into cutting conditions validated for your machine.</p>
<p>Face boundaries can use triangle IDs; a cavity selection must already exist in the project. MCP does not invent cavity chains or offer interactive selection of every CAD entity. Inspect regions in the 3D view. Operations retain their own tool parameters, and libraries remain shared and accessible through MCP for inspection only.</p>
<p>One possible sequence is to query status and projects, explicitly activate the intended job, read its revision, inspect the strategy schema, add an operation and track its calculation. Then request simulation or a view capture and review the result. MCP does not send commands to a CNC, start the spindle or execute the program on the machine.</p>
<p>Review and export NC locally. Allowing project changes or choosing a <code>postProcessor</code> (<code>mach3</code>, <code>grbl</code>, <code>linuxcnc</code>) never grants access to NC. Changing MCP settings or rotating the key invalidates previous artifact IDs.</p>
<h2 id="mcp-desktop-arquivos">Import and chunked exports</h2>
<p><code>import_stl</code> accepts <code>dataBase64</code> containing binary or ASCII STL up to 25 MiB before encoding. Importer limits and normalization still apply. There is no local-path argument: the client supplies the content. For work exceeding the AI client's message limit, import the STL through the interface and use MCP with the already open project.</p>
<p>For each copy, approve the requesting MCP client, project and revision in the desktop prompt before it expires. The copy includes CAD and every setup. Project changes alone never grant access. Editing or closing the project invalidates the copy.</p><p><code>export_project</code> returns metadata and an <code>artifactId</code>. Use <code>read_artifact</code> starting at offset zero, concatenate text in the received order and continue at <code>nextOffset</code> until <code>eof</code>. Offsets and lengths count UTF-8 bytes; each read is at most 65,536 bytes and preserves complete character boundaries. Do not count visible characters to invent the next offset.</p>
<p>Artifacts are immutable in-memory copies, not files saved by Oficina CAM. They expire after 30 minutes; the cache holds at most four artifacts and 128 MiB and may evict older ones. If an artifact expired or was evicted, export again and read the new identifier from the beginning. The client is responsible for writing content to a file. Exporting OFCAM through MCP does not bind an autosave destination; use Save project in the interface for that. Each export is limited to 64 MiB; for larger files, use the interface's export dialog.</p>
<h2 id="mcp-desktop-problemas">When a connection or command fails</h2>
<table><thead><tr><th>Situation</th><th>What to check</th></tr></thead><tbody>
<tr><td>Connection refused or server disabled</td><td>Keep desktop open, enable the server, apply and use Refresh status. Check the port and complete address.</td></tr>
<tr><td>Port occupied</td><td>Choose a free port and click Apply. Update only manual connections.</td></tr>
<tr><td>Authentication rejected</td><td>For manual connections, check the Bearer header and use the current key.</td></tr>
<tr><td>Changes not allowed</td><td>Enable Allow project changes only when you want the client to perform those actions; queries do not need this permission.</td></tr>
<tr><td>Outdated project, revision or task</td><td>List and query the project or task again. Do not silently switch to another job or assume a calculation finished.</td></tr>
<tr><td>Application busy or edit pending</td><td>Finish, save or discard the edit through the interface, or wait for the current activity. Then query state again.</td></tr>
</tbody></table>
<p>MCP and the <a href="#solidcraft-desktop">SolidCraft connection</a> are separate features. The CAD connection updates the mesh; MCP makes Oficina CAM commands available to the assistant. Having a link does not authorize the assistant to model in SolidCraft. Both features respect CAM tabs and working state.</p>`
  },
{
 id:"preparacao-imagens",title:"Image import and preparation",group:"Project and setup",
 summary:"Use the same PNG or JPEG to create an editable relief, a Photo V-Carve operation or a vector drawing.",
 html:`<p>In <strong>Import model</strong>, open a PNG, JPG or JPEG up to 25 MB and 32 megapixels. <strong>Import image</strong> opens on <strong>3D Relief · Editor</strong>. Set the crop in pixels, measuring Y from the top. Set the width or height in the project unit. The other dimension follows the crop proportions. Switch tabs to compare previews. The project changes only when you confirm. <strong>Cancel</strong> leaves it untouched.</p>
<p>Use a height map for a shaped surface, <a href="#photo-vcarve">Photo V-Carve</a> for parallel grooves in flat stock, or <strong>Vectorize drawing</strong> for selectable paths. Processing runs locally. On the web, local contrast loads OpenCV on demand.</p>

<h2 id="imagem-relevo">From tones to a relief</h2>
<ol>
<li>Choose <strong>Grayscale</strong> for a prepared height map. White gives the greatest height and black lies at the base. Inverting swaps the tones. Fully transparent pixels start at the base. <strong>Balanced</strong> adjusts the tones of an ordinary image. Shadows and highlights in a photograph may become unwanted cuts or bumps.</li>
<li>Set the base thickness and relief range. A 2 mm base and a 3 mm range give up to 5 mm total height. Image height is the Y dimension. Inspect the 3D preview under different light angles. Changing the light or stock material only affects the view.</li>
<li>Paint in the relief or height view. Keys 1–4 select <strong>Raise</strong>, <strong>Lower</strong>, <strong>Smooth</strong> and <strong>Invert</strong>. Adjust <strong>Radius</strong> and <strong>Strength</strong>. Try <strong>Invert detail only</strong> to reverse texture while keeping the local volume. Undo a stroke or compare with <strong>Unedited</strong>.</li>
</ol>

{{screenshot:relief}}
<p>Finish cropping and inverting before painting. If you change either later, <strong>Recalculate relief</strong> discards edits and history for that crop. <strong>Keep edits</strong> restores the previous crop and inversion.</p>
<p><strong>Export PNG</strong> saves a 16-bit height map. <strong>Export STL</strong> uses the editor grid, up to 1,025 points on the longer side. <strong>Create relief</strong> builds the CAM model with up to 250,000 triangles. Check small details again and plan a <a href="#paralelo-3d">3D Parallel</a> finish. Save as .ofcam to reopen the model with <strong>Edit relief</strong>.</p>

<h2 id="vetor-desenho">Vectorize logos and drawings</h2>
<p>In <strong>Vectorize drawing</strong> choose <strong>Logo or drawing</strong>. Use <strong>Original</strong> for manual threshold control, <strong>Automatic threshold</strong> for a single suggested threshold or <strong>Adaptive paper cleanup</strong> for uneven lighting. Transparent pixels form the background. Check the minimum speck area in mm² at the final size.</p>
<ul>
<li><strong>Edges (V-Carve)</strong> creates closed outlines. Compare <strong>Original</strong>, <strong>Faithful</strong> for shaded edges and <strong>Compact</strong> for fewer segments. Check the opening in an O before <strong>Create outlines</strong>.</li>
<li><strong>Centerline (Trace)</strong> follows a pen stroke. Compare <strong>Original</strong> with <strong>Refined</strong>, which uses both edges to refine the center. Inspect junctions and tips before pruning short branches. <strong>Show in preview</strong> can overlay both results. Choose the output separately under <strong>Send to project</strong>.</li>
</ul>

{{screenshot:vector}}

<h2 id="vetor-foto">Simplifying a photo</h2>
<p>Choose <strong>Photo: simplify first</strong> and <strong>Mixed</strong>. <strong>Trace light tones</strong> starts checked for this profile. Clear it to trace dark tones. Each profile remembers its setting. Start with a 384 px grid, response cutoff 6.5 and cleanup 10. Raise the cutoff to remove faint marks. Cleanup may remove specks and fill holes. Set a focus area on the subject or use <strong>Reset Mixed</strong> to start over.</p>
<p><strong>Fine bands</strong> separates small details. <strong>Local contrast (OpenCV)</strong> finds marks darker than their surroundings. With <strong>Tone reduction</strong> select the tone to carve. <strong>Four layered tones</strong> is a preview only. Trace profiles follow brightness edges and may outline both sides of a wide stroke. <strong>Tonal hatching</strong> adds parallel lines. Check total length and entries before <strong>Create strokes</strong>.</p>

<h2 id="vetor-conferencia">Check the result at final size</h2>
<p>Zoom in and enable <strong>Show narrow and removed details</strong>. Red marks removed specks or branches. Yellow marks details that may be too narrow for the grid or the flat tip of the comparison bit. <strong>Compare V-Carve alternative</strong> can propose a coarser grid. Review changed holes and islands before applying it. This estimate cannot guarantee a valid toolpath.</p>
<p>Confirm to create a drawing. Select its geometry in <strong>V-Carve</strong> or <strong>Trace</strong>. Save the .ofcam project to retain the original image and settings. To edit, click the model in the tree and choose <strong>Edit vectorization</strong>. After <strong>Apply changes</strong>, reselect changed profiles and recalculate before simulation or export.</p>
`
}
];
