/**
 * Prerenders the JSON-driven pages into static HTML so crawlers and slow
 * connections see real content before the page scripts run. It reuses the
 * browser's own render modules inside jsdom. Rewrites pages in place, so run it
 * only in the build (Docker / CI), never on your working copy: `npm run prerender`.
 * Run `npm run build` first; it generates the project pages. (The blog is plain HTML from Jekyll already.)
 */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { JSDOM } = require('jsdom');

const { ROOT } = require('./lib/sites');
const { withBeacon } = require('./lib/analytics');
const ORIGIN = 'http://prerender.invalid/';
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site/seo.json'), 'utf8')).seo.canonicalUrl.replace(/\/$/, '');

// All portfolio stylesheets in the order the pages load them, merged into one file so a visit makes
// one render-blocking request instead of ten. Runs here (CI and Docker only); source pages keep the separate files.
const CSS_FILES = ['tokens', 'layout/base', 'layout/home', 'layout/about', 'layout/projects', 'layout/responsive', 'layout/certs-gallery', 'layout/about-story', 'typography', 'utilities', 'flat', 'editorial'];
let bundleVersion = '';
const bundleCss = () => {
  const css = CSS_FILES
    .map((name) => fs.readFileSync(path.join(ROOT, 'css', `${name}.css`), 'utf8'))
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};])\s*/g, '$1');
  fs.writeFileSync(path.join(ROOT, 'css/site.css'), css);
  bundleVersion = require('crypto').createHash('md5').update(css).digest('hex').slice(0, 8);
  console.log(`Bundled ${CSS_FILES.length} stylesheets into css/site.css (${Math.round(css.length / 1024)} KB)`);
};
const LINK_RE = new RegExp(`[ \\t]*<link rel="stylesheet" href="((?:\\.\\./|\\./)*)css/(?:${CSS_FILES.map((n) => n.replace('/', '\\/')).join('|')})\\.css(?:\\?[^"]*)?">\\s*`, 'g');
const useBundle = (html) => {
  const matches = [...html.matchAll(LINK_RE)];
  if (matches.length !== CSS_FILES.length) return html; // an unexpected page: leave its links alone
  const prefix = matches[0][1];
  let first = true;
  return html.replace(LINK_RE, () => {
    if (!first) return '';
    first = false;
    return `    <link rel="stylesheet" href="${prefix}css/site.css?v=${bundleVersion}">\n    `;
  });
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  } catch {
    return null;
  }
};

// Canonical and social URLs must be absolute; everything else becomes a
// relative path from the page's depth.
const finalize = (html, relativePrefix) => html
  .replace(/(<meta[^>]*content="|<link rel="canonical"[^>]*href=")http:\/\/prerender\.invalid\//g, `$1${SITE}/`)
  .split(ORIGIN).join(relativePrefix);

async function prerenderPage(modules, file, route, depthPrefix) {
  const dom = new JSDOM(fs.readFileSync(file, 'utf8'), { url: `${ORIGIN}${route}` });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;

  const content = await modules.loadPageContent(async (p) => readJson(p), `/${route}`);
  modules.applyPortfolioContent(content);
  // The certificate pager renders after a short fade timeout.
  await sleep(300);

  fs.writeFileSync(file, withBeacon(useBundle(finalize(dom.serialize(), depthPrefix)), 'portfolio'));
  dom.window.close();
}

async function main() {
  // Must be set before the modules load; it is read once at import time.
  globalThis.__PORTFOLIO_ROOT__ = ORIGIN;
  const load = (file) => import(pathToFileURL(path.join(ROOT, 'js/modules', file)).href);
  const apply = await load('apply.js');
  const content = await load('content.js');
  const modules = { applyPortfolioContent: apply.applyPortfolioContent, loadPageContent: content.loadPageContent };

  bundleCss();
  for (const page of ['index.html', 'about.html', 'projects.html', 'gallery.html']) {
    await prerenderPage(modules, path.join(ROOT, page), page, './');
    console.log(`Prerendered ${page}`);
  }

  const projectsDir = path.join(ROOT, 'projects');
  const projectIds = fs.existsSync(projectsDir) ? fs.readdirSync(projectsDir) : [];
  for (const id of projectIds) {
    await prerenderPage(modules, path.join(projectsDir, id, 'index.html'), `projects/${id}/`, '../../');
  }
  console.log(`Prerendered ${projectIds.length} project pages`);
}

main().catch((error) => {
  console.error('Prerender failed:', error);
  process.exit(1);
});
