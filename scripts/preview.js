/**
 * Local blog preview with drafts and scheduled posts. The page reloads when a post changes.
 * Usage: npm run preview  (PORT=4000 by default)
 */
const fs = require('fs');
const path = require('path');
const { preparePosts, POSTS_DIR, PREMIUM_DIR, SITE_DIR, JEKYLL_DIR } = require('./lib/posts');
const { jekyll } = require('./lib/jekyll');
const { ROOT } = require('./lib/sites');

const PORT = String(Number(process.env.PORT) || 4000);
const RELOAD_PORT = String(Number(PORT) + 1);

const prepare = () => {
  try {
    preparePosts({ drafts: true });
    return true;
  } catch (error) {
    console.error(`${error.message}\nFix it and save again.`);
    return false;
  }
};

if (!prepare()) process.exit(1);
let server;
try {
  server = jekyll([
    'serve', '--source', path.relative(ROOT, JEKYLL_DIR), '--destination', 'dist/blog-preview', '--disable-disk-cache',
    '--host', '0.0.0.0', '--port', PORT, '--livereload', '--livereload-port', RELOAD_PORT
  ], { ports: [PORT, RELOAD_PORT] });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`Starting the preview: http://localhost:${PORT}/`);
server.on('exit', (code) => process.exit(code ?? 0));
['SIGINT', 'SIGTERM'].forEach((signal) => process.on(signal, () => server.kill('SIGINT')));

let timer;
[POSTS_DIR, SITE_DIR, PREMIUM_DIR].filter((dir) => fs.existsSync(dir)).forEach((dir) => fs.watch(dir, { recursive: true }, () => {
  clearTimeout(timer);
  timer = setTimeout(prepare, 300);
}));
