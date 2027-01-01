// @ts-check
// Companion run only. The original script assumes English and clicks Add as
// soon as Playwright sees an enabled button, which can precede the worker.
// Use the F0 condition from diameter.cjs without changing any assertion.
const {chromium} = require('playwright-core');
const launch = chromium.launch.bind(chromium);
chromium.launch = async options => {
 const browser = await launch(options);
 const newPage = browser.newPage.bind(browser);
 browser.newPage = async config => {
  const page = await newPage({locale:'en-US', ...config});
  const locator = page.locator.bind(page);
  page.locator = (selector, options) => {
   const element = locator(selector, options);
   if (selector === '#generate') {
    const click = element.click.bind(element);
    element.click = async options => {
     await click(options);
     await page.waitForFunction(() => !!result || document.querySelector('#calculation-status').dataset.kind === 'error');
    };
   }
   return element;
  };
  return page;
 };
 return browser;
};
require('../browser/project-units.cjs');
