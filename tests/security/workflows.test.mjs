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
 const scan=release.split('\n  windows-security:')[1].split('\n  windows-install:')[0];
 assert.match(scan,/windows-x64-validation/);
 assert.doesNotMatch(scan,/^\s+ref:/m);
 assert.match(scan,/git rev-parse HEAD/);
 assert.match(scan,/installers-windows-x64/);
 assert.doesNotMatch(scan,/secrets\.|contents: write/);
 assert.match(release,/needs: \[verify, build, windows-security, windows-install\]/);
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

test('installer startup uses two clean Windows VMs with no signing or publishing inputs',()=>{
 for(const [name,job] of [['release','windows-install'],['security','install-reference']]){
  const block=workflow(name).split('\n  '+job+':')[1].split(/\n  [a-z-]+:/)[0];
  assert.match(block,/runs-on: windows-2025/);
  assert.match(block,/format: \[exe, msi\]/);
  assert.match(block,/fail-fast: false/);
  assert.match(block,/contents: read/);
  assert.match(block,/persist-credentials: false/);
  assert.doesNotMatch(block,/secrets\.|contents: write|actions\/upload-artifact|continue-on-error/);
  assert.match(block,/windows-protection\.ps1[\s\S]+windows-install\.ps1/);
  assert.match(block,/outputs\[matrix\.format\]/);
  assert.match(block,/outputs\.application/);
  assert.match(block,/-PackageHash \$env:PACKAGE_HASH -ApplicationHash \$env:APP_HASH/);
  if(name==='release'){
   assert.match(block,/needs: \[verify, windows-security\]/);
   assert.match(block,/git rev-parse HEAD/);
   assert.doesNotMatch(block,/-Reference/);
  }else{
   assert.match(block,/needs: defender/);
   assert.match(block,/-Reference -Version '0\.100\.2'/);
  }
 }
 assert.match(workflow('security'),/needs: \[policy, dependencies, defender, install-reference\]/);
 assert.match(workflow('security'),/SCAN:\$INSTALL" == true:success.*SCAN:\$INSTALL" == false:skipped/);
 const install=read('scripts/security/windows-install.ps1');
 assert.match(install,/RUNNER_ENVIRONMENT -ne 'github-hosted'/);
 assert.match(install,/Confirm-Protection[\s\S]*Get-WinEvent[\s\S]*Confirm-History \$checkpoint[\s\S]*Start-Isolated \$package/);
 assert.match(install,/Assert-InstallPayload[\s\S]*Start-Isolated \$exe[\s\S]*windows-ready\.ps1[\s\S]*CloseMainWindow/);
 assert.match(install,/finally \{[\s\S]*Confirm-History \$checkpoint/);
 assert.doesNotMatch(install,/Set-MpPreference|Add-MpPreference|Remove-MpThreat|Restore-MpThreat/i);
});

test('host preparation can only turn protection on, never add exclusions or accept disabled monitoring',()=>{
 const setup=read('scripts/security/windows-protection.ps1');
 const install=read('scripts/security/windows-install.ps1');
 assert.match(setup,/github-hosted[\s\S]+Set-MpPreference @protection/);
 assert.equal((setup.match(/Set-MpPreference/g)||[]).length,1);
 assert.equal((setup.match(/Disable\w+ = \$false/g)||[]).length,5);
 assert.doesNotMatch(setup,/\$true|Add-MpPreference|Set-MpPreference -|Restore-MpThreat/i);
 for(const kind of ['Path','Extension','Process']){
  assert.ok(setup.includes('Remove-MpPreference -Exclusion'+kind));
  assert.ok(install.includes('$settings.Exclusion'+kind));
 }
});
