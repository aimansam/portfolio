/**
 * Integrity check for CI. Run `npm run check` after `npm run build`. It fails when content JSON does not
 * parse, content names an image that does not exist, a page is missing, or a page of the portfolio or
 * link hub links to a local file that was not built.
 */
const fs = require('fs');
const path = require('path');
const { ROOT, PORTFOLIO, PORTFOLIO_DIST, CARD, CARD_DIST, BLOG_DIST } = require('./lib/sites');

const problems = [];
const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');
const filesIn = (dir, extension) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }) : [])
  .filter((name) => name.endsWith(extension))
  .map((name) => path.join(dir, name));

// 1. Content: valid JSON, and every asset it names exists.
const content = filesIn(path.join(ROOT, 'content'), '.json');
content.forEach((file) => {
  const source = fs.readFileSync(file, 'utf8');
  try {
    JSON.parse(source);
  } catch (error) {
    problems.push(`${rel(file)}: invalid JSON (${error.message})`);
  }
  for (const [, asset] of source.matchAll(/"(?:\.{0,2}\/)?(assets\/[^"?#]+)"/g)) {
    if (!fs.existsSync(path.join(ROOT, asset))) problems.push(`${rel(file)}: missing asset ${asset}`);
  }
});

// 2. Every page that should have been built.
const expect = (dir, names) => names.forEach((name) => {
  if (!fs.existsSync(path.join(dir, name))) problems.push(`${rel(path.join(dir, name))} missing (run npm run build)`);
});
const projects = filesIn(path.join(ROOT, 'content/projects'), '.json').map((file) => path.basename(file, '.json'));
const postsFile = path.join(ROOT, 'content/blog/posts.json');
const posts = fs.existsSync(postsFile) ? JSON.parse(fs.readFileSync(postsFile, 'utf8')).posts.map(({ slug }) => slug) : [];
expect(ROOT, ['content/blog/posts.json']);
expect(PORTFOLIO_DIST, [
  'index.html', 'about.html', 'projects.html', 'gallery.html', '404.html', 'sitemap.xml', 'robots.txt', 'CNAME',
  ...projects.map((id) => `projects/${id}/index.html`),
  // The old portfolio.aimansam.my/blog/... addresses keep a redirect page.
  'blog/index.html', ...posts.map((slug) => `blog/posts/${slug}/index.html`)
]);
expect(BLOG_DIST, [
  'index.html', 'sitemap.xml', 'robots.txt', '404.html', 'feed.xml', '_headers', '_redirects', 'about/index.html', 'archive/index.html',
  'categories/index.html', 'tags/index.html', 'assets/js/data/search.json', 'assets/img/avatar.webp',
  ...posts.map((slug) => `posts/${slug}/index.html`)
]);
expect(CARD_DIST, ['index.html', '404.html', 'sitemap.xml', 'robots.txt', '_headers']);

// 3. Local links, images, scripts and share images in the built pages.
let pages = 0;
[[PORTFOLIO_DIST, PORTFOLIO], [CARD_DIST, CARD]].forEach(([dist, site]) => filesIn(dist, '.html').forEach((file) => {
  pages += 1;
  const html = fs.readFileSync(file, 'utf8');
  const address = `${site}/${path.relative(dist, file).split(path.sep).join('/')}`;
  const links = [...html.matchAll(/\s(?:href|src|poster|content)="([^"]+)"/g)].map(([, value]) => value)
    .filter((value) => /^(?:https?:\/\/|\.{0,2}\/)/.test(value));
  const sources = [...html.matchAll(/\ssrcset="([^"]+)"/gi)].flatMap(([, value]) => value.split(',').map((item) => item.trim().split(/\s+/)[0]));
  new Set([...links, ...sources]).forEach((link) => {
    const target = new URL(link.replace(/&amp;/g, '&'), address);
    if (target.origin !== site) return;
    const local = path.join(dist, decodeURIComponent(target.pathname));
    if (!fs.existsSync(target.pathname.endsWith('/') ? path.join(local, 'index.html') : local)) problems.push(`${rel(file)}: broken link ${link}`);
  });
}));

if (problems.length) {
  console.error(`Site check failed with ${problems.length} problem(s):`);
  problems.forEach((problem) => console.error(`  - ${problem}`));
  process.exit(1);
}
console.log(`Site check passed (${content.length} content files, ${pages} pages).`);
