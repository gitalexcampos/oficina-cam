# Experimental CPS post-processors

Open **Post process → Post-processor library → Import** and select a trusted UTF-8 `.cps` file up to 512 KiB. Oficina CAM runs it locally in a sandboxed QuickJS interpreter. The script has no direct access to browser or desktop APIs. Your project stays on your computer.

## Try a post

1. Read the source, properties and notices. Check **General → CPS validation profile**. Oficina CAM suggests a profile from the script’s description and declared properties. A matching name alone cannot establish compatibility.
2. In **Preview and tests**, try the available samples and compare the output before and after editing a property. A successful import alone does not exercise every function. On reopening a saved profile, choose **Run sample** to start the preview. Opening a project does not run its post.
3. Choose **Save to library**, then select that revision in **Post process**. Preview your actual project to inspect the NC program, or export directly. **CPS notices** appear in the output panel and in the preview. Expand **Before machining** to review the assumptions, script warnings and any unverified instructions. No preview, checklist or acknowledgment is required to download a valid program.
4. Choose **Original .cps** to retrieve the source or **Export** to save the source and settings together in a version 2 `.ofpost`. Declarative profiles still use version 1. The project keeps a snapshot of its selected post in the `.ofcam` file. Settings backups include posts saved to the library.

### Included examples

- [uccnc-xyz.cps](uccnc-xyz.cps) demonstrates XYZ moves, arcs, dwell and tool changes. Start with one tool. For a tool-change sample, match the script’s **Tool change** property to the tool policy in **General**. The example expresses dwell in milliseconds. Select **ms** in **General** and check the controller setting.
- [rotary-a.cps](rotary-a.cps) demonstrates the A axis about X. Enable indexed machining in **General** and enable simultaneous machining for the simultaneous sample. Inspect the spindle stop, synchronization and return to feed per minute.

Both examples were written for the Oficina CAM adapter. They use extensions such as `currentSection.setupChange`, `isExactStop()`, `onExactStop()`, `isIndexing()` and `onFeedMode()`. The Autodesk originals are distributed separately.

## What a notice means

**The script writes the NC file.** Oficina CAM checks a copy of the entire program, even when the on-screen preview is truncated. It preserves the script’s commands, order, spaces and line endings. It never inserts an M5, swaps rapid moves or adds a machine return to repair a file. Changing a post property or retract method changes the inputs to the script and may change its output.

| Result | What happens |
| --- | --- |
| External condition | The panel lists facts the software cannot establish, such as the initial tool height, active modes, spindle state and stored controller positions. Check them at the machine. |
| Unverified instruction | Some standalone vendor commands and macro calls, such as `M123` or `M98 P123`, can pass through with a notice. The verifier neither executes them nor treats them as a planned CAM move. Review their effects before use. |
| Error | The affected preview or export stops. Examples include an unavailable API function, script failure, incompatible axes or tools, missing or divergent moves, incorrect feeds, invalid compensation, unsafe returns and commands mixed with motion that the verifier cannot interpret. Check the reported line, profile and post settings. |

Oficina CAM implements a subset of the [Fusion post API](https://cam.autodesk.com/posts/reference/entry_functions.html). It checks metric absolute moves and XY arcs with incremental IJ centers. Drilling uses explicit moves. Canned cycles, arbitrary expressions and unrestricted macros are outside this adapter’s scope. For paths requiring a protected lateral exit, such as dovetail cuts, choose a compatible native post.

Each run is limited to 100,000 motion events, 250,000 output lines, 8 MiB of output and 96 MiB of interpreter memory. Execution time is limited too.

## Autodesk XYZ profiles tested with revision 44253

These four profiles support one XYZ setup and one work offset per program. **Clearance Height** is the initial choice. Under **Post process → Safe retracts and positioning**, the selected method applies to that output without changing the saved profile or source. The choices below describe the tested profiles, not every feature of the corresponding controllers.

| Original post | Retract choices | Tool and motion limits |
| --- | --- | --- |
| [Estlcam](https://cam.autodesk.com/posts/post.php?name=estlcam) | Clearance Height | One tool per file. Match the current zero to G54. Explicit G0/G1 by default. Optional XY G2/G3 up to 180° with incremental I/J. No exact-stop operations. |
| [GRBL](https://cam.autodesk.com/posts/post.php?name=grbl) | Clearance Height or G28 | One tool per file, T1–T255. T identifies the tool without changing it. No exact-stop operations. This revision uses G28 for Z even when asked for G53, so the profile omits G53. |
| [UCCNC](https://cam.autodesk.com/posts/post.php?name=uccnc) | Clearance Height or G53 | M6 changes and G43 compensation require matching T and H numbers from 1 to 96. G53 returns Z only. |
| [Mach3Mill](https://cam.autodesk.com/posts/post.php?name=mach3mill) | Clearance Height or G53 | M6 changes and G43 compensation require matching T and H numbers from 1 to 255. The final G53 returns Z before parking XY. |

**Estlcam with several operations.** The original may repeat the tool prompt and M00 between operations using the same cutter, without an intervening M5. The adapter allows this as a same-tool pause after a completed safe retract, with a notice. It checks the matching tool number and the following spindle restart at the programmed speed. **M00 alone does not prove the spindle has stopped.** Leave the same cutter installed. Never handle a tool until the spindle has stopped completely.

**Tool data.** Each section supplies its own tool type, diameter, spindle speed and available geometry to the script. For example, a ball mill reports a corner radius of half its tip diameter. A flat end mill reports zero. A post that prints these values can produce different header comments for the two tools. An unavailable tool property cannot be used to decide whether to change the cutter.

**XY arcs.** All four profiles use CAM line segments by default. In the library, select **General → Arcs** to send compatible planar arcs to the original script. Try the arcs sample under **Preview and tests** before saving. The verifier checks the center, direction, endpoint and tolerance. A rounded XY endpoint or I/J center can only use the remaining CAM tolerance when the entire arc can be checked. This rounding allowance is disabled with fixtures. If verification fails, disable **Arcs** and inspect the new result. Helical entries still use G1 segments. A path that requires exact stop still needs a post that emits the required mode.

**Coolant.** Under **Post process**, coolant starts off. Select flood for any of these four profiles or mist for UCCNC and Mach3Mill. The choice applies to the project preview and download. The original script generates the coolant commands. Oficina CAM checks them against the selected mode and checks for shutoff. It does not insert missing commands. Verify the machine’s coolant outputs before use.

### Check positioning before machining

**Clearance Height** uses the operation’s safe Z in work coordinates. GRBL, UCCNC and Mach3Mill allow one offset from G54 through G59 in this mode. Use it for programs with tool changes on UCCNC and Mach3Mill.

The original post may position XY before Z. In these profiles the first XY rapid must match the planned approach and the next motion must reach safe Z directly. Before starting, and after a pause or tool change, check the work offset and ensure the actual tip clears the safe plane, stock, clamps and entire XY route. Check the spindle, tool lengths, M6 routine, active cycles, offsets, units, G90, G94, G17, incremental IJ and path-control mode as applicable.

For **G28 or G53** in these four profiles, use a homed machine, G54 and one tool. Check travel and tip clearance above the work and fixtures. An optional machine-Z measurement at work zero enables additional checks. Without it, actual tip clearance and travel cannot be established from the file alone.

- **GRBL G28.** Check the Z and XY positions stored in the controller, axis-specific return behavior and that G0 or G1 is active at startup. Oficina CAM never sets these positions. **This revision returns Z and then XY with the spindle running, before M5.** Verify the entire route. If in doubt, use Clearance Height and review the new program.
- **UCCNC and Mach3Mill G53.** Enter the Z travel limits and parking coordinate in **Setup → Machine**. Mach3Mill also needs XY limits and parking coordinates. Check the destination and path to it.

The simulator shows the CAM toolpath. It cannot reproduce physical controller state, machine returns, tool-change routines or the effects of unknown commands. Software checks do not certify a machine.

## Reproduce the tests

The repository does not bundle Autodesk source files. Place the original revision 44253 files `estlcam.cps`, `grbl.cps`, `mach3mill.cps` and `uccnc.cps` in one local directory. From the repository root, run the following command with that directory’s path.

```sh
node tests/external/cps-references.mjs "/path/to/originals"
```

The test compares the generated bytes with direct script output for the same inputs. It covers facing, a circular STEP contour, parallel finishing, fixtures, two operations with the same tool, supported return methods, blocking cases and saved `.ofpost` and `.ofcam` revisions. It also exercises drilling and tool-change samples where supported. These are software tests. Other post revisions, settings and toolpaths require their own checks.
