/**
 * Builds the blog (pwn.aimansam.my) into dist/blog with Hugo and the Stack theme (blog-site/).
 * It also writes content/blog/posts.json, which feeds "latest posts" on the portfolio, and small redirect
 * pages in blog/ so old portfolio.aimansam.my/blog/ links still land on the new home.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { preparePosts, slugify } = require('./lib/posts');
const { toolsEnv } = require('./lib/blog-tools');
const { ROOT, BLOG, BLOG_DIST } = require('./lib/sites');

const BLOG_DATA = path.join(ROOT, 'content/blog/posts.json');
const OLD_BLOG_DIR = path.join(ROOT, 'blog');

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
  ['', 'posts', 'tags', 'archive', 'about'].forEach((route) => stub(route));
  posts.forEach((post) => stub(`posts/${post.slug}`));
  new Set(posts.flatMap((post) => post.categories.map(slugify))).forEach((category) => stub(`categories/${category}`));
  new Set(posts.flatMap((post) => post.tags)).forEach((tag) => stub(`tags/${tag}`));
  // Categories that were renamed (see blog-site/static/_redirects for the blog itself).
  Object.entries({ writeups: 'ctf', notes: 'research' }).forEach(([from, to]) => stub(`categories/${from}`, `categories/${to}`));
}

async function main() {
  const posts = preparePosts();
  fs.writeFileSync(BLOG_DATA, `${JSON.stringify({ posts }, null, 2)}\n`);
  writeRedirects(posts);

  const { analytics } = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site/sites.json'), 'utf8'));
  const token = String(analytics?.cloudflareWebAnalytics?.blog || '').replace(/[^a-zA-Z0-9]/g, '');
  const env = { ...(await toolsEnv()), HUGO_PARAMS_CFANALYTICSTOKEN: token };
  fs.rmSync(BLOG_DIST, { recursive: true, force: true });
  const result = spawnSync('hugo', ['--source', 'blog-site', '--destination', BLOG_DIST, '--baseURL', `${BLOG}/`, '--noBuildLock'], { cwd: ROOT, env, encoding: 'utf8' });
  if (result.error) throw new Error(`Could not run Hugo: ${result.error.message}`);
  const output = `${result.stdout}${result.stderr}`;
  if (result.status !== 0) throw new Error(`Hugo failed (${result.signal || `exit ${result.status}`}):\n${output}`);
  // Hugo's version is fixed (lib/blog-tools.js), so its notes about future removals in the theme can wait.
  output.split('\n').filter((line) => line.startsWith('WARN') && !line.includes('deprecated:')).forEach((line) => console.warn(line));
  console.log(`Built blog with ${posts.length} posts.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
