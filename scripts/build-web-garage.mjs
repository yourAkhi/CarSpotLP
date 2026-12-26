// Build the public garage from the CarSpot checkout without changing the app.
// The website has a separate language preference and can run without storage.
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const project = resolve(import.meta.dirname, '../../CarSpot');
const target = resolve(import.meta.dirname, '../_carspot-builds');
const { build } = createRequire(resolve(project, 'package.json'))('vite');

let adapted = false;
const websiteLanguage = {
  name: 'carspot-website-language',
  enforce: 'pre',
  transform(code, id) {
    if (resolve(id) !== resolve(project, 'src/i18n.ts')) return;
    const read = 'const stored = window.localStorage.getItem(STORAGE_KEY);';
    if (!code.includes(read)) this.error('Check the language reader in CarSpot/src/i18n.ts before publishing.');
    adapted = true;
    // Capture the initial query before React Router switches between detail and list.
    return `
      const websiteLang = new URLSearchParams(location.search).get('lang');
      ${code.replace(read, `
        if (isLanguage(websiteLang)) return websiteLang;
        let stored = null;
        try {
          const site = window.localStorage.getItem('carspot_site_language');
          stored = isLanguage(site) ? site : window.localStorage.getItem(STORAGE_KEY);
        } catch { /* Storage is optional on public pages. */ }
      `)}
    `;
  },
};

const { output } = await build({
  configFile: resolve(project, 'vite.config.ts'),
  configLoader: 'native',
  root: resolve(project, 'web-garage'),
  envDir: project,
  publicDir: resolve(project, 'public'),
  base: '/_carspot-builds/',
  plugins: [websiteLanguage],
  build: { write: false },
});
if (!adapted) throw new Error('The website language reader was not included in the garage build.');

// Keep the site's footer, overlay and favicon, plus old chunks for open tabs.
const index = resolve(target, 'index.html');
const html = await readFile(index, 'utf8');
const bundle = output.find(file => file.fileName === 'index.html').source;
const tags = /    <script type="module" crossorigin [^>]+><\/script>[\s\S]*?<link rel="stylesheet" crossorigin [^>]+>/;
if (!tags.test(html) || !tags.test(bundle)) throw new Error('Check the garage entry tags before publishing.');
for (const file of output) {
  if (!file.fileName.startsWith('assets/')) continue;
  await writeFile(resolve(target, file.fileName), file.type === 'chunk' ? file.code : file.source, { flag: 'wx' })
    .catch(error => { if (error.code !== 'EEXIST') throw error; });
}
await writeFile(index, html.replace(tags, bundle.match(tags)[0]));
