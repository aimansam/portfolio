/**
 * Builds the blog (pwn.aimansam.my) into dist/blog with Jekyll and the Chirpy theme (blog-site/).
 * It also writes content/blog/posts.json, which feeds "latest posts" on the portfolio, and small redirect
 * pages in portfolio-site/public/blog so old portfolio.aimansam.my/blog/ links still land on the new home.
 */
const fs = require('fs');
const path = require('path');
const { once } = require('events');
const { preparePosts, slugify, JEKYLL_DIR } = require('./lib/posts');
const { jekyll } = require('./lib/jekyll');
const { ROOT, BLOG, BLOG_DIST } = require('./lib/sites');

const BLOG_DATA = path.join(ROOT, 'content/blog/posts.json');
const OLD_BLOG_DIR = path.join(ROOT, 'portfolio-site/public/blog');

function writeRedirects(posts) {
  fs.rmSync(OLD_BLOG_DIR, { recursive: true, force: true });
  const stub = (route, to = route) => {
    const target = `${BLOG}/${to}${to ? '/' : ''}`;
    const dir = path.join(OLD_BLOG_DIR, route);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Moved to Pwn Diary</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link rel="canonical" href="${target}">
    <meta http-equiv="refresh" content="0; url=${target}">
    <script>location.replace(${JSON.stringify(target)} + location.hash)</script>
  </head>
  <body>
    <p>Pwn Diary has moved to <a href="${target}">${target}</a>.</p>
  </body>
</html>
`);
  };
  ['', 'tags', 'archive', 'about'].forEach((route) => stub(route));
  stub('posts', '');
  posts.forEach((post) => stub(`posts/${post.slug}`));
  new Set(posts.flatMap((post) => post.categories.map(slugify))).forEach((category) => stub(`categories/${category}`));
  new Set(posts.flatMap((post) => post.tags)).forEach((tag) => stub(`tags/${tag}`));
  // Categories that were renamed (see blog-site/_redirects for the blog itself).
  Object.entries({ writeups: 'ctf', notes: 'research' }).forEach(([from, to]) => stub(`categories/${from}`, `categories/${to}`));
}

async function main() {
  const posts = preparePosts();
  fs.writeFileSync(BLOG_DATA, `${JSON.stringify({ posts }, null, 2)}\n`);
  writeRedirects(posts);

  fs.rmSync(BLOG_DIST, { recursive: true, force: true });
  const { analytics } = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site/sites.json'), 'utf8'));
  const token = String(analytics?.cloudflareWebAnalytics?.blog || '').replace(/[^a-zA-Z0-9]/g, '');
  const settings = path.join(ROOT, 'dist/blog-settings.yml');
  fs.writeFileSync(settings, JSON.stringify({ url: BLOG, analytics: { cloudflare: { id: token || null } } }));
  const relative = (file) => path.relative(ROOT, file);
  const build = jekyll([
    'build', '--quiet', '--strict_front_matter', '--disable-disk-cache',
    '--source', relative(JEKYLL_DIR), '--destination', relative(BLOG_DIST),
    '--config', `${relative(path.join(JEKYLL_DIR, '_config.yml'))},${relative(settings)}`
  ], { env: { JEKYLL_ENV: 'production' } });
  const [code, signal] = await once(build, 'exit');
  if (code !== 0) throw new Error(`Jekyll failed (${signal || `exit ${code}`}).`);
  console.log(`Built blog with ${posts.length} posts.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
