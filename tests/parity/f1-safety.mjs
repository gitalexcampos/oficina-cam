// @ts-check
// Preserve the suite of origin. Run only the direct consumers and safety gates of F1.
import {execFileSync} from 'node:child_process';

const files=[
 'tests/auto/core/operation-editing.test.mjs',
 'tests/auto/core/operation-tools.test.mjs',
 'tests/auto/core/operation-visibility.test.mjs',
 'tests/auto/core/planar-wall-dependencies.test.mjs',
 'tests/auto/core/future-drill-plans.test.mjs',
 'tests/auto/core/calculation-jobs.test.mjs',
 'tests/auto/core/calculation-timeout.test.mjs',
 'tests/auto/ui/operation-state.test.mjs',
 'tests/auto/ui/unit-fields.test.mjs',
 'tests/auto/ui/project-units.test.mjs',
 'tests/auto/safety/collision-inspection.test.mjs',
 'tests/auto/safety/machine-holder.test.mjs',
 'tests/auto/safety/machine-holder-integration.test.mjs',
 'tests/auto/safety/fixtures-session.test.mjs',
 'tests/auto/safety/flat-drill-consent.test.mjs',
 'tests/auto/safety/simulation-safety.test.mjs',
 'tests/auto/geometry/selection-geometry.test.mjs',
 'tests/auto/geometry/origin-geometry.test.mjs',
 'tests/auto/3d/rest-dependencies.test.mjs',
 'tests/auto/3d/rest-stock-audit.test.mjs',
 'tests/auto/rotary/rotary-collisions.test.mjs',
 'tests/auto/rotary/rotary-stock-contact.test.mjs',
 'tests/auto/projects/configuration-stock.test.mjs',
 'tests/auto/projects/operation-drafts.test.mjs',
 'tests/auto/postprocessors/mach3-post.test.mjs',
 'tests/auto/postprocessors/safe-retract.test.mjs',
 'tests/auto/postprocessors/local-output.test.mjs',
 'tests/auto/postprocessors/unit-project-replay.test.mjs',
 'tests/auto/postprocessors/setup-program.test.mjs',
 'tests/auto/desktop/agent-chat-undo.test.mjs',
 'tests/auto/tools/operation-presets.test.mjs',
 'tests/auto/tools/fusion-library.test.mjs',
 'tests/auto/simulation/simulation-stock-clearance.test.mjs',
 'tests/auto/simulation/stock-frames.test.mjs',
 'tests/auto/projects/project-draft.test.mjs',
 'tests/auto/mcp/input-draft.test.mjs',
 'tests/auto/mcp/mcp-session.test.mjs',
 'tests/auto/safety/fixtures-mcp.test.mjs',
];
execFileSync(process.execPath,['--test','--test-concurrency=2','--test-reporter=spec',...files],{
 windowsHide:true,stdio:'inherit'
});
