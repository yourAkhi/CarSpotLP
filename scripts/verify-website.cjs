// Run with Node and playwright-core. No requests leave the browser.
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const playwright = require(require.resolve('playwright-core', { paths: [root, path.resolve(root, '../CarSpot')] }));
const base = 'https://carspot.test';
const build = '/id/Testauto';
const vehicle = {
  id: 'car', owner_id: 'owner', web_build_number: 1, created_at: '2027-01-01',
  configuration: {
    vehicle: { make: 'CarSpot', model: 'Test' },
    selected: [], custom: [], details: {}, photos: [],
    cover: { id: 'cover', path: 'owner/car/cover.png' },
  },
};

async function serve(route) {
  const request = route.request();
  const { origin, pathname } = new URL(request.url());
  if (origin === base) {
    const file = pathname.startsWith('/id/') ? '/_carspot-builds/index.html' : pathname;
    const local = path.resolve(root, '.' + decodeURIComponent(file.endsWith('/') ? file + 'index.html' : file));
    if (!local.startsWith(root + path.sep)) return route.abort();
    return route.fulfill({ path: local });
  }
  const headers = { 'access-control-allow-origin': base, 'access-control-allow-headers': '*' };
  if (request.method() === 'OPTIONS') return route.fulfill({ headers });
  if (pathname.endsWith('/rpc/carspot_web_garage')) {
    return route.fulfill({ headers, json: {
      owner_id: 'owner', owner: { display_name: 'Testauto' }, vehicles: [vehicle],
    } });
  }
  if (pathname.endsWith('/object/sign/vehicle-photos')) {
    const json = request.postDataJSON().paths.map(path => ({ path, signedURL: '/object/sign/vehicle-photos/' + path }));
    return route.fulfill({ headers, json });
  }
  if (pathname.endsWith('/owner/car/cover.png')) {
    return route.fulfill({ headers, path: path.join(root, 'assets/app/marker-favorite.png') });
  }
  return route.abort();
}

async function check(browser, name, test) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', serve);
  try {
    await test(page);
    assert.deepEqual(errors, []);
    console.log('PASS', name);
  } catch (error) {
    console.error('FAIL', name, errors, error.message);
    process.exitCode = 1;
  } finally {
    await page.close();
  }
}

async function openBuild(page, query = '') {
  await page.goto(base + build + query, { waitUntil: 'domcontentloaded' });
  await page.locator('#root:not([inert]) .community-build-detail-pane').waitFor();
  assert.equal(await page.locator('body > .public-build-loading').count(), 0);
  await page.locator('.community-build-data summary').click();
  await page.locator('.community-build-data[open]').waitFor();
}

async function run(browser) {
  await check(browser, 'Build with blocked storage', async page => {
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage blocked', 'SecurityError'); },
    }));
    await openBuild(page);
    assert.equal(await page.locator('main').getAttribute('lang'), 'de');
  });
  await check(browser, 'Build with stalled image', async page => {
    await page.addInitScript(() => {
      const decode = HTMLImageElement.prototype.decode;
      HTMLImageElement.prototype.decode = function () {
        return this.closest('.community-build-detail-pane') ? new Promise(() => {}) : decode.call(this);
      };
    });
    await openBuild(page);
  });
  await check(browser, 'Build without image.decode', async page => {
    await page.addInitScript(() => { delete HTMLImageElement.prototype.decode; });
    await openBuild(page);
  });
  await check(browser, 'Website language in garage', async page => {
    await page.addInitScript(() => localStorage.setItem('carspot_site_language', 'tr'));
    await openBuild(page);
    assert.equal(await page.locator('main').getAttribute('lang'), 'tr');
    await openBuild(page, '?lang=ar');
    assert.equal(await page.locator('main').getAttribute('dir'), 'rtl');
    await page.locator('.community-build-profile').click();
    await page.locator('.public-build-list').waitFor();
    assert.equal(await page.locator('main').getAttribute('lang'), 'ar');
    assert.equal(new URL(page.url()).searchParams.get('lang'), 'ar');
    await page.reload();
    await page.locator('.public-build-list').waitFor();
    assert.equal(await page.locator('main').getAttribute('lang'), 'ar');
    await page.locator('footer .legal-row a').first().click();
    await page.waitForLoadState('domcontentloaded');
    assert.equal(await page.locator('html').getAttribute('lang'), 'ar');
  });
  await check(browser, 'Retry a stalled garage request', async page => {
    await page.clock.install();
    await page.route('**/rpc/carspot_web_garage', route => {
      if (route.request().method() === 'OPTIONS') return route.fallback();
      // Leave this request pending until the visitor retries.
    });
    await page.goto(base + build, { waitUntil: 'domcontentloaded' });
    const loading = page.locator('body > .public-build-loading');
    await loading.waitFor();
    await page.clock.fastForward(21000);
    await page.unroute('**/rpc/carspot_web_garage');
    await loading.locator('button').click();
    await page.locator('#root:not([inert]) .community-build-detail-pane').waitFor();
  });
  await check(browser, 'Retry after missing entry module', async page => {
    await page.clock.install();
    await page.route('**/assets/index-*.js', route => route.abort(), { times: 1 });
    await page.goto(base + build);
    await page.clock.fastForward(16000);
    await page.locator('.public-build-failed button').click();
    await page.locator('#root:not([inert]) .community-build-detail-pane').waitFor();
  });
  await check(browser, 'Language menu at 150% and explicit German', async page => {
    await page.setViewportSize({ width: 722, height: 920 });
    await page.addInitScript(() => localStorage.setItem('carspot_site_language', 'fr'));
    await page.goto(base + '/?lang=de');
    await page.evaluate(() => { document.documentElement.style.fontSize = '150%'; });
    await page.locator('.language-trigger').click();
    const menu = await page.locator('#language-menu').boundingBox();
    assert.ok(menu.x >= 0 && menu.x + menu.width <= 722);
    await page.keyboard.press('Escape');
    await page.locator('.header-links a[href^="releases"]').click();
    await page.waitForLoadState('domcontentloaded');
    assert.equal(await page.locator('html').getAttribute('lang'), 'de');
  });
  await check(browser, 'Download language and store dialog', async page => {
    await page.goto(base + '/download/?lang=tr&discard=yes', { waitUntil: 'commit' });
    await page.waitForURL(base + '/?lang=tr#download');
    assert.equal(await page.locator('html').getAttribute('lang'), 'tr');
    for (const store of ['ios', 'android']) {
      await page.locator('[data-open-store-modal="' + store + '"]').click();
      const link = page.locator('#store-modal[open] .store-actions a');
      assert.equal(new URL(await link.getAttribute('href')).hostname, store === 'ios' ? 'apps.apple.com' : 'play.google.com');
      await page.keyboard.press('Escape');
    }
  });
  await check(browser, 'Store and gallery with unavailable resources', async page => {
    await page.route('**/i18n/site.js', route => route.abort());
    await page.route('**/auth-bg-42.webp', route => route.abort());
    await page.addInitScript(() => { delete HTMLImageElement.prototype.decode; });
    await page.goto(base);
    await page.locator('[data-open-store-modal="ios"]').click();
    await page.locator('#store-modal[open] .store-actions a').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#store-modal').waitFor({ state: 'hidden' });
    const toggle = page.locator('.scene-toggle');
    await toggle.press('ArrowRight');
    await page.locator('.scenes [role=status]').filter({ hasText: 'nicht geladen' }).waitFor({ state: 'attached' });
    await toggle.press('ArrowRight');
    await page.locator('.scene[src$="auth-bg-02.webp"]').waitFor();
  });
  await check(browser, 'Password handoff on direct index links', async page => {
    const reset = base + '/auth/reset-password/index.html';
    await page.goto(reset + '?code=demo&type=recovery');
    assert.equal(page.url(), reset);
    assert.ok(await page.locator('#open-app').isVisible());
    await page.goto(reset + '?code=demo&type=email');
    assert.ok(await page.locator('#open-app').isHidden());
    await page.goto(reset + '?code=demo#code=duplicate');
    assert.ok(await page.locator('#open-app').isHidden());
  });
  await check(browser, 'Email templates on phones', async page => {
    await page.setViewportSize({ width: 320, height: 568 });
    for (const template of ['confirmEmail.html', 'pwdReset.html']) {
      await page.goto(base + '/' + template);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, template);
    }
  });
}

(async () => {
  const engine = process.argv[2] || 'chromium';
  const options = engine === 'chromium' ? { channel: process.env.CARSPOT_CHROME_CHANNEL || 'chrome' } : {};
  const browser = await playwright[engine].launch(options);
  try { await run(browser); } finally { await browser.close(); }
})();
