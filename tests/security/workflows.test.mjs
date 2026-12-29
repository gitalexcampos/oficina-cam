import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8').replaceAll('\r\n','\n');
const workflow=name=>read('.github/workflows/'+name+'.yml');

test('PR and privileged review run in separate trust domains',()=>{
 const pr=workflow('security'),review=workflow('security-review');
 assert.doesNotMatch(pr,/pull_request_target|\bwrite\b|secrets\.|persist-credentials: true/);
 assert.match(pr,/fail-on-severity: high/);
 assert.match(pr,/true:success/);
 assert.match(pr,/false:skipped/);
 assert.match(review,/ref: refs\/heads\/main/);
 assert.match(review,/statuses: write/);
 assert.doesNotMatch(review,/pull_request_target|secrets\.|npm |download-artifact|cache:|contents: write/);
 for(const w of [pr,review,workflow('release')]){
  for(const [,action] of w.matchAll(/^\s*(?:- )?uses: (\S+)/gm))assert.match(action,/@[a-f0-9]{40}$/);
 }
});

test('publication needs the scanned bytes as well as the existing signatures and CI',()=>{
 const release=workflow('release');
 const scan=release.split('\n  windows-security:')[1].split('\n  release:')[0];
 assert.match(scan,/windows-x64-validation/);
 assert.doesNotMatch(scan,/^\s+ref:/m);
 assert.match(scan,/git rev-parse HEAD/);
 assert.match(scan,/installers-windows-x64/);
 assert.doesNotMatch(scan,/secrets\.|contents: write/);
 assert.match(release,/needs: \[verify, build, windows-security\]/);
 assert.match(release,/code-scanning\/analyses/);
 assert.match(release,/actions\/workflows\/ci.yml\/runs/);
 assert.match(release,/security-blockers/);
 assert.match(release,/TAURI_SIGNING_PRIVATE_KEY/);
 assert.match(release,/desktop-release-manifest.mjs[\s\S]*sha256sum --check --strict[\s\S]*gh release upload/);
 for(const ext of ['exe','msi'])assert.ok(release.includes('needs.windows-security.outputs.'+ext));
 const win=read('scripts/security/windows.ps1');
 assert.match(win,/-SignatureUpdate[\s\S]+-ScanType[\s\S]+-DisableRemediation[\s\S]+GITHUB_OUTPUT/);
 assert.match(win,/Embedded application differs/);
 assert.match(win,/\$nsis -notcontains \$appHash -or \$msi -notcontains \$appHash/);
 assert.match(workflow('security'),/\$original = '[0-9a-f]{64}'\s+\.\/scripts\/security\/windows\.ps1 .* -ReferenceHash \$original/);
 assert.match(scan,/-Application application\/oficina-cam\.exe/);
 assert.doesNotMatch(scan,/-ReferenceHash/);
 assert.doesNotMatch(win,/Start-Process|msiexec|Set-MpPreference|Add-MpPreference/i);
});
