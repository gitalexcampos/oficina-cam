# CAM regression baseline (B0)

Run in the repository root with Node 24.21.0 and the checked-in CAM Core.

```sh
npm ci
node --test tests/auto/kernel/cam-reference.test.mjs
node benchmarks/cam-reference.mjs
```

The fast tests check every input, calculate manual facing and P01, and reopen
P01 in memory. The standalone benchmark recalculates **all five** cases twice,
checks every fingerprint before printing the case's measurements, and never
updates the expected values. A mismatch fails the command. Review the source
geometry, movement and post changes before replacing any reference.

[Inputs](../tests/helpers/cam-reference.mjs) and [expected results](../tests/fixtures/cam-reference.json)
use millimetres and the native Mach3 post. SHA-256 covers UTF-8 JSON in the
declared key order for the model and parameters, complete ordered paths,
arcs and links, and displayed segments. The motion hash streams one JSON array
`[a,b,kind,feed,operationIndex]` plus LF per simulated move, including moves
beyond the display limit. The Mach3 hash covers the exact UTF-8 output bytes.
The program stays in memory. No NC file, transfer to equipment or physical
qualification is part of this test.

| Case | Model and manual operation | Paths | Points | NC bytes |
| --- | --- | ---: | ---: | ---: |
| face | 3D demo, T1 flat Ø4, stock top +1.5 down to 0 in 0.5 steps, X zigzag | 4 | 312 | 8,564 |
| p01 | [Single STEP solid](../tests/fixtures/p01.step), CAD pocket then drilling | 16 | 444 | 10,920 |
| 2d | Contours demo, silhouette pocket, flat Ø4, step 0.14 | 190 | 62,534 | 476,901 |
| 3d | 3D demo, parallel at 37°, ball Ø5, step 0.7 | 150 | 41,675 | 1,063,593 |
| heavy | Same parallel case, ball Ø2.6, step 0.2 | 522 | 146,527 | 3,680,050 |

The last three cases reproduce the measured PoC inputs. Their input, path,
link, segment and Mach3 digests match the original Wasm samples. Facing is a
separate job with the default flat tool snapshot, stock margins 1 and 2,
and the stock-top origin at minimum X and Y.

## Synthetic P01 assumptions

Use one 80 × 50 × 10 plate, finished external faces, 6061-T6 assumed, one
three-axis setup, G54 at the lower-left top corner and Z positive outwards.
The Ø6 flat T1 clears the 44 × 24 R6 pocket at X 18–62, Y 13–37 in two
layers to Z −4. The Ø5 T2 twist drill visits the four STEP through holes
at X 10/70 and Y 10/40. With a 118° point, the 1.7 mm breakthrough exceeds
the point length and stays inside a **hypothetical** 2 mm sacrificial allowance
beneath each hole (support P01-S1). No support geometry is passed to the solver.
Tool dimensions, feeds and the single tool change are software fixtures.
Physical assemblies, preset approval, support location, collision clearance
and controller suitability remain unverified. Zero remaining cells refers
only to the pocket algorithm's coverage check.

## Local capture

The baseline uses commit `65a3a3f67afaa49079349f25a8798672528e4c29`,
npm 11.19.0, locked occt-import-js 0.0.23, Node 24.21.0
(V8 13.6.233.17-node.53), Windows 11 x64 build 26200,
Core i7-13620H, 16 logical CPUs and 16,824,262,656 bytes RAM.
Embedded Wasm SHA-256 is
`b88aed23aa47682adfa1164f8049a269f30a0d6bfc9f13de520da979f4ad31ca`.
The original PoC used Rust 1.94.0 release. This command uses the shipped bytes.
Clear `OFICINA_CAM_CORE_JS` and `OFICINA_ROUGHING_JS` before measuring.
A post-run probe checks kernel availability in each worker without prewarming
it. It cannot establish which optional kernels each algorithm called.

Each case uses a fresh Node process. A worker calculates and posts the result,
then sends both result and NC through structured clone to the coordinator.
This local harness differs from the application worker. Startup ends at worker
readiness. Input and output include queueing, cloning and delivery. Ready spans
send through `toolpathDisplay`, excluding startup, STEP import, drawing, disk and
fingerprinting. Warm repeats reuse the worker and recompute the paths.
RSS covers the whole process. Peaks are lifetime high-water marks through reply
and through display, so warm peaks can include prior checks. The JSON lines
also report RSS just before sending and just after display.

One cold and one warm observation per case, in ms and MiB. These measurements
describe this run only. They are neither thresholds nor evidence of a speedup.

| Case | State | Worker | Input | Calculate | Post | Output | Display | Ready | Peak at reply | Peak at display |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| face | cold | 289.36 | 1.29 | 20.14 | 4.79 | 0.42 | 5.5 | 32.14 | 97.85 | 98 |
| face | warm | 0 | 0.67 | 10.29 | 1.29 | 0.26 | 2.43 | 14.94 | 98.6 | 98.63 |
| p01 | cold | 373.67 | 1.76 | 280.21 | 10.11 | 1.42 | 14.47 | 307.97 | 257.57 | 257.57 |
| p01 | warm | 0 | 0.78 | 178.5 | 2.73 | 0.71 | 9.5 | 192.22 | 265.79 | 265.85 |
| 2d | cold | 454.6 | 2.27 | 953.63 | 117.23 | 55.32 | 409.83 | 1538.27 | 148.49 | 208.57 |
| 2d | warm | 0 | 0.76 | 2497.28 | 345.8 | 171.85 | 1224.13 | 4239.83 | 261.41 | 324.68 |
| 3d | cold | 296.99 | 1.35 | 976.08 | 43.74 | 20.56 | 286.93 | 1328.66 | 147.15 | 177.35 |
| 3d | warm | 0 | 0.72 | 1674.48 | 138.37 | 126.03 | 904.12 | 2843.72 | 268.04 | 268.04 |
| heavy | cold | 354.38 | 1.58 | 1620.15 | 98.1 | 73.15 | 1447.72 | 3240.7 | 218.66 | 411.93 |
| heavy | warm | 0 | 4.88 | 4059.42 | 341.66 | 439.57 | 3581.55 | 8427.08 | 499.92 | 499.92 |

## Frozen 3D scene for viewport comparisons

Build `referenceCase('3d')` and run `toolpathDisplay` on its calculated result.
Convert the 1,152 triangles to float32 **before** calling `modelRendererMesh`.
Use the first and last XYZ of each of the 40,000 display segments as float32,
in display order. Store one kind byte per segment (0 entry, 1 travel, 2 cut).
The respective counts are 7, 21 and 39,972. The original little-endian SHA-256
values provide an independent check before drawing.

| Buffer | SHA-256 |
| --- | --- |
| Mesh positions and normals | `34db8589427a497929bf33a4a5b71d9203f837593f92b7b2794e24c838b749f9` |
| Endpoints | `4362a93950e9d8a9432db093b59d632ab341275b779edc5c43fdd53d8a95fd2e` |
| Kind bytes | `1b0d84087ce9ebf718ba75cb9d48184aad5bc0e737d97567037aa21fcb216262` |
| Camera array, UTF-8 JSON | `6f084424e572f444176e8c484bb8c78e781749eeece08ddac08b6ae1d7e2c38b` |

```js
const center=[35.99999958276749,35.96500000357628,-3.2654099464416504],scale=5.814725976212868;
const cameras=Array.from({length:120},(_,i)=>{
 const a=.6+2*Math.PI*i/120,e=.65,ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e);
 return {right:[ca,sa,0],up:[-sa*se,ca*se,ce],view:[sa*ce,-ca*ce,se],center,scale};
});
```

The PoC used Edge 159 headless, Intel UHD Graphics 0xA7A8, 1280 × 720,
DPR 1, white background and 4× MSAA. Overlay travel, cut and entry in that
order, with the original colors, opacity 0.8/0.94/0.94, and 1 px lines.
Use three runs, each with ten warmups then the 120 orthographic cameras,
both with and without lines. Synchronize and read one central pixel per frame.
Capture camera 0 separately. The Node benchmark stops before drawing.
An integrated comparison needs production line widths, selection and fallback
checks, at least 30 alternating pairs per environment, median, P95 and a
confidence interval. This baseline makes no renderer or performance decision.
