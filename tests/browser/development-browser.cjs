const assert = require('node:assert/strict');
const {once} = require('node:events');
const {chromium} = require('playwright-core');

(async () => {
  const {createDevServer} = await import('../../scripts/development/serve.mjs');
  const {runtimeNames, runtimeBytes} = await import('../../scripts/build/sources.mjs');
  const server = createDevServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const site = 'http://127.0.0.1:' + server.address().port + '/';
  let browser;
  try {
    for (const name of runtimeNames) {
      const response = await fetch(site + name);
      assert.equal(response.status, 200, name);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), runtimeBytes(name), name);
    }
    for (const asset of ['package.json', 'mcp-tools.json', 'src/app/app.js', 'test.stl', 'private.tap', 'src-tauri/tauri.conf.json']) {
      assert.equal((await fetch(site + asset)).status, 404, asset);
    }
    for (const asset of ['occt-import-js.wasm', 'CAD-LICENSE.txt', 'OCCT-LGPL-EXCEPTION.txt']) {
      const response = await fetch(site + asset);
      assert.equal(response.status, 200, asset);
      await response.body.cancel();
    }
    browser = await chromium.launch({executablePath: process.env.CAM_BROWSER, headless: true, args: ['--enable-unsafe-swiftshader']});
    const page = await browser.newPage({viewport: {width: 1440, height: 900}});
    const errors = [], requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => requests.push(request.url()));
    await page.route('**/*', route => route.request().url().startsWith(site) ? route.continue() : route.abort());
    await page.goto(site);
    await page.locator('body.cad-app .ribbon').waitFor();
    await page.locator('#cam-boot').waitFor({state: 'detached'});
    await page.locator('#ribbon-model').waitFor();
    assert.deepEqual(errors, []);
    assert.ok(!requests.some(url => /\/(?:rotary-surface|opencv)\.js(?:\?|$)/.test(url)));
    console.log('PASS: modular startup and ' + runtimeNames.length + ' public assets on an isolated local port.');
  } finally {
    if (browser) await browser.close();
    server.close();
    server.closeAllConnections();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
