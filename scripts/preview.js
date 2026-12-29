/**
 * Local blog preview with drafts and scheduled posts. The page reloads when a post changes.
 * Usage: npm run preview  (PORT=4000 by default)
 */
const fs = require('fs');
const { spawn } = require('child_process');
const { preparePosts, POSTS_DIR } = require('./lib/posts');
const { toolsEnv } = require('./lib/blog-tools');
const { ROOT } = require('./lib/sites');

const PORT = String(Number(process.env.PORT) || 4000);

const prepare = () => {
  try {
    preparePosts({ drafts: true });
    return true;
  } catch (error) {
    console.error(`${error.message}\nFix it and save again.`);
    return false;
  }
};

async function main() {
  if (!prepare()) process.exit(1);
  const hugo = spawn('hugo', ['server', '--source', 'blog-site', '--port', PORT, '--buildDrafts', '--buildFuture', '--noBuildLock', '--renderToMemory'], { cwd: ROOT, env: await toolsEnv(), stdio: 'inherit' });
  hugo.on('exit', (code) => process.exit(code ?? 0));
  ['SIGINT', 'SIGTERM'].forEach((signal) => process.on(signal, () => hugo.kill(signal)));

  let timer;
  fs.watch(POSTS_DIR, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(prepare, 300);
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
