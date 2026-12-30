/** Writes the portfolio's sitemap. Run it after the portfolio is built, because that build empties dist/portfolio. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const { PORTFOLIO: SITE, PORTFOLIO_DIST } = require('./lib/sites');
const PROJECTS_DIR = path.join(ROOT, 'content/projects');

const escapeXml = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const urls = [
  { loc: `${SITE}/` },
  { loc: `${SITE}/about.html` },
  { loc: `${SITE}/projects.html` },
  { loc: `${SITE}/gallery.html` }
];

fs.readdirSync(PROJECTS_DIR)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .forEach((name) => {
    urls.push({ loc: `${SITE}/projects/${encodeURIComponent(name.replace(/\.json$/, ''))}/` });
  });

const toXml = (list) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${list.map((url) => `  <url>
    <loc>${escapeXml(url.loc)}</loc>${url.lastmod ? `
    <lastmod>${url.lastmod}</lastmod>` : ''}
  </url>`).join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(PORTFOLIO_DIST, 'sitemap.xml'), toXml(urls));
console.log(`Built sitemap: ${urls.length} portfolio URLs.`);
