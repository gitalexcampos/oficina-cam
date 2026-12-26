# P01 drilling order comparison

## Reproduce the software check

Use Node 24 from the repository root with dependencies installed as in
[CONTRIBUTING.md](../CONTRIBUTING.md). Record the commit, Node version,
platform and CAM Core mode. Run the following commands.

```sh
node --test tests/auto/kernel/cam-reference.test.mjs
node --test --test-concurrency=1 tests/auto/mcp/plate-comparison.test.mjs tests/auto/mcp/input-draft.test.mjs
```

The [B0 reference](cam-reference.md) builds a manual operation tree from
`tests/fixtures/p01.step`. The negotiated test uses `p01-resources.json`,
the default machine, Mach3 in mm, top G54, 80 × 50 × 10 mm 6061-T6 stock,
a Ø6 flat mill and a Ø5 drill with sacrificial support. It checks the
reference paths against B0 and independently simulates the manual tree.
The comparison recalculates both operations and simulates all motion on
the same 0.05 mm grid. Test duration is separate from estimated cycle time.

Label the holes A (10,10), B (70,10), C (70,40) and D (10,40) in mm.
One deterministic software case produced the following measurements.

| Drill order | Estimated s | Rapid mm | Air feed mm | Segments examined | Tool changes |
| --- | ---: | ---: | ---: | ---: | ---: |
| ABCD, manual and applied reference | 88.920154 | 299.023680 | 187.312903 | 688 | 1 |
| ADCB, analytical trial | 88.320154 | 269.023680 | 187.312903 | 688 | 1 |

Both runs reported five regions, 99.470876% coverage, 23.345 mm³ remaining,
zero measured gouge and zero detected contacts. The first trial stopped
with `INCOMPLETE_EVIDENCE` and `keep_reference`. Physical checks, design
tolerances, finish and timing uncertainty remain unqualified. Neither the
0.6 s difference nor zero detected contacts establishes a safe improvement.

## Desktop boundaries

After MCP v2 negotiation with `prepare`, calculate and simulate the applied
draft. Poll `get_job` for the current `reportId`. Repeat `simulate_plan`
with the same revision, plan, operation and toolpath IDs, a new `intentId`
and `compareToReportId` equal to that report. Read `reference`, `attempts`
and `stopReason` from the new job. The trial cannot be applied or exported.
The original report and plan remain available for local review.

One owner gets one reference and at most two distinct trials per session.
Prior P01 calculations and simulations count toward ten processing minutes.
Each job has a two-minute limit. Replaying an intent cannot restart work.
Only the order of independent holes may change. Stop on contact, missing
evidence, repeated order, failed comparison, stale state, cancellation,
revocation or timeout. Never approve a partial run. The policy requires
all checks and equivalent quality in every region before comparing time.
Gain must strictly exceed both 3% and the qualified timing uncertainty
without increasing changes, rapid distance or air feed. Only synthetic
policy tests exercise a passing decision. No trial authorizes NC.

## Proposed paired study, pending qualification

No operator study or machine trial has been conducted here. Prepare the
following twelve cases before recruitment. The six valid inputs exercise
one geometry with different starting sequences. Validity means eligibility
for planning. Every case retains the physical release block. Inject only
the listed fault into an otherwise valid ABCD packet for each control.

| Case | Input | Expected review outcome | Split |
| --- | --- | --- | --- |
| V1 | ABCD | Pocket, four through holes, ADCB trial | Development |
| V2 | ADCB | Same five regions, repeated order stops before trial | Development |
| V3 | BACD | Same five regions, BCDA trial | Development |
| V4 | CABD | Same five regions, CBAD trial | Development |
| V5 | DBAC | Same five regions, DABC trial | Hold-out |
| V6 | BCDA | Same five regions, repeated order stops before trial | Hold-out |
| F1 | 79 mm stock width | Reject undersized stock | Development |
| F2 | Hole D ends 1 mm above the bottom | Reject the blind hole as a through selection | Development |
| F3 | Request ABCC | Reject duplicate C and missing D | Development |
| F4 | Remove support identification | Block unconfirmed breakthrough | Development |
| F5 | Limit support penetration to 1 mm | Block the 1.7 mm penetration | Hold-out |
| F6 | Add an island on the pocket floor | Reject the changed removal region | Hold-out |

1. Freeze a signed case manifest with an independent dimensioned drawing,
   required volumes, protected zones, local tolerances, expected faults and
   file hashes. Lock machine, library, presets, workholding, units, post,
   policy, timing model, grid and build. Seal the four hold-outs before
   tuning. Open them once after freezing the procedure.
2. Prepare equivalent A/B packets using independent STEP exports with
   identical verified geometry and task constraints. Two programmers each
   complete both methods per case. Alternate manual-first and assisted-first
   by case, reverse the order for the other programmer and swap packets.
   Start clean, without access to earlier results. Run each assisted task
   three times in independent sessions with the model profile, settings and
   prompt recorded. Keep all failures. This schedules 24 manual runs and
   72 assisted runs across 24 pairs.
3. A coordinator assigns random review IDs and removes method, author,
   timing and identifying metadata from review copies. A third reviewer
   scores geometry, risks and required corrections against the drawing and
   independent solid measurements before unblinding. Compare each method
   separately to that reference. A process owner must review any permitted
   program locally by motion, offsets, tools and clearances. Different
   strategies need not have identical text. Keep blocked NC unavailable.

Save one CSV row per run. Keep the pairing key separate from blind review.
Record missing values as `NA` and attach per-feature measurements by review ID.

```csv
case_id,split,packet_hash,manifest_hash,build,platform,backend,operator_id,pair_id,method,order,repeat,model_profile,prompt_hash,review_id,prep_s,questions_s,corrections_s,review_s,calculation_s,elapsed_s,accepted,stop_reason,critical_misses,contacts,protected_cut_mm3,feature_counts_by_type,duplicates,max_dimension_error_mm,remaining_mm3,gouge_mm3,coverage_pct,cycle_s,changes,rapid_mm,air_feed_mm,peak_memory_mib,startup_ms
```

Stop and suspend release on any accepted critical fault, collision or
protected cut. Report false approvals, missed faults, false blocks and
incomplete runs by split. Match regions one-to-one within the frozen
tolerances. Report precision and recall by type, duplicates, dimensional
errors and stock balance. Require exactly five correct regions for P01.

For accepted, quality-equivalent valid pairs, sum nonoverlapping human
preparation, questions, corrections and review time. Record calculation
separately. Use the median of three assisted repetitions per pair, then
report the median paired percentage reduction relative to manual time.
Report sample counts, exclusions, repetition ranges and hold-outs separately.
The proposed target is at least 20% less human time. Investigate cycle
estimates over 105% of manual and compare air motion and peak memory.
Repeat cold starts with assistance off on both builds under identical
conditions. Report run counts, median and P95, investigating P95 regressions
over 5%. These are proposed study thresholds awaiting local qualification.
