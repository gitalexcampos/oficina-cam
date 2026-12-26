Oficina CAM is now AI-ready. On desktop, a compatible local AI client can use MCP to inspect a setup and help plan operations. The CAM engine calculates and checks the paths. You decide what to accept and whether a program is ready for the machine.

## Try assisted planning

- Enable the local MCP server only when needed. It starts disabled. Protect its key and check your client's data policy. A client can forward information to its provider.
- With permission, an MCP v2 client can prepare a private draft for the supported P01 plate. Review the pocket and four through holes, calculate the paths and inspect the simulation before bringing the draft into the project.
- The interface, plugins and MCP share application services for project state, operations and validation. Each has separate permissions. A proposed plan cannot authorize NC output. The P01 example deliberately blocks release when physical evidence is incomplete.
- In Settings → Plugins, inspect the publisher and requested access before installing a signed package on desktop or web. Examples include a PCB workbench and additional machining operations. Packages are installed separately.

## Setup and everyday use

- Pick a highlighted top hole rim to set G54 X and Y. Check the center and axes in the preview. Z stays where you set it. STEP uses its original geometry. Mesh openings need a verified circular wall. Recheck the saved coordinates after moving or updating a part, then recalculate.
- Desktop includes the complete English manual. On startup, upgrade or language change it checks the local copy and retrieves the matching edition in the background. A verified edition works offline. Otherwise English remains available while the app waits for a connection.
- This release also includes improvements to roughing, 2D Adaptive limits, open pockets, contour direction, vertical entry, drilling tool selection and interface legibility. Check axial cutting capability, feed, clearance and workholding before drilling or plunging with an end mill.

## Languages and contributors

Polish is available in the interface and illustrated manual thanks to [@koziserek](https://github.com/koziserek). Thanks to [@CeNuVezi](https://youtube.com/watch?v=agzoIz6Ikc0&lc=Ugym4HdgkrA3nDL4zzp4AaABAg) for the hole-center suggestion and to Ramazan for reviewing Turkish terms. The Turkish interface and manual now use **Kütük**, **Post işlemci**, **Örnek yüzey** and **2B Kontur**, and omit the redundant English clearance suffix.

## Before machining

Use the installer for your system and check it against `SHA256SUMS.txt`. The localized HTML assets are downloaded by the desktop app. The [illustrated manuals](https://app.oficinacam.com/manual-en.html) remain available online. Back up existing projects before upgrading. Review the actual tools, stock, offsets, machine limits, workholding, post and NC program locally. Simulation is a software check. The operator remains responsible for proving the program on the machine.
