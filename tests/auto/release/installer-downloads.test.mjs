import assert from 'node:assert/strict';
import {test} from 'node:test';
import {installerDownloads, downloadBadge} from '../../../scripts/release/installer-downloads.mjs';

const asset = (id, suffix, downloads=1) => ({id, name:'Oficina-CAM_0.97.0_'+suffix, state:'uploaded', download_count:downloads});
const release = {tag_name:'v0.97.0', assets:[
  asset(1,'windows-x64.exe',72), asset(2,'windows-x64.msi',22),
  asset(3,'linux-x64.AppImage',14), asset(4,'linux-x64.deb',7),
  asset(5,'macos-x64.dmg',4), asset(6,'macos-arm64.dmg',8)
]};

test('counts only the public, stable desktop installers offered for that version', async () => {
  const assets = [...release.assets,asset(7,'linux-x64.AppImage.sig'),asset(8,'macos-x64.app.tar.gz'),
    asset(9,'windows-x64-debug.exe'), {...asset(10,'windows-x64.msi'),state:'starter'},
    ...['latest.json','SHA256SUMS.txt','manifest-linux-x64.json','other.exe','Oficina-CAM_0.90.0_windows-x64.exe']
      .map((name,i)=>({...asset(11+i,'',5000),name}))];
  const counts = await installerDownloads(() => [{...release,assets},
    {...release,draft:true,assets:[asset(16,'windows-x64.exe')]},
    {...release,prerelease:true,assets:[asset(17,'macos-x64.dmg')]}]);
  assert.deepEqual(counts,{total:127,windows:94,macos:12,linux:21});
  assert.match(downloadBadge(2132),/>2,132<\/text>/);
});

test('reads later pages and avoids counting an asset twice if a release moves between pages', async () => {
  const pages = [];
  const counts = await installerDownloads(page => {
    pages.push(page);
    return page===1 ? [release,...Array(99).fill({draft:true})] : [release,{...release,assets:[asset(88,'macos-arm64.dmg',3)]}];
  });
  assert.deepEqual(pages,[1,2]);
  assert.equal(counts.total,130);
});

test('API failures, missing counts and empty responses cannot replace the published counter', async () => {
  await assert.rejects(installerDownloads(page=>{if(page===1)return Array(100).fill(release);throw Error('rate limit');}), /rate limit/);
  for (const data of [null,[],[{}],[{...release,assets:[asset(1,'windows-x64.exe',-1)]}]])
    await assert.rejects(installerDownloads(()=>data));
});
