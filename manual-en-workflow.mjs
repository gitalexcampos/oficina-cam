// Complete English edition; stable Portuguese anchors keep existing links valid.
export const workflowChapters = [
{
 id:'inicio',title:'Getting started',group:'Start here',
 summary:'From STL to saved project: a straightforward sequence for programming, checking and exporting.',
 html:`
<p>Oficina CAM prepares toolpaths for a three-axis XYZ CNC machine from an STL model. Define the setup, choose tools and operations, inspect simulated material removal, and export a Mach3 program. Calculations run in your browser; importing a part does not upload your STL to GitHub.</p>
<p>A new installation defaults to English. An explicitly saved language preference is retained. Use the selector beside <strong>Documentation</strong>, the startup dialog or <strong>Application settings</strong> to choose English, Portuguese or Spanish; documentation is also available in all three languages. In the startup dialog, select “Do not show this window next time” if you prefer to enter the app directly. To show it again, open the gear to the right of GitHub and enable <strong>Show startup window on opening</strong>.</p>
{{screenshot:workspace}}
<h2 id="inicio-primeiro-trabalho">Your first job</h2>
<ol>
<li><strong>Choose how to begin.</strong> In the startup dialog, <strong>Start without saving</strong> opens an example part. To work in a file from the beginning, use <strong>Create and save a project</strong>, enter a name, and choose the destination for the <code>.ofcam</code> file.</li>
<li><strong>Import the STL.</strong> In the browser, <strong>Import STL</strong> opens the file picker directly. On desktop, choose From computer or From SolidCraft. Once loaded, use Configure STL to review the model and orient the part. Check the X × Y × Z dimensions in the upper-left corner of the view.</li>
<li><strong>Orient the part.</strong> The face the tool will access must point upward. Enter rotations or use the 90° buttons and apply the orientation. Rotating the camera with the mouse does not change the setup.</li>
<li><strong>Define stock and origin.</strong> Under <strong>Setup</strong>, adjust the margins and choose the G54 zero. You can select a point on the top or bottom of the stock. See <a href="#bloco-origem">Stock and origin</a> to distinguish the STL reference from the machine reference.</li>
<li><strong>Create an operation.</strong> Click a strategy icon in the top toolbar. Use <strong>Passes</strong> to choose the cutter, preset and parameters. Also review <strong>Tool</strong>, <strong>Geometry</strong> and <strong>Heights</strong>.</li>
<li><strong>Calculate and add.</strong> Click <strong>Calculate toolpath</strong> inside the panel. Inspect the result and use <strong>Add operation</strong> to store this step in the tree. Calculating alone does not save the project.</li>
<li><strong>Build the sequence.</strong> Repeat for the other steps. A job can combine face milling, roughing, finishing and outside profiling. The choice and order depend on the part and workholding.</li>
<li><strong>Check and export.</strong> Check the desired operations, run the <a href="#simulacao">simulation</a>, and open <strong>Post-process</strong> to generate the <code>.tap</code> file. Also save the <code>.ofcam</code> file to continue programming later.</li>
</ol>
<h2 id="inicio-escolher-estrategia">Which strategy should you open?</h2>
<table><thead><tr><th>Goal</th><th>Chapter</th></tr></thead><tbody>
<tr><td>Skim the stock top or lower a flat face</td><td><a href="#faceamento">Face Milling</a></td></tr>
<tr><td>Remove material using lines at successive levels</td><td><a href="#desbaste-camadas">Layer Roughing</a></td></tr>
<tr><td>Rough using contours at several heights and reduce steps on walls</td><td><a href="#adaptativo-3d">3D Adaptive Clearing</a></td></tr>
<tr><td>Cover an accessible area at the finishing height</td><td><a href="#desbaste-2d">Flat Finishing</a></td></tr>
<tr><td>Cut inside or outside the complete silhouette, with optional tabs</td><td><a href="#contorno-externo">2D Contour</a></td></tr>
<tr><td>Finish a three-dimensional surface</td><td><a href="#paralelo-3d">3D Parallel</a></td></tr>
</tbody></table>
<h2 id="inicio-tres-arquivos">Three files, three purposes</h2>
<p><strong>STL</strong> is the part geometry. <strong>OFCAM</strong> is the editable project, containing the embedded STL and machining setup. <strong>TAP</strong> is the movement program for the CNC; it does not replace the project. Your personal <a href="#ferramentas">tool</a> and <a href="#presets">preset</a> libraries have their own JSON backups.</p>
<p>The initial values populate the interface; check your tool, material and setup. Simulation is a geometric preview and does not check workholding, the tool holder or machine travel. Each operation's chapter explains its calculation assumptions.</p>`
},
{
 id:'interface',title:'Understanding the interface',group:'Start here',
 summary:'Top toolbar, tree, parameter panel, 3D view, help and shortcuts.',
 html:`
<p>The screen has four areas: commands in the top toolbar, the project in the left tree, the central 3D view, and options in the right panel. Each command opens the corresponding context. The same button may close an already open panel; pending operation changes trigger a confirmation to add, update or discard them.</p>
<h2 id="interface-barra">Top toolbar commands</h2>
<table><thead><tr><th>Command</th><th>What it does</th></tr></thead><tbody>
<tr><td>New</td><td>Starts a project. If the current tab already contains work, creates another tab and preserves the previous project.</td></tr>
<tr><td>Open project</td><td>Selects an <code>.ofcam</code> file and restores its machining setup and embedded STL. Opens another tab when the current one already contains work.</td></tr>
<tr><td>Save project</td><td>Saves the project directly. The first save asks for a destination; later saves update the linked file when supported. The project name is stored inside the OFCAM and may differ from the filename.</td></tr>
<tr><td>Import STL / Configure STL</td><td>Without a model, opens the file picker in the browser or the From computer / From SolidCraft choice on desktop. After importing, opens the same panel as the model tree, with controls for its origin.</td></tr>
<tr><td>Setup</td><td>Opens Orientation, Origin and Stock, shared by all operations.</td></tr>
<tr><td>Tools / Presets</td><td>Opens this browser's reusable library records.</td></tr>
<tr><td>Operation icons</td><td>Starts a new operation with the selected strategy. Use the tree to edit an existing operation.</td></tr>
<tr><td>Calculate</td><td>Recalculates operations that have already been added. With an empty tree, it reports that there are no operations; calculate the draft inside its own panel.</td></tr>
<tr><td>Simulate / Post-process</td><td>Opens material-removal inspection and Mach3 program export.</td></tr>
</tbody></table>
<p>In the header, <strong>Documentation</strong> opens this manual in the language selected beside it. The GitHub icon links to the source code and project information. The gear to its right opens <strong>Application settings</strong>: library transfer, language, startup preferences, STL refresh and local recovery. Compact toolbar commands wrap onto additional rows when needed, without hiding commands.</p>
<h2 id="interface-atualizacoes">Updating the desktop application</h2>
<p>Starting with <strong>0.85.0</strong>, the button beside <strong>SpaceMouse</strong> displays the installed version. When the desktop app starts, it checks the latest stable release in the official GitHub repository. A newer release enables <strong>Update</strong>; this initial check does not install anything on its own.</p>
<ol><li>Finish calculations and save or discard pending operation and library edits.</li><li>Click the version button. If an update is available, the app checks the release again and attempts to save the project and settings before proceeding. Canceled or failed saving prevents installation.</li><li>Follow download, signature verification and installation progress. The package matches your operating system, architecture and installation type.</li><li>The app restarts after installation. If automatic restart fails, use <strong>Restart application</strong>. The operating system may request permission or an administrator password to install, particularly for DEB packages.</li></ol>
<p>A successful check with no newer version reports that you are using the latest available version. A connection or server error appears as a failed check, never as confirmation that you are current. This feature is available in Windows NSIS/MSI, Linux AppImage/DEB and macOS Apple Silicon/Intel desktop installations; it is absent from the browser app. Update signatures are verified before installation and are separate from operating-system signing/notarization.</p>
<p><strong>Version 0.84.0 and earlier need a one-time manual installation of 0.85.0 or later</strong> using the <a href="https://github.com/gitalexcampos/oficina-cam/releases" target="_blank" rel="noopener">GitHub installers</a>. Then use the new button for future releases. Keep your OFCAM files and settings backups for transfer and recovery; local data remains separate from installed application files.</p>
<h2 id="interface-arvore">Project tree</h2>
<p><strong>Models</strong> opens the STL commands; <strong>Stock and orientation</strong> and <strong>G54 origin</strong> lead to the setup. Each operation card shows its name, type, tool, result and estimated time when calculated. Use the arrows to change the order, <strong>Edit</strong> to open the parameters, and <strong>×</strong> to remove the step.</p>
<p>An operation's checkbox controls its displayed toolpath and inclusion in simulation and export. You can check several operations. Clicking its name to edit it does not check or uncheck it. The right-click menu offers <strong>Update toolpath</strong>; on models, it offers <strong>Update model</strong>. From the keyboard, use <strong>Shift+F10</strong> on the item.</p>
<h2 id="interface-painel">Operation tabs</h2>
<table><thead><tr><th>Tab</th><th>Contents</th></tr></thead><tbody>
<tr><td>Passes</td><td>Strategy, library selection, preset, tolerance, spacing and operation-specific adjustments.</td></tr>
<tr><td>Tool</td><td>Cutter geometry and dimensions, feeds, RPM, cutting references and safe Z.</td></tr>
<tr><td>Geometry</td><td>XY area, faces, cavities or, for outside profiling, silhouette and tabs.</td></tr>
<tr><td>Heights</td><td>Upper and lower lines that bound the cut.</td></tr>
</tbody></table>
<p>The panel footer groups the name, T number, calculation and operation-saving controls. A saved operation shows only its strategy name instead of the full selector. <strong>Manage library</strong> and <strong>Preset library</strong> offer <strong>Back to operation</strong> when opened from an operation.</p>
<h2 id="interface-vista">3D view and help</h2>
<p>Drag with the <strong>left mouse button</strong> to rotate the camera and with the <strong>right button</strong> to pan; the wheel controls zoom. <strong>3D</strong>, <strong>Top</strong>, <strong>Side</strong>, <strong>Fit</strong> and the orientation cube help frame the view. These controls do not change the part, zero or program. Displayed dimensions are X × Y × Z, in millimeters.</p>
<p>Keep the pointer still over a field or icon for about 1.5 seconds to open its explanation. Keyboard focus can also display help. <strong>Esc</strong> closes the popup. Tabs support the arrow keys, Home and End. The legend uses red for helix/ramp, green for cutting and yellow for transfers. See <a href="#simulacao">Simulation and navigation</a> for SpaceMouse and inspection controls.</p>`
},
{
 id:'projetos',title:'Projects, saving and recovery',group:'Project and setup',
 summary:'What OFCAM stores, how to move your work to another PC, and how automatic protection works.',
 html:`
<p>The <code>.ofcam</code> file contains the job's editable data and the embedded STL. To continue on another computer, take that file with you; the original STL is only needed again when you want to check for an external model update.</p>
<h2 id="projetos-abas">Multiple projects in tabs</h2>
<p><strong>New</strong>, to the left of <strong>Open</strong>, starts another project. If the current tab already contains work, New and Open project create another tab. Click a tab title to return to that project: each keeps its own model, setup, operations, draft parameters, calculated paths, file destination and autosave state. Switching tabs does not require recalculating valid paths. Tool, machine and preset libraries remain shared application settings.</p>
<p>A tab's <strong>×</strong> closes only that project. If it has unsaved changes, choose <strong>Save</strong>, <strong>Discard</strong> or <strong>Cancel</strong>. Canceling or failing to save keeps the tab open. Finish or cancel a calculation or file operation before switching projects.</p>
<p>Each project has its own recovery copy. Under <strong>Application settings → Project and recovery</strong>, use the local-copy selector to choose the job to recover. Recovering another copy preserves the current project in its tab. Switching tabs keeps results in memory; reopening a saved OFCAM still requires the recalculation described below.</p>
<h2 id="projetos-inicio">Startup options</h2>
<table><thead><tr><th>Option</th><th>Result</th></tr></thead><tbody>
<tr><td>Start without saving</td><td>Opens the example model and leaves automatic protection disabled until the first save. Esc has the same effect when no settings import is being reviewed.</td></tr>
<tr><td>Open existing project</td><td>Selects an existing OFCAM file. Canceling the picker or encountering an invalid file keeps the startup dialog open with the corresponding message.</td></tr>
<tr><td>Create and save a project</td><td>Accepts a name and immediately asks for the file destination. If saving is canceled, the entered name is retained.</td></tr>
<tr><td>Recover local copy</td><td>Restores the copy available in this browser. The option is unavailable when no accessible recovery copy exists.</td></tr>
<tr><td>Import settings</td><td>Opens a settings JSON exported from another computer, previews tools, machines and presets, and replaces settings only after Apply import. The startup dialog remains open.</td></tr>
</tbody></table>
<h2 id="projetos-conteudo">What travels with the project</h2>
<table><thead><tr><th>Stored in OFCAM</th><th>Separate or recalculated</th></tr></thead><tbody>
<tr><td>Embedded STL mesh, part name and orientation</td><td>The authorized link to the original file depends on this browser.</td></tr>
<tr><td>Stock margins, origin and axis directions</td><td>Does not physically set or measure the CNC zero.</td></tr>
<tr><td>Operations, order, selection, parameters and data for the tools used</td><td>The complete tool library is not transferred.</td></tr>
<tr><td>Faces, cavities, manual tabs and the current draft</td><td>Regions may require review after the STL changes.</td></tr>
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
<li>The JSON contains the <strong>tool, machine and preset libraries</strong>, language and startup-window preference. Transfer this file to the other computer.</li>
<li>At the destination, use the <strong>Import settings</strong> card in the startup dialog or the same command in the gear. Choose the JSON and review the preview counts before applying it.</li>
<li><strong>Apply import</strong> replaces those local libraries rather than merging them. Cancel to keep them, or export them first if you want a backup.</li>
</ol>
<p>Importing settings at startup does not create, open or recover a project. The typed name is preserved. Other actions wait while the file is read or applied. During the preview, <strong>Cancel</strong> or <strong>Esc</strong> abandons only the import and keeps the startup dialog open. Applying updates the language and startup preference; then choose how to start your job.</p>
<p>The open project retains its operations, tool parameters and applied machine. The settings backup does not contain your STL, projects, recovery copy or file-access permissions. Transfer the <code>.ofcam</code> as well to move a machining job. Presets without a matching tool are flagged in the preview and retained for when that tool becomes available.</p>
<p>The same panel lets you change language, enable <strong>Show startup window on opening</strong>, <strong>Update current STL</strong> and <strong>Recover local copy</strong>. STL refresh follows the model panel's rules: unchanged geometry keeps paths; changed geometry requires recalculation.</p>
<p>The format accepts projects up to 40 MB and up to 20 operations. If a message says saving failed, keep the session open, correct the reported condition, and use Save as or download a copy. A calculated toolpath, an added operation and a saved project are three different steps.</p>`
},
{
 id:'modelo',title:'STL and part orientation',group:'Project and setup',
 summary:'Import, orient, update and export the embedded mesh without confusing the part with the camera.',
 html:`
<p>The STL supplies the triangles used for CAM calculations. The app accepts binary or ASCII STL and interprets coordinates in millimeters. Because the format provides no reliable unit for this workflow, check the displayed size before programming. If the model has the wrong scale, adjust it in the software that created the STL and export it again; Oficina CAM has no scaling tool.</p>
<h2 id="modelo-importar">Importing and checking</h2>
<ol>
<li>Click <strong>Import STL</strong>. In the browser, select the file directly; on desktop, choose From computer for a file or From SolidCraft for a CAD body.</li>
<li>Check the name, X × Y × Z dimensions and face count.</li>
<li>Adjust orientation in the panel opened after importing.</li>
<li>Define margins and origin, then create the operations.</li>
</ol>
<p>Import accepts files up to 25 MB and 250,000 triangles. The model must have valid dimensions on all three axes, at least 0.001 mm and no greater than 2,000 mm. The importer repositions the mesh: minimum X and Y become zero, and the highest STL point becomes Z0. This does not mean the machine's G54 zero must be at that point.</p>
<p>With a model loaded, the command becomes <strong>Configure STL</strong>. This command and clicking the model in the tree open the same panel, always for the active project tab. Its controls follow the model's origin: a computer file or a SolidCraft link. <strong>Orient part</strong> opens orientation; Export STL retrieves the embedded mesh. The browser keeps direct file import, without a CAD source selector.</p>
<h2 id="modelo-orientacao">Orientation controls</h2>
<table><thead><tr><th>Field or command</th><th>Unit / initial value</th><th>Use</th></tr></thead><tbody>
<tr><td>X, Y and Z rotation</td><td>Degrees; 0° for the imported STL</td><td>Defines absolute angles relative to the original mesh. They are applied in X → Y → Z order.</td></tr>
<tr><td>−90° / +90°</td><td>Increment per axis</td><td>Performs a quarter turn and applies the setup.</td></tr>
<tr><td>Apply orientation</td><td>After entering angles</td><td>Transforms the mesh used for calculation and adjusts the stock while retaining its margins.</td></tr>
<tr><td>Restore original orientation</td><td>Returns to 0°, 0°, 0°</td><td>Returns to the input orientation without accumulating successive rotations.</td></tr>
</tbody></table>
<p>Example: a 180° rotation around X may suit the geometry when you want the other side facing upward. After applying it, check Z+, the dimensions and zero position again. The app does not move A, B or C rotary axes; the part must be physically mounted in the programmed orientation.</p>
<p>Entering an angle leaves a pending orientation and prevents calculation until it is applied. Changing the setup marks existing toolpaths for recalculation. Recognizable selections are retained, but tilting can invalidate cavities and tabs defined in the XY plane. The camera remains independent: dragging the image only changes how you view the same setup.</p>
<h2 id="modelo-atualizar">Updating the linked file</h2>
<p>For an STL imported from the computer, click Configure STL or the model in the tree and use <strong>Update model</strong>, also available in the right-click menu. The app attempts to reread the previously authorized STL. If the geometry is unchanged, it keeps the toolpaths; if it changed, it updates the mesh, attempts to preserve recognizable regions and leaves operations pending. The same panel offers Export STL and Orient part.</p>
<p>When no link is available, the file no longer exists, or the browser cannot reopen it, you will need to locate the STL. Denied permission may require authorizing the file again. This access depends on the browser and does not transfer freely to another PC in the OFCAM file. Canceling the picker or a read failure preserves the current work.</p>
<h2 id="modelo-solidcraft">SolidCraft integration on desktop</h2>
<p>Use <strong>Import STL → From SolidCraft</strong> to connect both applications on the same computer. The connection reads one body from the active document; it does not edit the SolidCraft design. The web version has no connector and continues to open the STL file picker directly.</p>
<figure><svg viewBox="0 0 760 150" role="img" aria-labelledby="modelo-solidcraft-fluxo-title"><title id="modelo-solidcraft-fluxo-title">From CAD body to CAM project</title><desc>The body in the active SolidCraft document updates the embedded mesh of the active CAM tab; changes require reviewing and recalculating operations.</desc><g fill="#e9f2fa" stroke="#66869e" stroke-width="2"><rect x="10" y="20" width="218" height="90" rx="10"/><rect x="270" y="20" width="218" height="90" rx="10"/><rect x="530" y="20" width="218" height="90" rx="10"/></g><path d="M234 65h28m-8-7 8 7-8 7M494 65h28m-8-7 8 7-8 7" fill="none" stroke="#367bb0" stroke-width="3"/><g fill="#183347" text-anchor="middle" font-family="sans-serif" font-size="17"><text x="119" y="54">SolidCraft</text><text x="119" y="82">Active document + body</text><text x="379" y="54">Embedded STL</text><text x="379" y="82">Active CAM tab</text><text x="639" y="54">Operations</text><text x="639" y="82">Review and recalculate</text></g></svg><figcaption>The link updates geometry; machining is programmed in the CAM project.</figcaption></figure>
<h3 id="modelo-solidcraft-conectar">Choosing the body and controlling the link</h3>
<ol>
<li>Open the part in SolidCraft and keep its tab active. If the connection is unavailable, enable <strong>Preferences → Assistant → Agents through MCP → Let AI agents connect</strong>, as described in the <a href="https://github.com/tangency-labs/solidcraft/blob/main/docs/control-protocol.md" target="_blank" rel="noopener">official SolidCraft protocol</a>.</li>
<li>In Oficina CAM desktop, open <strong>Import STL → From SolidCraft</strong>, use Find documents and select the required body. To choose a body in another document, activate that tab in SolidCraft first.</li>
<li>Use Import and link. Check dimensions, orientation, stock and G54 zero. The button becomes Configure STL. It and the model tree open the same link configuration panel.</li>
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
<h3 id="modelo-solidcraft-sincronizar">Synchronization, tabs and recalculation</h3>
<p>Only the active CAM project tab synchronizes. Each tab keeps its own body, link and mesh; inactive tabs do not receive changes in the background. Updating also waits while CAM calculates, simulates or has a pending edit, and while another document is active in SolidCraft. Return to the desired CAM tab and the linked CAD document, and finish the pending activity to synchronize. A revision with unchanged geometry retains toolpaths. The application does not automatically switch to a same-named body when the original is deleted or recreated.</p>
<p>When geometry changes, machining parameters are retained. The app attempts to preserve recognizable face and cavity selections and flags the others for review. Also check orientation, stock, origin and limits before recalculating; the link does not automatically recalculate or run machining.</p>
<h3 id="modelo-solidcraft-reconectar">Reopening, transferring and connection limits</h3>
<p>The <code>.ofcam</code> retains the embedded mesh: you can close SolidCraft and continue working in CAM. For a saved CAD document, the link also stores an opaque identifier for that file. With automatic updates enabled, reopening SolidCraft or restoring the CAM project reconnects the same file and body when the match is unique, even if the session ID has changed. With automatic updates disabled, use Update now to reconnect that link manually. Matching names are insufficient. Unsaved documents, moved files, older links without this identifier or ambiguous matches require selecting and linking the body again. Credentials and full local paths are not saved in the project.</p>
<p>Transfer uses an STL mesh in millimeters with a requested tessellation deviation of <strong>0.01 mm</strong>. This value is independent of toolpath tolerance. It updates the mesh without an exact association to parametric CAD faces. Faces and cavities are retained only when their geometry can be recognized; other selections require review.</p>
<p>As with STL import, the mesh is repositioned to minimum X/Y at zero and its top at Z0, before CAM orientation. A global body translation in CAD does not move the machine zero. Changed part bounds can change this repositioning; check stock, heights and selections after updating.</p>
<h2 id="modelo-exportar">Exporting the embedded STL</h2>
<p><strong>Export STL</strong> in the model panel downloads the embedded mesh as binary STL. It exports the input geometry repositioned by the importer, <strong>before the CAM rotation</strong>. It excludes stock margins, G54 zero, toolpaths, machining tabs and the shape produced by simulated removal. Use it to recover geometry contained in a project; OFCAM remains the format for preserving the machining setup.</p>`
},
{
 id:'bloco-origem',title:'Stock and G54 zero',group:'Project and setup',
 summary:'Independent margins, points on the top and bottom, and the directions of the exported axes.',
 html:`
<p>Stock represents the starting material, and the origin defines how coordinates are expressed in the program. The sequence shares these settings. You may change the setup after creating operations, but their toolpaths must be recalculated.</p>
{{diagram:bloco-origem}}
<h2 id="bloco-origem-margens">Dimensions and margins</h2>
<table><thead><tr><th>Field</th><th>Default</th><th>What it adds</th></tr></thead><tbody>
<tr><td>X margin · mm</td><td>0</td><td>Material on each X side; 2 mm increases the overall dimension by 4 mm.</td></tr>
<tr><td>Y margin · mm</td><td>0</td><td>Material on each Y side, independently of X.</td></tr>
<tr><td>Top margin · mm</td><td>0</td><td>Material above the highest STL point.</td></tr>
<tr><td>Bottom margin · mm</td><td>0</td><td>Material below the STL base; does not move the part.</td></tr>
</tbody></table>
<p>For a 60 × 40 × 12 mm STL, margins X = 2, Y = 3, top = 1 and bottom = 2 produce <strong>64 × 46 × 15 mm</strong> stock. In the repositioned model coordinate system, that stock spans X−2 to X62, Y−3 to Y43, and Z−14 to Z+1. The dimensions remain visible in the 3D view.</p>
<p>The bottom margin does not automatically permit cutting below the STL. Strategies retain their depth limits; <a href="#contorno-externo">2D Contour</a> can use this margin for cutting out, while respecting the stock bottom. The <strong>external Face Milling margin</strong> serves another purpose: it extends only that operation's coverage and does not change these dimensions.</p>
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
<li>Use <strong>Choose directly in the 3D view</strong> in the panel or <strong>Set zero</strong> over the view.</li>
<li>Observe the nine points on the stock top and nine on its bottom. Rotate the camera if necessary to separate overlapping points.</li>
<li>Click the desired corner, midpoint or center. XY reference becomes the stock, and Z reference automatically changes to the chosen top or bottom.</li>
<li>Check the arrows and G54 summary before recalculating.</li>
</ol>
<p>In the preceding stock example, selecting the minimum top corner places zero in the model at X−2, Y−3, Z+1. The STL top is then at G54 Z−1. Selecting the stock bottom puts Z0 at −14 in model coordinates, making the STL top G54 Z+14. The part does not move: the reference changes.</p>
<p>Set the same reference on the machine. The app calculates and exports coordinates, but does not measure or automatically configure G54 in Mach3. See <a href="#alturas">Heights and limits</a> to distinguish zero, the cutting plane and safe Z.</p>`
},
{
 id:'operacoes',title:'Creating and organizing operations',group:'Programming',
 summary:'Drafts, editing, selection, recalculation and the order used by simulation and G-code.',
 html:`
<p>An operation stores a strategy, a copy of the tool data, cutting parameters, limits and its own selections. The tree groups these steps in execution order. The app supports up to twenty operations in a project.</p>
<h2 id="operacoes-criar">From programming to the tree card</h2>
<ol>
<li>Click the desired strategy in the top toolbar to open a draft.</li>
<li>Check the tool. New operations use T1 from the library; <a href="#paralelo-3d">3D Parallel</a> uses T2. If those records have changed, check the values actually populated.</li>
<li>Configure Passes, Tool, Geometry and Heights. Give the step an identifying name and check its T number.</li>
<li>Use <strong>Calculate toolpath</strong> inside the panel. Calculation displays progress and can be canceled; an incomplete result is not available for export.</li>
<li>Inspect the toolpath and click <strong>Add operation</strong>. It appears checked in the tree.</li>
</ol>
<p>You can leave a draft before calculating it. The confirmation lets you <strong>Add</strong> it with a pending toolpath, <strong>Do not add</strong>, or <strong>Continue editing</strong>. This prevents losing parameters you already entered, but a pending operation still needs calculation.</p>
<h2 id="operacoes-editar">Editing without changing the strategy</h2>
<p>Click the card or <strong>Edit</strong>. That operation's fields and selections are restored. The type stays fixed and appears as a compact name in the Passes tab. To use another strategy, create another operation from the top toolbar.</p>
<p>Changing parameters invalidates the editing result. Calculate and use <strong>Update operation</strong> to replace the stored version. <strong>Discard edits</strong> abandons the panel changes and retains the saved operation. When switching or closing panels, confirmation offers update, discard or continue. The project tool remains populated even if it is absent from the local library.</p>
<h2 id="operacoes-controles">Sequence controls</h2>
<table><thead><tr><th>Control</th><th>Effect</th></tr></thead><tbody>
<tr><td>Checkbox</td><td>Includes the step in toolpath display, simulation and export; does not remove it from the project.</td></tr>
<tr><td>Move up / Move down</td><td>Changes its position in the sequence. The program and simulation follow that order.</td></tr>
<tr><td>Edit</td><td>Loads parameters into the panel without changing the checked boxes.</td></tr>
<tr><td>Remove</td><td>Removes the operation. A previously saved project file is not an automatic undo for the session.</td></tr>
<tr><td>Right-click → Update toolpath</td><td>Recalculates only that operation with its saved parameters.</td></tr>
<tr><td>Recalculate operations</td><td>Appears when a result is pending and recalculates the entire sequence, including unchecked operations.</td></tr>
</tbody></table>
<h2 id="operacoes-recalculo">When to recalculate</h2>
<p>Editing origin, margins or orientation updates the shared setup and highlights cards whose toolpaths are no longer valid. Changing the STL also requires recalculation and may require reviewing Geometry. Opening an OFCAM restores parameters, but its toolpaths are always recalculated.</p>
<p>The top-toolbar <strong>Calculate</strong> button and <strong>Recalculate operations</strong> act on <strong>all saved operations</strong>, not only checked or pending ones. The progress dialog reports the current step and processed count. Errors leave the affected operation pending; messages indicate what to correct. Use the context menu to update just one operation.</p>
<p>Flat Finishing can depend on the height of the immediately preceding operation, even when unchecked. With the <strong>Previous operation</strong> reference, changes to that step or to tree order require recalculating dependent finishing operations. If the predecessor is pending, recalculate it first or use sequence recalculation.</p>
<p>Resolve pending edits and apply entered orientation angles before starting a general recalculation. Then check the operation selection and <a href="#simulacao">cumulative removal</a>. Checkboxes control simulation and export. In 3D Adaptive Clearing, <strong>Use stock from previous operations</strong> calculates against material predicted after all predecessors, including unchecked ones. Recalculate pending operations in tree order. Changing, removing or reordering a predecessor marks dependent REST operations for recalculation. With the option unchecked, each operation retains its strategy's own stock assumptions.</p>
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
<p>In <a href="#desbaste-2d">Flat Finishing</a> and <a href="#contorno-externo">2D Contour</a>, <strong>Use entire STL silhouette</strong> displays the <strong>Silhouette side</strong> option. <strong>Inside</strong> works within the entire boundary; <strong>Outside</strong> works outside it. The choice is saved per operation and does not change zero or height. Inside does not mean selecting only holes.</p>
<p>Flat Finishing starts with Inside and also accepts the face and cavity selections below. Its Outside mode is bounded by the stock. 2D Contour starts with Outside, uses the entire outline and offers tabs; it does not select separate faces or cavities. In 2D Contour, switching to Inside moves the channel inside the same outline without creating individual paths around holes.</p>
<h2 id="geometria-faces">Selecting flat or curved faces</h2>
<ol>
<li>Open Geometry in the operation and click <strong>Limit by faces</strong>.</li>
<li>Click the desired surface. The app groups connected triangles up to recognized sharp edges.</li>
<li>Click other surfaces to add regions. Clicking an already selected region again lets you remove it.</li>
<li>Check the highlight and pink outline. Use <strong>Finish face selection</strong> or Esc to end selection.</li>
</ol>
<p><strong>Angle between triangles</strong> is measured in degrees, accepts 1° to 60°, and starts at 20°. Decrease it if the selection crosses a sharp edge into a neighboring face; increase it if selection stops halfway across a faceted curve. Changing this field affects subsequent clicks and preserves existing selections. STL has none of CAD's parametric face names or boundaries: selection is reconstructed from its triangles.</p>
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
<tr><td>Lower limit reference</td><td>STL model bottom</td><td>Chooses the reference for the tool tip's maximum depth.</td></tr>
<tr><td>Lower offset · mm</td><td>0</td><td>Positive raises the bottom; negative cuts deeper, within permitted limits.</td></tr>
<tr><td>Custom Z (G54)</td><td>An alternative for either reference</td><td>The entered value is the desired Z coordinate relative to work zero, not the distance from the STL top.</td></tr>
<tr><td>View lines from the side</td><td>Command</td><td>Helps compare the range, part and stock without changing parameters.</td></tr>
<tr><td>Show Z limits</td><td>Initially checked</td><td>Controls only the visibility of the blue and orange lines.</td></tr>
</tbody></table>
<h2 id="alturas-exemplo">Reference example</h2>
<p>Consider a 10 mm tall STL with a 2 mm top margin and G54 zero at the stock top. The STL top is G54 Z−2 and its bottom is Z−12. To stop 1 mm above the bottom, choose <strong>STL model bottom + 1 mm</strong>: the lower line becomes G54 Z−11. <strong>Custom Z = −11</strong> defines the same height in this setup.</p>
<p>If <strong>Safe Z above STL top</strong> is 10 mm, the corresponding coordinate in this example is G54 Z+8. This field is in Tool, measures height above the STL, and must remain above the stock and upper line. Changing the origin may change the exported number without changing the physical distance.</p>
<h2 id="alturas-camadas">Depth, steps and stock to leave</h2>
<table><thead><tr><th>Parameter</th><th>What it controls</th><th>Do not confuse with</th></tr></thead><tbody>
<tr><td>Maximum stepdown</td><td>Largest descent between layers. Face Milling uses it only when multiple passes are enabled; 2D Contour uses it in multiple-pass mode.</td><td>Total depth, checked against the tool's free length.</td></tr>
<tr><td>Wall step-up</td><td>Intermediate 3D Adaptive Clearing passes after a main layer.</td><td>Main stepdown; zero disables step-ups.</td></tr>
<tr><td>Stock to leave</td><td>Material left for finishing. It adds height over surfaces; for contours it also offsets cutting away from edges.</td><td>Stock margins, which represent the starting material.</td></tr>
<tr><td>Stepover</td><td>XY distance between neighboring passes.</td><td>Tolerance or support-grid size.</td></tr>
</tbody></table>
<p>New 3D Parallel, Flat Finishing and 2D Contour operations start with zero stock to leave; the two layered roughing strategies start with 0.4 mm. Face Milling does not add stock to leave. Saved operations retain their programmed values.</p>
<p>In Flat Finishing, <strong>Finishing height → Previous operation</strong> uses the immediate predecessor's lowest actual cutting Z, adds the current stock to leave, and constrains the plane to the current range. Without a predecessor, it reports using the face, opening or STL top; if the predecessor is pending, it requires recalculation. This reference does not measure remaining material or remove model protection.</p>
<p>In 3D Adaptive Clearing, the <a href="#adaptativo-3d-ligacoes">0.3 mm micro-lift</a> provides clearance for rapid links proven clear. It is a transfer movement, not another cutting layer or Wall step-up. It does not replace safe Z. Returning to cutting height uses the Plunge feed.</p>
<h2 id="alturas-faixa">Rules that affect the result</h2>
<p>Heights are rounded conservatively to the 0.001 mm precision exported to Mach3. The lower line normally cannot go below the STL bottom; 2D Contour allows the stock bottom with a bottom margin. Extra Face Milling passes must fit entirely inside the range: an excessive count causes an error instead of silently removing fewer passes.</p>
<p>In other calculations, an upper line below the stock top may represent material already prepared above it. The isolated preview adopts that assumption; it does not create an operation to remove the excess. In combined simulation, the stock starts full and checked operations accumulate removal. Face Milling always starts at the original stock top and does not allow lowering the upper line to replace its extra-pass option.</p>
<h2 id="alturas-tolerancia">Tolerance and support grid</h2>
<p><strong>Toolpath tolerance</strong>, in millimeters, controls the target approximation of curves and the surface. Smaller values can generate more points and calculation work. The <strong>Support grid</strong> controls detection of regions, narrow details and some selection boundaries; reduce its spacing when a detail is not being found. Straight sections, such as those in Face Milling, do not need additional points merely because tolerance is reduced.</p>
<p>Tolerance is not stepover, does not change the STL triangles' size, and does not configure Mach3 G64. Consult the strategy chapter for its specific use and <a href="#solucao-problemas">Troubleshooting</a> when the range, tool or region produces no toolpath.</p>`
}
];
