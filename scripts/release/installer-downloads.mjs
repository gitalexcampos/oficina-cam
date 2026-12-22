import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Match only desktop packages offered on the official download page.
// A request for an installer is not evidence of a unique installation.
const packages = new Map([
  ['windows-x64.exe', 'windows'], ['windows-x64.msi', 'windows'],
  ['macos-arm64.dmg', 'macos'], ['macos-x64.dmg', 'macos'],
  ['linux-x64.AppImage', 'linux'], ['linux-x64.deb', 'linux'],
]);

export async function installerDownloads(getPage) {
  const counts = {windows: 0, macos: 0, linux: 0};
  const seen = new Set();
  for (let page = 1; ; page++) {
    const releases = await getPage(page);
    if (!Array.isArray(releases)) throw Error('Invalid release list');
    for (const release of releases) {
      if (release.draft || release.prerelease) continue;
      if (!Array.isArray(release.assets)) throw Error('Missing release assets');
      const version = /^v(\d+\.\d+\.\d+)$/.exec(release.tag_name)?.[1];
      if (!version) continue;
      const prefix = 'Oficina-CAM_' + version + '_';
      for (const asset of release.assets) {
        if (asset.state !== 'uploaded' || !asset.name.startsWith(prefix)) continue;
        const platform = packages.get(asset.name.slice(prefix.length));
        if (!platform || seen.has(asset.id)) continue;
        if (!Number.isSafeInteger(asset.id) || !Number.isSafeInteger(asset.download_count) || asset.download_count < 0)
          throw Error('Invalid installer statistics');
        seen.add(asset.id);
        counts[platform] += asset.download_count;
      }
    }
    if (releases.length < 100) break;
  }
  const total = counts.windows + counts.macos + counts.linux;
  if (!seen.size || !Number.isSafeInteger(total) || total === 0) throw Error('No usable installer statistics');
  return {total, ...counts};
}

export function downloadBadge(total) {
  const value = total.toLocaleString('en-US');
  const right = 14 + 7 * value.length;
  const width = 122 + right;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20" role="img" aria-label="Desktop downloads: ${value}">
  <title>Desktop downloads: ${value}</title>
  <rect width="${width}" height="20" rx="3" fill="#555"/>
  <path fill="#16806a" d="M122 0h${right-3}q3 0 3 3v14q0 3-3 3H122z"/>
  <g fill="white" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle">
    <text x="61" y="14">Desktop downloads</text>
    <text x="${122+right/2}" y="14">${value}</text>
  </g>
</svg>
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const folder = process.argv[2];
  if (!folder) throw Error('Pass the output directory');
  const headers = {Accept: 'application/vnd.github+json'};
  if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  const counts = await installerDownloads(async page => {
    const response = await fetch('https://api.github.com/repos/gitalexcampos/oficina-cam/releases?per_page=100&page='+page,
      {headers, signal: AbortSignal.timeout(30000)});
    if (!response.ok) throw Error('GitHub releases API returned ' + response.status);
    return response.json();
  });
  await mkdir(folder, {recursive:true});
  await writeFile(join(folder, 'downloads.json'), JSON.stringify(counts, null, 2)+'\n');
  await writeFile(join(folder, 'downloads.svg'), downloadBadge(counts.total));
  console.log(counts);
}
